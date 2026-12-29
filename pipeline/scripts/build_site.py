"""Build data/*.json (the files the page reads) from the OpenAlex download. Run fetch_openalex.py first.

Counting rules
 * Works carrying a Najran University affiliation, 2007 to now (OpenAlex publication year).
 * Ranked: articles, reviews, letters, editorials and conference papers in a JOURNAL that has a
   SCImago best quartile in the paper's year (see quartile()). Unranked: the same types, and book
   chapters and books, anywhere else except repositories. Every figure is built twice: ranked only, and all.
 * Left out: retracted works, retraction notices, corrections, preprints, datasets.
 * A researcher is an author who signed at least one kept paper with the university's name.
   College and department come from what the author wrote most often, newest papers weighing more.
"""
import collections, datetime, hashlib, json, os, re, sys, unicodedata
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import units
from theme import THEME, GROUPS, DEPT_COLORS
ROOT = os.path.join(HERE, '..'); DATA = os.path.join(ROOT, 'data'); OUT = os.path.join(ROOT, '..', 'data')
RAW = os.environ.get('NU_RAW', os.path.join(ROOT, 'raw'))
os.makedirs(OUT, exist_ok=True)
NU = 'https://openalex.org/I47164929'; YEAR = datetime.date.today().year
load = lambda p, d=None: json.load(open(p, encoding='utf8')) if os.path.exists(p) else d
Q = load(os.path.join(DATA, 'quartiles.json')); 
INCLUDE = {'article', 'review', 'letter', 'editorial', 'conference-paper'}
NOTICE = re.compile(r'^\W*(correction|corrigendum|corrigenda|erratum|errata|retraction|retracted|withdrawn|withdrawal|expression of concern|author response|author correction|publisher correction|publisher.s note|reply to|response to reviewers)\b', re.I)
sid = lambda u: (u or '').rsplit('/', 1)[-1]
doi_of = lambda w: (w.get('doi') or '').replace('https://doi.org/', '')

QF = Q.pop('_first')
def quartile(src, year):
    """Best quartile in the paper's year. SCImago's newest file also covers the year after it.
    Before a journal's first covered year, its first quartile is used; in a gap, the previous one;
    after a journal left Scopus, none."""
    for k in [k.replace('-', '').upper() for k in [src.get('issn_l')] + (src.get('issn') or []) if k]:
        s = Q.get(k)
        if not s: continue
        ys = [QF + i for i, x in enumerate(s) if x != '-']; newest = QF + len(s) - 1
        if year > ys[-1]: return 'Q' + s[ys[-1] - QF] if ys[-1] == newest else ''
        return 'Q' + s[max([y for y in ys if y <= year], default=ys[0]) - QF]
    return ''

def is_ours(a):
    raw = [x['raw_affiliation_string'] for x in a.get('affiliations') or [] if NU in x['institution_ids']]
    return any(units.names_us(s) for s in a.get('raw_affiliation_strings') or []) or (any(i['id'] == NU for i in a['institutions']) and (not raw or any(units.ours(s) for s in raw)))

TITLE = re.compile(r'^(?:ا\.? ?م\.? ?د|ا ?\.? ?د|د|ا|م|الدكتوره?|دكتوره?|الاستاذه?|الباحثه?|الشيخ|م\.د)\s*[./:\-]+\s*|^(?:الدكتوره?|دكتوره?|الاستاذه?) ')
def ar_clean(n):
    """Arabic name as printed, without titles, stretched letters or vowel marks."""
    if not re.search('[ء-ي]{2}', n or ''): return ''
    if ',' in n or '،' in n:
        x = [y.strip() for y in re.split('[,،]', n)]
        if len(x) == 2 and x[0] and len(x[0].split()) <= 2 and x[1]: n = x[1] if x[0] in x[1] else x[1] + ' ' + x[0]
        else: return ''
    n = unicodedata.normalize('NFKC', n).replace('ـ', '').translate(str.maketrans('کیہھگ', 'كيهها'))
    n = re.sub('[\u064b-\u065f\u0670\u200b-\u200f]', '', n); n = re.sub(r'\s+', ' ', n).strip(' .*0123456789-')
    for _ in range(3):
        f = units.fold(n); m = TITLE.match(f)
        if m: n = n[len(m.group(0)):].strip() if len(f) == len(n) else n
    n = re.sub(r'ى(?=\w)', 'ي', n)
    return n if len(n.split()) >= 2 and not re.search(r'[A-Za-z()/|]', n) else ''
