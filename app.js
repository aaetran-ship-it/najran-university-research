'use strict';
let L = 'ar'; try { L = localStorage.getItem('lang') || 'ar'; } catch (e) {}
let D, C = {}, PP = {}, PC = {};
const $ = (s, r = document) => r.querySelector(s), app = $('#app');
const T = (a, e) => L === 'ar' ? a : e;
const X = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const N = n => Number(n || 0).toLocaleString('en-US'), nm = o => T(o.ar, o.en);
const pct = (a, b) => b ? Math.round(100 * a / b) + '%' : '0%';
const who = p => L === 'ar' && p.ar ? p.ar : p.n;
const other = p => p.ar && p.ar !== p.n ? (L === 'ar' ? p.n : p.ar) : '';
/* 'rk' = ranked journals only, 'al' = everything. Humanities colleges open on everything. */
const MODE = {}, HUM = c => D.groups.find(g => g[0] === 'human')[3].includes(c), modeOf = c => MODE[c] || (HUM(c) ? 'al' : 'rk');
const U = (u, m) => ({...u, ...u[m]}), pm = (p, m) => m === 'al' ? {...p, p: p.A[0], ci: p.A[1], h: p.A[2]} : p, folk = (ps, m) => ps.map(p => pm(p, m)).filter(p => p.p);
const seg = (k, m) => `<div class="seg" role="group" aria-label="${T('نطاق الأبحاث', 'Papers shown')}">${[['rk', T('المصنفة فقط', 'Ranked only')], ['al', T('كل النشر', 'All publications')]].map(([v, t]) => `<button data-mode="${v}" data-key="${k}" aria-pressed="${v === m}">${t}</button>`).join('')}</div>`;
const QN = q => q ? 'Q' + q : T('غير مصنف', 'Unranked');
const iso = s => `<bdi dir="auto">${X(s)}</bdi>`;
const fold = s => s.toLowerCase().replace(/[\u064b-\u065fـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/عبد ال/g, 'عبدال');
const safeDoi = d => 'https://doi.org/' + encodeURIComponent(d).replace(/%2F/g, '/');
const country = c => { try { return new Intl.DisplayNames([L], {type: 'region'}).of(c); } catch (e) { return c; } };

const motif = k => `<canvas class="motif" data-m="${k}" aria-hidden="true"></canvas>`;
const theme = c => `--c:${c.color};--deep:${c.deep || `color-mix(in srgb, ${c.color} 52%, #0b1220)`}`;
const av = (p, s) => p.ph ? `<img class="av" src="${X(p.ph)}" width="${s}" height="${s}" alt="" loading="lazy">` :
  `<svg class="av" width="${s}" height="${s}" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="24" fill="#E6EAF0"/><circle cx="24" cy="18.5" r="8" fill="#A9B4C4"/><path d="M8.5 42.4C9.8 33.6 16 29.5 24 29.5s14.2 4.1 15.5 12.9A24 24 0 0 1 24 48a24 24 0 0 1-15.5-5.6z" fill="#A9B4C4"/></svg>`;

/* ---------- pieces ---------- */
const figs = a => `<dl class="figs">${a.map(([k, v]) => `<div><dt>${k}</dt><dd class="num">${v}</dd></div>`).join('')}</dl>`;
const baseFigs = (s, m) => figs([...(m === 'al' ? [[T('كل النشر', 'All publications'), N(s.p)], [T('منها مصنف', 'Of which ranked'), N(s.rk.p)]] : [[T('بحث مصنف', 'Ranked papers'), N(s.rk.p)], [T('كل النشر', 'All publications'), N(s.al.p)]]), [T('اقتباس', 'Citations'), N(s.ci)], [T('مؤشر h', 'h-index'), N(s.h)], [T('في مجلات Q1', 'In Q1 journals'), pct(s.q[0], s.p)], [T('بمشاركة دولية', 'International'), pct(s.intl, s.p)], [T('باحث', 'Researchers'), N(s.r)], ...(s.pat ? [[T('براءة اختراع', 'Patents'), N(s.pat)]] : [])]);
const legend = u => `<div class="leg">${(u ? [1, 2, 3, 4, 0] : [1, 2, 3, 4]).map(q => `<span><i style="background:var(--q${q})"></i>${QN(q)}</span>`).join('')}</div>`;
/* plain: one bar per year, with no split by quartile */
function yearChart(yq, plain) {
  if (plain) yq = Object.fromEntries(Object.entries(yq).map(([y, v]) => [y, [v.reduce((a, b) => a + b, 0), 0, 0, 0, 0]]));
  const y0 = D.first, ys = []; for (let y = y0; y <= D.last; y++) ys.push(y);
  const un = Object.values(yq).some(v => v[4]), tot = ys.map(y => (yq[y] || [0]).reduce((a, b) => a + b, 0)), mx = Math.max(...tot, 1);
  const pw = 10 ** Math.floor(Math.log10(mx)), step = [.2, .5, 1, 2, 5].map(k => k * pw).find(s => s >= 1 && mx / s <= 5) || Math.ceil(mx / 4), top = Math.ceil(mx / step) * step;
  const W = 700, H = 290, l = 46, b = 28, t = 16, bw = (W - l) / ys.length, w = Math.min(24, bw - 6), Y = v => H - b - (H - b - t) * v / top;
  let s = ''; for (let v = 0; v <= top + 1e-9; v += step) s += `<line x1="${l}" x2="${W}" y1="${Y(v)}" y2="${Y(v)}" stroke="#E3E7ED"/><text x="${l - 8}" y="${Y(v) + 4}" text-anchor="end">${N(v)}</text>`;
  ys.forEach((y, i) => { const x = l + i * bw + (bw - w) / 2, v = yq[y] || [0, 0, 0, 0, 0]; let acc = 0; const lastQ = v.reduce((m, n, k) => n ? k : m, -1);
    v.forEach((n, k) => { if (!n) return; const y1 = Y(acc), y2 = Y(acc + n), hh = Math.max(y1 - y2 - (acc ? 2 : 0), .6), r = k === lastQ ? Math.min(4, hh) : 0; acc += n; const by = y2 + hh;
      s += `<path d="M${x} ${by}V${y2 + r}q0-${r} ${r}-${r}h${w - 2 * r}q${r} 0 ${r} ${r}V${by}z" fill="var(--q${(k + 1) % 5})"/>`; });
    if (i % 3 === (ys.length - 1) % 3) s += `<text x="${x + w / 2}" y="${H - 8}" text-anchor="middle">${y}</text>`;
    s += `<rect class="hit" x="${l + i * bw}" y="${t}" width="${bw}" height="${H - b - t}" fill="transparent" data-tip="${y}|${tot[i]}|${plain ? '' : v.join(',')}"/>`; });
  return `<div class="panel"><h3>${plain ? T('عدد الأبحاث في كل سنة', 'Papers per year') : T('الأبحاث حسب السنة وتصنيف المجلة', 'Papers by year and journal quartile')}</h3>${plain ? '' : legend(un)}<svg class="ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="${T('أعمدة عدد الأبحاث لكل سنة', 'Papers per year')}">${s}</svg>
  <details><summary>${T('عرض الأرقام في جدول', 'Show as table')}</summary><div class="scroll"><table><tr><th>${T('السنة', 'Year')}${plain ? '' : `<th class="n">Q1<th class="n">Q2<th class="n">Q3<th class="n">Q4<th class="n">${QN(0)}`}<th class="n">${T('المجموع', 'Total')}</tr>${ys.map((y, i) => `<tr><td>${y}${(plain ? [] : yq[y] || [0, 0, 0, 0, 0]).map(n => `<td class="n">${n}`).join('')}<td class="n">${tot[i]}</tr>`).join('')}</table></div></details></div>`;
}
const hbars = (title, rows, sub = '') => { const m = Math.max(...rows.map(r => r[1]), 1); return `<div class="panel"><h3>${title}</h3>${sub ? `<p class="cnt">${sub}</p>` : ''}<div class="hb">${rows.map(([k, v]) => `<span>${iso(k)}</span><span class="b" style="width:${100 * v / m}%"></span><span class="num">${N(v)}</span>`).join('')}</div></div>`; };
const Z = {}, place = p => { if (p.c === 'res') return p.z.length ? nm(Z[p.z[0]]) : T('جامعة نجران', 'Najran University'); const c = C[p.c], d = c.deps.find(x => x.id === p.d); return nm(c) + (p.d !== 'gen' ? T('، ', ', ') + nm(d) : ''); };
const whoCell = (p, pl) => `<a class="who" href="#/r/${p.id}">${av(p, 40)}<span><b>${iso(who(p))}</b>${other(p) ? `<small>${iso(other(p))}</small>` : ''}${pl ? `<small>${X(place(p))}</small>` : ''}</span></a>`;
function stars(ps) {
  if (ps.length < 3 || !ps.some(p => p.ci)) return ''; const best = f => ps.reduce((a, b) => f(b) > f(a) ? b : a), recent = ps.filter(p => p.y1 >= D.last - 4);
  const pick = [[T('الأعلى اقتباسًا', 'Most cited'), best(p => p.ci), p => N(p.ci) + ' ' + T('اقتباس', 'citations')], [T('الأعلى في مؤشر h', 'Highest h-index'), best(p => p.h), p => 'h = ' + p.h],
    [T('الأكثر نشرًا في Q1', 'Most Q1 papers'), best(p => p.q[0] * 1e6 + p.ci), p => N(p.q[0]) + ' ' + T('بحث Q1', 'Q1 papers')]];
  if (recent.length > 2) { const b = recent.reduce((a, b) => b.ci > a.ci ? b : a); pick.push([T('الأبرز بين من بدأ النشر باسم الجامعة منذ ', 'Leading among those first publishing here since ') + (D.last - 4), b, p => N(p.ci) + ' ' + T('اقتباس', 'citations')]); }
  return `<section><h2>${T('المتميزون بحثيًا', 'Research leaders')}</h2><p class="sub">${T('محسوبة من الأبحاث المعروضة في هذه الصفحة والمنشورة باسم جامعة نجران.', 'Based on the papers shown on this page, signed with Najran University.')}</p><div class="star">${pick.map(([k, p, f]) => `<a href="#/r/${p.id}">${av(p, 58)}<span><small>${k}</small><b>${iso(who(p))}</b><strong>${f(p)}</strong></span></a>`).join('')}</div></section>`;
}
function peopleTable(el, ps, pl, withDept) {
  let key = 'ci', n = 25, qs = '', col = ''; const H = [['p', T('الأبحاث', 'Papers')], ['ci', T('الاقتباسات', 'Citations')], ['h', T('مؤشر h', 'h-index')], ['q1', 'Q1'], ['pat', T('البراءات', 'Patents')], ['rev', T('التحكيم', 'Reviews')], ['th', T('h الكلي', 'Overall h')]];
  const val = (p, k) => k === 'q1' ? p.q[0] : k === 'pat' ? p.pat.length : k === 'rev' ? (p.rev ? p.rev.total : 0) : p[k];
  const anyRev = D.people.some(p => p.rev), HH = H.filter(h => h[0] !== 'rev' || anyRev);
  el.innerHTML = `<div class="bar"><input type="search" placeholder="${T('ابحث بالاسم العربي أو الإنجليزي', 'Search by Arabic or English name')}" aria-label="${T('ابحث باسم الباحث', 'Search by name')}">${withDept ? `<select aria-label="${T('الكلية', 'College')}"><option value="">${T('كل الكليات', 'All colleges')}</option>${D.colleges.filter(c => c.id !== 'res').map(c => `<option value="${c.id}">${X(nm(c))}</option>`).join('')}</select>` : ''}</div><p class="cnt"></p><div class="scroll"><table></table></div><div class="more"></div>`;
  const draw = () => { const f = ps.filter(p => (!col || p.c === col) && (!qs || (fold(p.n + ' ' + p.ar)).includes(qs))).sort((a, b) => val(b, key) - val(a, key) || b.ci - a.ci);
    $('.cnt', el).textContent = N(f.length) + ' ' + T('باحث', 'researchers');
    $('table', el).innerHTML = `<tr><th>${T('الباحث', 'Researcher')}</th>${HH.map(([k, t]) => `<th class="n" ${k === key ? 'aria-sort="descending"' : ''}><button data-k="${k}">${t}${k === key ? ' ↓' : ''}</button></th>`).join('')}</tr>` + f.slice(0, n).map(p => `<tr><td>${whoCell(p, pl)}</td>${HH.map(([k]) => `<td class="n">${k === 'rev' && !p.rev ? '–' : N(val(p, k)) + (k === 'th' && p.mix ? ' *' : '')}</td>`).join('')}</tr>`).join('');
    $('.more', el).innerHTML = f.length > n ? `<button class="btn">${T('عرض المزيد', 'Show more')}</button>` : ''; };
  el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.k) key = b.dataset.k; else n += 50; draw(); });
  el.addEventListener('input', e => { if (e.target.matches('input')) qs = fold(e.target.value.trim()); else col = e.target.value; n = 25; draw(); });
  draw();
}
const paper = p => `<article class="paper"><div class="ct"><b class="num">${N(p.c)}</b>${T('اقتباس', 'citations')}</div><div><h4 dir="auto">${p.d ? `<a href="${X(safeDoi(p.d))}" target="_blank" rel="noopener">${X(p.t)}</a>` : X(p.t)}</h4><div class="me"><span class="q q${p.q}">${QN(p.q)}</span>${p.j ? iso(p.j) + ' ·' : ''} <span class="num">${p.y}</span></div>
  <div class="me">${p.m.map(i => PC[i]).filter(Boolean).map(r => `<a href="#/r/${r.id}">${iso(who(r))}</a>`).join(T('، ', ', '))}${p.n > p.m.length ? ` <span>${T(`(من ${p.n} مؤلفين)`, `(of ${p.n} authors)`)}</span>` : ''} · <a target="_blank" rel="noopener" href="https://scholar.google.com/scholar?q=${encodeURIComponent('"' + p.t + '"')}">Google Scholar</a></div></div></article>`;
