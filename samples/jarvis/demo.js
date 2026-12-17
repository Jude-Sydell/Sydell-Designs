/* Portfolio demo. Stands in for the server: everything here is made up, stays in this tab and resets on reload. */
import { parse } from './parse.js';
const H = 36e5, now = Date.now(), day = (n, h = 23, m = 59) => { const d = new Date(now); d.setDate(d.getDate() + n); return d.setHours(h, m, 0, 0); };
/* Nothing at school falls on a weekend, and nothing starts in the middle of the night. */
const weekday = (n, ...t) => { while ([0, 6].includes(new Date(day(n)).getDay())) n++; return day(n, ...t); }, club = new Date(now).getHours() < 15 ? 0 : 1;
const item = o => ({ detail: '', where: '', link: '', allDay: false, ...o });
let items = [
  item({ id: 'event-1', kind: 'event', title: 'Robotics club', at: day(club, 16, 0), end: day(club, 17, 0), where: 'Room 12', detail: 'Bring the sensor kit.' }),
  item({ id: 'event-2', kind: 'event', title: 'Dentist appointment', at: weekday(2, 15, 30), end: weekday(2, 16, 15), where: 'Example Dental' }),
  item({ id: 'event-3', kind: 'event', title: 'Dinner with Sam', at: day(4, 18, 30), end: day(4, 20, 0), where: 'Sample Street Cafe' }),
  item({ id: 'work-1', kind: 'school', title: 'Biology lab report', at: weekday(1), where: 'Biology', detail: 'Two pages, with a graph of the results.' }),
  item({ id: 'work-2', kind: 'school', title: 'Calculus test', test: true, at: weekday(3, 9, 0), where: 'Calculus', detail: 'Chapters 4 and 5.' }),
  item({ id: 'work-3', kind: 'school', title: 'History essay draft', at: weekday(5), where: 'World History' }),
  item({ id: 'work-4', kind: 'school', title: 'Programming project', at: weekday(12), where: 'Computer Science', detail: 'A small game, with a short write-up.' }),
  item({ id: 'mail-1', kind: 'mail', title: 'Can you move Friday’s meeting?', from: 'Alex Example', at: now - 2 * H, unread: true, score: 8, why: ['it is from a person', 'it is unread'] }),
  item({ id: 'mail-2', kind: 'mail', title: 'Your library hold is ready', from: 'Sampleville Library', at: now - 7 * H, unread: false, score: 4, why: ['it mentions a pickup date'] }),
  item({ id: 'note-1', kind: 'note', title: 'Gift ideas for Mom', at: null, made: now - 30 * H })
];
const hidden = new Map();

/* Invented companies, so no price here can be mistaken for a real one. */
const STOCKS = [['ACME', 'Acme Rockets', 184.2, 2.4], ['ORBT', 'Orbit Foods', 62.75, -1.1], ['LUMN8', 'Luminate Labs', 311.4, 5.6], ['PINE', 'Pinecone Paper', 27.9, .3]];
let watching = STOCKS.map(s => s[0]);
function quote(sym, range = '1d') {
  const [symbol, name, price, today] = STOCKS.find(s => s[0] === sym), pct = { '1d': today, '1mo': today * 2.5, '1y': today * 6 }[range], long = { '1d': 6.5 * H, '1mo': 30 * 24 * H, '1y': 365 * 24 * H }[range], base = price / (1 + pct / 100), n = 60, seed = sym.charCodeAt(0) + range.length;
  const points = Array.from({ length: n }, (_, i) => { const k = i / (n - 1); return [now - long * (1 - k), base + (price - base) * k + Math.sin(k * Math.PI) * price * .006 * (Math.sin(i * .7 + seed) + Math.sin(i * 1.9 + seed * 2) * .6)]; });
  return { symbol, name, price, currency: 'USD', base, change: price - base, pct, time: now, open: false, points };
}

