import './demo.js';
import { Globe } from './globe.js';
import { parse } from './parse.js';
import { talk } from './talk.js';
import { call, post, flush, follow, saved, uid } from './sync.js';
import { alertsView, renew, offer, later, turnOn } from './alerts.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const H = 36e5, D = 24 * H;
const time = t => new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
const midnight = t => new Date(t).setHours(0, 0, 0, 0), dayGap = t => Math.round((midnight(t) - midnight(Date.now())) / D);
const dayName = t => { const n = dayGap(t); return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n === -1 ? 'Yesterday' : new Date(t).toLocaleDateString([], n > 1 && n < 7 ? { weekday: 'long' } : { weekday: 'short', month: 'short', day: 'numeric' }); };
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const span = ms => { const m = Math.round(ms / 6e4); return m < 1 ? 'a moment' : m < 60 ? plural(m, 'minute') : m < 36 * 60 ? plural(Math.round(m / 60), 'hour') : plural(Math.round(m / 1440), 'day'); };
const isEndOfDay = t => { const d = new Date(t); return d.getHours() === 23 && d.getMinutes() === 59; };
const ahead = t => (dayGap(t) < 1 || t - Date.now() < 12 * H ? `in ${span(t - Date.now())}` : dayGap(t) === 1 ? 'tomorrow' : `in ${dayGap(t)} days`);
const left = i => (i.kind === 'event' && i.allDay ? `${dayName(i.at)}, all day` : i.kind === 'event' && i.at < Date.now() && (i.end || 0) > Date.now() ? 'Happening now' : i.at < Date.now() ? `${span(Date.now() - i.at)} ${i.kind === 'school' ? 'late' : 'ago'}` : ahead(i.at));
const money = (v, c = 'USD') => v.toLocaleString([], c ? { style: 'currency', currency: c, maximumFractionDigits: v < 1 ? 4 : 2 } : {});
const price = q => { try { return money(q.price, q.currency); } catch { return q.price.toFixed(2); } };
const pct = v => `${v >= 0 ? '▲' : '▼'} ${Math.abs(v).toFixed(2)}%`;

let safe = 0, items = [], sources = {}, settings = { watchlist: [] }, quotes = [], quoteTime = '', away = false, lostAt = 0, open = null, marks = [];
const root = $('#root'), card = $('#card'), list = $('#labels'), labels = new Map();
const globe = new Globe(root, { onMove: move, onSwing: swing, onDrag: () => { tip.hidden = true; try { localStorage.setItem('vesper-hint', 1); } catch {} } }), tip = $('#tip'); try { tip.hidden = !!localStorage.getItem('vesper-hint'); } catch { tip.hidden = false; }
let toastTimer; function toast(msg, undo, label = 'Undo', stay = 7000) { const t = $('#toast'); t.textContent = msg; if (undo) { const b = document.createElement('button'); b.textContent = label; b.onclick = () => { t.classList.remove('show'); undo(); }; t.append(b); } t.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), undo ? stay : 4000); }
const guard = f => async (...a) => { try { return await f(...a); } catch (e) { toast(e.message); } };
const upcoming = () => items.filter(i => i.kind !== 'event' || i.allDay ? i.kind !== 'event' || dayGap(i.at) >= 0 || (i.end || 0) > Date.now() : (i.end || i.at + H) > Date.now());

