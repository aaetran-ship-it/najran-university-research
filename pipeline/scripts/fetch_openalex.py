"""Download the university's works and author profiles from OpenAlex, and the Retraction Watch
list published by Crossref, into raw/ (not committed). About one minute."""
import csv, datetime, io, json, os, re, sys, threading, time, urllib.error, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
RAW = os.environ.get('NU_RAW', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'raw')); os.makedirs(RAW, exist_ok=True)
INST = 'I47164929'; N = 'https://openalex.org/' + INST; Y = datetime.date.today().year
NAME = re.compile(r'na[jg]a?ran univ|univ\w* (?:of )?na[jg]ran|جامع[ةه] نجران', re.I)
SEL = 'id,doi,title,publication_year,publication_date,type,is_retracted,is_paratext,cited_by_count,primary_location,open_access,authorships,topics,primary_topic,ids'

KEY = os.environ.get('OPENALEX_API_KEY', '').strip()  # optional repository secret; never stored in the code
LOCK, LAST = threading.Lock(), [0.0]
class Busy(Exception): pass  # refused or unavailable (429, 5xx, no connection): keep the old data, the next scheduled day tries again

def pace():  # at most 5 requests a second in total
    with LOCK:
        time.sleep(max(0, LAST[0] + .2 - time.time())); LAST[0] = time.time()

def get(path, p, tries=6):
    u = f'https://api.openalex.org/{path}?' + urllib.parse.urlencode(p)
    for t in range(tries):
        pace()
        try: return json.load(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'research-dashboard', **({'Authorization': 'Bearer ' + KEY} if KEY else {})}), timeout=90))
        except urllib.error.HTTPError as e:
            err, wait = e, int(e.headers.get('Retry-After') or 0) if str(e.headers.get('Retry-After') or 0).isdigit() else 0
            if e.code == 429:
                b = e.read(600).decode('utf8', 'replace'); print('429, Retry-After', wait, b[:300], flush=True)
                if 'daily' in b.lower() or wait > 400: raise Busy(b[:200])
            time.sleep(max(wait, 1 + 2 * t))
        except Exception as e: err = e; time.sleep(1 + 2 * t)
    # a refusal or an outage is not our fault; anything else (bad request, broken reply) is a real error
    code = getattr(err, 'code', None)
    raise Busy(str(err)) if code == 429 or (code or 0) >= 500 or (code is None and isinstance(err, OSError)) else err

def part(f, base=f'institutions.id:{INST},', tries=6):
    out, pg = {}, 1
    while True:
        d = get('works', {'filter': base + f, 'per_page': 100, 'page': pg, 'select': SEL, 'sort': 'publication_date'}, tries)
        for w in d['results']: out[w['id']] = w
        if pg * 100 >= d['meta']['count']: break
        pg += 1
    if len(out) != d['meta']['count']: raise SystemExit(f'incomplete download: {f} {len(out)} of {d["meta"]["count"]}')
    return out

def busy(kind, e, tb):
    if issubclass(kind, Busy): print('OpenAlex refused or is unavailable:', e, flush=True); os._exit(75)
    sys.__excepthook__(kind, e, tb)
sys.excepthook = busy

parts = ['publication_year:2007-2015'] + [f'publication_year:{y}' for y in range(2016, Y + 1)] + ['publication_year:2007-%d,is_retracted:true' % Y]
allw = {}
with ThreadPoolExecutor(3) as ex:
    for o in ex.map(part, parts): allw.update(o)
EXTRA = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'extra_works.json')
extra = set(json.load(open(EXTRA))) if os.path.exists(EXTRA) else set(); limited = False
# papers that print the university's name but that OpenAlex has not linked to it
for s in ('"najran university"', '"university of najran"', '"جامعة نجران"', '"جامعه نجران"'):
    if limited: break
    try: o = part(f'publication_year:2007-{Y},institutions.id:!{INST}', f'raw_affiliation_strings.search:{s},', 3); extra |= {i.rsplit('/', 1)[-1] for i in o}; allw.update(o); print(s, len(o))
    except Busy: limited = True; print('text search is limited right now: using the saved list; new unlinked papers wait for the next run')
# re-read every paper found this way before, so that none is lost and its citations stay current
todo = [i for i in sorted(extra) if 'https://openalex.org/' + i not in allw]
for i in range(0, len(todo), 100):
    for w in get('works', {'filter': 'openalex:' + '|'.join(todo[i:i + 100]), 'per_page': 100, 'select': SEL})['results']: allw[w['id']] = w
json.dump(sorted(extra), open(EXTRA, 'w'))
if len(allw) < 9000: raise SystemExit('far fewer works than expected; keeping the previous data')
with open(os.path.join(RAW, 'works.jsonl'), 'w', encoding='utf8') as fh:
    for w in allw.values(): fh.write(json.dumps(w, ensure_ascii=False) + '\n')
print('works', len(allw))

ids = sorted({a['author']['id'].rsplit('/', 1)[-1] for w in allw.values() for a in w['authorships'] if a['author']['id'] and (any(i['id'] == N for i in a['institutions']) or any(NAME.search(s) for s in a['raw_affiliation_strings']))})
ch = [ids[i:i + 100] for i in range(0, len(ids), 100)]
f = lambda c: get('authors', {'filter': 'openalex:' + '|'.join(c), 'per_page': 100, 'select': 'id,orcid,display_name,works_count,cited_by_count,summary_stats,affiliations'})['results']
with ThreadPoolExecutor(4) as ex: au = [a for x in ex.map(f, ch) for a in x]
json.dump(au, open(os.path.join(RAW, 'authors.json'), 'w', encoding='utf8'), ensure_ascii=False); print('authors', len(au))

try:
    t = urllib.request.urlopen('https://gitlab.com/crossref/retraction-watch-data/-/raw/main/retraction_watch.csv', timeout=100).read().decode('utf8', 'replace')
    d = sorted({r['OriginalPaperDOI'].strip().lower() for r in csv.DictReader(io.StringIO(t)) if r['RetractionNature'].strip() == 'Retraction' and r['OriginalPaperDOI'].startswith('10.')})
    json.dump(d, open(os.path.join(RAW, 'retraction_watch.json'), 'w')); print('retraction watch', len(d))
except Exception as e: print('Retraction Watch not updated:', e)
