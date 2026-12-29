'use strict';
let L = 'ar'; try { L = localStorage.getItem('lang') || 'ar'; } catch (e) {}
let D, C = {}, PP = {}, PC = {};
const $ = (s, r = document) => r.querySelector(s), app = $('#app');
const T = (a, e) => L === 'ar' ? a : e;
const X = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const N = n => Number(n || 0).toLocaleString('en-US'), nm = o => T(o.ar, o.en);
const pct = (a, b) => b ? Math.round(100 * a / b) + '%' : '0%';
const who = p => L === 'ar' && p.ar ? p.ar : p.n;
const iso = s => `<bdi dir="auto">${X(s)}</bdi>`;
const safeDoi = d => 'https://doi.org/' + encodeURIComponent(d).replace(/%2F/g, '/');
const country = c => { try { return new Intl.DisplayNames([L], {type: 'region'}).of(c); } catch (e) { return c; } };

/* one line motif for each college, drawn as a repeating pattern */
const MOTIF = {
  palm: [340, 260, '<path d="M0 20C90 40 140 100 170 190C200 100 250 40 340 20M0 60C80 80 130 120 155 190M340 60C260 80 210 120 185 190"/>'],
  heart: [90, 84, '<path d="M45 66C10 44 14 18 30 18c9 0 15 8 15 14 0-6 6-14 15-14 16 0 20 26-15 48z"/>'],
  pulse: [220, 90, '<path d="M0 50h70l12-24 18 50 16-62 14 46 10-10h80"/>'],
  hex: [84, 146, '<path d="M42 2l40 23v48L42 96 2 73V25zM42 96v50M2 73l-2 1M82 73l2 1"/>'],
  wave: [120, 60, '<path d="M0 30q30-30 60 0t60 0M0 48q30-30 60 0t60 0"/>'],
  arc: [100, 70, '<path d="M8 64V36a42 30 0 0 1 84 0v28M26 64V42a24 18 0 0 1 48 0v22"/>'],
  grid: [80, 80, '<path d="M0 0h80v80H0zM0 80L80 0M40 0v80"/>'],
  node: [120, 100, '<path d="M20 24h50l26 30v34M70 24V8M20 24v50h40"/><circle cx="20" cy="24" r="5"/><circle cx="96" cy="54" r="5"/><circle cx="60" cy="74" r="5"/>'],
  orbit: [150, 130, '<ellipse cx="75" cy="65" rx="62" ry="22"/><ellipse cx="75" cy="65" rx="62" ry="22" transform="rotate(60 75 65)"/><ellipse cx="75" cy="65" rx="62" ry="22" transform="rotate(120 75 65)"/><circle cx="75" cy="65" r="5"/>'],
  steps: [90, 90, '<path d="M0 90V60h30V30h30V0h30"/>'],
  bars: [96, 90, '<path d="M8 90V56h14v34M34 90V36h14v54M60 90V14h14v76"/>'],
  book: [120, 84, '<path d="M60 22C44 10 24 10 8 16v52c16-6 36-6 52 6 16-12 36-12 52-6V16c-16-6-36-6-52 6zv52"/>'],
  star: [100, 100, '<path d="M50 12l11 27 27-11-11 27 11 27-27-11-11 27-11-27-27 11 11-27-11-27 27 11z"/>'],
  quote: [110, 84, '<path d="M12 14h40v34H34L22 62V48H12zM62 30h36v28h-8v12L78 58H62z"/>'],
  dune: [180, 70, '<path d="M0 60C40 20 70 20 100 46c26-26 54-24 80 14M0 34C30 4 60 4 90 24"/>'],
  dots: [60, 60, '<circle cx="15" cy="15" r="4"/><circle cx="45" cy="45" r="4"/>'],
};
let pid = 0;
const motif = (k, o = .2, z = 1) => { const [w, h, s] = MOTIF[k] || MOTIF.palm, i = 'm' + ++pid;
  return `<svg class="motif" aria-hidden="true"><defs><pattern id="${i}" width="${w}" height="${h}" patternUnits="userSpaceOnUse" patternTransform="scale(${z})"><g fill="none" stroke="#fff" stroke-width="1.5" stroke-opacity="${o}">${s}</g></pattern><linearGradient id="g${i}" x1="${T(1, 0)}" x2="${T(0, 1)}"><stop offset=".25" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#fff"/></linearGradient><mask id="k${i}"><rect width="100%" height="100%" fill="url(#g${i})"/></mask></defs><rect width="100%" height="100%" fill="url(#${i})" mask="url(#k${i})"/></svg>`; };