/* ---- what hangs off the globe ---- */
const sub = i => (i.kind === 'mail' ? `Email from ${i.from}` : i.kind === 'note' ? (i.at ? dayName(i.at) : 'Thought') : `${i.kind === 'school' ? (i.test ? 'Test ' : 'Due ') : ''}${left(i)}${i.kind === 'event' && !i.allDay && i.at - Date.now() > 12 * H ? ', ' + time(i.at) : ''}`.replace(/^Due (.* late)$/, '$1'));
const offNames = S => { const l = S.filter(([k, s]) => !s.on && !(k === 'school' && portal.signedIn)).map(([k]) => ({ event: 'calendar', mail: 'email', school: 'school' })[k]), t = l.length < 3 ? l.join(' and ') : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`; return `${t[0].toUpperCase()}${t.slice(1)} not connected`; };
function gather() {
  const all = upcoming(), near = i => i.at == null || i.at - Date.now() < 7 * D, small = innerHeight < 720 && innerWidth >= 760, pick = (k, n) => all.filter(i => i.kind === k && near(i)).sort(k === 'mail' ? () => 0 : (a, b) => (a.at ?? 9e15) - (b.at ?? 9e15)).slice(0, small ? n - 1 : n);
  const school = pick('school', 4), events = pick('event', 3), mail = pick('mail', 3), notes = pick('note', 2), shown = new Set([...school, ...events, ...mail, ...notes].map(i => i.id)), rest = all.filter(i => !shown.has(i.id));
  const mark = i => ({ id: i.id, main: i === top1, title: i.title, sub: sub(i), hot: i === top1 || (i.kind === 'mail' ? i.unread && i.score >= 7 : i.at != null && i.kind !== 'note' && i.at - Date.now() < 12 * H), view: () => itemView(i.id) });
  const S = Object.entries(sources), bad = !!portal.error || S.some(([, s]) => s.error), off = S.some(([k, s]) => !s.on && !(k === 'school' && portal.signedIn)), mv = [...quotes].sort((a, b) => Math.abs(b.pct) - Math.abs(a.pct))[0];
  const leftSide = [...school.map(mark), ...notes.map(mark), { id: 'add', title: 'Add something', sub: 'A thought or a deadline', view: addView }];
  const right = [...events.map(mark), ...mail.map(mark), { id: 'stocks', title: mv ? `${mv.symbol} ${pct(mv.pct)}` : 'Stocks', sub: mv ? `Biggest move of ${plural(quotes.length, 'stock')}` : settings.watchlist.length ? 'No prices right now' : 'Your watchlist is empty', hot: mv && Math.abs(mv.pct) >= 5, view: stocksView }];
  if (rest.length) leftSide.splice(-1, 0, { id: 'more', title: `${rest.length} more`, sub: 'Further out', view: () => moreView(rest) });
  right.push({ id: 'sources', title: lostAt ? 'Your Mac is out of reach' : bad ? 'A source needs a fix' : off ? 'Connect sources' : 'Sources', sub: lostAt ? `From ${dayGap(lostAt) ? dayName(lostAt) + ', ' : ''}${time(lostAt)}` : bad ? 'Open to see which' : off ? offNames(S) : 'Sample data', hot: bad || !!lostAt, view: sourcesView });
  right.push({ id: 'alerts', title: 'Notifications', sub: 'What to tell you, and when', view: () => alertsView({ fill, card, toast, away: () => away, isOpen: () => open === 'alerts' }) });
  // Pressing things first, then the rest with the four kinds mixed, so every side of the globe has some of each.
  const all2 = [...leftSide, ...right], tools = ['add', 'stocks', 'alerts', 'sources', 'more'], hot = all2.filter(m => m.main || m.hot).sort((a, b) => !!b.main - !!a.main), rest2 = all2.filter(m => !hot.includes(m)), items2 = rest2.filter(m => !tools.includes(m.id)), tail = tools.map(t => rest2.find(m => m.id === t)).filter(Boolean), out = [...hot];
  while (items2.length || tail.length) { out.push(...items2.splice(0, 2)); if (tail.length) out.push(tail.shift()); } return out;
}
/* The one thing that matters most right now, shown in the middle of the globe. */
function weight(i) {
  const t = i.at - Date.now();
  if (i.kind === 'school') return i.at == null ? 0 : t < 0 ? 100 + t / D : t < D ? 95 - t / H / 2 : 60 - t / D;
  if (i.kind === 'event') return i.allDay ? 20 : t < 0 ? 85 : t < 2 * H ? 98 : t < D ? 75 - t / H : 45 - t / D;
  return i.kind === 'mail' ? (i.unread ? 62 : 25) + i.score : 5;
}
let top1 = null;
function main() {
  const all = upcoming(); top1 = [...all].sort((a, b) => weight(b) - weight(a))[0] || null;
  const el = $('#main'), put = (q, t) => { if ($(q, el).textContent !== t) $(q, el).textContent = t; }; put('b', top1 ? top1.title : 'All clear'); put('span', top1 ? sub(top1) : 'Nothing needs you right now');
}
function render() {
  main();
  marks = gather(); const ids = new Set(marks.map(m => m.id)); for (const [id, l] of labels) if (!ids.has(id)) { l.li.remove(); labels.delete(id); }
  marks.forEach((m, n) => {
    let l = labels.get(m.id); if (!l) { const li = document.createElement('li'); li.dataset.id = m.id; li.innerHTML = '<button><b></b><small></small></button>'; const b = $('button', li); l = { li, b }; labels.set(m.id, l); b.onclick = () => show(m.id); b.onpointerenter = () => aim(m.id); b.onpointerleave = b.onblur = () => aim(''); b.onfocus = () => { if (open) return; aim(m.id); if (b.matches(':focus-visible')) globe.spinTo(m.id); }; }
    l.li.classList.toggle('hot', !!m.hot); const put = (q, t) => { const e = $(q, l.li); if (e.textContent !== t) e.textContent = t; }; put('b', m.title); put('small', m.sub); if (list.children[n] !== l.li) list.insertBefore(l.li, list.children[n] || null);
  });
  if (open && !ids.has(open)) hide(); place();
}
function place() {
  const w = root.clientWidth, h = root.clientHeight, narrow = w < 760, r = narrow ? Math.min(w * .385, h * .23) : Math.min(h * .30, w * .23); safe = $('#safe').offsetHeight; const sky = Math.max(safe + 30, narrow ? 74 : Math.max(64, h * .09)), horizon = h * (narrow ? .86 : .84); root.style.setProperty('--r', r + 'px'); root.style.setProperty('--sky', sky + 'px'); root.style.setProperty('--horizon', horizon + 'px'); globe.big = Math.max(w * .5, h * .62); globe.sink = horizon + globe.big - h / 2; globe.sky = sky; root.style.setProperty('--mw', (narrow ? 138 : Math.min(280, w / 2 - r * 1.2 - 24)) + 'px');
  for (const l of labels.values()) { l.w = l.li.offsetWidth; l.h = l.li.offsetHeight; } globe.layout({ w, h, r, narrow, marks }); if (open) seat();
  level();
}
/* The numbers are drawn where the page leaves room for them, and follow whenever the update under them grows, shrinks or arrives late. */
function level() { const m = $('#mid'), c = $('#clock'); globe.clockY = c.offsetTop + c.offsetHeight / 2 - m.offsetHeight / 2; globe.wake(); }
new ResizeObserver(() => globe && level()).observe($('#mid'));
/* The line under the clock rides round with it. */
let carried = ''; function swing(whole, dx) { const at = Math.abs(dx) > .3 ? `translateX(${dx.toFixed(1)}px)` : '', key = whole + at; if (key === carried) return; carried = key; const el = $('#main'); el.style.transform = at; el.classList.toggle('loose', !whole); }
/* The globe calls this every frame with where each label belongs. */
function move(id, q, a) {
  const l = labels.get(id); if (!l) return; const s = globe.narrow ? Math.max(-1, Math.min(1, q.ux * 1.1)) : Math.max(-1, Math.min(1, q.ux * 1.9)), side = s < -.6 ? 'l' : s > .6 ? 'r' : ''; if (l.side !== side) { l.li.classList.remove('l', 'r'); if (side) l.li.classList.add(side); l.side = side; }
  const x = Math.max(6, Math.min(globe.w - l.w - 6, q.x + (s - 1) / 2 * l.w)), y = Math.max(4 + safe, Math.min(globe.h - l.h - 4, q.y + (Math.max(-1, Math.min(1, q.uy * 1.3)) - 1) / 2 * l.h)); if (globe.grow) a *= Math.max(0, 1 - globe.grow * 4); if (open) a *= open === id ? 0 : .16; else if (globe.mood) a *= .3;
  l.li.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; if (l.a !== a) { l.a = a; l.li.style.opacity = a; l.b.style.pointerEvents = a > .1 ? '' : 'none'; }
}
const aim = id => { if (open) return; globe.active = id; globe.wake(); };

/* ---- a label opening up ---- */
let spot = null;
function seat() { if (!spot) return; const w = root.clientWidth, h = root.clientHeight, cw = card.offsetWidth, ch = card.offsetHeight, s = globe.narrow ? 0 : Math.sign(spot.ux), x = !s ? (w - cw) / 2 : s > 0 ? Math.min(spot.x, w - cw - 16) : Math.max(spot.x - cw, 16), y = Math.max(16 + safe, Math.min(spot.y - 34, h - ch - 16 - safe / 2)); card.style.left = x + 'px'; card.style.top = y + 'px'; card.style.setProperty('--a', Math.max(0, Math.min(ch - 44, spot.y - y - 20)) + 'px'); card.classList.toggle('l', s < 0); }
function show(id) { const m = marks.find(m => m.id === id); if (!m) return; spot = globe.spinTo(id, true); open = id; globe.active = id; globe.open = true; root.classList.add('open'); card.hidden = true; void card.offsetWidth; card.hidden = false; m.view(); seat(); ($('input[autofocus]', card) || card).focus({ preventScroll: true }); globe.wake(); }
/* An item that has no label of its own opens from the "N more" line. */
function showLoose(id) { if (!items.some(i => i.id === id)) return; show(marks.some(m => m.id === 'more') ? 'more' : 'add'); itemView(id); }
function hide() { if (!open) return; const id = open; open = null; qToken++; globe.open = false; globe.active = ''; root.classList.remove('open'); const had = card.contains(document.activeElement); card.hidden = true; if (had) labels.get(id)?.b.focus({ preventScroll: true }); globe.active = ''; globe.wake(); }
const fill = html => { card.innerHTML = `<button class="x" aria-label="Close">&times;</button>${html}`; $('.x', card).onclick = hide; if (open) seat(); };

function itemView(id) {
  const i = items.find(x => x.id === id); if (!i) return; const f = [], add = (k, v) => v && f.push(`<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`);
  if (i.kind === 'mail') { add('From', i.from); add('Received', `${dayName(i.at)}, ${time(i.at)}`); add('Why it is here', i.why.map(w => w[0].toUpperCase() + w.slice(1)).join('\n')); }
  else if (i.kind === 'note') add('Saved', dayName(i.made)); if (i.at && i.kind !== 'mail') add(i.test ? 'Test' : i.kind === 'school' ? 'Due' : 'When', `${dayName(i.at)}${i.allDay || isEndOfDay(i.at) ? '' : ', ' + time(i.at)}${i.end && !i.allDay ? ' to ' + time(i.end) : ''}`);
  add(i.kind === 'event' ? 'Where' : 'Class', i.where); add('Details', i.detail);
  fill(`<h2 id="cardTitle">${esc(i.title)}</h2><dl>${f.join('')}</dl><div class="acts"><button class="solid" id="done">${i.kind === 'mail' ? 'Handled' : 'Done'}</button><button class="ghost" id="later">Hide until tomorrow</button>${/^https:\/\//.test(i.link) ? `<a href="${esc(i.link)}" target="_blank" rel="noopener">Open</a>` : ''}</div>`);
  const act = (body, msg) => guard(async () => { await post('/api/mark', { id, ...body }); hide(); items = items.filter(x => x.id !== id); keep(); render(); globe.pulse(); toast(msg, guard(async () => { await post('/api/mark', { id }); if (!items.some(x => x.id === id)) items.push(i); keep(); render(); quietly(pull)(); })); });
  const t = new Date(); t.setDate(t.getDate() + 1); t.setHours(7, 0, 0, 0); $('#done').onclick = act({ done: true }, 'Done'); $('#later').onclick = act({ until: +t }, 'Hidden until 7 tomorrow morning');
}
function moreView(rest) { fill(`<h2 id="cardTitle">Further out</h2><ul class="rows">${rest.slice(0, 40).map(i => `<li><button class="go" data-item="${esc(i.id)}"><span><b>${esc(i.title)}</b><small>${esc(sub(i))}</small></span></button></li>`).join('')}</ul>`); $$('[data-item]', card).forEach(b => { b.onclick = () => itemView(b.dataset.item); }); }
function addView() {
  fill('<h2 id="cardTitle">Add something</h2><form id="add" autocomplete="off"><label for="thought">Include a day or time and it is placed for you</label><input id="thought" maxlength="300" autofocus placeholder="Bio quiz friday 9am"><p id="parsed" aria-live="polite">&nbsp;</p><div class="acts"><button class="solid">Add</button></div></form>');
  $('#thought').oninput = e => { const v = e.target.value.trim(), p = v && parse(v); $('#parsed').textContent = !p ? '\u00a0' : p.at ? `${{ school: 'Deadline', event: 'Event', note: 'Thought' }[p.kind]}, ${dayName(p.at)}${p.allDay ? '' : ', ' + time(p.at)}` : 'Thought, no date'; };
  $('#add').onsubmit = guard(async e => { e.preventDefault(); const v = $('#thought').value.trim(); if (!v) return $('#thought').focus(); const i = await post('/api/capture', { ...parse(v), id: uid() }); hide(); if (!items.some(x => x.id === i.id)) items.push(i); keep(); render(); globe.pulse(); globe.spinTo(i.id); toast('Added', guard(async () => { await post('/api/mark', { id: i.id, done: true }); items = items.filter(x => x.id !== i.id); keep(); render(); quietly(pull)(); })); });
}

/* ---- stocks ---- */
const line = (pts, w, h, lo, hi, pad = 3) => { const a = pts[0][0], b = pts.at(-1)[0]; return pts.map(([t, v], i) => `${i ? 'L' : 'M'}${((t - a) / (b - a || 1) * w).toFixed(1)} ${(h - pad - (v - lo) / (hi - lo || 1) * (h - 2 * pad)).toFixed(1)}`).join(''); };

const spark = q => { if (q.points.length < 2) return ''; const v = q.points.map(p => p[1]).concat(q.base), lo = Math.min(...v), hi = Math.max(...v), y = (27 - (q.base - lo) / (hi - lo || 1) * 24).toFixed(1); return `<svg viewBox="0 0 72 30" aria-hidden="true"><path class="base" d="M0 ${y}H72"/><path d="${line(q.points, 72, 30, lo, hi)}"/></svg>`; };
function stocksView() {
  const miss = settings.watchlist.filter(s => !quotes.some(q => q.symbol === s));
  fill(`<h2 id="cardTitle">Stocks</h2><p>${esc(quoteTime)}</p><ul class="rows">${quotes.map(q => `<li><button class="go" data-sym="${esc(q.symbol)}"><span><b>${esc(q.symbol)}</b></span>${spark(q)}<em>${esc(price(q))}<small>${pct(q.pct)}</small></em></button><button class="rm" data-rm="${esc(q.symbol)}" aria-label="Remove ${esc(q.symbol)}">&times;</button></li>`).join('')}${miss.map(s => `<li><span>${esc(s)}<small>No price right now</small></span><button class="rm" data-rm="${esc(s)}" aria-label="Remove ${esc(s)}">&times;</button></li>`).join('')}</ul><form id="watch"><label for="sym">Add a ticker</label><div class="row" style="margin:0"><input id="sym" maxlength="15" placeholder="AMZN" autocomplete="off"><button class="solid">Add</button></div><p class="err" role="alert"></p></form>`);
  const change = async b => { try { await call('/api/watch', b); await pull(); await pullQuotes(); if (open === 'stocks') stocksView(); } catch (e) { const p = $('.err', card); if (p) p.textContent = e.message; } };
  $$('[data-sym]', card).forEach(b => { b.onclick = () => chart(b.dataset.sym); }); $$('[data-rm]', card).forEach(b => { b.onclick = () => change({ symbol: b.dataset.rm, remove: true }); }); $('#watch').onsubmit = e => { e.preventDefault(); if ($('#sym').value.trim()) change({ symbol: $('#sym').value }); };
}
let qToken = 0;
async function chart(sym, range = '1d') {
  const my = ++qToken; let q; try { q = await call(`/api/quote?symbol=${encodeURIComponent(sym)}&range=${range}`); } catch (e) { return toast(e.message); } if (my !== qToken || open !== 'stocks') return;
  const names = { '1d': 'Today', '1mo': 'Month', '1y': 'Year' }, since = { '1d': 'since the last close', '1mo': 'over the past month', '1y': 'over the past year' }[range];
  fill(`<h2 id="cardTitle">${esc(q.name)}</h2><p class="big">${esc(price(q))}</p><p id="read">${pct(q.pct)} ${since}</p><svg class="plot" role="img" aria-label="${esc(q.symbol)} price, ${names[range]}"></svg><div class="seg" role="group" aria-label="Range">${Object.entries(names).map(([k, n]) => `<button data-r="${k}" aria-pressed="${k === range}">${n}</button>`).join('')}</div><div class="acts"><button class="ghost" id="back">All stocks</button></div>`);
  $$('[data-r]', card).forEach(b => { b.onclick = () => chart(sym, b.dataset.r); }); $('#back').onclick = stocksView; $(`[data-r="${range}"]`, card).focus({ preventScroll: true });
  const svg = $('.plot', card), pts = q.points; if (pts.length < 2) { $('#read').textContent = 'No trades in this range yet.'; return; } const h = 180, w = svg.clientWidth - 54, v = pts.map(p => p[1]), lo = Math.min(...v), hi = Math.max(...v), Y = x => h - 10 - (x - lo) / (hi - lo || 1) * (h - 20), a = pts[0][0], b = pts.at(-1)[0];
  svg.setAttribute('viewBox', `0 0 ${w + 54} ${h}`); svg.innerHTML = [lo, hi].map(x => `<line class="ax" x1="0" x2="${w}" y1="${Y(x)}" y2="${Y(x)}"/><text x="${w + 8}" y="${Y(x) + 4}">${x.toLocaleString([], { maximumFractionDigits: x > 999 ? 0 : 2 })}</text>`).join('') + `<path d="${line(pts, w, h, lo, hi, 10)}"/><circle r="4.5" fill="#fff" visibility="hidden"/>`;
  svg.onpointermove = e => { const t = a + (e.clientX - svg.getBoundingClientRect().left) / w * (b - a), n = pts.reduce((m, p) => (Math.abs(p[0] - t) < Math.abs(m[0] - t) ? p : m)), c = $('circle', svg); c.setAttribute('visibility', 'visible'); c.setAttribute('cx', (n[0] - a) / (b - a) * w); c.setAttribute('cy', Y(n[1])); $('#read').textContent = `${n[1].toFixed(2)} ${range === '1d' ? 'at ' + time(n[0]) : 'on ' + new Date(n[0]).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}`; };
  svg.onpointerleave = () => { $('circle', svg).setAttribute('visibility', 'hidden'); $('#read').textContent = `${pct(q.pct)} ${since}`; };
}

/* ---- sources ---- */
let portal = {};
function sourcesView() { fill(`<h2 id="cardTitle">Sources</h2><p>This demo runs on sample data. The real one reads these, and keeps everything on its owner’s Mac.</p><ul class="rows">${['School portal', 'Calendar', 'Email'].map(n => `<li><div class="go"><span><b>${n}</b><small>Sample data</small></span></div></li>`).join('')}</ul>`); }

const keep = () => { if (away) saved.write({ items, sources, settings, portal, quotes, quoteTime }); };
const apply = s => { const list = settings.watchlist.join(); ({ items, sources, settings } = s); if ('away' in s) away = s.away; lostAt = 0; portal = s.portal; keep(); render(); if (list && list !== settings.watchlist.join()) quietly(pullQuotes)(); };
/* What you did while apart goes first, then the Mac's list comes back as the one truth. */
const pull = async () => {
  try { await flush(); apply(await call('/api/state', null, 12000)); }
  catch (e) {
    const c = e.offline && saved.read(); if (!c) throw e; away = true; if (!lostAt) { ({ items, sources, settings, portal, quotes, quoteTime } = c); lostAt = c.saved; render(); }
  }
};
/* On a phone: keep its sign-up fresh, offer notifications once, and open whatever notification was tapped. */
let greeted = false; const greet = () => { if (!away || greeted || lostAt) return; greeted = true; renew().catch(() => {}); if (offer()) setTimeout(() => { if (open || globe.chat || globe.mood) return; later(); toast('Want alerts for due dates?', guard(async () => { await turnOn(); toast('Notifications are on'); }), 'Turn on', 15000); }, 2500); };
const jump = id => { if (!id || root.classList.contains('locked')) return; const go = () => (marks.some(m => m.id === id) ? show(id) : showLoose(id)); items.some(i => i.id === id) ? go() : pull().then(go).catch(() => {}); };
const tapped = () => { const id = new URLSearchParams(location.hash.slice(1)).get('open'); if (id) { history.replaceState(null, '', location.pathname); jump(id); } };
navigator.serviceWorker?.addEventListener('message', e => jump(e.data?.open)); addEventListener('hashchange', tapped);
let streaming = false; const stream = () => { if (!streaming) { streaming = true; follow(() => quietly(pull)()); } };
async function pullQuotes() { if (root.classList.contains('locked')) return; const r = await call('/api/quotes', null, 12000); quotes = r.quotes; const st = quotes.filter(q => !/-USD$/.test(q.symbol)), last = Math.max(0, ...(st.length ? st : quotes).map(q => q.time)); quoteTime = !quotes.length ? 'No prices right now.' : `${!st.length ? 'Prices' : st.some(q => q.open) ? 'Market open, prices' : 'Sample prices'} as of ${dayGap(last) ? dayName(last) + ' ' : ''}${time(last)}`; if (!lostAt) keep(); render(); }
document.addEventListener('keydown', e => { if (e.key === 'Escape') hide(); else if (!open && !globe.chat && /^Arrow(Left|Right)$/.test(e.key)) { e.preventDefault(); globe.turn(e.key === 'ArrowLeft' ? -.63 : .63); } });
document.addEventListener('pointerdown', e => { if (open && !e.target.closest('#card,#labels,#main,#toast')) hide(); });
addEventListener('resize', render); document.fonts?.ready.then(() => marks.length && place());
const tick = () => { const t = new Date().toLocaleTimeString('en-GB'); $('#clock').textContent = t; $('#clock').dateTime = t; if (globe.clock.text !== t) { globe.clock.text = t; globe.wake(); } }; tick();
/* Safari can say a font is ready before it has heard of it, so ask until it is really there. Offline without it, the plain one is used. */
const dress = () => { globe.clock.sample(); globe.under.later(); root.classList.toggle('dotted', !!globe.gl); place(); };
(async () => { for (let i = 0; i < 60; i++) { const f = await document.fonts.load('40px Michroma', '0').catch(() => []); if (f.length) return dress(); if (i === 12) dress(); await new Promise(r => setTimeout(r, 250)); } })(); setInterval(tick, 250);
const quietly = f => async () => { if (!document.hidden) try { await f(); } catch (e) { console.warn(e.message); } };
const voice = talk({ root, globe, call, pull, away: () => away, show: id => (marks.some(m => m.id === id) ? show(id) : showLoose(id)), cardOpen: () => !!open, hideCard: hide });
setInterval(quietly(pull), 30000); setInterval(quietly(pullQuotes), 30000); document.addEventListener('visibilitychange', quietly(pull)); guard(pull)().then(() => { if (!root.classList.contains('locked')) { stream(); greet(); tapped(); } }); quietly(pullQuotes)();
/* The Mac app says when you have signed in and when the Mac locks. It may speak up before this page has loaded, so it leaves a note. */
window.jarvis = { hello: o => voice.hello(o?.full), intro: () => { root.classList.add('booting'); return globe.intro(() => root.classList.remove('booting')); }, lock: () => voice.hushed() };
if (window.jarvisNote) { const n = window.jarvisNote; window.jarvisNote = null; n === 'hello' ? window.jarvis.hello() : window.jarvis.intro(); }
if (matchMedia('(pointer:coarse)').matches) tip.textContent = 'Drag to look around. Tap the center to chat.';
/* On a phone the keyboard covers the page, so the chat is lifted above it. */
if (window.visualViewport) { const lift = () => { const k = Math.max(0, innerHeight - visualViewport.height); root.style.setProperty('--kb', (k > 90 ? k : 0) + 'px'); if (k > 90) scrollTo(0, 0); }; visualViewport.addEventListener('resize', lift); visualViewport.addEventListener('scroll', lift); }