ar_key = lambda n: ' '.join(x for x in units.fold(n).replace('عبد ال', 'عبدال').split() if x != 'بن')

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
# once excluded as retracted, always excluded, even if a source is unavailable on a later run
RW |= {r['doi'].lower() for r in load(os.path.join(DATA, 'retracted_excluded.json'), []) if r['doi']}
notices = [key(w['title']) for w in works if re.match(r'\W*(retraction|withdrawal)', w.get('title') or '', re.I)]
def retracted(w):
    t = w.get('title') or ''
    if w.get('is_retracted') or doi_of(w).lower() in RW or re.match(r'\W*(retracted|withdrawn)\b', t, re.I): return True
    k = key(t); return len(k) > 30 and any(k in n and n != k for n in notices)
retr = []
for w in sorted(works, key=lambda w: -w['cited_by_count']):
    t = w.get('title') or ''
    if retracted(w): drop['retracted'] += 1; retr.append(dict(title=t, doi=doi_of(w), year=w['publication_year'])); continue
    if w.get('is_paratext') or w.get('type') not in INCLUDE | {'book', 'book-chapter'} or NOTICE.match(t) or not t: drop['type'] += 1; continue
    src = (w.get('primary_location') or {}).get('source') or {}; journal = src.get('type') == 'journal'
    q = quartile(src, w['publication_year']) if journal and w['type'] in INCLUDE else ''
    if not q:
        if src.get('type') == 'repository' or (not src and w['type'] not in ('book', 'book-chapter')): drop['repository'] += 1; continue
        drop['unranked'] += 1
        if journal: unranked[src.get('display_name')] += 1
    k = (key(t) or t, sid(src.get('id')))
    if k in seen: drop['duplicate'] += 1; drop['unranked'] -= not q; continue
    if not any(is_ours(a) for a in w['authorships']): drop['misattributed'] += 1; drop['unranked'] -= not q; continue
    seen[k] = 1; w['_q'] = q or 'Q0'; w['_j'] = src.get('display_name') or ''; kept.append(w)

# safety: never replace the published data with a clearly smaller set
before = ((load(os.path.join(OUT, 'main.json'), {}).get('total') or {}).get('al') or {}).get('p', 0)
if len(kept) < before * .97: raise SystemExit(f'only {len(kept)} works against {before} published; nothing was changed')

# ---------- people ----------
prof = {sid(a['id']): a for a in load(os.path.join(RAW, 'authors.json'))}
P = {}
for wi, w in enumerate(kept):
    for a in w['authorships']:
        if not is_ours(a): continue
        raw = a.get('raw_author_name') or a['author'].get('display_name') or ''; arn = ar_clean(raw); aid = sid(a['author']['id'])
        if not aid:  # OpenAlex gave no profile: the printed name identifies the person
            if arn: aid = 'N-' + hashlib.md5(ar_key(arn).encode()).hexdigest()[:10]
            elif re.search('[A-Za-z]', raw) and len(key(raw).split()) >= 2: aid = 'N-' + hashlib.md5(key(raw).encode()).hexdigest()[:10]
            else: continue
        a['_id'] = aid
        p = P.setdefault(aid, dict(ids=[aid], names=collections.Counter(), arn=collections.Counter(), works=set(), unit=collections.Counter(), cen=collections.Counter(), orcid=(prof.get(aid) or {}).get('orcid') or a['author'].get('orcid')))
        p['names'][(prof.get(aid) or {}).get('display_name') or a['author'].get('display_name') or arn or raw] += 1; p['arn'][arn] += bool(arn); p['works'].add(wi)
        zs = set(); wt = 1.18 ** (w['publication_year'] - 2007)
        for x in a.get('affiliations') or []:
            if (NU in x['institution_ids'] and units.ours(x['raw_affiliation_string'])) or units.names_us(x['raw_affiliation_string']):
                for z in units.centres(x['raw_affiliation_string']): zs.add(z)
                c, d = units.classify(x['raw_affiliation_string'])
                if c: p['unit'][(c, d)] += wt
        for z in zs: p['cen'][z] += 1; w.setdefault('_z', {}).setdefault(z, set()).add(aid)

