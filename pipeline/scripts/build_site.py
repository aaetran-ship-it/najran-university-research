"""Build data/*.json (the files the page reads) from the OpenAlex download. Run fetch_openalex.py first.

Counting rules
 * Works carrying a Najran University affiliation, 2007 to now (OpenAlex publication year).
 * Kept: articles, reviews, letters, editorials and conference papers in a JOURNAL that has a
   SCImago quartile (2025 file, best quartile; a journal missing from it can be added by hand
   in data/quartiles_manual.json). Everything else is left out.
 * Left out: retracted works, retraction notices, corrections, preprints, datasets.
 * A researcher is an author who signed at least one kept paper with the university's name.
   College and department come from what the author wrote most often, newest papers weighing more.
"""
import collections, datetime, json, os, re, sys, unicodedata
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import units
from theme import THEME, GROUPS, DEPT_COLORS
ROOT = os.path.join(HERE, '..'); DATA = os.path.join(ROOT, 'data'); OUT = os.path.join(ROOT, '..', 'data')
RAW = os.environ.get('NU_RAW', os.path.join(ROOT, 'raw'))
os.makedirs(OUT, exist_ok=True)
NU = 'https://openalex.org/I47164929'; YEAR = datetime.date.today().year
load = lambda p, d=None: json.load(open(p, encoding='utf8')) if os.path.exists(p) else d
Q = load(os.path.join(DATA, 'quartiles.json')); QM = load(os.path.join(DATA, 'quartiles_manual.json'), {})
for k, v in list(QM.items()):
    if isinstance(v, dict) and '_same_as' in v: QM[k] = QM[v['_same_as']]
INCLUDE = {'article', 'review', 'letter', 'editorial', 'conference-paper'}
NOTICE = re.compile(r'^\W*(correction|corrigendum|corrigenda|erratum|errata|retraction|retracted|withdrawn|withdrawal|expression of concern|author response|author correction|publisher correction|publisher.s note|reply to|response to reviewers)\b', re.I)
sid = lambda u: (u or '').rsplit('/', 1)[-1]
doi_of = lambda w: (w.get('doi') or '').replace('https://doi.org/', '')

def quartile(src, year):
    ks = [k.replace('-', '').upper() for k in [src.get('issn_l')] + (src.get('issn') or []) if k]
    for k in ks:
        if k in QM: return QM[k].get(str(year), '')
    for k in ks:
        if k in Q: return Q[k][max(Q[k])]
    return ''

def h(cs):
    return sum(1 for i, v in enumerate(sorted(cs, reverse=True)) if v >= i + 1)

def key(name):
    s = unicodedata.normalize('NFKD', name or ''); s = ''.join(c for c in s if not unicodedata.combining(c)).lower()
    s = re.sub(r"[-‐‑'’`ʻʼ.]", ' ', s); s = re.sub(r'\b(al|el|dr|prof|md)\b', ' ', s)
    return ' '.join(re.sub(r'[^\w ]', ' ', s).split())

# ---------- works ----------
works = [json.loads(l) for l in open(os.path.join(RAW, 'works.jsonl'), encoding='utf8')]
drop = collections.Counter(); kept, seen = [], {}
unranked = collections.Counter()
RW = set(load(os.path.join(RAW, 'retraction_watch.json'), []))
notices = [key(w['title']) for w in works if re.match(r'\W*(retraction|withdrawal)', w.get('title') or '', re.I)]
def retracted(w):
    t = w.get('title') or ''
    if w.get('is_retracted') or doi_of(w).lower() in RW or re.match(r'\W*(retracted|withdrawn)\b', t, re.I): return True
    k = key(t); return len(k) > 30 and any(k in n and n != k for n in notices)
retr = []
for w in sorted(works, key=lambda w: -w['cited_by_count']):
    t = w.get('title') or ''
    if retracted(w): drop['retracted'] += 1; retr.append(dict(title=t, doi=doi_of(w), year=w['publication_year'])); continue
    if w.get('is_paratext') or w.get('type') not in INCLUDE or NOTICE.match(t) or not t: drop['type'] += 1; continue
    src = (w.get('primary_location') or {}).get('source') or {}
    if src.get('type') != 'journal': drop['not_journal'] += 1; continue
    q = quartile(src, w['publication_year'])
    if q not in ('Q1', 'Q2', 'Q3', 'Q4'): drop['unranked'] += 1; unranked[src.get('display_name')] += 1; continue
    k = (key(t), sid(src.get('id')))
    if k in seen: drop['duplicate'] += 1; continue
    seen[k] = 1; w['_q'] = q; w['_j'] = src.get('display_name') or ''; kept.append(w)