function csv(ps, name) {
  const q = s => { s = String(s ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  const t = '\ufeff' + [['Title', 'Year', 'Journal', 'Quartile', 'Citations', 'DOI', 'Najran authors'].map(q).join(',')].concat(ps.map(p => [p.t, p.y, p.j, p.q ? 'Q' + p.q : 'Unranked', p.c, p.d, p.m.map(i => PC[i] && PC[i].n).filter(Boolean).join('; ')].map(q).join(','))).join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], {type: 'text/csv'})); a.download = name + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function papersBox(el, all, name) {
  let n = 15; const ys = [...new Set(all.map(p => p.y))].sort((a, b) => b - a);
  el.innerHTML = `<div class="bar"><input type="search" placeholder="${T('عنوان أو مجلة أو باحث', 'Title, journal or researcher')}" aria-label="${T('بحث في الأبحاث', 'Search papers')}"><select data-f="y" aria-label="${T('السنة', 'Year')}"><option value="">${T('كل السنوات', 'All years')}</option>${ys.map(y => `<option>${y}</option>`).join('')}</select><select data-f="q" aria-label="${T('التصنيف', 'Quartile')}"><option value="">${T('كل التصنيفات', 'All quartiles')}</option>${(all.some(p => !p.q) ? [1, 2, 3, 4, 0] : [1, 2, 3, 4]).map(q => `<option value="${q}">${QN(q)}</option>`).join('')}</select><select data-f="s" aria-label="${T('الترتيب', 'Sort')}"><option value="c">${T('الأكثر اقتباسًا', 'Most cited')}</option><option value="y">${T('الأحدث', 'Newest')}</option></select><button class="btn" data-csv>${T('تنزيل CSV', 'Download CSV')}</button></div><p class="cnt"></p><div class="lst"></div><div class="more"></div>`;
  let f; const g = k => $(`[data-f=${k}]`, el).value;
  const draw = () => { const s = fold($('input', el).value.trim()), y = g('y'), q = g('q'), o = g('s');
    f = all.filter(p => (!y || p.y == y) && (!q || p.q == q) && (!s || fold((p.t + ' ' + p.j + ' ' + p.m.map(i => PC[i] ? PC[i].n + ' ' + PC[i].ar : '').join(' '))).includes(s))).sort((a, b) => o === 'y' ? b.y - a.y || b.c - a.c : b.c - a.c);
    $('.cnt', el).textContent = N(f.length) + ' ' + T('بحث', 'papers'); $('.lst', el).innerHTML = f.slice(0, n).map(paper).join(''); $('.more', el).innerHTML = f.length > n ? `<button class="btn">${T('عرض المزيد', 'Show more')}</button>` : ''; };
  el.addEventListener('input', () => { n = 15; draw(); });
  el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if ('csv' in b.dataset) csv(f, name); else { n += 30; draw(); } });
  draw();
}
const patRow = p => `<tr><td><a href="https://patents.google.com/patent/${encodeURIComponent(p.n)}/en" target="_blank" rel="noopener">${X(p.n)}</a></td><td><bdi>${X(p.t)}</bdi></td><td>${p.g ? T('ممنوحة', 'Granted') : T('طلب منشور', 'Published application')}</td><td class="n">${p.y}</td><td>${p.m.map(i => `<a href="#/r/${i}">${iso(who(PC[i]))}</a>`).join(T('، ', ', ')) || (p.inv || []).map(iso).join(T('، ', ', '))}</td></tr>`;
const patTable = ps => `<div class="scroll"><table><tr><th>${T('الرقم', 'Number')}<th>${T('العنوان', 'Title')}<th>${T('الحالة', 'Status')}<th class="n">${T('السنة', 'Year')}<th>${T('المخترعون من الجامعة', 'Inventors here')}</tr>${ps.map(patRow).join('')}</table></div>`;
const hero = (c, crumb, h, lead, extra) => `<div class="hero" style="${theme(c)}">${motif(c.id)}<div class="wrap"><img class="printlogo" src="assets/logo-light.png?v=4" alt=""><p class="crumb">${crumb}</p><h1>${h}</h1>${lead ? `<p class="lead">${lead}</p>` : ''}${extra}</div></div>`;
async function papersOf(c) { if (!PP[c]) { const r = await fetch(`data/papers-${c}.json?v=${D.build}`); if (!r.ok) throw Error(r.status); PP[c] = (await r.json()).papers; } return PP[c]; }
const reportBtn = () => `<button class="btn" data-print>${T('ملف التميز (طباعة أو PDF)', 'Excellence report (print or PDF)')}</button>`;