def unit(p):
    if not p['unit']: return None, None
    c = collections.Counter()
    for (cc, d), v in p['unit'].items(): c[cc] += v
    col = c.most_common(1)[0][0]
    ds = collections.Counter({d: v for (cc, d), v in p['unit'].items() if cc == col and d})
    return col, (ds.most_common(1)[0][0] if ds else 'gen')

def merge(a, b):
    A, B = P[a], P.pop(b)
    A['ids'] += B['ids']; A['names'] += B['names']; A['arn'] += B['arn']; A['works'] |= B['works']; A['unit'] += B['unit']; A['cen'] += B['cen']; A['orcid'] = A['orcid'] or B['orcid']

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
def arkey(p):  # same full Arabic name (three words or more) in the same college
    n = p['arn'].most_common(1); k = ar_key(n[0][0]) if n and n[0][1] else ''; c = (p.get('forced') or unit(p))[0]
    return (k, c) if len(k.split()) >= 3 else None
merged = group(lambda p: p['orcid']) + group(namekey) + group(arkey)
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
people = {}; ORC = load(os.path.join(DATA, 'orcid.json'), {}); wrong = []
for aid, p in P.items():
    c, d = p.get('forced') or unit(p); ws = [kept[i] for i in p['works']]; rk = [w for w in ws if w['_q'] != 'Q0']
    cs = [w['cited_by_count'] for w in rk]; ca = [w['cited_by_count'] for w in ws]; qc = collections.Counter(w['_q'] for w in ws); ys = [w['publication_year'] for w in ws]
    pr = prof.get(aid) or {}; st = pr.get('summary_stats') or {}
    # a very wide profile usually mixes several people with the same name
    insts = [x for x in pr.get('affiliations') or [] if x['institution'].get('type') in ('education', 'healthcare')]
    nyear = max((max(x['years']) for x in pr.get('affiliations') or [] if x['institution']['id'] == NU and x['years']), default=max(ys))
    oid = sid(p['orcid']) if p['orcid'] else ''; o = ORC.get(oid) or {}; disp = p['names'].most_common(1)[0][0]
    if o.get('name') and re.search('[a-z]', o['name'], re.I) and re.search('[a-z]', disp, re.I) and difflib.SequenceMatcher(None, ''.join(sorted(flat(o['name']))), ''.join(sorted(flat(disp)))).ratio() < .5 and not set(flat(o['name'])) & set(flat(disp)):
        wrong.append((disp, o['name'], oid)); oid, o = '', {}
    arn = p.get('ar') or ''; src_ar = 'roster' if arn else ''
    if not arn:
        c1 = collections.Counter({n: v for n, v in p['arn'].items() if n and v})
        if c1: arn = max(c1, key=lambda n: (len(n.split()), c1[n])); src_ar = 'paper'
        else: arn = max([ar_clean(z) for z in o.get('ar', [])], key=len, default=''); src_ar = 'orcid' if arn else ''
    if not re.search('[A-Za-z]', disp): disp = next((n for n, _ in p['names'].most_common() if re.search('[A-Za-z]{2}', n)), '') or (o.get('name', '') if re.search('[A-Za-z]', o.get('name', '')) else '') or arn or disp
    ln = {k: v for k, v in dict(sc=(o.get('ids', {}).get('Scopus Author ID') or [''])[0], ws=(o.get('ids', {}).get('ResearcherID') or [''])[0], gsu=next((u for u in o.get('urls', []) if re.match(r'https?://scholar\.google\.[a-z.]+/citations\?', u)), '')).items() if v}
    people[aid] = dict(z=[z for z, _ in p['cen'].most_common()], ln=ln, A=[len(ws), sum(ca), h(ca)], rev=o.get('rev'), id=aid, n=cap(disp), ar=arn, rank=p.get('rank', ''), c=c or 'res', d=d or 'none',
        p=len(rk), ci=sum(cs), h=h(cs), q=[qc['Q%d' % i] for i in (1, 2, 3, 4)], y1=min(ys), y2=max(max(ys), min(nyear, YEAR)),
        or_=oid, gs=p.get('gs', ''), tw=pr.get('works_count') or 0, tc=pr.get('cited_by_count') or 0, th=st.get('h_index') or 0,
        mix=len({x['institution']['id'] for x in insts}) >= 30, ids=p['ids'][1:], pat=[])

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
byar = {P[i]['ar']: i for i in people if P[i].get('ar')}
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