const theme = c => `--c:${c.color};--deep:${c.deep || `color-mix(in srgb, ${c.color} 52%, #0b1220)`}`;
const av = (p, s) => p.ph ? `<img class="av" src="${X(p.ph)}" width="${s}" height="${s}" alt="" loading="lazy">` :
  `<svg class="av" width="${s}" height="${s}" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="24" fill="#E6EAF0"/><circle cx="24" cy="18.5" r="8" fill="#A9B4C4"/><path d="M8.5 42.4C9.8 33.6 16 29.5 24 29.5s14.2 4.1 15.5 12.9A24 24 0 0 1 24 48a24 24 0 0 1-15.5-5.6z" fill="#A9B4C4"/></svg>`;

/* ---------- pieces ---------- */
const figs = a => `<dl class="figs">${a.map(([k, v]) => `<div><dt>${k}</dt><dd class="num">${v}</dd></div>`).join('')}</dl>`;
const baseFigs = s => figs([[T('بحث مصنف', 'Ranked papers'), N(s.p)], [T('اقتباس', 'Citations'), N(s.ci)], [T('مؤشر h', 'h-index'), N(s.h)], [T('في مجلات Q1', 'In Q1 journals'), pct(s.q[0], s.p)], [T('بمشاركة دولية', 'International'), pct(s.intl, s.p)], [T('باحث', 'Researchers'), N(s.r)], [T('براءة اختراع', 'Patents'), N(s.pat)]]);
const legend = () => `<div class="leg">${[1, 2, 3, 4].map(q => `<span><i style="background:var(--q${q})"></i>Q${q}</span>`).join('')}</div>`;
function yearChart(yq) {
  const y0 = D.first, ys = []; for (let y = y0; y <= D.last; y++) ys.push(y);
  const tot = ys.map(y => (yq[y] || [0]).reduce((a, b) => a + b, 0)), mx = Math.max(...tot, 1);
  const pw = 10 ** Math.floor(Math.log10(mx)), step = [.2, .5, 1, 2, 5].map(k => k * pw).find(s => s >= 1 && mx / s <= 5) || Math.ceil(mx / 4), top = Math.ceil(mx / step) * step;
  const W = 700, H = 290, l = 46, b = 28, t = 16, bw = (W - l) / ys.length, w = Math.min(24, bw - 6), Y = v => H - b - (H - b - t) * v / top;
  let s = ''; for (let v = 0; v <= top + 1e-9; v += step) s += `<line x1="${l}" x2="${W}" y1="${Y(v)}" y2="${Y(v)}" stroke="#E3E7ED"/><text x="${l - 8}" y="${Y(v) + 4}" text-anchor="end">${N(v)}</text>`;
  ys.forEach((y, i) => { const x = l + i * bw + (bw - w) / 2, v = yq[y] || [0, 0, 0, 0]; let acc = 0; const lastQ = v.reduce((m, n, k) => n ? k : m, -1);
    v.forEach((n, k) => { if (!n) return; const y1 = Y(acc), y2 = Y(acc + n), hh = Math.max(y1 - y2 - (acc ? 2 : 0), .6), r = k === lastQ ? Math.min(4, hh) : 0; acc += n; const by = y2 + hh;
      s += `<path d="M${x} ${by}V${y2 + r}q0-${r} ${r}-${r}h${w - 2 * r}q${r} 0 ${r} ${r}V${by}z" fill="var(--q${k + 1})"/>`; });
    if (i % 3 === (ys.length - 1) % 3) s += `<text x="${x + w / 2}" y="${H - 8}" text-anchor="middle">${y}</text>`;
    s += `<rect class="hit" x="${l + i * bw}" y="${t}" width="${bw}" height="${H - b - t}" fill="transparent" data-tip="${y}|${tot[i]}|${v.join(',')}"/>`; });
  return `<div class="panel"><h3>${T('الأبحاث حسب السنة وتصنيف المجلة', 'Papers by year and journal quartile')}</h3>${legend()}<svg class="ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="${T('أعمدة عدد الأبحاث لكل سنة', 'Papers per year')}">${s}</svg>
  <details><summary>${T('عرض الأرقام في جدول', 'Show as table')}</summary><div class="scroll"><table><tr><th>${T('السنة', 'Year')}<th class="n">Q1<th class="n">Q2<th class="n">Q3<th class="n">Q4<th class="n">${T('المجموع', 'Total')}</tr>${ys.map((y, i) => `<tr><td>${y}${(yq[y] || [0, 0, 0, 0]).map(n => `<td class="n">${n}`).join('')}<td class="n">${tot[i]}</tr>`).join('')}</table></div></details></div>`;
}
const hbars = (title, rows, sub = '') => { const m = Math.max(...rows.map(r => r[1]), 1); return `<div class="panel"><h3>${title}</h3>${sub ? `<p class="cnt">${sub}</p>` : ''}<div class="hb">${rows.map(([k, v]) => `<span>${iso(k)}</span><span class="b" style="width:${100 * v / m}%"></span><span class="num">${N(v)}</span>`).join('')}</div></div>`; };
const place = p => { const c = C[p.c], d = c.deps.find(x => x.id === p.d); return p.c === 'res' ? T('الكلية غير مذكورة في الأبحاث', 'College not stated') : nm(c) + (p.d !== 'gen' ? T('، ', ', ') + nm(d) : ''); };
const whoCell = (p, pl) => `<a class="who" href="#/r/${p.id}">${av(p, 40)}<span><b>${iso(who(p))}</b><small>${pl ? X(place(p)) : X(L === 'ar' && p.ar ? p.n : p.rank && L === 'ar' ? p.rank : '')}</small></span></a>`;
function stars(ps) {
  if (ps.length < 3) return ''; const best = f => ps.reduce((a, b) => f(b) > f(a) ? b : a), recent = ps.filter(p => p.y1 >= D.last - 4);
  const pick = [[T('الأعلى اقتباسًا', 'Most cited'), best(p => p.ci), p => N(p.ci) + ' ' + T('اقتباس', 'citations')], [T('الأعلى في مؤشر h', 'Highest h-index'), best(p => p.h), p => 'h = ' + p.h],
    [T('الأكثر نشرًا في Q1', 'Most Q1 papers'), best(p => p.q[0]), p => N(p.q[0]) + ' ' + T('بحث Q1', 'Q1 papers')]];
  if (recent.length > 2) { const b = recent.reduce((a, b) => b.ci > a.ci ? b : a); pick.push([T('الأبرز بين من بدأ النشر باسم الجامعة منذ ', 'Leading among those first publishing here since ') + (D.last - 4), b, p => N(p.ci) + ' ' + T('اقتباس', 'citations')]); }
  return `<section><h2>${T('المتميزون بحثيًا', 'Research leaders')}</h2><p class="sub">${T('محسوبة من الأبحاث المصنفة المنشورة باسم جامعة نجران.', 'Based on ranked papers signed with Najran University.')}</p><div class="star">${pick.map(([k, p, f]) => `<a href="#/r/${p.id}">${av(p, 58)}<span><small>${k}</small><b>${iso(who(p))}</b><strong>${f(p)}</strong></span></a>`).join('')}</div></section>`;
}
function peopleTable(el, ps, pl, withDept) {
  let key = 'ci', n = 25, qs = '', col = ''; const H = [['p', T('الأبحاث', 'Papers')], ['ci', T('الاقتباسات', 'Citations')], ['h', T('مؤشر h', 'h-index')], ['q1', 'Q1'], ['pat', T('البراءات', 'Patents')], ['rev', T('التحكيم', 'Reviews')], ['th', T('h الكلي', 'Overall h')]];
  const val = (p, k) => k === 'q1' ? p.q[0] : k === 'pat' ? p.pat.length : k === 'rev' ? (p.rev ? p.rev.total : 0) : p[k];
  const anyRev = D.people.some(p => p.rev), HH = H.filter(h => h[0] !== 'rev' || anyRev);
  el.innerHTML = `<div class="bar"><input type="search" placeholder="${T('ابحث باسم الباحث', 'Search by name')}" aria-label="${T('ابحث باسم الباحث', 'Search by name')}">${withDept ? `<select aria-label="${T('الكلية', 'College')}"><option value="">${T('كل الكليات', 'All colleges')}</option>${D.colleges.map(c => `<option value="${c.id}">${X(nm(c))}</option>`).join('')}</select>` : ''}</div><p class="cnt"></p><div class="scroll"><table></table></div><div class="more"></div>`;
  const draw = () => { const f = ps.filter(p => (!col || p.c === col) && (!qs || (p.n + ' ' + p.ar).toLowerCase().includes(qs))).sort((a, b) => val(b, key) - val(a, key) || b.ci - a.ci);
    $('.cnt', el).textContent = N(f.length) + ' ' + T('باحث', 'researchers');
    $('table', el).innerHTML = `<tr><th>${T('الباحث', 'Researcher')}</th>${HH.map(([k, t]) => `<th class="n" ${k === key ? 'aria-sort="descending"' : ''}><button data-k="${k}">${t}${k === key ? ' ↓' : ''}</button></th>`).join('')}</tr>` + f.slice(0, n).map(p => `<tr><td>${whoCell(p, pl)}</td>${HH.map(([k]) => `<td class="n">${k === 'rev' && !p.rev ? '–' : N(val(p, k)) + (k === 'th' && p.mix ? ' *' : '')}</td>`).join('')}</tr>`).join('');
    $('.more', el).innerHTML = f.length > n ? `<button class="btn">${T('عرض المزيد', 'Show more')}</button>` : ''; };
  el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.k) key = b.dataset.k; else n += 50; draw(); });
  el.addEventListener('input', e => { if (e.target.matches('input')) qs = e.target.value.trim().toLowerCase(); else col = e.target.value; n = 25; draw(); });
  draw();
}
const paper = p => `<article class="paper"><div class="ct"><b class="num">${N(p.c)}</b>${T('اقتباس', 'citations')}</div><div><h4 dir="auto">${p.d ? `<a href="${X(safeDoi(p.d))}" target="_blank" rel="noopener">${X(p.t)}</a>` : X(p.t)}</h4><div class="me"><span class="q q${p.q}">Q${p.q}</span>${iso(p.j)} · <span class="num">${p.y}</span></div>
  <div class="me">${p.m.map(i => PC[i]).filter(Boolean).map(r => `<a href="#/r/${r.id}">${iso(who(r))}</a>`).join(T('، ', ', '))}${p.n > p.m.length ? ` <span>${T(`(من ${p.n} مؤلفين)`, `(of ${p.n} authors)`)}</span>` : ''} · <a target="_blank" rel="noopener" href="https://scholar.google.com/scholar?q=${encodeURIComponent('"' + p.t + '"')}">Google Scholar</a></div></div></article>`;