const time = t => new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
const when = i => { const n = Math.round((new Date(i.at).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 864e5), d = n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : new Date(i.at).toLocaleDateString([], n < 7 ? { weekday: 'long' } : { month: 'short', day: 'numeric' }), x = new Date(i.at); return i.allDay || (x.getHours() === 23 && x.getMinutes() === 59) ? d : `${d}, ${time(i.at)}`; };
const live = () => items.filter(i => !hidden.has(i.id)), dated = l => l.filter(i => i.at).sort((a, b) => a.at - b.at);
const listed = (say, none, l, side = when) => (l.length ? { say, lines: l.map(i => `${i.title}, ${side(i)}`), rows: l.map(i => [i.title, side(i)]) } : { say: none });
const add = b => { const i = item({ id: b.id || 'own-' + crypto.randomUUID(), kind: b.kind, title: b.title, at: b.at, allDay: !!b.allDay, made: Date.now(), own: true }); items.push(i); return i; };

/* A few set answers. The real one understands far more. */
function ask(text) {
  const t = text.toLowerCase(), l = live(), week = i => i.at - Date.now() < 7 * 24 * H; let m;
  if (m = text.match(/^(?:please )?(?:add|remind me to|remember(?: to)?|note)\s+(.+?)[.!]?$/i)) { const p = parse(m[1]), i = add({ ...p, title: p.title[0].toUpperCase() + p.title.slice(1) }); return { say: i.at ? `Added, sir. ${i.title}, ${when(i)}.` : `Noted, sir. ${i.title}.`, changed: true }; }
  if (/last time|talk(ed)? about|remember when/.test(t)) return { say: 'Last time you asked what to study first. We settled on calculus, then the lab report.' };
  if (/\b(tests?|quiz|exams?)\b/.test(t)) return listed('You have this coming up, sir:', 'No tests coming up, sir.', dated(l.filter(i => i.kind === 'school' && (i.test || /test|quiz|exam/i.test(i.title)))));
  if (/\b(due|homework|school|assignments?|deadlines?)\b/.test(t)) return listed('Due in the next week, sir:', 'Nothing is due this week, sir.', dated(l.filter(i => i.kind === 'school' && week(i))));
  if (/e-?mails?|inbox|messages?/.test(t)) return listed('These look worth your time, sir:', 'Nothing important in your inbox, sir.', l.filter(i => i.kind === 'mail'), i => i.from);
  if (/stocks?|market|prices?/.test(t)) { const q = watching.map(s => quote(s)); return { say: 'Your sample stocks today, sir:', lines: q.map(x => `${x.name}, ${x.pct.toFixed(1)}%`), rows: q.map(x => [x.name, `${x.pct >= 0 ? '▲' : '▼'} ${Math.abs(x.pct).toFixed(2)}%`]) }; }
  if (/schedule|calendar|events?|today|tomorrow|week|plans?/.test(t)) return listed('Here is what is ahead, sir:', 'Your calendar is clear, sir.', dated(l.filter(i => i.kind === 'event' && week(i))));
  if (/^(hi|hello|hey)\b/.test(t)) return { say: 'Hello, sir. What do you need?' };
  if (/thank/.test(t)) return { say: 'Any time, sir.' };
  return { say: 'This is a demo with a few set answers, sir. Try asking about school, your schedule, email or stocks, or tell me to add something.' };
}

const kinds = { school: true, event: true, mail: true }, fail = m => { throw new Error(m); }, on = { on: true, at: now, error: '' };
const api = {
  '/api/state': () => ({ items: live(), sources: { school: on, event: on, mail: on }, portal: {}, settings: { watchlist: watching }, away: false }),
  '/api/quotes': () => ({ quotes: watching.map(s => quote(s)), missing: [] }),
  '/api/quote': (_, q) => quote(q.get('symbol'), q.get('range')),
  '/api/watch': b => { const s = String(b.symbol).trim().toUpperCase(); if (b.remove) watching = watching.filter(x => x !== s); else if (!STOCKS.some(x => x[0] === s)) fail(`The demo only has ${STOCKS.map(x => x[0]).join(', ')}.`); else if (!watching.includes(s)) watching.push(s); return { ok: true }; },
  '/api/capture': add,
  '/api/mark': b => { if (b.done || b.until) hidden.set(b.id, true); else hidden.delete(b.id); return { ok: true }; },
  '/api/ask': b => ask(b.text || ''),
  '/api/fresh': () => ({ ok: true }),
  '/api/alerts': b => { Object.assign(kinds, b?.kinds); return { on: false, key: '', kinds, phones: ['phone'] }; },
  '/api/listen': b => (b.on ? fail('Talking is turned off in this demo. Click the center and type instead.') : { ok: true })
};
/* Nothing the page asks for leaves the browser. */
const real = window.fetch.bind(window);
window.fetch = async (url, o) => {
  if (!String(url).startsWith('/api/')) return real(url, o);
  const u = new URL(url, location.origin), send = (v, status = 200) => new Response(JSON.stringify(v), { status, headers: { 'content-type': 'application/json' } });
  try { return api[u.pathname] ? send(api[u.pathname](o?.body ? JSON.parse(o.body) : null, u.searchParams)) : send({ error: 'Not part of this demo.' }, 400); } catch (e) { return send({ error: e.message }, 400); }
};
window.EventSource = class { constructor() { this.readyState = 1; } close() { this.readyState = 2; } };
