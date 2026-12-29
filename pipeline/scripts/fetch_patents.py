"""Patents whose assignee is Najran University (Google Patents), with every inventor.
Keeps patents already in data/patents.json that a run does not return."""
import json, os, re, html, time, urllib.request, urllib.parse
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', 'data', 'patents.json')
UA = {'User-Agent': 'Mozilla/5.0 (research-dashboard)'}
def get(u):
    return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=40).read().decode('utf8', 'replace')
nums = {}
for q in ('assignee="Najran University"', 'assignee="University of Najran"', 'assignee="جامعة نجران"'):
    try: d = json.loads(get('https://patents.google.com/xhr/query?url=' + urllib.parse.quote(q.replace(' ', '+') + '&num=100')))
    except Exception as e: print('search unavailable', e); continue
    n = 0
    for c in d['results'].get('cluster', []):
        for r in c.get('result', []): nums[r['patent']['publication_number']] = r['patent']; n += 1
    print(q, d['results']['total_num_results'], n); time.sleep(2)
old = {p['number']: p for p in json.load(open(OUT))} if os.path.exists(OUT) else {}
for extra in json.load(open(os.path.join(HERE, '..', 'data', 'patents_seed.json'))): nums.setdefault(extra, {})
meta = lambda h, n: [html.unescape(x).strip() for x in re.findall(r'<meta name="%s" content="([^"]*)"' % n, h)]
bad, GAP = 0, 8
for n in nums:
    if n in old: continue
    try: h = get(f'https://patents.google.com/patent/{n}/en')
    except Exception as e:  # the service is busy: slow down, and stop after five refusals in a row
        print(n, e); bad += 1
        if bad >= 5: break
        time.sleep(GAP * 2); continue
    bad = 0
    con = re.findall(r'<meta name="DC.contributor" content="([^"]*)" scheme="([^"]*)"', h)
    dates = dict((s, d) for d, s in re.findall(r'<meta name="DC.date" content="([^"]*)"(?: scheme="([^"]*)")?', h))
    old[n] = dict(number=n, title=(meta(h, 'DC.title') or [''])[0], inventors=[html.unescape(a) for a, s in con if s == 'inventor'],
                  assignees=[html.unescape(a) for a, s in con if s == 'assignee'], dates=dates)
    print(n, old[n]['inventors'], old[n]['assignees'], dates); time.sleep(GAP)
json.dump(sorted(old.values(), key=lambda p: p['number']), open(OUT, 'w'), ensure_ascii=False, indent=1)
print(len(old))