function csv(ps, name) {
  const q = s => { s = String(s ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  const t = '\ufeff' + [['Title', 'Year', 'Journal', 'Quartile', 'Citations', 'DOI', 'Najran authors'].map(q).join(',')].concat(ps.map(p => [p.t, p.y, p.j, 'Q' + p.q, p.c, p.d, p.m.map(i => PC[i] && PC[i].n).filter(Boolean).join('; ')].map(q).join(','))).join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], {type: 'text/csv'})); a.download = name + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function papersBox(el, all, name) {
  let n = 15; const ys = [...new Set(all.map(p => p.y))].sort((a, b) => b - a);
  el.innerHTML = `<div class="bar"><input type="search" placeholder="${T('عنوان أو مجلة أو باحث', 'Title, journal or researcher')}" aria-label="${T('بحث في الأبحاث', 'Search papers')}"><select data-f="y" aria-label="${T('السنة', 'Year')}"><option value="">${T('كل السنوات', 'All years')}</option>${ys.map(y => `<option>${y}</option>`).join('')}</select><select data-f="q" aria-label="${T('التصنيف', 'Quartile')}"><option value="">${T('كل التصنيفات', 'All quartiles')}</option>${[1, 2, 3, 4].map(q => `<option value="${q}">Q${q}</option>`).join('')}</select><select data-f="s" aria-label="${T('الترتيب', 'Sort')}"><option value="c">${T('الأكثر اقتباسًا', 'Most cited')}</option><option value="y">${T('الأحدث', 'Newest')}</option></select><button class="btn" data-csv>${T('تنزيل CSV', 'Download CSV')}</button></div><p class="cnt"></p><div class="lst"></div><div class="more"></div>`;
  let f; const g = k => $(`[data-f=${k}]`, el).value;
  const draw = () => { const s = $('input', el).value.trim().toLowerCase(), y = g('y'), q = g('q'), o = g('s');
    f = all.filter(p => (!y || p.y == y) && (!q || p.q == q) && (!s || (p.t + ' ' + p.j + ' ' + p.m.map(i => PC[i] ? PC[i].n + ' ' + PC[i].ar : '').join(' ')).toLowerCase().includes(s))).sort((a, b) => o === 'y' ? b.y - a.y || b.c - a.c : b.c - a.c);
    $('.cnt', el).textContent = N(f.length) + ' ' + T('بحث', 'papers'); $('.lst', el).innerHTML = f.slice(0, n).map(paper).join(''); $('.more', el).innerHTML = f.length > n ? `<button class="btn">${T('عرض المزيد', 'Show more')}</button>` : ''; };
  el.addEventListener('input', () => { n = 15; draw(); });
  el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if ('csv' in b.dataset) csv(f, name); else { n += 30; draw(); } });
  draw();
}
const patRow = p => `<tr><td><a href="https://patents.google.com/patent/${encodeURIComponent(p.n)}/en" target="_blank" rel="noopener">${X(p.n)}</a></td><td><bdi>${X(p.t)}</bdi></td><td>${p.g ? T('ممنوحة', 'Granted') : T('طلب منشور', 'Published application')}</td><td class="n">${p.y}</td><td>${p.m.map(i => `<a href="#/r/${i}">${iso(who(PC[i]))}</a>`).join(T('، ', ', ')) || (p.inv || []).map(iso).join(T('، ', ', '))}</td></tr>`;
const patTable = ps => `<div class="scroll"><table><tr><th>${T('الرقم', 'Number')}<th>${T('العنوان', 'Title')}<th>${T('الحالة', 'Status')}<th class="n">${T('السنة', 'Year')}<th>${T('المخترعون من الجامعة', 'Inventors here')}</tr>${ps.map(patRow).join('')}</table></div>`;
const hero = (c, crumb, h, lead, extra) => `<div class="hero" style="${theme(c)}">${motif(c.motif, .42, 1)}<div class="wrap"><img class="printlogo" src="assets/logo-light.png" alt=""><p class="crumb">${crumb}</p><h1>${h}</h1>${lead ? `<p class="lead">${lead}</p>` : ''}${extra}</div></div>`;
async function papersOf(c) { if (!PP[c]) { const r = await fetch(`data/papers-${c}.json?v=${D.updated}`); if (!r.ok) throw Error(r.status); PP[c] = (await r.json()).papers; } return PP[c]; }
const reportBtn = () => `<button class="btn" data-print>${T('ملف التميز (طباعة أو PDF)', 'Excellence report (print or PDF)')}</button>`;