/* ---------- views ---------- */
function vHome() {
  const t = U(D.total, 'rk'), al = D.total.al, cs = Object.fromEntries(D.colleges.map(c => [c.id, c]));
  app.innerHTML = `<div class="hero" style="--deep:#0D2247">${motif('palm')}<div class="wrap"><div class="home"><div><h1>${T('التميّز البحثي في جامعة نجران', 'Research excellence at Najran University')}</h1><p class="lead">${T(`أبحاث منسوبي الجامعة في المجلات المصنفة منذ ${D.first}، موزعة على الكليات والأقسام والباحثين.`, `Papers by the university’s researchers in ranked journals since ${D.first}, by college, department and person.`)}</p>
  <div class="find"><input type="search" id="fs" autocomplete="off" placeholder="${T('ابحث عن باحث بالاسم العربي أو الإنجليزي', 'Find a researcher by name')}" aria-label="${T('ابحث عن باحث', 'Find a researcher')}"><div class="sug"></div></div></div><img src="assets/logo-light.png?v=4" alt="${T('شعار جامعة نجران', 'Najran University logo')}"></div>${baseFigs(t, 'rk')}</div></div>
  <div class="wrap">${glance(t)}${prints()}<section id="colleges"><h2>${T('الكليات', 'Colleges')}</h2>${collegeTree()}${D.groups.map(([, a, e, ids]) => `<div class="grp"><h3>${T(a, e)}</h3><div class="cols">${ids.filter(i => cs[i]).map(i => { const c = cs[i]; return `<a class="col" style="${theme(c)}" href="#/c/${i}">${motif(c.id)}<h4>${X(nm(c))}</h4>${HUM(i) ? `<p class="of">${T(`كل النشر، منه ${N(c.rk.p)} مصنفًا`, `All publications, ${N(c.rk.p)} ranked`)}</p>` : ''}<div class="m"><span><b class="num">${N(U(c, modeOf(i)).p)}</b>${T('بحث', 'papers')}</span><span><b class="num">${N(U(c, modeOf(i)).ci)}</b>${T('اقتباس', 'citations')}</span><span><b class="num">${N(U(c, modeOf(i)).r)}</b>${T('باحث', 'researchers')}</span></div></a>`; }).join('')}</div></div>`).join('')}</section>
  <section id="best"><h2>${T('المتميزون في كل كلية وقسم', 'Leaders in every college and department')}</h2><p class="sub">${T('الأعلى اقتباسًا والأكثر نشرًا والبحث الأبرز.', 'Most cited, most published and top paper.')}</p>${D.groups.flatMap(g => g[3]).filter(i => cs[i] && i !== 'res').map(bestOf).join('')}</section>
  <section><h2>${T('مسار النشر', 'Publishing over time')}</h2><div class="two">${yearChart(al.yq, true)}${hbars(T('أكثر الدول مشاركة في النشر', 'Top collaborating countries'), t.cc.slice(0, 10).map(([c, n]) => [country(c), n]), T('عدد الأبحاث المصنفة المشتركة', 'Joint ranked papers'))}</div></section>
  <section><h2>${T('براءات الاختراع', 'Patents')}</h2><p class="sub">${T(`${D.patents.length} براءة وطلبًا، مُنح منها ${D.total.granted}، وكل براءة مربوطة بصفحات مخترعيها من الجامعة.`, `${D.patents.length} patents and applications, ${D.total.granted} granted, each linked to its inventors’ pages.`)}</p><div class="pats">${D.patents.filter(p => p.m.length).slice(0, 6).map(p => { const f = PC[p.m[0]]; return `<article class="pat" style="--c:${C[f.c].color}"><svg width="34" height="34" viewBox="0 0 34 34" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="17" cy="13" r="9"/><path d="M11 20l-3 11 9-4 9 4-3-11M13 13l3 3 5-6"/></svg><div><h4 dir="auto"><a href="https://patents.google.com/patent/${encodeURIComponent(p.n)}/en" target="_blank" rel="noopener">${X(p.t)}</a></h4><p>${p.g ? T('ممنوحة', 'Granted') : T('طلب منشور', 'Published application')} · ${p.y} · ${X(p.n)}</p><p>${p.m.slice(0, 3).map(i => `<a href="#/r/${i}">${iso(who(PC[i]))}</a>`).join(T('، ', ', '))}</p></div></article>`; }).join('')}</div><div class="more"><a class="btn" href="#/patents">${T('كل البراءات', 'All patents')}</a></div></section>
  ${homeReviews()}
  <section><h2>${T('التعاون بين الكليات', 'Collaboration between colleges')}</h2><p class="sub">${T('عدد الأبحاث المصنفة التي شارك فيها باحثون من كليتين.', 'Ranked papers co-authored by researchers from two colleges.')}</p><div class="panel scroll">${matrix()}</div></section>
  <section><h2>${T('الأبحاث الأكثر اقتباسًا', 'Most cited papers')}</h2><div class="panel">${D.top.slice(0, 10).map(paper).join('')}<div class="more"><a class="btn" href="#/papers">${T('كل الأبحاث', 'All papers')}</a></div></div></section>
  <section id="centres"><h2>${T('المراكز البحثية', 'Research centres')}</h2><p class="sub">${T('كل مركز قائم بذاته، وباحثوه من أي كلية. اختر مركزًا لعرض أبحاثه وباحثيه.', 'Each centre stands on its own, with researchers from any college. Choose one to see its papers and people.')}</p>${centreRing()}${centreCards()}</section></div>`;
  document.querySelectorAll('.tree').forEach(branches);
  const i = $('#fs'), s = $('.sug'); i.addEventListener('input', () => { const q = fold(i.value.trim()); s.innerHTML = q.length < 2 ? '' : D.people.filter(p => fold(p.n + ' ' + p.ar).includes(q)).slice(0, 8).map(p => `<a href="#/r/${p.id}">${iso(who(p))}<small>${X(place(p))}</small></a>`).join('') || `<a>${T('لا نتائج بهذا الاسم', 'No match')}</a>`; });
}
/* leaders of one college, then of each of its departments */
/* the university in one screen: each tile opens its details */
function glance(t) {
  const sum = y => (t.yq[y] || []).slice(0, 4).reduce((a, b) => a + b, 0), ye = D.last - 1, ys = [...Array(11)].map((_, i) => ye - 10 + i), mx = Math.max(...ys.map(sum)), a = sum(ye - 10), b = sum(ye);
  const q1 = Object.values(t.yq).reduce((s, v) => s + v[0], 0), rv = revData(), p = t.tp;
  const num = (h, k, n, s) => `<a class="gl" href="${h}"><small>${k}</small><strong class="num">${n}</strong><p>${s}</p></a>`;
  return `<section id="glance"><h2>${T('التميّز البحثي في لمحة', 'Research excellence at a glance')}</h2><div class="gls">
  <a class="gl big" href="#/papers"><small>${T('نمو النشر في المجلات المصنفة', 'Growth in ranked papers')}</small><strong class="num">${N(Math.round(b / a))}×</strong><p>${T(`من ${N(a)} بحثًا في ${ye - 10} إلى ${N(b)} في ${ye}`, `From ${N(a)} papers in ${ye - 10} to ${N(b)} in ${ye}`)}</p><div class="gb" aria-hidden="true">${ys.map(y => `<i style="height:${Math.max(3, 100 * sum(y) / mx)}%"><u>${y % 5 === 0 ? y : ''}</u></i>`).join('')}</div></a>
  ${num('#/papers', T('مشاركة دولية', 'International work'), Math.round(100 * t.intl / t.p) + '%', T('من الأبحاث المصنفة مع باحثين من خارج المملكة', 'of ranked papers written with researchers abroad'))}
  ${num('#/papers', T('مؤشر h للجامعة', 'University h-index'), t.h, T(`${N(t.h)} بحثًا لكل منها ${N(t.h)} اقتباسًا على الأقل`, `${N(t.h)} papers with at least ${N(t.h)} citations each`))}
  ${num('#/papers', T('في مجلات الربع الأول Q1', 'In Q1 journals'), N(q1), T(`بحثًا، أي ${Math.round(100 * q1 / t.p)}% من الأبحاث المصنفة`, `papers, ${Math.round(100 * q1 / t.p)}% of ranked papers`))}
  ${num('#/patents', T('براءات الاختراع', 'Patents'), N(D.patents.length), T(`براءة وطلبًا، مُنح منها ${D.total.granted}`, `patents and applications, ${D.total.granted} granted`))}
  <div class="gl wide"><small>${T('البحث الأعلى اقتباسًا', 'Most cited paper')}</small><b dir="auto">${p.d ? `<a href="${X(safeDoi(p.d))}" target="_blank" rel="noopener">${X(p.t)}</a>` : X(p.t)}</b><p class="num">${N(p.c)} ${T('اقتباس', 'citations')} · ${p.y} · ${QN(p.q)}</p></div>
  ${rv.ps.length ? num('#/reviews', T('تحكيم الأبحاث', 'Peer review'), N(rv.n), T(`مرة تحكيم قام بها ${N(rv.ps.length)} باحثًا`, `reviews by ${N(rv.ps.length)} researchers`)) : ''}
  ${num('#/centres', T('المراكز البحثية', 'Research centres'), N(D.centres.length), T('مراكز معتمدة في الجامعة', 'official centres of the university'))}
  </div></section>`;
}
/* what each college is strongest at: its best rank among the colleges over measures that are comparable (ranked papers for all) */
function prints() {
  const cs = D.groups.flatMap(g => g[3]).map(i => C[i]).filter(c => c && c.id !== 'res'), rev = {}, yr = (c, a, b) => { let s = 0; for (let y = a; y <= b; y++) s += (c.rk.yq[y] || []).slice(0, 4).reduce((x, z) => x + z, 0); return s; }, e = D.last - 1;
  revData().ps.forEach(p => rev[p.c] = (rev[p.c] || 0) + p.rev.total);
  const share = (n, c) => c.rk.p >= 50 ? n / c.rk.p : 0, pc = v => Math.round(100 * v) + '%';
  const M = [
    [c => c.rk.p, N, T('عدد الأبحاث المصنفة', 'ranked papers'), T('بحث مصنف', 'ranked papers')],
    [c => c.pat, N, T('براءات الاختراع', 'patents'), T('براءة وطلب براءة', 'patents and applications')],
    [c => share(c.rk.q[0], c), pc, T('نسبة النشر في Q1', 'share of papers in Q1'), T('من أبحاثها المصنفة في مجلات Q1', 'of its ranked papers are in Q1 journals')],
    [c => c.rk.p >= 50 ? c.rk.ci / c.rk.p : 0, v => v.toFixed(1), T('متوسط الاقتباس للبحث', 'citations per paper'), T('اقتباس لكل بحث في المتوسط', 'citations per paper on average')],
    [c => share(c.rk.intl, c), pc, T('المشاركة الدولية', 'international work'), T('من أبحاثها بمشاركة دولية', 'of its papers are international')],
    [c => yr(c, e - 5, e - 3) >= 20 ? yr(c, e - 2, e) / yr(c, e - 5, e - 3) : 0, v => v.toFixed(1) + '×', T('نمو النشر', 'growth'), T(`نشرها في ${e - 2}–${e} مقارنة بالسنوات الثلاث قبلها`, `papers in ${e - 2}–${e} against the three years before`)],
    [c => rev[c.id] || 0, N, T('تحكيم الأبحاث', 'peer review'), T('مرة تحكيم موثقة', 'recorded reviews')],
    [c => c.rk.p >= 50 && c.rk.r ? c.rk.p / c.rk.r : 0, v => v.toFixed(1), T('عدد الأبحاث لكل باحث', 'papers per researcher'), T('بحث لكل باحث في المتوسط', 'papers per researcher on average')]];
  const cand = []; M.forEach((m, k) => cs.map(c => [c, m[0](c)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).forEach(([c, v], r, all) => cand.push({c, k, v, r: all.findIndex(x => x[1] === v)})));
  const got = {}, used = {}, firsts = {}; cand.filter(x => x.r === 0).forEach(x => firsts[x.c.id] = (firsts[x.c.id] || 0) + 1);
  // colleges with fewer first places choose first, so that each first place goes where it says most
  cand.filter(x => x.r < 3).sort((a, b) => a.r - b.r || (firsts[a.c.id] || 0) - (firsts[b.c.id] || 0) || a.k - b.k).forEach(x => { if (!got[x.c.id] && !used[x.k + '-' + x.r]) { got[x.c.id] = x; used[x.k + '-' + x.r] = 1; } });
  const O = [T('الأولى بين الكليات في', 'First among colleges in'), T('الثانية بين الكليات في', 'Second among colleges in'), T('الثالثة بين الكليات في', 'Third among colleges in')];
  return `<section id="prints"><h2>${T('بصمة كل كلية', 'What each college stands out for')}</h2><p class="sub">${T('أقوى ما تتميز به كل كلية مقارنة ببقية الكليات، مع أقسامها وتخصصاتها الأكثر نشرًا.', 'Each college’s strongest point against the others, with its most active departments and fields.')}</p><div class="fps">${cs.map(c => {
    const g = got[c.id], s = U(c, modeOf(c.id)), f = s.f[0], fn = x => T(FIELDS[x] || x, x), ds = c.deps.filter(d => !['gen', 'none'].includes(d.id)).map(d => U(d, modeOf(c.id))).filter(d => d.p).sort((a, b) => b.p - a.p).slice(0, 3), row = (k, a) => a.length ? `<dt>${k}</dt><dd>${a.map(([n, v]) => `<span>${X(n)} <b class="num">${N(v)}</b></span>`).join('')}</dd>` : '';
    return `<a class="fp" style="${theme(c)}" href="#/c/${c.id}">${motif(c.id)}<h3>${X(nm(c))}</h3>${g ? `<em>${O[g.r]} ${M[g.k][2]}</em><strong class="num">${M[g.k][1](g.v)}</strong><p>${M[g.k][3]}</p>` : f ? `<em>${T('أبرز مجالاتها البحثية', 'Leading research field')}</em><strong class="tx">${X(fn(f[0]))}</strong><p class="num">${N(f[1])} ${T('بحث', 'papers')}</p>` : ''}<dl>${row(T('الأقسام الأكثر نشرًا', 'Most active departments'), ds.map(d => [nm(d), d.p]))}${row(T('أبرز التخصصات', 'Leading fields'), s.f.slice(g ? 0 : 1, g ? 2 : 3).map(x => [fn(x[0]), x[1]]))}</dl></a>`; }).join('')}</div></section>`;
}
function leaders(u, ps, m) {
  const f = folk(ps, m); if (!f.length) return ''; const top = k => f.reduce((a, b) => b[k] > a[k] || (b[k] === a[k] && b.ci > a.ci) ? b : a), a = top('ci'), b = top('p'), p = U(u, m).tp;
  const w = (k, r, v) => `<a class="ld" href="#/r/${r.id}">${av(r, 44)}<span><small>${k}</small><b>${iso(who(r))}</b><small class="num">${v}</small></span></a>`;
  return `<div class="lds">${a.ci ? w(T('الأعلى اقتباسًا', 'Most cited'), a, N(a.ci) + ' ' + T('اقتباس', 'citations') + ' · h ' + a.h) : ''}${w(T('الأكثر نشرًا', 'Most published'), b, N(b.p) + ' ' + T('بحث', 'papers'))}${p && p.c ? `<div class="ld"><span><small>${T('البحث الأعلى اقتباسًا', 'Most cited paper')}</small><b dir="auto">${p.d ? `<a href="${X(safeDoi(p.d))}" target="_blank" rel="noopener">${X(p.t)}</a>` : X(p.t)}</b><small class="num">${N(p.c)} ${T('اقتباس', 'citations')} · ${p.y} · ${QN(p.q)}</small></span></div>` : ''}</div>`;
}
function deptRow(i, d, ps, m) {
  const f = folk(ps, m), top = k => f.reduce((a, b) => b[k] > a[k] || (b[k] === a[k] && b.ci > a.ci) ? b : a), p = U(d, m).tp, a = f.length && top('ci'), b = f.length && top('p');
  const w = (r, v) => `<a href="#/r/${r.id}">${iso(who(r))}</a> <small class="num">${v}</small>`;
  return `<tr><th scope="row" style="--c:${d.color}"><a href="#/c/${i}/${d.id}">${X(nm(d))}</a><td data-k="${T('الأعلى اقتباسًا', 'Most cited')}">${a && a.ci ? w(a, N(a.ci) + ' ' + T('اقتباس', 'citations')) : '–'}<td data-k="${T('الأكثر نشرًا', 'Most published')}">${b ? w(b, N(b.p) + ' ' + T('بحث', 'papers')) : '–'}<td data-k="${T('البحث الأعلى اقتباسًا', 'Most cited paper')}">${p && p.c ? `<span class="pt" dir="auto">${p.d ? `<a href="${X(safeDoi(p.d))}" target="_blank" rel="noopener">${X(p.t)}</a>` : X(p.t)}</span><small class="num">${N(p.c)} ${T('اقتباس', 'citations')}</small>` : '–'}</tr>`;
}
function bestOf(i) {
  const c = C[i], m = modeOf(i), ps = D.people.filter(p => p.c === i), ds = c.deps.filter(d => d.id !== 'gen' && d[m].p);
  return `<div class="best" style="${theme(c)}"><h3><a href="#/c/${i}">${X(nm(c))}</a>${m === 'al' ? `<small>${T('كل النشر', 'All publications')}</small>` : ''}</h3>${leaders(c, ps, m)}${ds.length ? `<table class="bt"><tr><th>${T('القسم', 'Department')}<th>${T('الأعلى اقتباسًا', 'Most cited')}<th>${T('الأكثر نشرًا', 'Most published')}<th>${T('البحث الأعلى اقتباسًا', 'Most cited paper')}</tr>${ds.map(d => deptRow(i, d, ps.filter(p => p.d === d.id), m)).join('')}</table>` : ''}</div>`;
}
/* sideways diagram: colleges, their groups, each college, then its named departments. Right to left in Arabic, left to right in English */
function collegeTree() {
  const gs = D.groups.map(([, a, e, ids]) => [T(a, e), ids.map(i => C[i]).filter(Boolean)]).filter(g => g[1].length);
  const one = c => { const m = modeOf(c.id), ds = c.deps.filter(d => !['gen', 'none'].includes(d.id) && U(d, m).p);
    return `<div class="tc" style="${theme(c)}"><a class="tl" href="#/c/${c.id}"><span class="ti">${motif('i-' + c.id)}</span><b>${X(nm(c))}</b><span class="tn num">${N(U(c, m).p)} ${T('بحث', 'papers')}</span></a><div class="td">${ds.map(d => `<a href="#/c/${c.id}/${d.id}">${X(nm(d))}</a>`).join('')}</div></div>`; };
  return `<div class="tree"><svg aria-hidden="true"></svg><div class="tr"><b>${T('الكليات', 'Colleges')}</b></div><div class="tgs">${gs.map(([g, cs]) => `<div class="tg"><div class="th"><b>${g}</b></div><div class="tls">${cs.map(one).join('')}</div></div>`).join('')}</div></div>`;
}
/* the curves are measured from the boxes, so they fit any width, language and direction */
function branches(el) {
  const svg = el.querySelector('svg'); let last = '';
  const draw = () => {
    const o = el.getBoundingClientRect(), W = el.clientWidth, H = el.clientHeight, L0 = o.left + el.clientLeft, T0 = o.top + el.clientTop, rtl = document.documentElement.dir === 'rtl', s = rtl ? -1 : 1; if (!W || last === W + '|' + H) return; last = W + '|' + H;
    const box = e => { const r = e.getBoundingClientRect(); return {in: (rtl ? r.right : r.left) - L0, out: (rtl ? r.left : r.right) - L0, y: r.top - T0 + r.height / 2, b: r.bottom - T0}; };
    const narrow = innerWidth < 1000, P = [], side = (a, q) => { const k = Math.abs(q.in - a.out) * .55; return `M${a.out} ${a.y}C${a.out + s * k} ${a.y} ${q.in - s * k} ${q.y} ${q.in} ${q.y}`; };
    // on narrow screens each level hangs under the one before, a step further in
    const under = (a, q) => { const x = a.in + s * 16; return `M${x} ${a.b}V${q.y - 12}Q${x} ${q.y} ${x + s * 10} ${q.y}H${q.in}`; }, path = narrow ? under : side;
    // when lines share a trunk only the longest one carries the moving dots
    const fan = (a, qs, c, w) => qs.forEach((q, i) => P.push([path(a, q), c, w, !narrow || i === qs.length - 1]));
    const r = box(el.querySelector('.tr')), G = [...el.querySelectorAll('.tg')]; fan(r, G.map(g => box(g.querySelector('.th'))), 'var(--gold)', 4);
    G.forEach(g => { const h = box(g.querySelector('.th')), cs = [...g.querySelectorAll('.tc')];
      if (narrow) fan(h, cs.map(c => box(c.querySelector('.tl'))), '#1D3F72', 3); else cs.forEach(c => fan(h, [box(c.querySelector('.tl'))], getComputedStyle(c).getPropertyValue('--c'), 3));
      cs.forEach(c => { const rows = []; [...c.querySelectorAll('.td a')].map(box).forEach(q => { if (!rows.some(z => Math.abs(z.y - q.y) < 6)) rows.push(q); }); fan(box(c.querySelector('.tl')), rows, getComputedStyle(c).getPropertyValue('--c'), 2); }); });
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = P.map(([d, c, w, dots], i) => `<path d="${d}" stroke="${c}" stroke-width="${w}" ${narrow ? '' : 'opacity=".42"'}/>${dots ? `<path class="fl" d="${d}" stroke="${narrow ? '#fff' : c}" stroke-width="${narrow ? w : w + 3}" style="animation-delay:-${(i * .7) % 3}s"/>` : ''}`).join('');
  };
  draw(); new ResizeObserver(draw).observe(el);
}
/* the centres stand around one circle */
function centreRing() {
  const P = [[1, -1], [-1, -1], [-1, 1], [1, 1]], s = T(1, -1), zs = D.centres, k = 70.7;
  return `<div class="ring"><div class="rg"><svg viewBox="-110 -110 220 220" aria-hidden="true"><circle class="r0" r="100"/><circle class="r1" r="100"/>${zs.map((z, i) => { const [x, y] = P[i % 4], q = `x2="${x * s * k}" y2="${y * k}" stroke="${z.color}"`; return `<line ${q}/><line class="fl" ${q}/>`; }).join('')}</svg><div class="rh"><b>${T('المراكز<br>البحثية', 'Research<br>centres')}</b></div>${zs.map((z, i) => { const [x, y] = P[i % 4]; return `<a class="rc" style="${theme(z)};--x:${x * s};--y:${y};animation-delay:-${i * 1.6}s" href="#/z/${z.id}"><span class="ti">${motif('i-' + z.id)}</span><b>${X(nm(z))}</b><span class="num">${N(z.al.p)} ${T('بحث', 'papers')}</span></a>`; }).join('')}</div></div>`;
}
/* research centres as cards, in the same form as the colleges */
function centreCards() {
  const card = z => { const f = z.al.f[0]; return `<a class="col" style="${theme(z)}" href="#/z/${z.id}">${motif(z.id)}<h4>${X(nm(z))}</h4>${f ? `<p class="of">${T('أبرز مجالاته: ', 'Leading field: ')}${X(T(FIELDS[f[0]] || f[0], f[0]))}</p>` : ''}<div class="m"><span><b class="num">${N(z.al.p)}</b>${T('بحث', 'papers')}</span><span><b class="num">${N(z.al.ci)}</b>${T('اقتباس', 'citations')}</span><span><b class="num">${N(z.al.r)}</b>${T('باحث', 'researchers')}</span></div></a>`; };
  return `<div class="grp"><div class="cols cz">${D.centres.map(card).join('')}</div></div>`;
}
async function vCentre(id) {
  const z = Z[id]; if (!z) return vHome(); const key = 'z-' + id, m = MODE[key] || 'al', S = U(z, m), o = m === 'al' ? 3 : 0;
  const ps = Object.entries(z.m).map(([i, v]) => ({...PC[i], p: v[o], ci: v[o + 1], h: v[o + 2], q: [v[6], 0, 0, 0]})).filter(p => p.p).sort((a, b) => b.ci - a.ci);
  app.innerHTML = hero(z, `<a href="#/">${T('جامعة نجران', 'Najran University')}</a> ‹ <a href="#/centres">${T('المراكز البحثية', 'Research centres')}</a>`, X(nm(z)), (L === 'ar' ? iso(z.en) : iso(z.ar)) + (z.was ? `<br>${T('الاسم السابق: ', 'Formerly: ')}${X(T(...z.was))}` : ''), baseFigs(S, m) + seg(key, m) + reportBtn())
  + `<div class="wrap" style="${theme(z)}">${stars(ps)}
  <section><h2>${T('الإنتاج البحثي', 'Research output')}</h2><div class="two" style="margin-top:14px">${yearChart(S.yq)}<div style="display:grid;gap:18px">${z.cols.length ? hbars(T('كليات باحثي المركز', 'Researchers by college'), z.cols.map(([c, n]) => [nm(C[c]), n]), T('عدد الباحثين الذين نشروا باسم المركز', 'People who published under the centre')) : ''}${S.f.length ? hbars(T('أبرز المجالات', 'Main fields'), S.f.map(([k, n]) => [T(FIELDS[k] || k, k), n])) : ''}</div></div></section>
  <section><h2>${T('الباحثون', 'Researchers')}</h2><p class="sub">${T('الأبحاث والاقتباسات ومؤشر h وQ1 هنا مما نُشر باسم المركز فقط.', 'Papers, citations, h-index and Q1 here cover only work published under the centre.')}</p><div class="panel" id="pt"></div></section>
  <section><h2>${T('الأبحاث', 'Papers')}</h2><div class="panel" id="pb" style="margin-top:14px">${T('جارٍ التحميل…', 'Loading…')}</div></section></div>`;
  peopleTable($('#pt'), ps, true);
  await fill($('#pb'), async el => papersBox(el, (await papersOf(key)).filter(p => m === 'al' || p.q), 'najran-centre-' + id));
}
function matrix() {
  const cs = D.colleges.filter(c => c.id !== 'res'), M = {}; let mx = 1; D.pairs.forEach(([a, b, n]) => { M[a + b] = M[b + a] = n; mx = Math.max(mx, n); });
  const sh = c => nm(c).replace(/^كلية |^الكلية |^College of |, Sharurah/g, '');
  return `<table class="mx"><tr><td></td>${cs.map(c => `<th scope="col">${X(sh(c))}</th>`).join('')}</tr>${cs.map(r => `<tr><th scope="row">${X(sh(r))}</th>${cs.map(c => { if (r === c) return '<td style="background:#EEF1F5"></td>'; const n = M[r.id + c.id] || 0, k = Math.sqrt(n / mx); return `<td class="num" style="background:${n ? `color-mix(in srgb,#123A6B ${Math.round(8 + 92 * k)}%,#fff)` : '#fff'};color:${k > .45 ? '#fff' : '#152033'}" title="${X(sh(r))} × ${X(sh(c))}">${n || ''}</td>`; }).join('')}</tr>`).join('')}</table>`;
}
async function vUnit(cid, did) {
  const c = C[cid]; if (!c || cid === 'res') return vHome(); const d = did && c.deps.find(x => x.id === did), u = d || c;
  const m = modeOf(cid), S = U(u, m), ps = folk(D.people.filter(p => p.c === cid && (!d || p.d === did)), m), ids = new Set(ps.map(p => p.id));
  const th = d ? {...d, id: c.id} : c, home = `<a href="#/">${T('جامعة نجران', 'Najran University')}</a>`;
  app.innerHTML = hero(th, d ? `${home} ‹ <a href="#/c/${cid}">${X(nm(c))}</a>` : home, X((d && !['gen', 'none'].includes(d.id) ? T('قسم ', 'Department of ') : '') + nm(u)), cid === 'shr' ? T('كما كُتب اسمها في الأبحاث. لا تظهر في قائمة الكليات الحالية بموقع الجامعة.', 'As written in papers; not in the current list of colleges on the university site.') : '', baseFigs(S, m) + seg(cid, m) + reportBtn() + (cid === 'sci' && did === 'chem' ? `<a class="btn" href="https://aaetran-ship-it.github.io/chemistry-dashboard/" target="_blank" rel="noopener">${T('لوحة قسم الكيمياء التفصيلية', 'Detailed chemistry dashboard')}</a>` : ''))
  + `<div class="wrap" style="${theme(th)}">${!d && c.deps.length > 1 ? `<section><h2>${T('الأقسام', 'Departments')}</h2><div class="cols" style="margin-top:14px">${c.deps.map(x => U(x, m)).filter(x => x.p).map(x => `<a class="dep" style="--c:${x.color}" href="#/c/${cid}/${x.id}"><h4>${X(nm(x))}</h4><dl><dt>${T('بحث', 'papers')}</dt><dd class="num">${N(x.p)}</dd><dt>${T('اقتباس', 'citations')}</dt><dd class="num">${N(x.ci)}</dd><dt>h</dt><dd class="num">${x.h}</dd><dt>${T('باحث', 'people')}</dt><dd class="num">${N(x.r)}</dd></dl></a>`).join('')}</div></section>` : ''}
  ${stars(ps)}
  ${(() => { const pt = D.patents.filter(p => p.m.some(i => ids.has(i))); return pt.length ? `<section><h2>${T('براءات الاختراع', 'Patents')}</h2><div class="panel" style="margin-top:14px">${patTable(pt)}</div></section>` : ''; })()}
  <section><h2>${T('الإنتاج البحثي', 'Research output')}</h2><div class="two" style="margin-top:14px">${yearChart(S.yq)}<div style="display:grid;gap:18px">${S.f.length ? hbars(T('أبرز المجالات', 'Main fields'), S.f.slice(0, 6).map(([k, n]) => [T(FIELDS[k] || k, k), n])) : ''}${S.cc.length ? hbars(T('الدول المشاركة', 'Partner countries'), S.cc.slice(0, 6).map(([k, n]) => [country(k), n])) : ''}</div></div></section>
  <section><h2>${T('الباحثون', 'Researchers')}</h2><div class="panel" id="pt" style="margin-top:14px"></div></section>
  <section><h2>${T('الأبحاث', 'Papers')}</h2><div class="panel" id="pb" style="margin-top:14px">${T('جارٍ التحميل…', 'Loading…')}</div></section></div>`;
  peopleTable($('#pt'), ps, !d);
  await fill($('#pb'), async el => papersBox(el, (await papersOf(cid)).filter(p => m === 'al' || p.q).filter(p => !d || p.m.some(i => ids.has(i))), 'najran-' + cid + (did ? '-' + did : '')));
}
async function fill(el, f) { try { await f(el); } catch (e) { if (el) el.textContent = T('تعذر تحميل الأبحاث. أعد تحميل الصفحة.', 'Could not load papers. Reload the page.'); console.error(e); } }
async function vPerson(id) {
  const P0 = PC[id]; if (!P0) return vPeople(); const m = MODE[P0.c] || (HUM(P0.c) || !P0.p ? 'al' : 'rk'), p = pm(P0, m), c = C[p.c], d = c.deps.find(x => x.id === p.d), z0 = p.c === 'res' && Z[p.z[0]], th = z0 ? z0 : {color: d.color, id: c.id};
  const q = encodeURIComponent, sch = p.ln.gsu ? X(p.ln.gsu) : p.gs ? `https://scholar.google.com/citations?user=${q(p.gs)}` : `https://scholar.google.com/scholar?q=${q(`author:"${who(p)}"`)}`;
  const l = (u, t, copy) => `<a class="btn" target="_blank" rel="noopener" href="${u}" ${copy ? `data-copy="${X(copy)}"` : ''}>${t}</a>`;
  app.innerHTML = `<div class="hero" style="${theme(th)}">${motif(th.id)}<div class="wrap"><img class="printlogo" src="assets/logo-light.png?v=4" alt=""><p class="crumb"><a href="#/">${T('جامعة نجران', 'Najran University')}</a>${p.c !== 'res' ? ` ‹ <a href="#/c/${p.c}">${X(nm(c))}</a> ‹ <a href="#/c/${p.c}/${p.d}">${X(nm(d))}</a>` : ''}</p>
  <div class="prof">${av(p, 128)}<div><h1>${iso(who(p))}</h1><p class="lead">${other(p) ? iso(other(p)) + T('، ', ', ') : ''}${L === 'ar' && p.rank ? X(p.rank) + '، ' : ''}${X(place(p))}</p>${p.z.length ? `<p class="zl">${T('نشر باسم:', 'Published under:')} ${p.z.map(i => `<a href="#/z/${i}">${X(nm(Z[i]))}</a>`).join(T('، ', ', '))}</p>` : ''}</div></div>
  ${figs([[m === 'al' ? T('كل النشر باسم الجامعة', 'All publications here') : T('بحث مصنف باسم الجامعة', 'Ranked papers here'), N(p.p)], [T('اقتباساتها', 'Their citations'), N(p.ci)], [T('مؤشر h منها', 'h-index from them'), p.h], ['Q1', N(p.q[0])], [T('براءة اختراع', 'Patents'), p.pat.length], ...(p.rev ? [[T('تحكيم موثق', 'Verified reviews'), N(p.rev.total)]] : []), [T('سنوات النشر', 'Years'), p.y1 === p.y2 ? p.y1 : `<bdi dir="ltr">${p.y1}–${p.y2}</bdi>`]])}
  <div class="links">${l(sch, 'Google Scholar')}${p.ln.ws ? l('https://www.webofscience.com/wos/author/record/' + q(p.ln.ws), 'Web of Science') : l('https://www.webofscience.com/wos/author/search', 'Web of Science', p.or_ || p.n)}${p.ln.sc ? l('https://www.scopus.com/authid/detail.uri?authorId=' + q(p.ln.sc), 'Scopus') : l('https://www.scopus.com/freelookup/form/author.uri', 'Scopus', p.or_ || p.n)}${p.or_ ? l('https://orcid.org/' + q(p.or_), 'ORCID') : ''}${p.id[0] === 'A' ? l('https://openalex.org/' + q(p.id), 'OpenAlex') : ''}</div>${seg(p.c, m)}</div></div>
  <div class="wrap" style="${theme(th)}">${p.id[0] !== 'A' ? '' : `<p class="note">${T(`كامل السجل في OpenAlex (بكل الجهات وكل أنواع النشر): ${N(p.tw)} عملًا، ${N(p.tc)} اقتباسًا، مؤشر h ‏${p.th}.`, `Full OpenAlex profile (all affiliations and types): ${N(p.tw)} works, ${N(p.tc)} citations, h-index ${p.th}.`)}${p.mix ? ' ' + T('هذا السجل يضم جهات كثيرة، وقد يخلط أشخاصًا يحملون الاسم نفسه.', 'It spans many institutions and may mix people who share this name.') : ''}</p>`}
  ${p.pat.length ? `<section><h2>${T('براءات الاختراع', 'Patents')}</h2><div class="panel" style="margin-top:14px">${patTable(D.patents.filter(x => x.m.includes(id)))}</div></section>` : ''}
  <section><h2>${m === 'al' ? T('الأبحاث', 'Papers') : T('الأبحاث المصنفة', 'Ranked papers')}</h2><div id="yc" style="margin-top:14px"></div><div class="panel" id="pb" style="margin-top:18px">${T('جارٍ التحميل…', 'Loading…')}</div></section>
  ${p.rev ? `<section><h2>${T('التحكيم في المجلات', 'Peer review')}</h2><p class="sub">${T('من السجل العام في ORCID.', 'From the public ORCID record.')}</p>${hbars(T('المجلات', 'Journals'), p.rev.journals.slice(0, 15).map(j => [j.j, j.n]))}</section>` : ''}<section id="co"></section></div>`;
  await fill($('#pb'), async el => { const ps = (await papersOf(p.c)).filter(x => x.m.includes(id) && (m === 'al' || x.q)), yq = {}; ps.forEach(x => (yq[x.y] ||= [0, 0, 0, 0, 0])[(x.q || 5) - 1]++); $('#yc').innerHTML = yearChart(yq); papersBox(el, ps, p.n.replace(/\W+/g, '-'));
    const co = {}; ps.forEach(x => x.m.forEach(i => { if (i !== id) co[i] = (co[i] || 0) + 1; })); const r = Object.entries(co).filter(([i]) => PC[i]).sort((a, b) => b[1] - a[1]).slice(0, 9);
    if (r.length) $('#co').innerHTML = `<h2>${T('أبرز المتعاونين داخل الجامعة', 'Main collaborators here')}</h2><div class="star" style="margin-top:14px">${r.map(([i, n]) => `<a href="#/r/${i}">${av(PC[i], 46)}<span><b>${iso(who(PC[i]))}</b><small>${X(place(PC[i]))}</small><small>${N(n)} ${T('بحث مشترك', 'joint papers')}</small></span></a>`).join('')}</div>`; });
}
const page = (h, p, b) => { app.innerHTML = `<div class="wrap"><section><h1 style="font-size:32px;color:var(--navy)">${h}</h1><p class="sub">${p}</p>${b}</section></div>`; };
function vPeople() { const m = MODE.people || 'rk'; page(T('الباحثون', 'Researchers'), T('كل من نشر باسم جامعة نجران. الأرقام من الأبحاث المنشورة باسمها، و«h الكلي» من كامل سجل الباحث في OpenAlex. النجمة تعني أن السجل قد يخلط أشخاصًا بالاسم نفسه.', 'Everyone who published under Najran University’s name. Figures come from those papers; “Overall h” is the full OpenAlex profile. An asterisk marks profiles that may mix namesakes.'), seg('people', m) + '<div class="panel" id="pt"></div>'); peopleTable($('#pt'), folk(D.people, m), true, true); }
async function vPapers() { const md = MODE.papers || 'rk'; page(T('الأبحاث', 'Papers'), T('ابحث في كل الأبحاث أو نزّل النتائج.', 'Search every paper or download the results.'), seg('papers', md) + `<div class="panel" id="pb">${T('جارٍ التحميل…', 'Loading…')}</div>`);
  await fill($('#pb'), async el => { const m = new Map(); (await Promise.all(D.colleges.map(c => papersOf(c.id)))).flat().forEach(p => m.set(p.i, p)); papersBox(el, [...m.values()].filter(p => md === 'al' || p.q), 'najran-papers'); }); }
/* ---------- peer review (public ORCID records) ---------- */
const revNote = () => T('المصدر سجلات ORCID العامة. من لا يظهر هنا قد يكون محكّمًا، لكن تحكيمه غير موثق في سجله.', 'Source: public ORCID records. Someone missing here may still review; it is just not recorded there.');
function revData() {
  const ps = D.people.filter(p => p.rev && (p.A[0] >= 5 || p.A[0] >= .2 * (p.tw || 1))).sort((a, b) => b.rev.total - a.rev.total), J = {}, K = {}; let n = 0;
  ps.forEach(p => { n += p.rev.total; if (p.c !== 'res') K[p.c] = (K[p.c] || 0) + 1; p.rev.journals.forEach(j => { const q = J[j.j] ||= [0, 0]; q[0] += j.n; q[1]++; }); });
  return {ps, n, J: Object.entries(J).map(([k, v]) => [k, v[0]]).sort((a, b) => b[1] - a[1]), K: Object.entries(K).map(([c, v]) => [nm(C[c]), v]).sort((a, b) => b[1] - a[1])};
}
const revRow = p => `<tr><td>${whoCell(p, true)}</td><td class="n num">${N(p.rev.total)}</td><td class="n num">${N(p.rev.journals.length)}</td><td class="rj">${p.rev.journals.slice(0, 3).map(j => `<span>${iso(j.j)} <small class="num">(${N(j.n)})</small></span>`).join('')}</td></tr>`;
const revHead = () => `<tr><th>${T('الباحث المحكّم', 'Reviewer')}<th class="n">${T('مرات التحكيم', 'Reviews')}<th class="n">${T('المجلات', 'Journals')}<th>${T('أبرز المجلات التي يحكّم لها', 'Main journals reviewed for')}</tr>`;
function homeReviews() {
  const r = revData(); if (!r.ps.length) return '';
  return `<section id="reviews"><h2>${T('تحكيم الأبحاث', 'Peer review')}</h2><p class="sub">${T(`${N(r.ps.length)} باحثًا من الجامعة راجعوا أبحاث غيرهم ${N(r.n)} مرة لصالح ${N(r.J.length)} مجلة وجهة نشر.`, `${N(r.ps.length)} researchers have reviewed others’ papers ${N(r.n)} times for ${N(r.J.length)} journals and publishers.`)} ${revNote()}</p><div class="panel scroll"><table>${revHead()}${r.ps.slice(0, 8).map(revRow).join('')}</table></div><div class="more"><a class="btn" href="#/reviews">${T('كل المحكّمين والمجلات', 'All reviewers and journals')}</a></div></section>`;
}
function vReviews() {
  const r = revData(); let k = 25;
  page(T('تحكيم الأبحاث', 'Peer review'), revNote(), `<div class="rvf">${figs([[T('باحث محكّم', 'Reviewers'), N(r.ps.length)], [T('مرة تحكيم موثقة', 'Recorded reviews'), N(r.n)], [T('مجلة وجهة نشر', 'Journals and publishers'), N(r.J.length)]])}</div>
  <div class="two" style="margin:22px 0">${hbars(T('أكثر المجلات التي يحكّم لها باحثو الجامعة', 'Journals reviewed for most'), r.J.slice(0, 12), T('عدد مرات التحكيم', 'Number of reviews'))}${hbars(T('المحكّمون في كل كلية', 'Reviewers by college'), r.K, T('عدد الباحثين', 'Researchers'))}</div>
  <div class="panel"><div class="bar"><input type="search" id="rq" placeholder="${T('اسم الباحث أو المجلة', 'Researcher or journal')}" aria-label="${T('بحث في المحكّمين', 'Search reviewers')}"><select id="rc" aria-label="${T('الكلية', 'College')}"><option value="">${T('كل الكليات', 'All colleges')}</option>${D.groups.flatMap(g => g[3]).filter(i => r.ps.some(p => p.c === i)).map(i => `<option value="${i}">${X(nm(C[i]))}</option>`).join('')}</select></div><div id="rt"></div></div>`);
  const draw = () => { const q = fold($('#rq').value.trim()), c = $('#rc').value, f = r.ps.filter(p => (!c || p.c === c) && (!q || fold([p.n, p.ar, ...p.rev.journals.map(j => j.j)].join(' ')).includes(q)));
    $('#rt').innerHTML = `<p class="cnt">${N(f.length)} ${T('باحث', 'researchers')}</p><div class="scroll"><table>${revHead()}${f.slice(0, k).map(revRow).join('')}</table></div>${f.length > k ? `<div class="more"><button class="btn" id="rm">${T('عرض المزيد', 'Show more')}</button></div>` : ''}`;
    if ($('#rm')) $('#rm').onclick = () => { k += 50; draw(); }; };
  $('#rq').oninput = $('#rc').onchange = () => { k = 25; draw(); }; draw();
}
function vPatents() { page(T('براءات الاختراع', 'Patents'), T(`${D.patents.length} براءة وطلبًا في Google Patents، مُنح منها ${D.total.granted}. تشمل ما يظهر باسم الجامعة مالكًا أو شريكًا، وبراءات أعضاء قسم الكيمياء المسجلة لدى جهات أخرى.`, `${D.patents.length} patents and applications in Google Patents, ${D.total.granted} granted. Includes those listed with the university as owner or co-owner, and chemistry members’ patents held elsewhere.`), `<div class="panel">${patTable(D.patents)}</div>`); }
function vMethod() { const x = D.drop, li = a => `<ul>${a.map(s => `<li>${s}</li>`).join('')}</ul>`, anyRev = D.people.some(p => p.rev);
  page(T('المنهجية وحدود البيانات', 'Method and limits'), T('آخر تحديث: ', 'Updated: ') + D.updated, `<div class="panel doc">${T(
`<h2>ما الذي يُحسب</h2>${li([`المصدر OpenAlex: ${N(D.all)} سجلًا يحمل اسم جامعة نجران منذ ${D.first}. بقي منها ${N(D.total.al.p)} عملًا، منها ${N(D.total.rk.p)} في مجلات مصنفة و${N(D.total.al.p - D.total.rk.p)} غير مصنف.`, 'المصنف هو ما نُشر في مجلة لها ربع Q1–Q4 في SCImago. يُؤخذ أفضل ربع للمجلة في سنة نشر البحث، وأبحاث 2026 تأخذ تصنيف 2025. البحث المنشور قبل دخول المجلة إلى Scopus يأخذ أول تصنيف لها، والمنشور بعد خروجها يُعد غير مصنف.', 'غير المصنف يشمل المجلات الأخرى، ومنها أغلب المجلات العربية، والمؤتمرات والكتب وفصولها. يظهر بهذا الوسم، ولا يدخل في أرقام «المصنفة فقط».', 'تُفتح صفحات الكليات الإنسانية على «كل النشر»، وبقية الكليات على «المصنفة فقط»، ويمكن التبديل بينهما في كل صفحة.', `استُبعد ${N(x.retracted)} بحثًا مسحوبًا من كل الصفحات، بمطابقة OpenAlex وقاعدة Retraction Watch. الأبحاث التي رفضتها المجلات لا تُنشر، فلا تظهر في أي مصدر.`, `استُبعد أيضًا ${N(x.type)} من التصويبات وما شابهها، و${N(x.repository)} من المسودات والمستودعات، و${N(x.misattributed)} نُسبت إلى الجامعة خطأً.`, 'تغطية OpenAlex للمجلات العربية جزئية، فقد تنقص أبحاث في الشريعة والتربية واللغة العربية رغم إضافة غير المصنف.'])}
<h2>الباحثون والأقسام</h2>${li(['لا تستند القائمة إلى كشف رسمي بأعضاء هيئة التدريس، باستثناء قسم الكيمياء الذي روجعت أسماء أعضائه سابقًا. الباحث هنا هو من نشر باسم الجامعة، وقد يشمل ذلك طلابًا ومن انتقلوا إلى جهات أخرى.', 'الكلية والقسم مأخوذان مما كتبه الباحث في أبحاثه، مع وزن أكبر للأحدث.', 'المراكز البحثية أربعة، كما وردت في صفحة المراكز البحثية بموقع الجامعة، وهي مستقلة عن الكليات. يُحسب للمركز كل بحث كُتب فيه اسمه بعد توحيد طرق كتابته. قد يظهر البحث أو الباحث في مركز وفي كلية معًا، ويُحسب مرة واحدة في مجموع الجامعة. تغيّر اسم المركز الواعد للمجسات والأجهزة الإلكترونية إلى مركز المواد المتقدمة وبحوث النانو، فتُحسب أبحاث الاسمين لمركز واحد، والبحث الذي ذكر الاسمين يُحسب مرة واحدة. ما نُشر بأسماء مراكز ووحدات أخرى يبقى في مجموع الجامعة وصفحات الكليات والباحثين.', `${N(D.nowhere)} بحثًا لم يُذكر فيها اسم كلية ولا مركز، ويقابلها ${N(D.nocollege)} باحثًا. تدخل في مجموع الجامعة وصفحتي الباحثين والأبحاث فقط.`, `مجموع مسار النشر في الصفحة الرئيسية يشمل كل النشر، وسنة ${D.last} ما زالت تُستكمل في قواعد البيانات.`, '«بصمة كل كلية» تقارن الكليات بالأبحاث المصنفة وحدها. النسب والمتوسطات لمن لها 50 بحثًا مصنفًا على الأقل، والنمو لمن لها 20 بحثًا على الأقل في السنوات الثلاث السابقة، حتى لا تتصدر كلية بعدد قليل من الأبحاث.', 'البحث المشترك بين كليتين يُحسب لكل منهما، ومرة واحدة في مجموع الجامعة.', 'الاسم العربي مأخوذ من أبحاث الباحث المكتوبة بالعربية أو سجله في ORCID أو كشف قسم الكيمياء. من لا يتوفر له اسم عربي منشور يظهر بالإنجليزية، ولم تُترجم الأسماء آليًا.', `دُمج ${D.merged} سجلًا مكررًا لباحثين يتطابق فيها ORCID أو الاسم الكامل مع القسم. قد تبقى أخطاء في الأسماء المتشابهة.`])}
<h2>الاقتباسات والمحركات الأخرى</h2>${li(['الاقتباسات ومؤشر h من OpenAlex، وهي أقل عادة من Google Scholar وقد تختلف عن Web of Science وScopus.', 'لا يتيح Google Scholar استخراجًا آليًا، ويتطلب Web of Science اشتراكًا. لذلك تفتح صفحة كل باحث البحث عنه في هذه المواقع، وتنسخ رقم ORCID أو الاسم للصقه هناك.', 'البراءات من Google Patents، ورُبط المخترعون بالباحثين بتطابق الاسم.', anyRev ? 'التحكيم من سجلات ORCID العامة فقط، ويشمل كل ما حكّمه الباحث في مسيرته. غياب الرقم لا يعني أن الباحث لا يحكّم. تضم قائمة المحكّمين من له خمسة أعمال على الأقل باسم الجامعة، أو كان خُمس إنتاجه على الأقل باسمها، حتى لا يظهر فيها متعاونون من جامعات أخرى.' : 'بيانات التحكيم في المجلات لم تُضف بعد.'])}`,
`<h2>What is counted</h2>${li([`Source: OpenAlex, ${N(D.all)} records signed with Najran University since ${D.first}. ${N(D.total.al.p)} were kept: ${N(D.total.rk.p)} in ranked journals and ${N(D.total.al.p - D.total.rk.p)} unranked.`, 'Ranked means a journal with a Q1–Q4 quartile in SCImago. The journal’s best quartile in the paper’s year is used; 2026 papers take the 2025 ranking. Papers from before a journal entered Scopus take its first ranking; papers from after it left count as unranked.', 'Unranked covers other journals, including most Arabic ones, conferences, books and chapters. It is labelled and never enters “Ranked only” figures.', 'Humanities colleges open on “All publications” and the others on “Ranked only”. Every page can be switched.', `${N(x.retracted)} retracted papers are left out everywhere, matched against OpenAlex and Retraction Watch. Rejections by journals are never public.`, `Also left out: ${N(x.type)} corrections and similar, ${N(x.repository)} preprints and repository items, and ${N(x.misattributed)} wrongly attributed to the university.`, 'OpenAlex covers Arabic journals only in part, so papers in Sharia, Education and Arabic may still be missing.'])}
<h2>Researchers and departments</h2>${li(['There is no official staff list behind this, except for Chemistry, whose members were checked earlier. A researcher is anyone who published under the university’s name, which can include students and people who have left.', 'College and department come from what authors wrote in their papers, newest weighing more.', 'The four research centres are those on the university’s own research centres page, and are independent of colleges. A paper counts for a centre when it prints the centre’s name, with spellings merged. A paper or person can appear under both a centre and a college, and counts once for the university. The Promising Centre for Sensors and Electronic Devices was renamed the Advanced Materials and Nano-Research Centre, so work under both names counts for one centre, and a paper naming both counts once. Work signed with other centres or units stays in the university, college and researcher figures.', `${N(D.nowhere)} papers name neither a college nor a centre, and ${N(D.nocollege)} researchers likewise. They count only in the university totals and the Researchers and Papers pages.`, `“Publishing over time” on the home page counts all publications; ${D.last} is still being indexed.`, '“What each college stands out for” compares colleges on ranked papers only. Shares and averages need at least 50 ranked papers, and growth at least 20 papers in the earlier three years, so that a handful of papers cannot put a college first.', 'A paper shared by two colleges counts for each, and once for the university.', 'Arabic names come from papers printed in Arabic, ORCID records or the Chemistry list. Names are never machine-translated, so some people appear in one language only.', `${D.merged} duplicate profiles were merged by ORCID, or by full name plus department. Errors may remain for similar names.`])}
<h2>Citations and other indexes</h2>${li(['Citations and h-index come from OpenAlex. They are usually lower than Google Scholar and can differ from Web of Science and Scopus.', 'Google Scholar offers no automated access and Web of Science needs a subscription, so each profile opens a search there and copies the ORCID iD or name to paste.', 'Patents come from Google Patents, linked to researchers by name.', anyRev ? 'Peer review comes from public ORCID records only and covers a person’s whole career. The reviewers’ list includes people with at least five works under the university’s name, or at least a fifth of their output, so that collaborators from other universities do not appear in it.' : 'Peer-review data has not been added yet.'])}`)}</div>`); }

/* ---------- shell ---------- */
function shell() {
  document.documentElement.lang = L; document.documentElement.dir = T('rtl', 'ltr'); $('#brandt').innerHTML = T('لوحة التميّز<br>البحثي', 'Research<br>Excellence'); $('#menu').textContent = T('القائمة', 'Menu');
  const link = ([h, x]) => `<a href="${h}">${x}</a>`, cg = D.groups.map(([, a, e, ids]) => [T(a, e), ids.map(i => C[i]).filter(c => c && c.id !== 'res')]).filter(g => g[1].length);
  $('#nav').innerHTML = link(['#/', T('الرئيسية', 'Home')]) + `<div class="dd"><button id="ddb" aria-expanded="false" aria-controls="ddp">${T('الكليات', 'Colleges')}<i aria-hidden="true"></i></button><div id="ddp">${cg.map(([g, cs]) => `<div><h3>${g}</h3>${cs.map(c => `<a href="#/c/${c.id}" style="--c:${c.color}">${X(nm(c))}</a>`).join('')}</div>`).join('')}</div></div>`
    + [['#/papers', T('الأبحاث', 'Papers')], ['#/people', T('الباحثون', 'Researchers')], ['#/patents', T('البراءات', 'Patents')], ['#/reviews', T('تحكيم الأبحاث', 'Peer review')], ['#/centres', T('المراكز البحثية', 'Research centres')], ['#/method', T('المنهجية', 'Method')]].map(link).join('') + `<button id="lang">${T('English', 'العربية')}</button>`;
  $('#foot').innerHTML = `<div class="wrap"><img src="assets/logo-light.png?v=4" alt=""><p>${T('المصادر: OpenAlex وSCImago وRetraction Watch وGoogle Patents. ', 'Sources: OpenAlex, SCImago, Retraction Watch and Google Patents. ')}<a href="#/method">${T('كيف حُسبت الأرقام', 'How figures are calculated')}</a>.<br>${T('آخر تحديث: ', 'Updated: ')}${D.updated}</p></div>`;
}
let tick = 0;
const drop = o => { $('#ddb').setAttribute('aria-expanded', o); $('#ddp').classList.toggle('open', o); };
async function route(keep) {
  const [a, b, c] = location.hash.replace(/^#\/?/, '').split('/'); $('#nav').classList.remove('open'); $('#menu').setAttribute('aria-expanded', false); drop(false); $('#ddb').classList.toggle('on', a === 'c');
  document.querySelectorAll('#nav a').forEach(x => x.getAttribute('href') === '#/' + (a && !['c', 'r', 'z'].includes(a) ? a : '') && !['c', 'r', 'z'].includes(a) ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current'));
  const k = ++tick; if (!keep) scrollTo({top: 0, behavior: 'instant'});
  await ({z: () => vCentre(b), colleges: () => { vHome(); $('#colleges').scrollIntoView({behavior: 'instant'}); }, centres: () => { vHome(); $('#centres').scrollIntoView({behavior: 'instant'}); }, c: () => vUnit(b, c), r: () => vPerson(b), people: vPeople, papers: vPapers, reviews: vReviews, patents: vPatents, method: vMethod}[a] || vHome)();
  if (k === tick) { Motion(app); const h = $('h1', app); document.title = (a && h ? h.textContent + ' · ' : T('التميّز البحثي · ', 'Research excellence · ')) + T('جامعة نجران', 'Najran University'); }
}
document.addEventListener('click', e => { const t = e.target;
  if (t.id === 'lang') { L = L === 'ar' ? 'en' : 'ar'; try { localStorage.setItem('lang', L); } catch (x) {} shell(); route(); }
  const db = t.closest && t.closest('#ddb'); if (db) drop(db.getAttribute('aria-expanded') !== 'true'); else if (!(t.closest && t.closest('#ddp'))) drop(false); else if (t.closest('a')) { drop(false); $('#nav').classList.remove('open'); $('#menu').setAttribute('aria-expanded', false); }
  if (t.id === 'menu') t.setAttribute('aria-expanded', $('#nav').classList.toggle('open'));
  if ('all' in t.dataset) { const ds = [...document.querySelectorAll('#best details')], o = !ds.every(d => d.open); ds.forEach(d => d.open = o); t.textContent = o ? T('إغلاق الأقسام', 'Close departments') : T('فتح كل الأقسام', 'Open all departments'); }
  if (t.closest('[data-print]')) print();
  if (t.dataset.mode) { MODE[t.dataset.key] = t.dataset.mode; const y = scrollY; route(true).then(() => scrollTo({top: y, behavior: 'instant'})); }
  const c = t.closest('[data-copy]'); if (c && navigator.clipboard) navigator.clipboard.writeText(c.dataset.copy).then(() => { const o = $('#toast'); o.textContent = T('نُسخ للصقه في البحث: ', 'Copied to paste in the search: ') + c.dataset.copy; o.style.opacity = 1; setTimeout(() => o.style.opacity = 0, 5000); }, () => {}); });
document.addEventListener('pointermove', e => { const h = e.target.closest && e.target.closest('[data-tip]'), o = $('#tip'); if (!h) { o.style.opacity = 0; return; } const [y, t, q] = h.dataset.tip.split('|');
  o.innerHTML = `<b>${y}</b>: ${N(t)} ${T('بحث', 'papers')}${!q ? '' : '<br>' + q.split(',').map((n, i) => `${QN((i + 1) % 5)}: ${n || 0}`).filter((_, i) => i < 4 || +q.split(',')[4]).join(' · ')}`; o.style.opacity = 1; o.style.left = Math.min(e.clientX + 14, innerWidth - 230) + 'px'; o.style.top = e.clientY + 14 + 'px'; });
addEventListener('keydown', e => { if (e.key === 'Escape' && $('#ddp') && $('#ddp').classList.contains('open')) { drop(false); $('#ddb').focus(); } });
addEventListener('hashchange', () => { route(); app.focus({preventScroll: true}); });
new MutationObserver(() => { if (app.firstElementChild !== app._f) { app._f = app.firstElementChild; Motion(app); } }).observe(app, {childList: true});
fetch('data/main.json', {cache: 'no-cache'}).then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).then(d => { D = d; d.colleges.forEach(c => C[c.id] = c); d.people.forEach(p => PC[p.id] = p); d.centres.forEach(z => Z[z.id] = z); shell(); route(); }).catch(e => { console.error(e); app.innerHTML = '<div class="wrap load">تعذر تحميل البيانات. أعد تحميل الصفحة.</div>'; });