# ---------- people ----------
prof = {sid(a['id']): a for a in load(os.path.join(RAW, 'authors.json'))}
P = {}
for wi, w in enumerate(kept):
    for a in w['authorships']:
        if not any(i['id'] == NU for i in a['institutions']): continue
        aid = sid(a['author']['id'])
        if not aid: continue
        p = P.setdefault(aid, dict(ids=[aid], names=collections.Counter(), works=set(), unit=collections.Counter(), orcid=(prof.get(aid) or {}).get('orcid') or a['author'].get('orcid')))
        p['names'][(prof.get(aid) or {}).get('display_name') or a['author']['display_name']] += 1; p['works'].add(wi)
        wt = 1.18 ** (w['publication_year'] - 2007)
        for x in a.get('affiliations') or []:
            if NU in x['institution_ids']:
                c, d = units.classify(x['raw_affiliation_string'])
                if c: p['unit'][(c, d)] += wt

def unit(p):
    if not p['unit']: return None, None
    c = collections.Counter()
    for (cc, d), v in p['unit'].items(): c[cc] += v
    col = c.most_common(1)[0][0]
    ds = collections.Counter({d: v for (cc, d), v in p['unit'].items() if cc == col and d})
    return col, (ds.most_common(1)[0][0] if ds else 'gen')

def merge(a, b):
    A, B = P[a], P.pop(b)
    A['ids'] += B['ids']; A['names'] += B['names']; A['works'] |= B['works']; A['unit'] += B['unit']; A['orcid'] = A['orcid'] or B['orcid']

# split profiles, 1: confirmed by hand for the chemistry department (its official roster)
ROSTER = load(os.path.join(DATA, 'chemistry_roster.json'), []); GS = load(os.path.join(DATA, 'scholar.json'), {})
for r in ROSTER:
    ids = [i for i in r['ids'] if i in P]
    if not ids: continue
    ids.sort(key=lambda i: -len(P[i]['works']))
    for o in ids[1:]: merge(ids[0], o)
    P[ids[0]].update(ar=r['name'], rank=r['rank'], gs=GS.get(r['name'], ''), forced=('sci', 'chem'))
# 2: same ORCID   3: same full name (two words or more, no initials) in the same department, no conflicting ORCID
def group(kf):
    g = collections.defaultdict(list)
    for i, p in P.items():
        k = kf(p)
        if k: g[k].append(i)
    n = 0
    for ids in g.values():
        ids.sort(key=lambda i: -len(P[i]['works']))
        for o in ids[1:]:
            if P[o]['orcid'] and P[ids[0]]['orcid'] and P[o]['orcid'] != P[ids[0]]['orcid']: continue
            if P[o].get('ar'): continue
            merge(ids[0], o); n += 1
    return n
def namekey(p):
    k = key(p['names'].most_common(1)[0][0]); toks = k.split()
    c, d = p.get('forced') or unit(p)
    return (k, c, d) if c and d != 'gen' and len(toks) >= 2 and all(len(t) > 1 for t in toks) else None
merged = group(lambda p: p['orcid']) + group(namekey)
# 4: near-identical spelling (Alqahtani / Alqahtany / Al-Qahtani) in the same department: at least first name,
#    a middle name or initial and family name, never on a paper together, no conflicting ORCID
import difflib
def flat(n):
    return [re.sub(r'^(al|el)(?=\w{4})', '', x) for x in key(n).split()]
def alike(a, b):
    A, B = flat(a), flat(b)
    if len(A) < 3 or len(A) != len(B): return False
    if sorted(A) == sorted(B): return True
    return A[:-1] == B[:-1] and difflib.SequenceMatcher(None, A[-1], B[-1]).ratio() >= .85
byd = collections.defaultdict(list); fuzzy = []
for i, p in P.items():
    u = p.get('forced') or unit(p)
    if u[0] and u[1] != 'gen': byd[u].append(i)
for ids in byd.values():
    ids.sort(key=lambda i: -len(P[i]['works']))
    for x, a in enumerate(ids):
        for b in ids[x + 1:]:
            if a not in P or b not in P or P[b].get('ar'): continue
            A, B = P[a], P[b]; na, nb = A['names'].most_common(1)[0][0], B['names'].most_common(1)[0][0]
            if alike(na, nb) and not (A['works'] & B['works']) and not (A['orcid'] and B['orcid'] and A['orcid'] != B['orcid']):
                fuzzy.append((na, nb)); merge(a, b)
merged += len(fuzzy)

def cap(n):
    return ' '.join(w.capitalize() if w.isupper() and len(w) > 3 and '.' not in w else w for w in n.split())