photos = load(os.path.join(DATA, 'photos.json'), {})
for q in people.values():
    # a profile may be merged into another one later, so every id it has had is tried
    f = next((photos[i]['file'] for i in [q['id'], *q['ids']] if i in photos), None)
    if f: q['ph'] = f

# ---------- papers ----------
owner = {i: a for a, q in people.items() for i in [a] + q['ids']}
censtat, cenfolk, nowhere = collections.defaultdict(set), collections.defaultdict(set), 0
papers_ranked = lambda w: w['_q'] != 'Q0'
papers = []; pairs = collections.Counter(); countries = collections.Counter(); topics = collections.defaultdict(collections.Counter)
colstat = collections.defaultdict(set); depstat = collections.defaultdict(set); intl = 0
for wi, w in enumerate(kept):
    m = []
    for a in w['authorships']:
        i = owner.get(a.get('_id'))
        if i and wi in P[i]['works'] and i not in m: m.append(i)
    cc = sorted({c for a in w['authorships'] for c in a.get('countries') or []} - {'SA'})
    cols = sorted({people[i]['c'] for i in m}) or ['res']
    for c in cols: colstat[c].add(wi)
    for i in m: depstat[(people[i]['c'], people[i]['d'])].add(wi)
    real = [c for c in cols if c != 'res']
    for x in range(len(real) if papers_ranked(w) else 0):
        for y in range(x + 1, len(real)): pairs[(real[x], real[y])] += 1
    f = ((w.get('primary_topic') or {}).get('subfield') or {}).get('display_name') or ''
    papers.append(dict(i=sid(w['id']), t=re.sub(r'<[^>]+>', '', w['title']).strip(), y=w['publication_year'], j=w['_j'], q=int(w['_q'][1]), c=w['cited_by_count'], d=doi_of(w),
        a=[a['author'].get('display_name') or a.get('raw_author_name') or '' for a in w['authorships'][:6]], n=len(w['authorships']), m=m, o=int(bool((w.get('open_access') or {}).get('is_oa'))), cc=cc, f=f))
    for z, who_ in (w.get('_z') or {}).items(): censtat[z].add(wi); cenfolk[z] |= {owner[i] for i in who_ if i in owner}
    if not real and not w.get('_z'): nowhere += 1

def one(ps):
    qc = collections.Counter(p['q'] for p in ps); yq = collections.defaultdict(lambda: [0] * 5)
    for p in ps: yq[p['y']][(p['q'] or 5) - 1] += 1
    tp = max(ps, key=lambda p: p['c'], default=None)
    return dict(tp=tp and {k: tp[k] for k in ('t', 'd', 'c', 'y', 'q', 'j')}, p=len(ps), ci=sum(p['c'] for p in ps), h=h([p['c'] for p in ps]), q=[qc[i] for i in (1, 2, 3, 4, 0)], intl=sum(1 for p in ps if p['cc']),
        yq={str(y): v for y, v in sorted(yq.items())}, cc=collections.Counter(c for p in ps for c in p['cc']).most_common(10), f=collections.Counter(p['f'] for p in ps if p['f']).most_common(6))
def stats(idx, folk):
    ps = [papers[i] for i in idx]
    return dict(rk=dict(one([p for p in ps if p['q']]), r=sum(1 for q in folk if q['p'])), al=dict(one(ps), r=len(folk)))

