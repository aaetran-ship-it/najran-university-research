/* Moving backgrounds drawn from each college's own field. One loop draws every visible canvas;
   it stops off screen, in hidden tabs, and shows a single still frame when reduced motion is asked for. */
(() => {
const TAU = Math.PI * 2, still = matchMedia('(prefers-reduced-motion: reduce)');
const poly = (g, n, r, a = 0) => { g.beginPath(); for (let i = 0; i <= n; i++) g[i ? 'lineTo' : 'moveTo'](r * Math.cos(a + i * TAU / n), r * Math.sin(a + i * TAU / n)); };
const line = (g, ...p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
const dot = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const ring = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); };
const txt = (s, k = 1) => (g, r) => { g.font = `500 ${r * .62 * k}px Plex,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = /[ء-ي]/.test(s) ? 'rtl' : 'ltr'; g.fillText(s, 0, 0); };
const S = {
  benzene(g, r) { poly(g, 6, r * .55); g.stroke(); ring(g, 0, 0, r * .33); for (let i = 0; i < 6; i += 2) { const a = i * TAU / 6; line(g, r * .55 * Math.cos(a), r * .55 * Math.sin(a), r * .9 * Math.cos(a), r * .9 * Math.sin(a)); dot(g, r * .95 * Math.cos(a), r * .95 * Math.sin(a), r * .09); } },
  water(g, r) { line(g, -r * .6, r * .4, 0, -r * .15, r * .6, r * .4); dot(g, 0, -r * .15, r * .24); dot(g, -r * .6, r * .4, r * .14); dot(g, r * .6, r * .4, r * .14); },
  chain(g, r) { line(g, -r, .2 * r, -r * .5, -r * .2, 0, r * .2, r * .5, -r * .2, r, r * .2); line(g, -r * .42, -r * .02, r * -.05, r * .29); g.font = `700 ${r * .36}px Plex`; g.textAlign = 'center'; g.direction = 'ltr'; g.fillText('OH', r * 1.28, r * .34); },
  atom(g, r, t) { for (let i = 0; i < 3; i++) { g.save(); g.rotate(i * Math.PI / 3); g.beginPath(); g.ellipse(0, 0, r, r * .34, 0, 0, TAU); g.stroke(); const a = t * 1.6 + i * 2.1; dot(g, r * Math.cos(a), r * .34 * Math.sin(a), r * .08); g.restore(); } dot(g, 0, 0, r * .13); },
  capsule(g, r) { g.beginPath(); g.roundRect(-r * .8, -r * .3, r * 1.6, r * .6, r * .3); g.stroke(); line(g, 0, -r * .3, 0, r * .3); g.save(); g.globalAlpha *= .35; g.beginPath(); g.roundRect(-r * .8, -r * .3, r * .8, r * .6, [r * .3, 0, 0, r * .3]); g.fill(); g.restore(); },
  pill(g, r) { ring(g, 0, 0, r * .45); line(g, -r * .3, 0, r * .3, 0); },
  mortar(g, r) { g.beginPath(); g.moveTo(-r * .6, -r * .1); g.lineTo(r * .6, -r * .1); g.quadraticCurveTo(r * .55, r * .6, 0, r * .6); g.quadraticCurveTo(-r * .55, r * .6, -r * .6, -r * .1); g.stroke(); line(g, r * .05, -r * .1, r * .5, -r * .8); },
  dna(g, r, t) { g.beginPath(); for (let k = 0; k < 2; k++) for (let i = 0; i <= 24; i++) { const y = -r + i * r / 12, x = r * .32 * Math.sin(i * .5 + t + k * Math.PI); g[i ? 'lineTo' : 'moveTo'](x, y); } g.stroke(); for (let i = 1; i < 24; i += 2) { const y = -r + i * r / 12, x = r * .32 * Math.sin(i * .5 + t); line(g, x, y, -x, y); } },
  cell(g, r, t) { g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i * TAU / 40, q = r * (.6 + .05 * Math.sin(5 * a + t * 2)); g[i ? 'lineTo' : 'moveTo'](q * Math.cos(a), q * Math.sin(a)); } g.stroke(); dot(g, r * .12, 0, r * .17); },
  blood(g, r) { g.beginPath(); g.ellipse(0, 0, r * .6, r * .45, 0, 0, TAU); g.stroke(); g.beginPath(); g.ellipse(0, 0, r * .3, r * .2, 0, 0, TAU); g.stroke(); },
  cross(g, r) { const a = r * .18, b = r * .55; g.beginPath(); [[-a, -b], [a, -b], [a, -a], [b, -a], [b, a], [a, a], [a, b], [-a, b], [-a, a], [-b, a], [-b, -a], [-a, -a]].forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); g.stroke(); },
  heart(g, r, t) { const s = r * (.62 + .06 * Math.max(0, Math.sin(t * 4))); g.beginPath(); g.moveTo(0, s * .85); g.bezierCurveTo(-s * 1.5, -s * .1, -s * .75, -s * 1.1, 0, -s * .35); g.bezierCurveTo(s * .75, -s * 1.1, s * 1.5, -s * .1, 0, s * .85); g.stroke(); },
  drop(g, r) { g.beginPath(); g.moveTo(0, -r * .6); g.quadraticCurveTo(r * .6, r * .1, r * .32, r * .4); g.quadraticCurveTo(0, r * .7, -r * .32, r * .4); g.quadraticCurveTo(-r * .6, r * .1, 0, -r * .6); g.stroke(); },
  tube(g, r, t) { g.beginPath(); g.moveTo(-r * .22, -r * .8); g.lineTo(-r * .22, r * .5); g.arc(0, r * .5, r * .22, Math.PI, 0, true); g.lineTo(r * .22, -r * .8); g.stroke(); line(g, -r * .34, -r * .8, r * .34, -r * .8); line(g, -r * .22, -r * .05, r * .22, -r * .05); for (let i = 0; i < 3; i++) dot(g, Math.sin(i * 9) * r * .1, r * .5 - ((t * .3 + i * .33) % 1) * r * .5, r * .045); },
  xray(g, r, t) { g.beginPath(); for (let i = 0; i <= 30; i++) { const x = -r + i * r / 15; g[i ? 'lineTo' : 'moveTo'](x, r * .3 * Math.sin(i * .8 - t * 3)); } g.stroke(); },
  tooth(g, r) { const s = r * .75; g.beginPath(); g.moveTo(0, -s * .55); g.bezierCurveTo(s * .4, -s * .95, s * .95, -s * .7, s * .8, -s * .05); g.bezierCurveTo(s * .7, s * .35, s * .62, s * .95, s * .38, s * .95); g.bezierCurveTo(s * .15, s * .95, s * .25, s * .25, 0, s * .25); g.bezierCurveTo(-s * .25, s * .25, -s * .15, s * .95, -s * .38, s * .95); g.bezierCurveTo(-s * .62, s * .95, -s * .7, s * .35, -s * .8, -s * .05); g.bezierCurveTo(-s * .95, -s * .7, -s * .4, -s * .95, 0, -s * .55); g.stroke(); },
  spark(g, r, t) { const s = r * .4 * (.6 + .4 * Math.sin(t * 2)); g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * TAU / 8, q = i % 2 ? s * .25 : s; g[i ? 'lineTo' : 'moveTo'](q * Math.cos(a), q * Math.sin(a)); } g.closePath(); g.fill(); },
  gear(g, r, t) { g.save(); g.rotate(t * .5); g.beginPath(); for (let i = 0; i < 40; i++) { const a = i * TAU / 40, q = r * (i % 4 < 2 ? .75 : .58); g[i ? 'lineTo' : 'moveTo'](q * Math.cos(a), q * Math.sin(a)); } g.closePath(); g.stroke(); ring(g, 0, 0, r * .24); g.restore(); },
  truss(g, r) { line(g, -r, r * .4, r, r * .4, r * .5, -r * .4, -r * .5, -r * .4, -r, r * .4); line(g, -r * .5, -r * .4, 0, r * .4, r * .5, -r * .4); },
  resistor(g, r) { line(g, -r, 0, -r * .6, 0, -r * .5, -r * .25, -r * .3, r * .25, -r * .1, -r * .25, r * .1, r * .25, r * .3, -r * .25, r * .5, r * .25, r * .6, 0, r, 0); },
  net(g, r, t) { const p = [[-.7, -.4], [.1, -.7], [.75, -.1], [.2, .6], [-.55, .5]].map(a => a.map(v => v * r)); for (let i = 0; i < 5; i++) { const a = p[i], b = p[(i + 1) % 5], c = p[(i + 2) % 5]; line(g, ...a, ...b); if (i < 2) line(g, ...a, ...c); dot(g, ...a, r * .09); const k = (t * .4 + i * .2) % 1; dot(g, a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, r * .045); } },
  chip(g, r) { g.strokeRect(-r * .4, -r * .4, r * .8, r * .8); g.strokeRect(-r * .18, -r * .18, r * .36, r * .36); for (let i = -1; i < 2; i++) { const o = i * r * .25; line(g, o, -r * .4, o, -r * .65); line(g, o, r * .4, o, r * .65); line(g, -r * .4, o, -r * .65, o); line(g, r * .4, o, r * .65, o); } },
  bars(g, r, t) { for (let i = 0; i < 4; i++) { const hh = r * (.4 + i * .22 + .14 * Math.sin(t * 1.4 + i)); g.strokeRect(-r * .75 + i * r * .4, r * .6 - hh, r * .26, hh); } },
  trend(g, r, t) { const k = .6 + .4 * Math.sin(t * .8); line(g, -r, r * .5, -r * .5, r * .1, -r * .1, r * .3, r * .4, -r * .3 * k, r * .9, -r * .7 * k); dot(g, r * .9, -r * .7 * k, r * .08); },
  coin(g, r, t) { g.save(); g.scale(Math.max(.15, Math.abs(Math.cos(t))), 1); ring(g, 0, 0, r * .5); ring(g, 0, 0, r * .36); g.restore(); },
  book(g, r, t) { const f = r * .08 * Math.sin(t * 1.5); g.beginPath(); g.moveTo(0, -r * .35); g.quadraticCurveTo(-r * .45, -r * .65 + f, -r * .85, -r * .4); g.lineTo(-r * .85, r * .4); g.quadraticCurveTo(-r * .45, r * .15, 0, r * .45); g.quadraticCurveTo(r * .45, r * .15, r * .85, r * .4); g.lineTo(r * .85, -r * .4); g.quadraticCurveTo(r * .45, -r * .65 + f, 0, -r * .35); g.lineTo(0, r * .45); g.stroke(); },
  bulb(g, r, t) { g.beginPath(); g.arc(0, -r * .15, r * .4, Math.PI * .8, Math.PI * 2.2); g.lineTo(r * .16, r * .42); g.lineTo(-r * .16, r * .42); g.closePath(); g.stroke(); line(g, -r * .14, r * .55, r * .14, r * .55); g.save(); g.globalAlpha *= .4 + .6 * Math.abs(Math.sin(t)); for (let i = 0; i < 5; i++) { const a = Math.PI + i * Math.PI / 4; line(g, r * .55 * Math.cos(a), -r * .15 + r * .55 * Math.sin(a), r * .72 * Math.cos(a), -r * .15 + r * .72 * Math.sin(a)); } g.restore(); },
  pencil(g, r) { g.strokeRect(-r * .7, -r * .11, r * 1.1, r * .22); line(g, r * .4, -r * .11, r * .72, 0, r * .4, r * .11); line(g, -r * .5, -r * .11, -r * .5, r * .11); },
  star8(g, r, t) { g.save(); g.rotate(t * .15); for (const a of [0, Math.PI / 4]) { poly(g, 4, r * .8, a); g.stroke(); } poly(g, 8, r * .43, Math.PI / 8); g.stroke(); poly(g, 8, r * .98, 0); g.stroke(); g.restore(); },
  arch(g, r) { for (const k of [1, .72]) { g.beginPath(); g.moveTo(-r * .55 * k, r * .8); g.lineTo(-r * .55 * k, -r * .05); g.quadraticCurveTo(-r * .55 * k, -r * .55 * k, 0, -r * .9 * k); g.quadraticCurveTo(r * .55 * k, -r * .55 * k, r * .55 * k, -r * .05); g.lineTo(r * .55 * k, r * .8); g.stroke(); } },
  bubble(g, r) { g.beginPath(); g.roundRect(-r * .8, -r * .55, r * 1.6, r * .95, r * .22); g.stroke(); line(g, -r * .3, r * .4, -r * .42, r * .75, 0, r * .4); },
  steps(g, r) { line(g, -r * .8, r * .6, -r * .4, r * .6, -r * .4, r * .2, 0, r * .2, 0, -r * .2, r * .4, -r * .2, r * .4, -r * .6, r * .8, -r * .6); },
  frond(g, r) { for (const k of [.5, .75, 1]) { g.beginPath(); g.moveTo(-r * k, -r * .55 * k); g.quadraticCurveTo(-r * .2, -r * .25 * k, 0, r * .7); g.quadraticCurveTo(r * .2, -r * .25 * k, r * k, -r * .55 * k); g.stroke(); } },
  star7(g, r, t) { g.save(); g.rotate(t * .12); g.beginPath(); for (let i = 0; i < 14; i++) { const a = i * TAU / 14, q = i % 2 ? r * .27 : r * .6; g[i ? 'lineTo' : 'moveTo'](q * Math.cos(a), q * Math.sin(a)); } g.closePath(); g.stroke(); g.restore(); },
};
const F = a => a.map(s => txt(s));
/* full-width moving lines behind the shapes */
const wave = (fn, sp, rows = 2) => (g, w, h, t) => { for (let k = 0; k < rows; k++) { const y0 = h * (k + 1) / (rows + 1); g.beginPath(); for (let x = 0; x <= w; x += 3) g[x ? 'lineTo' : 'moveTo'](x, y0 + fn(x - t * sp * (k % 2 ? .7 : 1) + k * 90, h)); g.stroke(); } };
const ecg = (x, h) => { const p = ((x % 240) + 240) % 240, H = Math.min(h * .3, 80); return p < 90 ? 0 : p < 104 ? -H * .15 * Math.sin((p - 90) / 14 * Math.PI) : p < 116 ? 0 : p < 122 ? (p - 116) / 6 * H * .2 : p < 130 ? H * .2 - (p - 122) / 8 * H * 1.2 : p < 140 ? -H + (p - 130) / 10 * H * 1.4 : p < 146 ? H * .4 - (p - 140) / 6 * H * .4 : p < 170 ? 0 : p < 196 ? -H * .22 * Math.sin((p - 170) / 26 * Math.PI) : 0; };
const dune = (x, h) => h * .12 * Math.sin(x / 170) + h * .05 * Math.sin(x / 61), sine = (x, h) => Math.min(h * .14, 40) * Math.sin(x / 34);
const beams = (g, w, h, t) => { for (let i = 0; i < 9; i++) { const y = h * (i + .5) / 9, x = ((t * 46 + i * 173) % (w + 160)) - 80; g.save(); g.globalAlpha *= .5; line(g, 0, y, w, y); g.restore(); dot(g, x, y, 2.5); } };
const grid = (g, w, h, t) => { g.save(); g.globalAlpha *= .4; const s = 42, o = (t * 5) % s; for (let x = o - s; x < w; x += s) line(g, x, 0, x, h); for (let y = 0; y < h; y += s) line(g, 0, y, w, y); g.restore(); };
/* home page: a network of researchers in the colleges' colours over the logo's gold palm fronds */
const COL = ['#FF6B73', '#3FD39B', '#FF86B7', '#3CC3DA', '#6FB9F2', '#FFA25C', '#9296FF', '#E9B93A', '#6FC7C0', '#C18AE8', '#8FD487', '#F08C70', '#FFFFFF'];
function home(g, w, h, t, c) {
  const cx = document.documentElement.dir === 'rtl' ? w * .2 : w * .8, base = h * 1.08; g.lineWidth = 2;
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const k = .35 + i * .2, sw = Math.sin(t * .35 + i * .5) * 14; g.globalAlpha = .34 - i * .026; g.strokeStyle = i % 3 === 1 ? '#6F9AD6' : '#E2B23E'; g.beginPath(); g.moveTo(cx + s * 8, base); g.quadraticCurveTo(cx + s * w * .1 * k, h * (.55 - .1 * i) + sw, cx + s * w * .42 * k * 1.6, h * (.62 - .13 * i) - sw); g.stroke(); }
  g.lineWidth = 1; g.strokeStyle = '#BFD4F2'; const P = c.pts || [], reach = 118;
  for (const p of P) { p.X = ((p.x + Math.cos(p.a) * p.v * t) % w + w) % w; p.Y = ((p.y + Math.sin(p.a) * p.v * t) % h + h) % h; }
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const d = Math.hypot(P[i].X - P[j].X, P[i].Y - P[j].Y); if (d < reach) { g.globalAlpha = .4 * (1 - d / reach); line(g, P[i].X, P[i].Y, P[j].X, P[j].Y); } }
  for (const p of P) { g.fillStyle = COL[p.k]; g.globalAlpha = .18; dot(g, p.X, p.Y, p.r * 2.6); g.globalAlpha = .95; dot(g, p.X, p.Y, p.r); }
}
const T = {
  sci: [[S.benzene, S.atom, S.water, S.chain, ...F(['E = mc²', '∫ f(x) dx', 'C₆H₁₂O₆', 'π', '∑ xᵢ', 'H₂O', 'iħ ∂ψ/∂t = Ĥψ', 'NaCl', 'F = ma', 'a² + b² = c²', 'CO₂', 'λ = h/p'])]],
  med: [[S.dna, S.cell, S.blood, S.cross, S.heart], wave(ecg, 70)],
  pharm: [[S.capsule, S.benzene, S.pill, S.mortar, S.chain, ...F(['Rx', 'mg/mL', 'C₉H₈O₄', 'pH 7.4'])]],
  nurs: [[S.heart, S.cross, S.drop, ...F(['37 °C', '120/80', 'SpO₂'])], wave(ecg, 46, 1)],
  ams: [[S.tube, S.cell, S.dna, S.blood, ...F(['Hb', 'μm', 'X-ray'])], wave(sine, 40)],
  dent: [[S.tooth, S.spark, S.tooth, S.spark]],
  eng: [[S.gear, S.truss, S.resistor, S.gear, ...F(['σ = F/A', 'V = IR', 'τ', 'P = IV', 'Re = ρvL/μ'])], grid],
  cs: [[S.net, S.chip, ...F(['{ }', '</>', '0101', 'if (x)', '1100', 'O(n log n)', '=>', '#', 'SELECT *'])], beams],
  app: [[S.steps, S.bars, S.gear, ...F(['%', '✓', '101'])]],
  adm: [[S.bars, S.trend, S.coin, ...F(['%', 'ROI', '+12', '∑'])]],
  edu: [[S.book, S.pencil, S.bulb, ...F(['أ ب ت', 'ABC', '1 2 3', '؟'])]],
  sha: [[S.star8, S.arch, S.star8]],
  lang: [[S.bubble, ...F(['ض', 'A', 'é', '文', 'ñ', 'Я', 'あ', 'ß', 'ع', '“ ”', 'Hello', 'مرحبا'])]],
  shr: [[S.atom, S.benzene, ...F(['π', 'H₂O', '01'])], wave(dune, 16, 3)],
  pcsed: [[S.chip, S.resistor, S.atom, S.xray, ...F(['Ω', 'μA', 'ppm', 'NO₂'])], beams],
  amnrc: [[S.benzene, S.atom, S.cell, ...F(['nm', 'ZnO', 'TiO₂', 'g-C₃N₄', 'Au'])]],
  serc: [[S.gear, S.atom, S.truss, S.benzene, ...F(['∑', 'σ', 'E = mc²'])], grid],
  hrc: [[S.dna, S.cross, S.cell, S.heart], wave(ecg, 60)],
  sehrc: [[S.star8, S.book, S.arch, ...F(['أ ب ت'])]],
  eqru: [[S.spark, S.star7], wave(dune, 16, 3)],
  stem: [[S.atom, S.gear, S.bulb, ...F(['π', '{ }', '1 2 3'])]],
  etrl: [[S.net, S.chip, ...F(['AI', '{ }', '0101'])], beams],
  rpu: [[S.atom, S.xray, ...F(['α', 'β', 'γ', 'Bq', 'mSv'])], wave(sine, 40)],
  res: [[S.net, S.atom, S.star7, ...F(['∑', 'λ'])]],
  palm: [[], home],
};
/* one themed icon in a small disc */
const icon = f => [[], (g, w, h, t) => { g.save(); g.globalAlpha = 1; g.lineWidth = 1.7; g.translate(w / 2, h / 2); f(g, Math.min(w, h) * .34, t); g.restore(); }];
Object.entries({med: S.heart, pharm: S.mortar, nurs: S.cross, ams: S.tube, dent: S.tooth, eng: S.gear, cs: S.chip, sci: S.atom, app: S.steps, adm: S.bars, edu: S.book, sha: S.star8, lang: S.bubble, shr: S.benzene, amnrc: S.atom, serc: S.gear, hrc: S.dna, sehrc: S.book}).forEach(([k, f]) => T['i-' + k] = icon(f));
let live = [], raf = 0, last = 0;
const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function size(c) {
  const b = c.el.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); if (!b.width) return; c.w = b.width; c.h = b.height; c.el.width = b.width * d; c.el.height = b.height * d; c.g = c.el.getContext('2d'); c.d = d;
  const big = c.w > 420, gap = big ? 125 : 82, nx = Math.max(2, Math.round(c.w / gap)), ny = Math.max(2, Math.round(c.h / gap)), R = rnd(c.k.charCodeAt(0) * 91 + c.k.length * 7 + 3), src = c.t[0]; let sh = []; c.it = [];
  if (!src.length) { const n = Math.min(64, Math.round(c.w * c.h / 9000)); c.pts = Array.from({length: n}, () => ({x: R() * c.w, y: R() * c.h, a: R() * TAU, v: 5 + R() * 9, r: 1.6 + R() * 3.4, k: Math.floor(R() * COL.length)})); return; }
  const next = () => { if (!sh.length) { sh = src.map(f => [R(), f]).sort((a, b) => a[0] - b[0]).map(a => a[1]); if (sh[0] === c.lastF) sh.push(sh.shift()); } return c.lastF = sh.shift(); };
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) c.it.push({f: next(), x: (x + .2 + .6 * R()) * c.w / nx, y: (y + .2 + .6 * R()) * c.h / ny, r: (big ? 26 : 17) * (.8 + .5 * R()), p: R() * TAU, v: .5 + R(), s: (R() - .5) * .16});
}
function draw(c, t) {
  if (!c.g) size(c); if (!c.g) return; const g = c.g; g.setTransform(c.d, 0, 0, c.d, 0, 0); g.clearRect(0, 0, c.w, c.h); g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 1.4; g.lineJoin = g.lineCap = 'round';
  if (c.t[1]) { g.globalAlpha = .5; c.t[1](g, c.w, c.h, t, c); }
  for (const i of c.it || []) { const pad = i.r * 2, H = c.h + pad * 2; g.save(); g.globalAlpha = .62; const y = (((i.y - t * 7 * i.v) % H) + H + pad) % H - pad; g.translate(i.x + 9 * Math.sin(t * .4 * i.v + i.p), y); g.rotate(.16 * Math.sin(t * .5 + i.p) + i.s); i.f(g, i.r, t + i.p); g.restore(); }
}
function loop(now) { raf = 0; if (document.hidden || still.matches) return; if (now - last > 33) { last = now; for (const c of live) if (c.on) draw(c, now / 1000); } if (live.some(c => c.on)) raf = requestAnimationFrame(loop); }
const kick = () => { if (!raf && !still.matches) raf = requestAnimationFrame(loop); };
const io = new IntersectionObserver(es => { for (const e of es) { const c = live.find(c => c.el === e.target); if (c) { c.on = e.isIntersecting; if (c.on) draw(c, performance.now() / 1000); } } kick(); });
window.Motion = root => { live.forEach(c => io.unobserve(c.el)); live = [...root.querySelectorAll('canvas[data-m]')].map(el => ({el, k: el.dataset.m, t: T[el.dataset.m] || T.palm, on: false})); live.forEach(c => io.observe(c.el)); };
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { live.forEach(c => { c.g = null; if (c.on) draw(c, performance.now() / 1000); }); }, 150); });
document.addEventListener('visibilitychange', kick); still.addEventListener('change', kick);
if (document.fonts) document.fonts.ready.then(() => live.forEach(c => c.on && draw(c, performance.now() / 1000)));
})();

/* figures count up from zero when they first come into view after a page opens. The printed text is put back
   exactly at the end, and at once for printing or if the tab is hidden. Not run when reduced motion is asked for */
(() => {
  const FIG = /^([^\d]*)(\d[\d,]*(?:\.\d+)?)([^\d]*)$/, run = new Set(), calm = matchMedia('(prefers-reduced-motion: reduce)'); let list = [];
  const end = c => { c.el.firstChild ? c.el.firstChild.data = c.txt : c.el.textContent = c.txt; c.el.style.minWidth = ''; run.delete(c); };
  const begin = c => { const m = c.txt.match(FIG), to = +m[2].replace(/,/g, ''), dec = (m[2].split('.')[1] || '').length, T = 1700, f = {minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: m[2].includes(',')};
    let t0 = 0; run.add(c); c.el.style.minWidth = Math.ceil(c.el.getBoundingClientRect().width) + 'px';
    const step = t => { if (!run.has(c)) return; t0 = t0 || t; const k = Math.min(1, (t - t0) / T); if (k >= 1 || !c.el.isConnected) return end(c);
      c.el.firstChild.data = m[1] + (to * (1 - (1 - k) ** 3)).toLocaleString('en-US', f) + m[3]; requestAnimationFrame(step); };
    c.el.firstChild.data = m[1] + (0).toLocaleString('en-US', f) + m[3]; requestAnimationFrame(step); setTimeout(() => run.has(c) && end(c), T + 900); };
  const see = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; see.unobserve(e.target); const c = list.find(c => c.el === e.target); if (c && !document.hidden) begin(c); }));
  const all = () => [...run].forEach(end);
  addEventListener('beforeprint', () => { see.disconnect(); all(); }); document.addEventListener('visibilitychange', () => document.hidden && all());
  window.CountUp = root => { see.disconnect(); all(); list = []; if (calm.matches) return;
    const now = []; root.querySelectorAll('.figs dd,.gl strong,.fp strong.num,.col .m b,.star strong,.dep dd').forEach(el => { const txt = el.textContent; if (el.childNodes.length === 1 && el.firstChild.nodeType === 3 && FIG.test(txt)) { const c = {el, txt}, b = el.getBoundingClientRect(); list.push(c); b.top < innerHeight && b.bottom > 0 && !document.hidden ? now.push(c) : see.observe(el); } }); now.forEach(begin); };
})();