people = {}
for aid, p in P.items():
    c, d = p.get('forced') or unit(p); ws = [kept[i] for i in p['works']]
    cs = [w['cited_by_count'] for w in ws]; qc = collections.Counter(w['_q'] for w in ws); ys = [w['publication_year'] for w in ws]
    pr = prof.get(aid) or {}; st = pr.get('summary_stats') or {}
    # a very wide profile usually mixes several people with the same name
    insts = [x for x in pr.get('affiliations') or [] if x['institution'].get('type') in ('education', 'healthcare')]
    nyear = max((max(x['years']) for x in pr.get('affiliations') or [] if x['institution']['id'] == NU and x['years']), default=max(ys))
    people[aid] = dict(id=aid, n=cap(p['names'].most_common(1)[0][0]), ar=p.get('ar', ''), rank=p.get('rank', ''), c=c or 'res', d=d or 'none',
        p=len(ws), ci=sum(cs), h=h(cs), q=[qc['Q%d' % i] for i in (1, 2, 3, 4)], y1=min(ys), y2=max(max(ys), min(nyear, YEAR)),
        or_=sid(p['orcid']) if p['orcid'] else '', gs=p.get('gs', ''), tw=pr.get('works_count') or 0, tc=pr.get('cited_by_count') or 0, th=st.get('h_index') or 0,
        mix=len({x['institution']['id'] for x in insts}) >= 30, ids=p['ids'][1:], pat=[], rev=None)

# ---------- patents ----------
def toks(n): return key(n).split()
def same_person(a, b):
    """Family name equal and every given name equal or matching initials in order."""
    A, B = toks(a), toks(b)
    if len(A) < 2 or len(B) < 2: return False
    if A[-1].replace(' ', '') != B[-1]: return False
    x, y = A[:-1], B[:-1]
    if x[0][0] != y[0][0]: return False
    if len(x[0]) > 1 and len(y[0]) > 1 and x[0] != y[0]: return False
    m = min(len(x), len(y))
    return all(p[0] == q[0] for p, q in zip(x[1:m], y[1:m]))
PM = load(os.path.join(DATA, 'patent_members.json'), {})
byar = {q['ar']: q['id'] for q in people.values() if q['ar']}
patents = []
full_rec = load(os.path.join(DATA, 'patents.json'), [])
# patents known only from a search listing: title, status and (some) inventors, until fetch_patents.py reads their page
basic = [x for x in load(os.path.join(DATA, 'patents_basic.json'), []) if x['number'] not in {y['number'] for y in full_rec}]
for x in full_rec + basic:
    m = [byar[a] for a in PM.get(x['number'], []) if a in byar]
    if x.get('nu') or any('Najran' in a or 'نجران' in a for a in x['assignees']):
        for inv in x['inventors']:
            if any(same_person(inv, people[i]['n']) for i in m): continue
            c = [q for q in people.values() if same_person(inv, q['n'])]
            full = [q for q in c if key(q['n']) == key(inv)] or c
            # accept only when one researcher fits, or one is clearly the main profile of that name
            full.sort(key=lambda q: -q['p'])
            if full and (len(full) == 1 or full[0]['p'] >= 5 * full[1]['p']) and full[0]['id'] not in m: m.append(full[0]['id'])
    ds = x['dates']; g = 'issue' in ds
    for i in m: people[i]['pat'].append(x['number'])
    patents.append(dict(n=x['number'], t=x['title'].strip().rstrip('.'), inv=x['inventors'], as_=x['assignees'], g=g, y=int((ds.get('issue') or ds.get('') or ds['dateSubmitted'])[:4]), m=m))

# ---------- peer review (public ORCID records) ----------
rv = load(os.path.join(DATA, 'peer_reviews.json'), {})
for q in people.values():
    if q['or_'] in rv: q['rev'] = rv[q['or_']]
photos = load(os.path.join(DATA, 'photos.json'), {})
for q in people.values():
    if q['id'] in photos: q['ph'] = photos[q['id']]['file']