order = list(units.COLLEGES) + ['res']
cols = []
for c in order:
    folk = [q for q in people.values() if q['c'] == c]
    if not folk: continue
    ar, en, deps = units.COLLEGES[c] if c in units.COLLEGES else ('جامعة نجران', 'Najran University', [])
    dl = []
    for d in [(x[0], x[1], x[2]) for x in deps] + [units.GENERAL] + [('none', 'الكلية غير مذكورة في الأبحاث', 'College not stated in publications')]:
        f2 = [q for q in folk if q['d'] == d[0]]
        if f2: dl.append(dict(id=d[0], ar=d[1], en=d[2], color=DEPT_COLORS[c][len(dl) % len(DEPT_COLORS[c])] if d[0] not in ('gen', 'none') else '#6B7280', pat=len({n for q in f2 for n in q['pat']}), **stats(depstat[(c, d[0])], f2)))
    cols.append(dict(id=c, ar=ar, en=en, **THEME[c], pat=len({n for q in folk for n in q['pat']}), deps=dl, **stats(colstat[c], folk)))
    sub = [papers[i] for i in sorted(colstat[c])]
    json.dump(dict(papers=sub), open(os.path.join(OUT, f'papers-{c}.json'), 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
cens = []
for z, (kind, ar, en, _, color, deep) in ((k, units.CENTRES[k]) for k in units.OFFICIAL):
    if not censtat[z]: continue
    sub = [papers[i] for i in sorted(censtat[z])]; mine = collections.defaultdict(list)
    for p in sub:  # what each member published under this centre
        for i in p['m']:
            if i in cenfolk[z] and z in people[i]['z']: mine[i].append(p)
    f3 = lambda ps: [len(ps), sum(p['c'] for p in ps), h([p['c'] for p in ps])]
    folk = [people[i] for i in mine]
    st = stats(censtat[z], folk); st['rk']['r'] = sum(1 for v in mine.values() if any(p['q'] for p in v))
    cens.append(dict(was=units.FORMER.get(z), id=z, kind=kind, ar=ar, en=en, color=color, deep=deep, pat=0, m={i: f3([p for p in v if p['q']]) + f3(v) + [sum(p['q'] == 1 for p in v)] for i, v in mine.items()},
        cols=collections.Counter(q['c'] for q in folk if q['c'] != 'res').most_common(), **st))
    json.dump(dict(papers=sub), open(os.path.join(OUT, f'papers-z-{z}.json'), 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
top = sorted((p for p in papers if p['q']), key=lambda p: -p['c'])[:20]
REFRESHED = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'refreshed.txt')).read().strip()
out = dict(build=int(datetime.datetime.now().timestamp()), updated=REFRESHED, refreshed=REFRESHED, first=2007, last=YEAR, groups=GROUPS, centres=cens, nowhere=nowhere, nocollege=sum(q['c'] == 'res' and not q['z'] for q in people.values()), colleges=cols, total=dict(pat=len(patents), granted=sum(p['g'] for p in patents), **stats(range(len(papers)), list(people.values()))),
    people=sorted(people.values(), key=lambda q: -q['ci']), patents=sorted(patents, key=lambda p: -p['y']), pairs=[[a, b, n] for (a, b), n in pairs.most_common()],     top=top, drop=dict(drop), all=len(works), merged=merged)
json.dump(out, open(os.path.join(OUT, 'main.json'), 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
json.dump(sorted(retr, key=lambda r: r['doi']), open(os.path.join(DATA, 'retracted_excluded.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=0)
json.dump(dict(unranked=unranked.most_common()), open(os.path.join(DATA, 'unranked_journals.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=0)
print('works', len(works), 'kept', len(kept), dict(drop), 'people', len(people), 'merged', merged, 'patents', len(patents))
for c in cols: print(c['id'], [(c[m]['p'], c[m]['ci'], c[m]['h'], c[m]['r']) for m in ('rk', 'al')], [(d['id'], d['rk']['p'], d['al']['p'], d['al']['r']) for d in c['deps']])
print('CENTRES', [(z['id'], z['rk']['p'], z['al']['p'], z['al']['r'], z['cols'][:4]) for z in cens], 'nowhere', nowhere)
if __name__ == '__main__' and '-v' in sys.argv:
    print('FUZZY', fuzzy); print('WRONG ORCID', wrong)
    print('ARABIC', sum(1 for q in people.values() if q['ar']), [(q['n'], q['ar'], q['c'], q['d']) for q in people.values() if q['ar']][40:100])
    print('FIELDS', sorted({f for c in cols for u in [c] + c['deps'] for f, _ in u['al']['f'] + u['rk']['f']}))
    for q in out['people'][:40]: print(q['n'], q['c'], q['d'], q['p'], q['ci'], q['h'], '| career', q['tw'], q['th'], q['mix'], q['pat'])
    print(unranked.most_common(40))
    for p in out['patents']: print(p['n'], p['y'], p['inv'], [people[i]['n'] for i in p['m']])
