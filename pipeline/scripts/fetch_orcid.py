"""Peer reviews and profile links from public ORCID records -> data/orcid.json.
Review journals are given by ISSN and named through OpenAlex."""
import json, os, re, time, urllib.request, urllib.error, urllib.parse, collections
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__)); D = os.path.join(HERE, '..', 'data'); OUT = os.path.join(D, 'orcid.json')
ids = [p['or_'] for p in json.load(open(os.path.join(HERE, '..', '..', 'data', 'main.json'), encoding='utf8'))['people'] if p['or_']]
def get(u):
    for t in range(4):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(u, headers={'Accept': 'application/json', 'User-Agent': 'research-dashboard'}), timeout=40))
        except urllib.error.HTTPError as e:
            if e.code in (404, 409): return None
            err = e
        except Exception as e: err = e
        time.sleep(2 + 3 * t)
    print('failed', u, err); return False
def one(o):
    r = get(f'https://pub.orcid.org/v3.0/{o}/record')
    if not r: return o, r
    n = (r.get('person') or {}).get('name') or {}
    x = dict(name=' '.join(v['value'] for v in (n.get('given-names'), n.get('family-name')) if v), g=[], ids={}, urls=[])
    on = [(n.get('credit-name') or {}).get('value') or ''] + [z['content'] for z in ((r['person'].get('other-names') or {}).get('other-name') or [])]
    x['ar'] = [z for z in [x['name']] + on if re.search('[\u0621-\u064a]{2}', z)]
    for e in ((r['person'].get('external-identifiers') or {}).get('external-identifier') or []): x['ids'].setdefault(e['external-id-type'], [e['external-id-value'], (e.get('external-id-url') or {}).get('value') or ''])
    for e in ((r['person'].get('researcher-urls') or {}).get('researcher-url') or []): x['urls'].append(e['url']['value'])
    for g in ((r['activities-summary'].get('peer-reviews') or {}).get('group') or []):
        key = ((g.get('external-ids') or {}).get('external-id') or [{}])[0].get('external-id-value', ''); n = 0; ys = []; org = ''
        for pg in g.get('peer-review-group') or []:
            n += 1; s = pg['peer-review-summary'][0]; org = (s.get('convening-organization') or {}).get('name') or org
            y = ((s.get('completion-date') or {}).get('year') or {}).get('value'); ys += [int(y)] if y else []
        x['g'].append([key, n, min(ys, default=0), max(ys, default=0), org])
    return o, x
with ThreadPoolExecutor(5) as ex: R = dict(ex.map(one, ids))
old = json.load(open(OUT, encoding='utf8')) if os.path.exists(OUT) else {}
R = {o: (old.get(o) if v is False else v) for o, v in R.items()}; R = {o: v for o, v in R.items() if v}
issn = sorted({m.group(0).upper() for v in R.values() for g in v['g'] if (m := re.search(r'\d{4}-\d{3}[\dXx]', g[0]))}); J = {}
for i in range(0, len(issn), 50):
    d = get('https://api.openalex.org/sources?' + urllib.parse.urlencode({'filter': 'issn:' + '|'.join(issn[i:i + 50]), 'per_page': 200, 'select': 'display_name,issn'}))
    for s in (d or {}).get('results', []):
        for k in s.get('issn') or []: J.setdefault(k, s['display_name'])
for v in R.values():
    a = {}
    for k, n, y1, y2, org in v.pop('g'):
        m = re.search(r'\d{4}-\d{3}[\dXx]', k); j = (J.get(m.group(0).upper()) if m else None) or org or k
        q = a.setdefault(j, [0, 0, 0]); q[0] += n; q[1] = min(filter(None, (q[1], y1)), default=0); q[2] = max(q[2], y2)
    if a: v['rev'] = dict(total=sum(q[0] for q in a.values()), journals=[dict(j=j, n=q[0], y1=q[1], y2=q[2]) for j, q in sorted(a.items(), key=lambda t: -t[1][0])])
json.dump(R, open(OUT, 'w', encoding='utf8'), ensure_ascii=False, indent=0, sort_keys=True)
print(len(ids), 'orcids', len(R), 'records', sum('rev' in v for v in R.values()), 'with reviews', len(issn), 'issn', len(J))
print(collections.Counter(k for v in R.values() for k in v['ids']).most_common(8), sum(any('scholar.google' in u for u in v['urls']) for v in R.values()))