# ---------- papers ----------
owner = {i: a for a, q in people.items() for i in [a] + q['ids']}
papers = []; pairs = collections.Counter(); countries = collections.Counter(); topics = collections.defaultdict(collections.Counter)
colstat = collections.defaultdict(set); depstat = collections.defaultdict(set); intl = 0
for wi, w in enumerate(kept):
    m = []
    for a in w['authorships']:
        i = owner.get(sid(a['author']['id']))
        if i and wi in P[i]['works'] and i not in m: m.append(i)
    cc = sorted({c for a in w['authorships'] for c in a.get('countries') or []} - {'SA'})
    cols = sorted({people[i]['c'] for i in m}) or ['res']
    for c in cols: colstat[c].add(wi)
    for i in m: depstat[(people[i]['c'], people[i]['d'])].add(wi)
    real = [c for c in cols if c != 'res']
    for x in range(len(real)):
        for y in range(x + 1, len(real)): pairs[(real[x], real[y])] += 1
    for c in cc: countries[c] += 1
    f = ((w.get('primary_topic') or {}).get('subfield') or {}).get('display_name') or ''
    papers.append(dict(i=sid(w['id']), t=re.sub(r'<[^>]+>', '', w['title']).strip(), y=w['publication_year'], j=w['_j'], q=int(w['_q'][1]), c=w['cited_by_count'], d=doi_of(w),
        a=[a['author']['display_name'] for a in w['authorships'][:6]], n=len(w['authorships']), m=m, o=int(bool((w.get('open_access') or {}).get('is_oa'))), cc=cc, f=f))

def stats(idx):
    ps = [papers[i] for i in idx]; qc = collections.Counter(p['q'] for p in ps); yc = collections.Counter(p['y'] for p in ps)
    yq = collections.defaultdict(lambda: [0, 0, 0, 0])
    for p in ps: yq[p['y']][p['q'] - 1] += 1
    return dict(p=len(ps), ci=sum(p['c'] for p in ps), h=h([p['c'] for p in ps]), q=[qc[i] for i in (1, 2, 3, 4)], intl=sum(1 for p in ps if p['cc']), oa=sum(p['o'] for p in ps),
        yq={str(y): v for y, v in sorted(yq.items())}, cc=collections.Counter(c for p in ps for c in p['cc']).most_common(12), f=collections.Counter(p['f'] for p in ps if p['f']).most_common(8))

order = list(units.COLLEGES) + ['res']
cols = []
for c in order:
    folk = [q for q in people.values() if q['c'] == c]
    if not folk: continue
    ar, en, deps = units.COLLEGES[c] if c in units.COLLEGES else ('المراكز البحثية ومن لم تُذكر كليته', 'Research centres and college not stated', [])
    dl = []
    for d in [(x[0], x[1], x[2]) for x in deps] + [units.GENERAL] + [('none', 'الكلية غير مذكورة في الأبحاث', 'College not stated in publications')]:
        f2 = [q for q in folk if q['d'] == d[0]]
        if f2: dl.append(dict(id=d[0], ar=d[1], en=d[2], color=DEPT_COLORS[c][len(dl) % len(DEPT_COLORS[c])] if d[0] not in ('gen', 'none') else '#6B7280', r=len(f2), pat=len({n for q in f2 for n in q['pat']}), **stats(depstat[(c, d[0])])))
    cols.append(dict(id=c, ar=ar, en=en, **THEME[c], r=len(folk), pat=len({n for q in folk for n in q['pat']}), deps=dl, **stats(colstat[c])))
    sub = [papers[i] for i in sorted(colstat[c])]
    json.dump(dict(papers=sub), open(os.path.join(OUT, f'papers-{c}.json'), 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
top = sorted(papers, key=lambda p: -p['c'])[:20]
out = dict(updated=datetime.date.today().isoformat(), first=2007, last=YEAR, groups=GROUPS, colleges=cols, total=dict(r=len(people), pat=len(patents), granted=sum(p['g'] for p in patents), **stats(range(len(papers)))),
    people=sorted(people.values(), key=lambda q: -q['ci']), patents=sorted(patents, key=lambda p: -p['y']), pairs=[[a, b, n] for (a, b), n in pairs.most_common()], countries=countries.most_common(),
    top=top, drop=dict(drop), all=len(works), merged=merged)
json.dump(out, open(os.path.join(OUT, 'main.json'), 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
json.dump(sorted(retr, key=lambda r: r['doi']), open(os.path.join(DATA, 'retracted_excluded.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=0)
json.dump(dict(unranked=unranked.most_common()), open(os.path.join(DATA, 'unranked_journals.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=0)
print('works', len(works), 'kept', len(kept), dict(drop), 'people', len(people), 'merged', merged, 'patents', len(patents))
for c in cols: print(c['id'], c['r'], c['p'], c['ci'], c['h'], [(d['id'], d['r'], d['p']) for d in c['deps']])
if __name__ == '__main__' and '-v' in sys.argv:
    print('FUZZY', fuzzy)
    print('FIELDS', sorted({f for c in cols for u in [c] + c['deps'] for f, _ in u['f']}))
    for q in out['people'][:40]: print(q['n'], q['c'], q['d'], q['p'], q['ci'], q['h'], '| career', q['tw'], q['th'], q['mix'], q['pat'])
    print(unranked.most_common(40))
    for p in out['patents']: print(p['n'], p['y'], p['inv'], [people[i]['n'] for i in p['m']])
