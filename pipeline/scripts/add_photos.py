"""Add researchers' photos.  Needs Pillow.

  python3 pipeline/scripts/add_photos.py FOLDER          files named after the researcher (Arabic, English or profile id)
  python3 pipeline/scripts/add_photos.py names.json      {"path/to/file": "researcher's name or id", ...}
  add --dry to see the matches without writing anything

A photo is added only when its name fits exactly one profile; everything else is listed for a person to decide.
"""
import json, os, re, sys, unicodedata
from PIL import Image, ImageOps

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
MAIN, REG = os.path.join(ROOT, 'data', 'main.json'), os.path.join(ROOT, 'pipeline', 'data', 'photos.json')
TITLES = {'dr', 'prof', 'professor', 'mr', 'mrs', 'ms', 'د', 'ا', 'ا.د', 'دكتور', 'الدكتور', 'دكتوره', 'الدكتوره', 'بروفيسور'}

def words(s):
    s = unicodedata.normalize('NFKD', s.lower())
    s = ''.join(c for c in s if not unicodedata.combining(c)).replace('ـ', '')
    s = s.translate(str.maketrans('أإآٱىة', 'اااايه'))
    s = re.sub(r"[\u2010-\u2015'’`-]", '', s)
    return [w for w in re.findall(r'[^\W\d_]+', s) if w not in TITLES]

def find(name, people):
    pid = name.strip().upper()
    hit = [p for p in people if p['id'].upper() == pid]
    if hit: return hit
    w = words(name)
    if not w: return []
    names = [(p, words(x)) for p in people for x in (p['n'], p.get('ar') or '') if x]
    exact = {p['id']: p for p, x in names if x == w or ''.join(x) == ''.join(w)}
    if exact: return list(exact.values())
    # otherwise first and last names agree and one name holds every word of the other
    near = {p['id']: p for p, x in names if len(w) > 1 and len(x) > 1 and x[0] == w[0] and x[-1] == w[-1] and (set(w) <= set(x) or set(x) <= set(w))}
    return list(near.values())

def main():
    dry = '--dry' in sys.argv; src = [a for a in sys.argv[1:] if a != '--dry'][0]
    if os.path.isdir(src): jobs = [(os.path.join(src, f), os.path.splitext(f)[0]) for f in sorted(os.listdir(src)) if not f.startswith('.')]
    else: jobs = list(json.load(open(src, encoding='utf-8')).items())
    data = json.load(open(MAIN, encoding='utf-8')); reg = json.load(open(REG, encoding='utf-8')) if os.path.exists(REG) else {}
    done = 0
    for path, name in jobs:
        hit = find(name, data['people'])
        if len(hit) != 1:
            print('ASK ', name, '->', [(p['id'], p['n'], p.get('ar'), p['c']) for p in hit] or 'no profile'); continue
        p = hit[0]
        try: im = ImageOps.exif_transpose(Image.open(path)).convert('RGB')
        except Exception as e: print('BAD ', name, e); continue
        if min(im.size) < 128: print('SMALL', name, im.size)
        print('OK  ', name, '->', p['id'], p['n'], p.get('ar') or '')
        if dry: continue
        # square crop that keeps the top of a portrait, where the face is; no metadata is kept
        im = ImageOps.fit(im, (320, 320), Image.LANCZOS, centering=(.5, .2))
        rel = f"assets/people/{p['id']}.jpg"; os.makedirs(os.path.join(ROOT, 'assets', 'people'), exist_ok=True)
        im.save(os.path.join(ROOT, rel), quality=86, optimize=True)
        p['ph'] = rel; reg[p['id']] = {'file': rel, 'name': p['n']}; done += 1
    if done:
        json.dump(data, open(MAIN, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
        json.dump(reg, open(REG, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(done, 'added')

if __name__ == '__main__': main()