/* ---------- views ---------- */
function vHome() {
  const t = D.total, cs = Object.fromEntries(D.colleges.map(c => [c.id, c]));
  app.innerHTML = `<div class="hero" style="--deep:#10264A">${motif('palm', .5, 1.3)}<div class="wrap"><div class="home"><div><h1>${T('التميّز البحثي في جامعة نجران', 'Research excellence at Najran University')}</h1><p class="lead">${T(`أبحاث منسوبي الجامعة في المجلات المصنفة منذ ${D.first}، موزعة على الكليات والأقسام والباحثين.`, `Papers by the university’s researchers in ranked journals since ${D.first}, by college, department and person.`)}</p>
  <div class="find"><input type="search" id="fs" autocomplete="off" placeholder="${T('ابحث عن باحث بالاسم الإنجليزي كما يظهر في أبحاثه', 'Find a researcher by published name')}" aria-label="${T('ابحث عن باحث', 'Find a researcher')}"><div class="sug"></div></div></div><img src="assets/logo-light.png" alt="${T('شعار جامعة نجران', 'Najran University logo')}"></div>${baseFigs(t)}</div></div>
  <div class="wrap"><section id="colleges"><h2>${T('الكليات', 'Colleges')}</h2>${D.groups.map(([, a, e, ids]) => `<div class="grp"><h3>${T(a, e)}</h3><div class="cols">${ids.filter(i => cs[i]).map(i => { const c = cs[i]; return `<a class="col" style="${theme(c)}" href="#/c/${i}">${motif(c.motif, .5, .9)}<h4>${X(nm(c))}</h4><div class="m"><span><b class="num">${N(c.p)}</b>${T('بحث', 'papers')}</span><span><b class="num">${N(c.ci)}</b>${T('اقتباس', 'citations')}</span><span><b class="num">${N(c.r)}</b>${T('باحث', 'researchers')}</span></div></a>`; }).join('')}</div></div>`).join('')}</section>
  <section><h2>${T('مسار النشر', 'Publishing over time')}</h2><p class="sub">${T(`سنة ${D.last} ما زالت تُستكمل في قواعد البيانات.`, `${D.last} is still being indexed.`)}</p><div class="two">${yearChart(t.yq)}${hbars(T('أكثر الدول مشاركة في النشر', 'Top collaborating countries'), t.cc.slice(0, 10).map(([c, n]) => [country(c), n]), T('عدد الأبحاث المشتركة', 'Joint papers'))}</div></section>
  <section><h2>${T('الأعلى اقتباسًا في كل كلية', 'Most cited researcher in each college')}</h2><p class="sub">${T('من الأبحاث المصنفة المنشورة باسم جامعة نجران.', 'From ranked papers signed with Najran University.')}</p><div class="star">${D.groups.flatMap(g => g[3]).filter(i => cs[i] && i !== 'res').map(i => { const p = D.people.find(p => p.c === i); return `<a href="#/r/${p.id}" style="border-inline-start:5px solid ${cs[i].color}">${av(p, 58)}<span><small>${X(nm(cs[i]))}</small><b>${iso(who(p))}</b><small>${N(p.ci)} ${T('اقتباس', 'citations')} · h ${p.h}</small></span></a>`; }).join('')}</div></section>
  <section><h2>${T('التعاون بين الكليات', 'Collaboration between colleges')}</h2><p class="sub">${T('عدد الأبحاث التي شارك فيها باحثون من كليتين.', 'Papers co-authored by researchers from two colleges.')}</p><div class="panel scroll">${matrix()}</div></section>
  <section><h2>${T('الأبحاث الأكثر اقتباسًا', 'Most cited papers')}</h2><div class="panel">${D.top.slice(0, 10).map(paper).join('')}<div class="more"><a class="btn" href="#/papers">${T('كل الأبحاث', 'All papers')}</a></div></div></section></div>`;
  const i = $('#fs'), s = $('.sug'); i.addEventListener('input', () => { const q = i.value.trim().toLowerCase(); s.innerHTML = q.length < 2 ? '' : D.people.filter(p => (p.n + ' ' + p.ar).toLowerCase().includes(q)).slice(0, 8).map(p => `<a href="#/r/${p.id}">${iso(who(p))}<small>${X(place(p))}</small></a>`).join('') || `<a>${T('لا نتائج بهذا الاسم', 'No match')}</a>`; });
}
function matrix() {
  const cs = D.colleges.filter(c => c.id !== 'res'), M = {}; let mx = 1; D.pairs.forEach(([a, b, n]) => { M[a + b] = M[b + a] = n; mx = Math.max(mx, n); });
  const sh = c => nm(c).replace(/^كلية |^الكلية |^College of |, Sharurah/g, '');
  return `<table class="mx"><tr><td></td>${cs.map(c => `<th scope="col">${X(sh(c))}</th>`).join('')}</tr>${cs.map(r => `<tr><th scope="row">${X(sh(r))}</th>${cs.map(c => { if (r === c) return '<td style="background:#EEF1F5"></td>'; const n = M[r.id + c.id] || 0, k = Math.sqrt(n / mx); return `<td class="num" style="background:${n ? `color-mix(in srgb,#123A6B ${Math.round(8 + 92 * k)}%,#fff)` : '#fff'};color:${k > .45 ? '#fff' : '#152033'}" title="${X(sh(r))} × ${X(sh(c))}">${n || ''}</td>`; }).join('')}</tr>`).join('')}</table>`;
}
async function vUnit(cid, did) {
  const c = C[cid]; if (!c) return vHome(); const d = did && c.deps.find(x => x.id === did), u = d || c;
  const ps = D.people.filter(p => p.c === cid && (!d || p.d === did)), ids = new Set(ps.map(p => p.id));
  const th = d ? {...d, motif: c.motif} : c, home = `<a href="#/">${T('جامعة نجران', 'Najran University')}</a>`;
  app.innerHTML = hero(th, d ? `${home} ‹ <a href="#/c/${cid}">${X(nm(c))}</a>` : home, X((d && !['gen', 'none'].includes(d.id) ? T('قسم ', 'Department of ') : '') + nm(u)), cid === 'shr' ? T('كما كُتب اسمها في الأبحاث. لا تظهر في قائمة الكليات الحالية بموقع الجامعة.', 'As written in papers; not in the current list of colleges on the university site.') : cid === 'res' ? T('باحثون نشروا باسم الجامعة أو أحد مراكزها دون ذكر الكلية.', 'Researchers who signed with the university or one of its centres, without a college.') : '', baseFigs(u) + reportBtn() + (cid === 'sci' && did === 'chem' ? `<a class="btn" href="https://aaetran-ship-it.github.io/chemistry-dashboard/" target="_blank" rel="noopener">${T('لوحة قسم الكيمياء التفصيلية', 'Detailed chemistry dashboard')}</a>` : ''))
  + `<div class="wrap" style="${theme(th)}">${!d && c.deps.length > 1 ? `<section><h2>${T('الأقسام', 'Departments')}</h2><div class="cols" style="margin-top:14px">${c.deps.map(x => `<a class="dep" style="--c:${x.color}" href="#/c/${cid}/${x.id}"><h4>${X(nm(x))}</h4><dl><dt>${T('بحث', 'papers')}</dt><dd class="num">${N(x.p)}</dd><dt>${T('اقتباس', 'citations')}</dt><dd class="num">${N(x.ci)}</dd><dt>h</dt><dd class="num">${x.h}</dd><dt>${T('باحث', 'people')}</dt><dd class="num">${N(x.r)}</dd></dl></a>`).join('')}</div></section>` : ''}
  ${stars(ps)}
  <section><h2>${T('الإنتاج البحثي', 'Research output')}</h2><div class="two" style="margin-top:14px">${yearChart(u.yq)}<div style="display:grid;gap:18px">${u.f.length ? hbars(T('أبرز المجالات', 'Main fields'), u.f.slice(0, 6).map(([k, n]) => [T(FIELDS[k] || k, k), n])) : ''}${u.cc.length ? hbars(T('الدول المشاركة', 'Partner countries'), u.cc.slice(0, 6).map(([k, n]) => [country(k), n])) : ''}</div></div></section>
  <section><h2>${T('الباحثون', 'Researchers')}</h2><div class="panel" id="pt" style="margin-top:14px"></div></section>
  ${(() => { const pt = D.patents.filter(p => p.m.some(i => ids.has(i))); return pt.length ? `<section><h2>${T('براءات الاختراع', 'Patents')}</h2><div class="panel" style="margin-top:14px">${patTable(pt)}</div></section>` : ''; })()}
  <section><h2>${T('الأبحاث', 'Papers')}</h2><div class="panel" id="pb" style="margin-top:14px">${T('جارٍ التحميل…', 'Loading…')}</div></section></div>`;
  peopleTable($('#pt'), ps, !d);
  await fill($('#pb'), async el => papersBox(el, (await papersOf(cid)).filter(p => !d || p.m.some(i => ids.has(i))), 'najran-' + cid + (did ? '-' + did : '')));
}
async function fill(el, f) { try { await f(el); } catch (e) { if (el) el.textContent = T('تعذر تحميل الأبحاث. أعد تحميل الصفحة.', 'Could not load papers. Reload the page.'); console.error(e); } }
async function vPerson(id) {
  const p = PC[id]; if (!p) return vPeople(); const c = C[p.c], d = c.deps.find(x => x.id === p.d), th = {color: d.color, motif: c.motif};
  const q = encodeURIComponent, sch = p.gs ? `https://scholar.google.com/citations?user=${q(p.gs)}` : `https://scholar.google.com/scholar?q=${q(`author:"${p.n}" "Najran University"`)}`;
  const l = (u, t, copy) => `<a class="btn" target="_blank" rel="noopener" href="${u}" ${copy ? `data-copy="${X(copy)}"` : ''}>${t}</a>`;
  app.innerHTML = `<div class="hero" style="${theme(th)}">${motif(c.motif, .42)}<div class="wrap"><img class="printlogo" src="assets/logo-light.png" alt=""><p class="crumb"><a href="#/">${T('جامعة نجران', 'Najran University')}</a> ‹ <a href="#/c/${p.c}">${X(nm(c))}</a>${p.c !== 'res' ? ` ‹ <a href="#/c/${p.c}/${p.d}">${X(nm(d))}</a>` : ''}</p>
  <div class="prof">${av(p, 128)}<div><h1>${iso(who(p))}</h1><p class="lead">${p.ar && L === 'ar' ? iso(p.n) + '، ' : ''}${L === 'ar' && p.rank ? X(p.rank) + '، ' : ''}${X(place(p))}</p></div></div>
  ${figs([[T('بحث مصنف باسم الجامعة', 'Ranked papers here'), N(p.p)], [T('اقتباساتها', 'Their citations'), N(p.ci)], [T('مؤشر h منها', 'h-index from them'), p.h], ['Q1', N(p.q[0])], [T('براءة اختراع', 'Patents'), p.pat.length], ...(p.rev ? [[T('تحكيم موثق', 'Verified reviews'), N(p.rev.total)]] : []), [T('سنوات النشر', 'Years'), p.y1 === p.y2 ? p.y1 : `<bdi dir="ltr">${p.y1}–${p.y2}</bdi>`]])}
  <div class="links">${l(sch, 'Google Scholar')}${l('https://www.webofscience.com/wos/author/search', 'Web of Science', p.or_ || p.n)}${l('https://www.scopus.com/freelookup/form/author.uri', 'Scopus', p.or_ || p.n)}${p.or_ ? l('https://orcid.org/' + q(p.or_), 'ORCID') : ''}${l('https://openalex.org/' + q(p.id), 'OpenAlex')}</div></div></div>
  <div class="wrap" style="${theme(th)}"><p class="note">${T(`كامل السجل في OpenAlex (بكل الجهات وكل أنواع النشر): ${N(p.tw)} عملًا، ${N(p.tc)} اقتباسًا، مؤشر h ‏${p.th}.`, `Full OpenAlex profile (all affiliations and types): ${N(p.tw)} works, ${N(p.tc)} citations, h-index ${p.th}.`)}${p.mix ? ' ' + T('هذا السجل يضم جهات كثيرة، وقد يخلط أشخاصًا يحملون الاسم نفسه.', 'It spans many institutions and may mix people who share this name.') : ''}</p>
  <section><h2>${T('الأبحاث المصنفة', 'Ranked papers')}</h2><div id="yc" style="margin-top:14px"></div><div class="panel" id="pb" style="margin-top:18px">${T('جارٍ التحميل…', 'Loading…')}</div></section>
  ${p.pat.length ? `<section><h2>${T('براءات الاختراع', 'Patents')}</h2><div class="panel" style="margin-top:14px">${patTable(D.patents.filter(x => x.m.includes(id)))}</div></section>` : ''}
  ${p.rev ? `<section><h2>${T('التحكيم في المجلات', 'Peer review')}</h2><p class="sub">${T('من السجل العام في ORCID.', 'From the public ORCID record.')}</p>${hbars(T('المجلات', 'Journals'), p.rev.journals.slice(0, 15).map(j => [j.j, j.n]))}</section>` : ''}<section id="co"></section></div>`;
  await fill($('#pb'), async el => { const ps = (await papersOf(p.c)).filter(x => x.m.includes(id)), yq = {}; ps.forEach(x => (yq[x.y] ||= [0, 0, 0, 0])[x.q - 1]++); $('#yc').innerHTML = yearChart(yq); papersBox(el, ps, p.n.replace(/\W+/g, '-'));
    const co = {}; ps.forEach(x => x.m.forEach(i => { if (i !== id) co[i] = (co[i] || 0) + 1; })); const r = Object.entries(co).filter(([i]) => PC[i]).sort((a, b) => b[1] - a[1]).slice(0, 9);
    if (r.length) $('#co').innerHTML = `<h2>${T('أبرز المتعاونين داخل الجامعة', 'Main collaborators here')}</h2><div class="star" style="margin-top:14px">${r.map(([i, n]) => `<a href="#/r/${i}">${av(PC[i], 46)}<span><b>${iso(who(PC[i]))}</b><small>${X(place(PC[i]))}</small><small>${N(n)} ${T('بحث مشترك', 'joint papers')}</small></span></a>`).join('')}</div>`; });
}
const page = (h, p, b) => { app.innerHTML = `<div class="wrap"><section><h1 style="font-size:32px;color:var(--navy)">${h}</h1><p class="sub">${p}</p>${b}</section></div>`; };
function vPeople() { page(T('الباحثون', 'Researchers'), T('كل من نشر بحثًا مصنفًا واحدًا على الأقل باسم جامعة نجران. الأرقام من هذه الأبحاث، و«h الكلي» من كامل سجل الباحث في OpenAlex. النجمة تعني أن السجل قد يخلط أشخاصًا بالاسم نفسه.', 'Everyone with at least one ranked paper signed with Najran University. Figures come from those papers; “Overall h” is the full OpenAlex profile. An asterisk marks profiles that may mix namesakes.'), '<div class="panel" id="pt"></div>'); peopleTable($('#pt'), D.people, true, true); }
async function vPapers() { page(T('الأبحاث المصنفة', 'Ranked papers'), T('ابحث في كل الأبحاث أو نزّل النتائج.', 'Search every paper or download the results.'), `<div class="panel" id="pb">${T('جارٍ التحميل…', 'Loading…')}</div>`);
  await fill($('#pb'), async el => { const m = new Map(); (await Promise.all(D.colleges.map(c => papersOf(c.id)))).flat().forEach(p => m.set(p.i, p)); papersBox(el, [...m.values()], 'najran-papers'); }); }
function vPatents() { page(T('براءات الاختراع', 'Patents'), T(`${D.patents.length} براءة وطلبًا في Google Patents، مُنح منها ${D.total.granted}. تشمل ما يظهر باسم الجامعة مالكًا أو شريكًا، وبراءات أعضاء قسم الكيمياء المسجلة لدى جهات أخرى.`, `${D.patents.length} patents and applications in Google Patents, ${D.total.granted} granted. Includes those listed with the university as owner or co-owner, and chemistry members’ patents held elsewhere.`), `<div class="panel">${patTable(D.patents)}</div>`); }
function vMethod() { const x = D.drop, li = a => `<ul>${a.map(s => `<li>${s}</li>`).join('')}</ul>`, anyRev = D.people.some(p => p.rev);
  page(T('المنهجية وحدود البيانات', 'Method and limits'), T('آخر تحديث: ', 'Updated: ') + D.updated, `<div class="panel doc">${T(
`<h2>ما الذي يُحسب</h2>${li([`المصدر OpenAlex: ${N(D.all)} سجلًا يحمل اسم جامعة نجران منذ ${D.first}. بقي منها ${N(D.total.p)} بحثًا.`, `استُبعد ${N(x.unranked)} بحثًا في مجلات بلا ربع Q1–Q4 في ملف SCImago لعام 2025، و${N(x.not_journal)} عملًا خارج المجلات، و${N(x.type)} من التصويبات والمسودات وما شابهها.`, `استُبعد ${N(x.retracted)} بحثًا مسحوبًا، بمطابقة OpenAlex وقاعدة Retraction Watch. الأبحاث التي رفضتها المجلات لا تُنشر، فلا تظهر في أي مصدر.`, 'التصنيف هو أفضل ربع للمجلة في 2025، ويُطبق على كل السنوات. المجلة التي خرجت من Scopus قبل ذلك تُستبعد، ومعظم المجلات العربية المحلية غير مدرجة في SCImago، ولهذا تقل أرقام كليات مثل الشريعة والتربية.'])}
<h2>الباحثون والأقسام</h2>${li(['لا تستند القائمة إلى كشف رسمي بأعضاء هيئة التدريس، باستثناء قسم الكيمياء الذي روجعت أسماء أعضائه سابقًا. الباحث هنا هو من نشر باسم الجامعة، وقد يشمل ذلك طلابًا ومن انتقلوا إلى جهات أخرى.', 'الكلية والقسم مأخوذان مما كتبه الباحث في أبحاثه، مع وزن أكبر للأحدث. من لم يذكر كليته يظهر في «المراكز البحثية».', 'البحث المشترك بين كليتين يُحسب لكل منهما، ومرة واحدة في مجموع الجامعة.', `دُمج ${D.merged} سجلًا مكررًا لباحثين يتطابق فيها ORCID أو الاسم الكامل مع القسم. قد تبقى أخطاء في الأسماء المتشابهة.`])}
<h2>الاقتباسات والمحركات الأخرى</h2>${li(['الاقتباسات ومؤشر h من OpenAlex، وهي أقل عادة من Google Scholar وقد تختلف عن Web of Science وScopus.', 'لا يتيح Google Scholar استخراجًا آليًا، ويتطلب Web of Science اشتراكًا. لذلك تفتح صفحة كل باحث البحث عنه في هذه المواقع، وتنسخ رقم ORCID أو الاسم للصقه هناك.', 'البراءات من Google Patents، ورُبط المخترعون بالباحثين بتطابق الاسم.', anyRev ? 'التحكيم من سجلات ORCID العامة فقط. غياب الرقم لا يعني أن الباحث لا يحكّم.' : 'بيانات التحكيم في المجلات لم تُضف بعد.'])}`,
`<h2>What is counted</h2>${li([`Source: OpenAlex, ${N(D.all)} records signed with Najran University since ${D.first}; ${N(D.total.p)} papers kept.`, `Left out: ${N(x.unranked)} papers in journals without a Q1–Q4 quartile in SCImago’s 2025 file, ${N(x.not_journal)} works outside journals, and ${N(x.type)} corrections, preprints and similar.`, `Left out: ${N(x.retracted)} retracted papers, matched against OpenAlex and Retraction Watch. Rejections by journals are never public.`, 'The quartile is the journal’s best in 2025, applied to every year. Journals dropped by Scopus before then are left out, and most local Arabic journals are not in SCImago, which lowers figures for colleges such as Sharia and Education.'])}
<h2>Researchers and departments</h2>${li(['There is no official staff list behind this, except for Chemistry, whose members were checked earlier. A researcher is anyone who published under the university’s name, which can include students and people who have left.', 'College and department come from what authors wrote in their papers, newest weighing more.', 'A paper shared by two colleges counts for each, and once for the university.', `${D.merged} duplicate profiles were merged by ORCID, or by full name plus department. Errors may remain for similar names.`])}
<h2>Citations and other indexes</h2>${li(['Citations and h-index come from OpenAlex. They are usually lower than Google Scholar and can differ from Web of Science and Scopus.', 'Google Scholar offers no automated access and Web of Science needs a subscription, so each profile opens a search there and copies the ORCID iD or name to paste.', 'Patents come from Google Patents, linked to researchers by name.', anyRev ? 'Peer review comes from public ORCID records only.' : 'Peer-review data has not been added yet.'])}`)}</div>`); }

/* ---------- shell ---------- */
function shell() {
  document.documentElement.lang = L; document.documentElement.dir = T('rtl', 'ltr'); $('#brandt').innerHTML = T('لوحة التميّز<br>البحثي', 'Research<br>Excellence'); $('#menu').textContent = T('القائمة', 'Menu');
  $('#nav').innerHTML = [['#/', T('الرئيسية', 'Home')], ['#/people', T('الباحثون', 'Researchers')], ['#/papers', T('الأبحاث', 'Papers')], ['#/patents', T('البراءات', 'Patents')], ['#/method', T('المنهجية', 'Method')]].map(([h, t]) => `<a href="${h}">${t}</a>`).join('') + `<button id="lang">${T('English', 'العربية')}</button>`;
  $('#foot').innerHTML = `<div class="wrap"><img src="assets/logo-light.png" alt=""><p>${T('المصادر: OpenAlex وSCImago وRetraction Watch وGoogle Patents. ', 'Sources: OpenAlex, SCImago, Retraction Watch and Google Patents. ')}<a href="#/method">${T('كيف حُسبت الأرقام', 'How figures are calculated')}</a>.<br>${T('آخر تحديث: ', 'Updated: ')}${D.updated}</p></div>`;
}
let tick = 0;
async function route() {
  const [a, b, c] = location.hash.replace(/^#\/?/, '').split('/'); $('#nav').classList.remove('open'); $('#menu').setAttribute('aria-expanded', false);
  document.querySelectorAll('#nav a').forEach(x => x.getAttribute('href') === '#/' + (a && !['c', 'r'].includes(a) ? a : '') && !['c', 'r'].includes(a) ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current'));
  const k = ++tick; scrollTo({top: 0, behavior: 'instant'});
  await ({c: () => vUnit(b, c), r: () => vPerson(b), people: vPeople, papers: vPapers, patents: vPatents, method: vMethod}[a] || vHome)();
  if (k === tick) { const h = $('h1', app); document.title = (a && h ? h.textContent + ' · ' : T('التميّز البحثي · ', 'Research excellence · ')) + T('جامعة نجران', 'Najran University'); }
}
document.addEventListener('click', e => { const t = e.target;
  if (t.id === 'lang') { L = L === 'ar' ? 'en' : 'ar'; try { localStorage.setItem('lang', L); } catch (x) {} shell(); route(); }
  if (t.id === 'menu') t.setAttribute('aria-expanded', $('#nav').classList.toggle('open'));
  if (t.closest('[data-print]')) print();
  const c = t.closest('[data-copy]'); if (c && navigator.clipboard) navigator.clipboard.writeText(c.dataset.copy).then(() => { const o = $('#toast'); o.textContent = T('نُسخ للصقه في البحث: ', 'Copied to paste in the search: ') + c.dataset.copy; o.style.opacity = 1; setTimeout(() => o.style.opacity = 0, 5000); }, () => {}); });
document.addEventListener('pointermove', e => { const h = e.target.closest && e.target.closest('[data-tip]'), o = $('#tip'); if (!h) { o.style.opacity = 0; return; } const [y, t, q] = h.dataset.tip.split('|');
  o.innerHTML = `<b>${y}</b>: ${N(t)} ${T('بحث', 'papers')}<br>${q.split(',').map((n, i) => `Q${i + 1}: ${n || 0}`).join(' · ')}`; o.style.opacity = 1; o.style.left = Math.min(e.clientX + 14, innerWidth - 230) + 'px'; o.style.top = e.clientY + 14 + 'px'; });
addEventListener('hashchange', () => { route(); app.focus({preventScroll: true}); });
fetch('data/main.json', {cache: 'no-cache'}).then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).then(d => { D = d; d.colleges.forEach(c => C[c.id] = c); d.people.forEach(p => PC[p.id] = p); shell(); route(); }).catch(e => { console.error(e); app.innerHTML = '<div class="wrap load">تعذر تحميل البيانات. أعد تحميل الصفحة.</div>'; });
