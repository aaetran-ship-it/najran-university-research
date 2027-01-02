'use strict';
{
const $ = s => document.querySelector(s), X = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const N = n => Number(n).toLocaleString('en-US'), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const HOME = '../', LAMP = '#ffcf66';
const QUARTERS = [['sci', 'eng', 'cs'], ['med', 'ams', 'pharm', 'dent', 'nurs'], ['edu', 'lang', 'app', 'sha', 'adm'], ['shr', 'res']];
const SHORT = {sci: 'العلوم والآداب', eng: 'الهندسة', cs: 'علوم الحاسب', med: 'الطب', ams: 'العلوم الطبية التطبيقية', pharm: 'الصيدلة', dent: 'طب الأسنان', nurs: 'التمريض', edu: 'التربية', lang: 'اللغات والترجمة', app: 'الكلية التطبيقية', sha: 'الشريعة وأصول الدين', adm: 'إدارة الأعمال', shr: 'العلوم والآداب بشرورة', res: 'الكلية غير مذكورة'};
const TRY = ['السرطان', 'الطاقة الشمسية', 'الذكاء الاصطناعي', 'تنقية المياه', 'السكري', 'النخيل', 'اللغة العربية', 'نجران'];
const fold = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').replace(/[\u064b-\u065fـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[^a-z0-9\u0620-\u064a]+/g, ' ').trim();
const bare = w => w.replace(/^(وال|بال|ال)(?=..)/, '');
const plural = (n, one, two, few, many, acc) => n === 1 ? one : n === 2 ? two : N(n) + ' ' + (n % 100 > 2 && n % 100 < 11 ? few : n % 100 > 10 ? acc : many);
const windows = n => plural(n, 'نافذة واحدة', 'نافذتان', 'نوافذ', 'نافذة', 'نافذة'), papers = n => plural(n, 'بحث واحد', 'بحثان', 'أبحاث', 'بحث', 'بحثًا'), cites = n => n ? plural(n, 'اقتباس واحد', 'اقتباسان', 'اقتباسات', 'اقتباس', 'اقتباسًا') : 'بلا اقتباسات';
const region = new Intl.DisplayNames(['ar'], {type: 'region'}), land = c => { try { return region.of(c); } catch (e) { return c; } };
const Q = q => q ? 'Q' + q : 'غير مصنفة', isAr = s => /[\u0600-\u06ff]/.test(s);

let P = [], T = [], TI = {}, J, F, FA, WHO, CC, updated, Y0 = 2008, Y1 = 2026;
const S = {q: '', r: -1, j: '', cc: '', y: 0, t: '', sort: 'c'};
let lit = null, list = [], shown = 24, night = 0, cut = 9999, hover = null, picked = null, L = null, words = [];

/* ---------- search ---------- */
const TERMS = window.TERMS.map(t => ({...t, k: t.keys.map(fold)})), byKey = new Map();
TERMS.forEach(t => t.k.forEach(k => { byKey.set(k, t); if (!byKey.has(k.split(' ').map(bare).join(' '))) byKey.set(k.split(' ').map(bare).join(' '), t); }));
const needle = e => ' ' + e.replace('.', '') + (e.endsWith('.') || e.length < 4 ? ' ' : '');
const lookup = p => byKey.get(p) || byKey.get(p.split(' ').map(bare).join(' '));
const FILL = new Set('في عن من على الي ابحاث بحث بحوث دراسات دراسه حول و of in on the and for'.split(' '));
/* longest known phrase first; a word we do not know is looked for as written */
function parse(q) {
  const all = fold(q).split(' ').filter(Boolean), some = all.filter(w => !FILL.has(w)), w = some.length ? some : all, out = [];
  for (let i = 0; i < w.length;) {
    let n = Math.min(4, w.length - i), t;
    for (; n; n--) if (t = lookup(w.slice(i, i + n).join(' '))) break;
    if (t) { out.push({alt: [...t.en.map(needle), ...t.k.map(k => ' ' + k)], en: t.en}); i += n; }
    else { const a = w[i++]; out.push({alt: isAr(a) ? [...new Set([' ' + a, ' ' + bare(a), ' ال' + bare(a)])] : [' ' + a]}); }
  }
  return out;
}
const rest = (p, skip) => (skip === 'r' || S.r < 0 || p.m.includes(S.r)) && (skip === 'j' || !S.j || (S.j === 'r' ? p.q > 0 : p.q === +S.j)) && (skip === 'cc' || !S.cc || p.cc.includes(S.cc)) && (skip === 'y' || !S.y || p.y === S.y) && (skip === 't' || !S.t || p.tw.includes(TI[S.t]));
const active = () => !!(S.q.trim() || S.r >= 0 || S.j || S.cc || S.y);

function run(keep) {
  words = S.r >= 0 ? [] : parse(S.q);
  const says = P.filter(p => words.every(w => w.alt.some(a => p.hay.includes(a))));
  const on = active(); lit = on ? new Set(says.filter(p => rest(p, 't')).map(p => p.k)) : null;
  list = says.filter(p => rest(p));
  if (!on && !S.t) list = T.map(t => P.filter(p => p.tw.includes(t.i)).reduce((a, b) => b.c > a.c ? b : a)).filter((p, i, a) => a.indexOf(p) === i);
  list.sort(S.sort === 'c' ? (a, b) => b.c - a.c || b.y - a.y : (a, b) => b.y - a.y || b.c - a.c);
  if (!keep) shown = 24;
  years(says.filter(p => rest(p, 'y'))); labels(); wall(on); dusk(on ? 1 : 0); save();
}

/* ---------- the city: geometry ---------- */
const cv = $('#towers'), cx = cv.getContext('2d'), sky = $('#sky'), sx = sky.getContext('2d');
const BASE = 20, CROWN = 15, BAND = 2;
const shape = (t, cols, s) => { let h = 0; for (const y of t.ys) h += Math.ceil(y.n / cols) * s * 1.2 + BAND; return h; };
function fit(ts, W, H, s, gap, slot) { /* narrowest tower that stays under its height */
  const big = Math.max(...ts.map(t => t.n)); let x = 0;
  const r = ts.map(t => { const top = H * Math.max(.3, (t.n / big) ** .38); let c = Math.max(5, Math.floor(30 / s)); while (shape(t, c, s) > top && c < 400) c++; const w = c * s + 10, sl = Math.max(w, slot), o = {t, c, s, w, x: x + (sl - w) / 2, sl, sx: x}; x += sl + gap; return o; });
  return {r, w: x - gap};
}
function measure() {
  const W = $('#stage').clientWidth, phone = innerWidth <= 760, dpr = Math.min(devicePixelRatio || 1, 2);
  let rows, s, y = 0; const tw = [];
  if (S.t) {
    const t = T[TI[S.t]], room = phone ? W - 44 : W - 620, H = phone ? 430 : 430; s = 15; let c;
    for (; s > 2; s -= .25) { c = Math.floor((room - 10) / s); const want = Math.ceil(Math.sqrt(t.n * 1.5)); c = Math.max(5, Math.min(c, want)); if (shape(t, c, s) <= H || c < want && phone && s < 7) break; while (shape(t, c, s) > H && (c + 1) * s + 10 <= room) c++; if (shape(t, c, s) <= H) break; }
    const h = shape(t, c, s), w = c * s + 10; tw.push({t, c, s, w, x: phone ? (W - 44 - w) / 2 : (W - w) / 2, y: h + CROWN + 8, lab: 0}); y = h + CROWN + 8 + BASE;
  } else {
    const flat = QUARTERS.flat().map(i => T[TI[i]]);
    const plan = phone ? QUARTERS.map((q, i) => ({ts: q.map(k => T[TI[k]]), H: [300, 190, 150, 90][i]})) : [{ts: flat, H: Math.max(250, Math.min(400, innerHeight - 480))}];
    const slot = phone ? 62 : Math.min(74, W / 17), gap = phone ? 6 : Math.max(5, W * .007);
    for (s = 8; s > 1.6; s -= .1) if (plan.every(p => fit(p.ts, W, p.H, s, gap, slot).w <= W)) break;
    plan.forEach(p => { const f = fit(p.ts, W, p.H, s, gap, slot), extra = (W - f.w) / (p.ts.length + 1); const tall = Math.max(...f.r.map(o => shape(o.t, o.c, s)));
      y += tall + CROWN + 6; f.r.forEach((o, i) => tw.push({...o, x: W - (o.x + o.w) - extra * (i + 1), sx: W - (o.sx + o.sl) - extra * (i + 1) - Math.min(extra, 30) / 2, sl: o.sl + Math.min(extra, 30), y})); y += BASE + (phone ? 84 : 0); });
  }
  const H = Math.ceil(y + (S.t ? 6 : phone ? 0 : 84));
  cv.style.height = H + 'px'; cv.width = W * dpr; cv.height = H * dpr;
  /* where every window is: one Float32 triple per paper per tower */
  for (const o of tw) { let b = o.y, k = 0; o.cells = []; o.fl = [];
    for (const yr of o.t.ys) { const rows = Math.ceil(yr.n / o.c), h = rows * o.s * 1.2; for (let i = 0; i < yr.n; i++) { const r = Math.floor(i / o.c), c = i % o.c; o.cells.push(o.x + 5 + (o.c - 1 - c) * o.s, b - (r + 1) * o.s * 1.2); } b -= h + BAND; o.fl.push([yr.y, b + BAND, h, yr.n]); }
    o.top = b; }
  L = {tw, W, H, dpr, phone}; backdrop(); labels(); paint();
}

/* ---------- drawing ---------- */
const mix = (a, b, t) => { const h = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)), p = h(a), q = h(b); return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * t))})`; };
const glow = (() => { const g = document.createElement('canvas'); g.width = g.height = 64; const c = g.getContext('2d'), r = c.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#ffd77acc'); r.addColorStop(.3, '#ffb94a55'); r.addColorStop(1, '#ffb94a00'); c.fillStyle = r; c.fillRect(0, 0, 64, 64); return g; })();
function paint() {
  if (!L) return; const n = night, {tw, W, H, dpr} = L; cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
  for (const o of tw) {
    const done = o.fl.filter(f => f[0] <= cut), top = done.length ? done[done.length - 1][1] : o.y, x = o.x, w = o.w;
    const mud = ['#c98f56', '#bf844c', '#d09a62'][o.t.i % 3], a = mix(mud, '#2b3766', n), shade = mix('#a26a38', '#1f294f', n), gyp = mix('#fff6e6', '#8c9ac4', n);
    /* walls lean in slightly and the left side is in shade */
    const body = new Path2D(); body.moveTo(x - 3, o.y + BASE); body.lineTo(x, top - 3); body.lineTo(x + w, top - 3); body.lineTo(x + w + 3, o.y + BASE); body.closePath();
    cx.fillStyle = a; cx.fill(body); cx.save(); cx.clip(body); cx.fillStyle = shade; cx.fillRect(x - 3, top - 3, 5, o.y + BASE - top + 3); cx.restore();
    /* stepped corners and a white rim, as on Najran's mud houses */
    cx.fillStyle = gyp; cx.fillRect(x - 1, top - 5, w + 2, 2.5);
    cx.fillStyle = a; for (const [cxx, d] of [[x, 1], [x + w, -1]]) for (let i = 0; i < 3; i++) cx.fillRect(d > 0 ? cxx : cxx - (9 - i * 3), top - 5 - (i + 1) * 3.2, 9 - i * 3, 3.4);
    cx.fillStyle = gyp; cx.fillRect(x, top - 16, 3, 2); cx.fillRect(x + w - 3, top - 16, 3, 2);
    for (const f of done) { cx.fillStyle = gyp; cx.globalAlpha = .8; cx.fillRect(x, f[1] - BAND + .5, w, 1); cx.globalAlpha = 1; }
    /* door in the college's colour */
    cx.fillStyle = gyp; cx.fillRect(x + w / 2 - 7, o.y + 3, 14, BASE - 3); cx.fillStyle = o.t.color; cx.fillRect(x + w / 2 - 5, o.y + 5, 10, BASE - 5);
    const s = o.s, ww = s * .58, wh = s * .78, ox = (s - ww) / 2, oy = (s * 1.2 - wh) / 2, C = o.cells, ps = o.t.ps;
    cx.fillStyle = mix('#5b3418', '#141c3b', n);
    for (let i = 0; i < ps.length; i++) { if (ps[i].y > cut) break; cx.fillRect(C[2 * i] + ox, C[2 * i + 1] + oy, ww, wh); }
    if (lit && n > 0) { cx.globalAlpha = n;
      const big = Math.max(s * 4.5, 14);
      for (let i = 0; i < ps.length; i++) if (ps[i].y <= cut && lit.has(ps[i].k) && (ps[i].c >= 60 || lit.size < 60)) cx.drawImage(glow, C[2 * i] + s / 2 - big / 2, C[2 * i + 1] + s * .6 - big / 2, big, big);
      for (let i = 0; i < ps.length; i++) { const p = ps[i]; if (p.y > cut || !lit.has(p.k)) continue; cx.fillStyle = p.c >= 60 ? '#fff2c4' : p.c >= 10 ? LAMP : '#eda93a'; cx.fillRect(C[2 * i] + ox * .6, C[2 * i + 1] + oy * .6, ww + ox * .8, wh + oy * .8); }
      cx.globalAlpha = 1; }
    for (const m of [hover, picked]) if (m) { const i = ps.indexOf(m); if (i >= 0) { const e = Math.max(s, 7); cx.fillStyle = '#fff'; cx.fillRect(C[2 * i] + s / 2 - e / 2 - 2, C[2 * i + 1] + s * .6 - e * .6 - 2, e + 4, e * 1.2 + 4); cx.fillStyle = m === picked ? '#163a68' : '#e0a21c'; cx.fillRect(C[2 * i] + s / 2 - e / 2, C[2 * i + 1] + s * .6 - e * .6, e, e * 1.2); } }
    if (S.t) { cx.textAlign = 'left'; cx.direction = 'ltr'; cx.fillStyle = '#fff'; cx.font = '13px Plex,sans-serif'; let last = 1e9;
      for (const f of done) { const my = f[1] + f[2] / 2 + 4; if (last - my < 15) continue; last = my; cx.fillText(f[0], x + w + 10, my); } }
  }
}
/* sky, the mountains around the valley, and palms */
function backdrop() {
  const el = $('#city'), W = el.clientWidth, H = el.offsetHeight, d = L.dpr; if (sky.width !== W * d || sky.height !== H * d) { sky.width = W * d; sky.height = H * d; }
  sx.setTransform(d, 0, 0, d, 0, 0); const n = night, g = sx.createLinearGradient(0, 0, 0, H);
  const st = $('#stage').offsetTop, ground = st + L.tw[0].y + BASE;
  g.addColorStop(0, mix('#1f5a87', '#0a1230', n)); g.addColorStop(.38, mix('#2f719c', '#131f47', n)); g.addColorStop(Math.min(.95, ground / H), mix('#5b98b4', '#26346a', n)); sx.fillStyle = g; sx.fillRect(0, 0, W, H);
  if (n > .02) { sx.fillStyle = '#fff'; for (let i = 0; i < 130; i++) { const a = Math.sin(i * 91.7) * 1e4, b = Math.sin(i * 37.3) * 1e4; sx.globalAlpha = n * (.25 + .6 * (i % 5) / 5); const r = i % 9 ? 1 : 1.8; sx.fillRect((a - Math.floor(a)) * W, (b - Math.floor(b)) * ground * .7, r, r); } sx.globalAlpha = 1; }
  const ridge = (base, h, seed, c) => { sx.fillStyle = c; sx.beginPath(); sx.moveTo(0, H); for (let x = 0; x <= W + 12; x += 12) { const u = x / 1000 + seed; sx.lineTo(x, base - h * (.5 + .28 * Math.sin(u * 5.1) + .16 * Math.sin(u * 13.7 + 1) + .07 * Math.sin(u * 41) + .04 * Math.sin(u * 97))); } sx.lineTo(W, H); sx.fill(); };
  ridge(ground, 210, 1.3, mix('#7f8f8c', '#1c2957', n)); ridge(ground + 8, 120, 4.1, mix('#86694c', '#172249', n));
  const gr = ground - 3; sx.fillStyle = mix('#7a4d28', '#10182f', n); sx.fillRect(0, gr, W, H - gr);
  /* on a phone each quarter stands on its own terrace, with its own strip of sky */
  const bases = [...new Set(L.tw.map(o => o.y))];
  for (let i = 1; i < bases.length; i++) { const b = st + bases[i] + BASE, a = st + bases[i - 1] + BASE + 80; sx.save(); sx.beginPath(); sx.rect(0, a, W, b - 3 - a); sx.clip(); sx.fillStyle = mix('#3f7ea3', '#1b2856', n); sx.fillRect(0, a, W, b - a); ridge(b, 70, i * 2.3, mix('#86694c', '#172249', n)); sx.restore(); }
  const palm = (x, h) => { const c = mix('#2f5a3c', '#0d1530', n); sx.strokeStyle = mix('#5b3b20', '#0d1530', n); sx.lineWidth = 4; sx.beginPath(); sx.moveTo(x, gr + 4); sx.quadraticCurveTo(x + 5, gr - h / 2, x + 2, gr - h); sx.stroke(); sx.strokeStyle = c; sx.lineWidth = 3.5; for (let i = 0; i < 9; i++) { const a = Math.PI * (1.02 + i * .12), r = h * .5; sx.beginPath(); sx.moveTo(x + 2, gr - h); sx.quadraticCurveTo(x + 2 + Math.cos(a) * r * .7, gr - h + Math.sin(a) * r * .8, x + 2 + Math.cos(a) * r, gr - h + Math.sin(a) * r * .45 + r * .22); sx.stroke(); } };
  const m = $('#stage').offsetLeft; if (m > 30) { palm(m * .35, 78); palm(m * .75, 54); palm(W - m * .4, 66); }
}
let anim = 0;
function dusk(to) {
  document.body.classList.toggle('night', !!to); cancelAnimationFrame(anim); const from = night, t0 = performance.now();
  if (still || from === to) { night = to; backdrop(); paint(); return; }
  const step = t => { const k = Math.min(1, (t - t0) / 700); night = from + (to - from) * k; backdrop(); paint(); if (k < 1) anim = requestAnimationFrame(step); }; anim = requestAnimationFrame(step);
}
function build() { /* the city rises year by year, once */
  if (still || active() || S.t) return; const t0 = performance.now(); cut = Y0;
  const step = t => { const k = Math.min(1, (t - t0) / 2200); cut = k < 1 ? Y0 + Math.floor(k * (Y1 - Y0 + 1)) : 9999; paint(); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step);
}

/* ---------- labels, years, wall ---------- */
function labels() {
  if (!L) return; const box = $('#labels');
  if (S.t) { const t = T[TI[S.t]], n = lit ? t.ps.filter(p => lit.has(p.k)).length : 0;
    box.innerHTML = `<div class="inside"><h2>${X(t.id === 'res' ? SHORT.res : t.ar)}</h2><p>${lit ? `${n ? windows(n) + ' مضاءة' : 'لا نافذة مضاءة'} من ${N(t.n)}.` : `${papers(t.n)}، من ${t.ys[0].y} إلى ${t.ys[t.ys.length - 1].y}.`}</p><button data-t="">العودة إلى المدينة</button>${t.id === 'res' ? '' : `<br><a href="${HOME}#/c/${t.id}">صفحة الكلية وأقسامها</a>`}</div>`; return; }
  box.innerHTML = L.tw.map(o => { const n = lit ? o.t.ps.reduce((a, p) => a + lit.has(p.k), 0) : 0; return `<button data-t="${o.t.id}" class="${lit ? n ? 'lit' : 'off' : ''}" style="left:${o.sx}px;width:${o.sl}px;top:${o.y + BASE}px"><b>${SHORT[o.t.id]}</b><small>${lit ? N(n) + ' مضاءة' : N(o.t.n)}</small></button>`; }).join('');
}
function years(ps) {
  const c = {}; ps.forEach(p => c[p.y] = (c[p.y] || 0) + 1); const mx = Math.max(1, ...Object.values(c)); let h = '';
  for (let y = Y0; y <= Y1; y++) h += `<button data-y="${y}" class="${active() ? 'lit' : ''}" aria-pressed="${S.y === y}" aria-label="${y}: ${papers(c[y] || 0)}" title="${y}: ${papers(c[y] || 0)}"><i style="height:${(c[y] || 0) / mx * 52}px"></i><span>${innerWidth > 760 ? y : String(y).slice(2)}</span></button>`;
  $('#years').innerHTML = h;
}
const title = (p, tag = 'div', id = '') => `<${tag} ${id} class="t ${isAr(p.t) ? 'ar' : ''}">${X(p.t)}</${tag}>`;
const where = p => p.tw.map(i => SHORT[T[i].id]).join('، ');
const meta = p => `<div class="m"><b>${cites(p.c)}</b><span>${p.y}</span><span>${p.q ? 'Q' + p.q : 'مجلة غير مصنفة'}</span><span>${where(p)}</span></div>`;
const brick = p => `<button data-p="${p.k}" style="--w:${Math.round(Math.min(560, 210 + p.t.length * 1.9))}px">${title(p)}${meta(p)}</button>`;
const name = i => WHO[i][2] || WHO[i][1];
function wall(on) {
  const what = S.r >= 0 ? name(S.r) : S.q.trim(), n = list.length;
  $('#count').textContent = !on && !S.t ? 'النافذة الأعلى اقتباسًا في كل برج' : !n ? 'لم تُضأ أي نافذة' : on ? `${windows(n)} ${n === 2 ? 'مضاءتان' : 'مضاءة'} من ${N(S.t ? T[TI[S.t]].n : P.length)}` : papers(n) + ' في هذا البرج';
  const en = [...new Set(words.flatMap(w => w.en || []))].map(e => e.replace('.', ''));
  $('#how').innerHTML = !on ? (S.t ? 'اختر نافذة من البرج أو بحثًا من هنا.' : 'اختر برجًا لتدخله، أو اكتب موضوعًا بالعربية أو الإنجليزية فيحلّ الليل وتُضاء نوافذه.') : !n ? 'جرّب كلمة أعم، أو اسم الموضوع بالإنجليزية كما يرد في عناوين الأبحاث، أو احذف أحد الشروط.' : (en.length ? `أغلب العناوين بالإنجليزية، فبحثنا أيضًا عن: <bdi dir="ltr">${X(en.slice(0, 6).join(', '))}</bdi>. ` : '') + 'النوافذ الأسطع هي الأعلى اقتباسًا.';
  const chips = []; if (what) chips.push(['q', what]); if (S.j) chips.push(['j', $('#jq').selectedOptions[0].text]); if (S.cc) chips.push(['cc', land(S.cc)]); if (S.y) chips.push(['y', S.y]); if (S.t) chips.push(['t', SHORT[S.t]]);
  $('#on').innerHTML = chips.map(([k, v]) => `<button data-off="${k}" aria-label="احذف الشرط: ${X(v)}"><bdi>${X(v)}</bdi></button>`).join('');
  $('#sort').innerHTML = (on || S.t) && n > 1 ? [['c', 'الأعلى اقتباسًا'], ['y', 'الأحدث']].map(([k, v]) => `<button data-sort="${k}" aria-pressed="${S.sort === k}">${v}</button>`).join('') : '';
  const count = f => { const c = new Map(); list.forEach(p => f(p).forEach(i => c.set(i, (c.get(i) || 0) + 1))); return [...c].sort((a, b) => b[1] - a[1]); };
  const ppl = (on || S.t) && n > 3 ? count(p => p.m).filter(a => a[0] !== S.r).slice(0, 6) : [], cs = (on || S.t) && n > 3 && !S.cc ? count(p => p.cc).slice(0, 6) : [];
  $('#meet').innerHTML = (ppl.length ? `<p><b>${S.r >= 0 ? 'شاركه من الجامعة' : 'أكثر من كتب فيها'}</b>${ppl.map(([i, c]) => `<button data-r="${i}"><bdi>${X(name(i))}</bdi><small>${c}</small></button>`).join('')}</p>` : '') + (cs.length ? `<p><b>دول شاركت فيها</b>${cs.map(([i, c]) => `<button data-cc="${X(i)}">${X(land(i))}<small>${c}</small></button>`).join('')}</p>` : '');
  $('#bricks').innerHTML = list.slice(0, shown).map(brick).join(''); $('#more').hidden = n <= shown;
}

/* ---------- a paper, and the windows near it ---------- */
const STOP = new Set('with from using based study analysis their under between through among toward towards novel high effect effects approach review saudi arabia application applications performance properties systematic evaluation impact investigation enhanced efficient potential during against model'.split(' '));
const keyw = p => [...new Set(fold(p.t).split(' ').filter(w => w.length > 3 && !STOP.has(w)))];
let DF;
function near(p) {
  if (!DF) { DF = new Map(); P.forEach(x => keyw(x).forEach(w => DF.set(w, (DF.get(w) || 0) + 1))); }
  const mine = new Set(keyw(p));
  return P.filter(x => x !== p).map(x => { let s = 0; for (const w of keyw(x)) if (mine.has(w)) s += Math.log(P.length / DF.get(w)); if (s && x.f === p.f) s += 1.5; return [x, s]; }).filter(a => a[1] > 6).sort((a, b) => b[1] - a[1] || b[0].c - a[0].c).slice(0, 5).map(a => a[0]);
}
const room = $('#room'), trail = [];
function open(p, back) {
  if (!back && picked && picked !== p) trail.push(picked); picked = p; paint(); const ns = near(p), more = p.n - p.a.length, t = T[p.tw[0]];
  room.style.setProperty('--c', t.color);
  room.innerHTML = `<div><div class="bar">${trail.length ? '<button data-back>النافذة السابقة</button>' : `<span>${where(p)}</span>`}<button class="x" data-x aria-label="أغلق">×</button></div>${title(p, 'h2', 'id="rt" tabindex="-1"')}
  <dl><dt>المجلة</dt><dd><bdi>${X(J[p.j])}</bdi></dd><dt>التصنيف</dt><dd>${p.q ? 'Q' + p.q : 'غير مصنفة في SCImago'}</dd><dt>السنة</dt><dd>${p.y}</dd><dt>الاقتباسات</dt><dd>${N(p.c)}</dd>
  <dt>من الجامعة</dt><dd>${p.m.length ? p.m.map(i => `<button data-r="${i}"><bdi>${X(name(i))}</bdi></button>`).join('') : 'لم يُحدَّد'}</dd><dt>المؤلفون</dt><dd><bdi>${X(p.a.join(', '))}</bdi>${more > 0 ? ` و${N(more)} غيرهم` : ''}</dd>${p.cc.length ? `<dt>بمشاركة</dt><dd>${X(p.cc.map(land).join('، '))}</dd>` : ''}${FA[p.f] ? `<dt>المجال</dt><dd>${X(FA[p.f])}</dd>` : ''}</dl>
  ${p.d ? `<a class="go" href="https://doi.org/${encodeURIComponent(p.d).replace(/%2F/g, '/')}" target="_blank" rel="noopener">اقرأ البحث في موقع المجلة</a>` : ''}
  ${ns.length ? `<h3>نوافذ قريبة</h3><p>أبحاث من الجامعة تشاركه كلمات العنوان.</p><div class="near">${ns.map(x => `<button data-p="${x.k}">${title(x)}${meta(x)}</button>`).join('')}</div>` : ''}</div>`;
  if (!room.open) room.showModal(); room.scrollTop = 0; $('#rt').focus({preventScroll: true}); save();
}
room.addEventListener('close', () => { picked = null; trail.length = 0; paint(); save(); });
room.addEventListener('click', e => { const b = e.target.closest('button'); if (e.target === room || b?.matches('[data-x]')) return room.close(); if (!b) return; if (b.matches('[data-back]')) return open(trail.pop(), true); if (b.dataset.p) return open(P[b.dataset.p]); if (b.dataset.r) { room.close(); person(+b.dataset.r); up(); } });

/* ---------- address: every view can be shared ---------- */
let own = '';
function save() {
  const o = new URLSearchParams(); if (S.r >= 0) o.set('r', WHO[S.r][0]); else if (S.q.trim()) o.set('q', S.q.trim()); for (const k of ['j', 'cc', 'y', 't']) if (S[k]) o.set(k, S[k]); if (S.sort !== 'c') o.set('sort', S.sort); if (picked) o.set('p', picked.id);
  own = o.toString(); try { history.replaceState(null, '', own ? '#' + own : location.pathname + location.search); } catch (e) {}
}
function restore() {
  const o = new URLSearchParams(location.hash.slice(1)); S.q = o.get('q') || ''; S.r = o.has('r') ? WHO.findIndex(w => w[0] === o.get('r')) : -1; S.j = ['1', 'r', '0'].includes(o.get('j')) ? o.get('j') : ''; S.cc = CC.includes(o.get('cc')) ? o.get('cc') : ''; S.y = +o.get('y') >= Y0 && +o.get('y') <= Y1 ? +o.get('y') : 0; S.t = o.get('t') in TI ? o.get('t') : ''; S.sort = o.get('sort') === 'y' ? 'y' : 'c'; sync(); return P.find(p => p.id === o.get('p'));
}
const box = $('#q'), sug = $('#sug');
function sync() { box.value = S.r >= 0 ? name(S.r) : S.q; $('#clear').hidden = !box.value; $('#jq').value = S.j; $('#cc').value = S.cc; }
const person = i => { S.r = i; S.q = ''; sync(); run(); }, topic = q => { S.r = -1; S.q = q; sync(); run(); };
const up = () => scrollTo({top: 0, behavior: still ? 'auto' : 'smooth'});
const enter = t => { S.t = t; hover = null; $('#tip').hidden = true; run(); measure(); if (t) $('#labels button')?.focus({preventScroll: true}); else $('#city').scrollIntoView({block: 'start'}); };

/* ---------- input ---------- */
let timer, at = -1, opts = [];
const shut = () => { sug.hidden = true; box.setAttribute('aria-expanded', 'false'); box.removeAttribute('aria-activedescendant'); at = -1; };
function suggest() {
  const q = fold(box.value), b = bare(q); if (q.length < 2) return shut();
  const ts = TERMS.filter(t => t.k.some(k => k.startsWith(q) || k.split(' ').some(w => bare(w).startsWith(b)))).slice(0, 4).map(t => ({label: t.keys[t.k.findIndex(k => k.startsWith(q) || k.split(' ').some(w => bare(w).startsWith(b)))], kind: 'موضوع'}));
  const ws = q.split(' '), ps = WHO.map((w, i) => i).filter(i => ws.every(w => WHO[i][3].includes(' ' + w) || WHO[i][3].includes(' ال' + w))).sort((a, b) => WHO[b][4] - WHO[a][4]).slice(0, 5).map(i => ({label: name(i), kind: papers(WHO[i][4]), r: i}));
  opts = [...ts, ...ps]; if (!opts.length) return shut(); at = -1;
  sug.innerHTML = opts.map((o, i) => `<li role="option" id="o${i}" data-i="${i}" aria-selected="false"><bdi>${X(o.label)}</bdi><small>${o.kind}</small></li>`).join(''); sug.hidden = false; box.setAttribute('aria-expanded', 'true');
}
const choose = i => { const o = opts[i]; shut(); o.r >= 0 ? person(o.r) : topic(o.label); };
function events() {
  box.addEventListener('input', () => { S.r = -1; S.q = box.value; $('#clear').hidden = !box.value; suggest(); clearTimeout(timer); timer = setTimeout(run, 220); });
  box.addEventListener('keydown', e => { if (e.key === 'Escape') return shut(); if (!/^Arrow(Up|Down)$/.test(e.key) || sug.hidden) { if (e.key === 'Enter') { e.preventDefault(); clearTimeout(timer); if (at >= 0) choose(at); else { shut(); run(); } } return; }
    e.preventDefault(); at = (at + (e.key === 'ArrowDown' ? 1 : opts.length + (at < 0 ? 0 : -1))) % opts.length; [...sug.children].forEach((l, i) => l.setAttribute('aria-selected', i === at)); box.setAttribute('aria-activedescendant', 'o' + at); sug.children[at].scrollIntoView({block: 'nearest'}); });
  box.addEventListener('blur', () => setTimeout(shut, 150)); sug.addEventListener('mousedown', e => e.preventDefault()); sug.addEventListener('click', e => { const l = e.target.closest('li'); if (l) choose(+l.dataset.i); });
  $('#ask').addEventListener('submit', e => e.preventDefault()); $('#clear').onclick = () => { topic(''); box.focus(); };
  $('#jq').onchange = e => { S.j = e.target.value; run(); }; $('#cc').onchange = e => { S.cc = e.target.value; run(); };
  $('#try').onclick = e => { const b = e.target.closest('button'); if (b) topic(b.textContent); };
  $('#labels').onclick = e => { const b = e.target.closest('button'); if (b) enter(b.dataset.t); };
  $('#years').onclick = e => { const b = e.target.closest('button'); if (!b) return; const y = +b.dataset.y; S.y = S.y === y ? 0 : y; run(); $(`[data-y="${y}"]`).focus(); };
  $('#wall').onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.p) open(P[d.p]); else if (d.r) { person(+d.r); up(); } else if (d.cc) { S.cc = d.cc; sync(); run(); } else if (d.sort) { S.sort = d.sort; run(); $(`[data-sort=${d.sort}]`)?.focus(); }
    else if (d.off) { if (d.off === 't') return enter(''); if (d.off === 'q') { S.q = ''; S.r = -1; } else S[d.off] = d.off === 'y' ? 0 : ''; sync(); run(); $('#wall').focus({preventScroll: true}); }
    else if (b.id === 'more') { const i = shown; shown += 24; wall(active()); $('#bricks').children[i]?.focus(); } };
  const find = (e, r) => { const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; let best = null, d = r * r, tower = null;
    for (const o of L.tw) { if (x < o.x - 14 || x > o.x + o.w + 14 || y < o.top - 20 || y > o.y + BASE) continue; tower = o.t; const C = o.cells, h = o.s / 2; for (let i = 0; i < o.t.ps.length; i++) { const p = o.t.ps[i]; if (lit && !lit.has(p.k)) continue; const dx = C[2 * i] + h - x, dy = C[2 * i + 1] + h * 1.2 - y, q = dx * dx + dy * dy; if (q < d) { d = q; best = p; } } } return {p: best, tower}; };
  const tip = $('#tip');
  cv.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const {p} = find(e, Math.max(7, L.tw[0].s)); if (p !== hover) { hover = p; paint(); if (p) tip.innerHTML = title(p) + `<div>${cites(p.c)}، ${p.y}</div>`; tip.hidden = !p; } if (p) { const w = tip.offsetWidth, h = tip.offsetHeight; tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, e.clientX - w / 2)) + 'px'; tip.style.top = (e.clientY - h - 18 < 4 ? e.clientY + 22 : e.clientY - h - 18) + 'px'; } });
  cv.addEventListener('pointerleave', () => { hover = null; tip.hidden = true; paint(); });
  let touch = false; cv.addEventListener('pointerdown', e => touch = e.pointerType === 'touch');
  /* by finger, day windows in the city are too small to aim at, so a tap enters the tower */
  cv.addEventListener('click', e => { const {p, tower} = find(e, touch ? 16 : Math.max(7, L.tw[0].s)); tip.hidden = true; if (p && (!touch || lit || S.t)) open(p); else if (tower && !S.t) enter(tower.id); });
  let w = innerWidth; addEventListener('resize', () => { if (innerWidth === w) return; w = innerWidth; measure(); years(P.filter(p => words.every(k => k.alt.some(a => p.hay.includes(a))) && rest(p, 'y'))); });
  addEventListener('hashchange', () => { if (location.hash.slice(1) === own) return; const p = restore(); run(); measure(); if (p) open(p); else if (room.open) room.close(); });
}

/* ---------- start ---------- */
(async () => {
  let d; try { const r = await fetch('papers.json'); if (!r.ok) throw r.status; d = await r.json(); } catch (e) { $('#load').innerHTML = 'تعذر تحميل الأبحاث. <button onclick="location.reload()" style="min-height:44px">أعد المحاولة</button>'; return; }
  J = d.journals; F = d.fields; FA = F.map(f => window.FIELDS[f] || ''); WHO = d.people.map(w => [...w, ' ' + fold(w[1] + ' ' + w[2]), 0]); updated = d.updated;
  P = d.papers.map((r, k) => ({k, id: r[0], t: r[1], y: r[2], j: r[3], q: r[4], c: r[5], d: r[6], a: r[7], n: r[8], m: r[9], cc: r[10], f: r[11], tw: r[12]}));
  P.forEach(p => { p.m.forEach(i => WHO[i][4]++); p.hay = ' ' + fold([p.t, J[p.j], F[p.f], FA[p.f], p.a.join(' '), p.m.map(i => WHO[i][1] + ' ' + WHO[i][2]).join(' '), p.d, p.y].join(' ')) + ' '; });
  Y0 = P[0].y; Y1 = P[P.length - 1].y; $('#years').style.gridTemplateColumns = `repeat(${Y1 - Y0 + 1},minmax(0,1fr))`;
  T = d.towers.map((t, i) => { TI[t.id] = i; const ps = P.filter(p => p.tw.includes(i)), ys = []; ps.forEach(p => { const l = ys[ys.length - 1]; l && l.y === p.y ? l.n++ : ys.push({y: p.y, n: 1}); }); return {...t, i, ps, ys}; });
  const cc = {}; P.forEach(p => p.cc.forEach(c => cc[c] = (cc[c] || 0) + 1)); CC = Object.keys(cc).sort((a, b) => cc[b] - cc[a]);
  $('#cc').insertAdjacentHTML('beforeend', CC.map(c => `<option value="${X(c)}">${X(land(c))} (${cc[c]})</option>`).join(''));
  $('#try').innerHTML = TRY.map(t => `<button>${t}</button>`).join('');
  $('#src').innerHTML = `${papers(P.length)} باسم جامعة نجران. البحث المشترك بين كليتين له نافذة في كل برج. المصدر OpenAlex، وتصنيف المجلات من SCImago. آخر تحديث ${X(updated)}. <a href="${HOME}#/method">المنهجية وحدود البيانات</a>`;
  await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1200))]);
  const p = restore(); $('#load').remove(); measure(); events(); run(); build(); if (p) open(p);
})();
}
