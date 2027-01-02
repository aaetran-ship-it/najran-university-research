"""Compact copy of the site's papers for city/ (one record per paper). Run after build_site.py."""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..')
load = lambda n: json.load(open(os.path.join(ROOT, 'data', n), encoding='utf8'))
main = load('main.json')
towers = [dict(id=c['id'], ar=c['ar'], color=c['color'], n=c['al']['p']) for c in main['colleges']]
people = {p['id']: p for p in main['people']}
papers, pidx, jidx, fidx = {}, {}, {}, {}
ix = lambda d, k: d.setdefault(k, len(d))
for t, tower in enumerate(towers):
    for p in load(f"papers-{tower['id']}.json")['papers']:
        row = papers.get(p['i'])
        if row: row[12].append(t); continue
        papers[p['i']] = [p['i'], p['t'], p['y'], ix(jidx, p['j']), p['q'], p['c'], p['d'], p['a'], p['n'],
                          [ix(pidx, m) for m in p['m'] if m in people], p['cc'], ix(fidx, p['f'] or ''), [t]]
assert len(papers) == main['total']['al']['p'], (len(papers), main['total']['al']['p'])
out = dict(updated=main['updated'], towers=towers, journals=list(jidx), fields=list(fidx),
           people=[[i, people[i]['n'], people[i]['ar']] for i in pidx],
           papers=sorted(papers.values(), key=lambda r: (r[2], -r[5])))
path = os.path.join(ROOT, 'city', 'papers.json')
json.dump(out, open(path, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print('city', len(papers), 'papers', os.path.getsize(path) // 1024, 'KB')
