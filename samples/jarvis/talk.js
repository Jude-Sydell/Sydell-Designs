/* Jarvis on the page. One click on the globe opens a chat inside it; a double click that is held listens until you let go, then answers out loud. */
import { breaths, bye, Pause } from './speech.js';
import { record, speaker, prepare } from './mic.js';
const $ = (s, r = document) => r.querySelector(s);
export function talk({ root, globe, call, pull, away, show, cardOpen, hideCard }) {
  const core = $('#core'), chat = $('#chat'), log = $('#log'), form = $('#chat form'), box = $('#say'), hear = $('#hear'), mic = $('#mic'), starters = $('#starters');
  let leaving = 0, chatting = false, mood = '', held = false, live = null, turn = 0, ending = 0, busy = false, conv = false, auto = false, pause = null, misses = 0, asking = false, next = 0;
  const setMood = m => { mood = m; globe.mood = m; root.classList.toggle('voice', !!m && !chatting); chat.dataset.mood = m; root.classList.toggle('conv', conv); box.placeholder = conv && m === 'listen' ? 'Listening. Say “that’s all” to finish' : 'Ask Jarvis'; globe.wake(); };
  const tell = t => { hear.textContent = t; hear.classList.toggle('long', t.length > 110); };

  /* ---- chat ---- */
  function line(who, text, r = {}) {
    starters.hidden = true; if (who === 'you') for (const x of log.querySelectorAll('.vesper')) x.classList.add('old');
    const li = document.createElement('li'); li.className = who; const p = document.createElement('p'); p.textContent = r.lines ? text.replace(/:$/, '.') : text; li.append(p);
    if (r.lines?.length) { const ul = document.createElement('ul'); for (const [t, side] of [...(r.rows || r.lines.map(t => [t, ''])), ...(r.more ? [[`And ${r.more} more`, '']] : [])]) { const x = document.createElement('li'), m = document.createElement('span'); x.textContent = t; m.textContent = side; x.append(m); ul.append(x); } li.append(ul); }
    if (r.buttons?.length) { const d = document.createElement('div'); d.className = 'acts'; r.buttons.forEach((b, i) => { const x = document.createElement('button'); x.type = 'button'; x.className = r.ask && i === 0 && r.buttons.length === 2 ? 'solid' : 'ghost'; x.textContent = b.label; x.onclick = () => { if (busy) return; d.remove(); b.do ? send({ do: b.do }, '', conv) : send({ text: 'no' }, b.label, conv); }; d.append(x); }); li.append(d); }
    log.append(li); while (log.children.length > 40) log.firstChild.remove(); log.scrollTop = log.scrollHeight; return li;
  }
  function openChat(keep) {
    if (chatting) return; if (keep !== true) { for (const x of [...log.children]) x.remove(); starters.hidden = false; box.value = ''; call('/api/fresh', {}).catch(() => {}); } // a clean page each time; what was said is kept on the Mac
    hideCard(); chatting = true; clearTimeout(leaving); chat.classList.remove('leaving'); globe.chat = true; globe.open = true; root.classList.remove('voice'); root.classList.add('chatting'); chat.hidden = false; const hr = new Date().getHours(); $('p', starters).textContent = `Good ${hr < 12 ? 'morning' : hr < 18 ? 'afternoon' : 'evening'}, sir. What’s up?`; log.scrollTop = log.scrollHeight; if (!matchMedia('(pointer:coarse)').matches) box.focus({ preventScroll: true }); globe.pulse(); }
  function closeChat() { if (!chatting) return; chatting = false; globe.chat = false; globe.open = false; root.classList.remove('chatting'); const had = chat.contains(document.activeElement); chat.classList.add('leaving'); leaving = setTimeout(() => { chat.hidden = true; chat.classList.remove('leaving'); }, 340); quiet(); if (had) core.focus({ preventScroll: true }); globe.wake(); }
  async function send(body, shown, aloud) {
    if (busy) return; busy = true; if (auto) unhear(); const mine = ++turn; if (shown || body.text) line('you', shown || body.text); setMood('think'); let r;
    try { r = await call('/api/ask', body); } catch (e) { r = { say: e.message }; conv = false; } finally { busy = false; }
    const li = line('vesper', r.say, r); if (r.changed) { globe.pulse(); pull().catch(() => {}); } if (mine !== turn) return; asking = !!r.ask;
    if (r.ask && aloud) openChat(true); // the buttons need somewhere to be pressed; a spoken "yes" works too
    if (aloud || r.speak) await speak(r.speech || [r.say], r.say + (r.lines ? '\n' + r.lines.join('\n') : ''), mine); else setMood('');
    if (r.open) { if (mine !== turn && !auto) return; const on = conv && !globe.narrow; clearTimeout(next); closeChat(); await pull().catch(() => {}); show(r.open); if (on) { conv = true; after(++turn); } else if (mood) quiet(); } else if (chatting) li.scrollIntoView({ block: 'nearest' });
  }
  form.onsubmit = e => { e.preventDefault(); const t = box.value.trim(); if (!t || busy) return; box.value = ''; if (conv) quiet(); if (bye(t, asking)) return closeChat(); send({ text: t }); };
  box.addEventListener('input', () => { if (conv) quiet(); }); // typing takes over from talking
  starters.onclick = e => { const b = e.target.closest('button'); if (b) send({ text: b.textContent }); };
  $('#chat .x').onclick = closeChat;
  document.addEventListener('pointerdown', e => { if (chatting && (!held || auto) && !e.target.closest('#chat,#toast')) closeChat(); });
  document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (mood) quiet(); else closeChat(); });

  /* ---- voice ---- */
  const finish = wait => { clearTimeout(ending); ending = setTimeout(() => { if (!held) { conv = false; setMood(''); leave('settle'); } }, wait); };
  /* A sign-in fills the screen. When the talking is over the Mac app is told to get out of the way, or just to be a window again. */
  let visit = false, offered = false; const leave = how => { if (!visit) return; visit = offered = false; window.webkit?.messageHandlers?.jarvis?.postMessage(how); };
  /* A conversation: once Jarvis has answered it listens again by itself, until you say you are finished, tap the globe or say nothing. */
  function after(mine) { if (!conv || document.hidden) return finish(chatting ? 200 : 3500); clearTimeout(ending); clearTimeout(next); next = setTimeout(() => { if (conv && mine === turn) listen(true); }, 300); }
  function unhear() { auto = held = false; pause = null; globe.heard = 0; const t = tape; tape = null; t?.stop(); if (!away()) call('/api/listen', { on: false }).catch(() => {}); }
  async function end() { conv = false; hideCard(); if (chatting) closeChat(); const mine = ++turn; const all = ['Later, sir.', 'Catch you later, sir.', 'See you, sir.'], bye1 = all[Math.floor(Math.random() * all.length)]; tell(bye1); const go = visit; visit = false; await speak([bye1], bye1, mine); if (go) { visit = true; leave('minimize'); } if (mine === turn) finish(500); }
  const YES = /^(yes|yeah|yep|yup|sure|ok|okay|actually|uh|um|please|you can|i do|of course|absolutely|definitely|sir|jarvis|[ ,.!])+$/i;
  const noted = s => { if (!auto || !s) return; if (s === 'start') { if (away()) tell('Listening'); } else if (s === 'done') release(); else quiet(); };
  document.addEventListener('visibilitychange', () => { if (document.hidden && conv) quiet(); }); // never listens out of sight
  /* Signing in to the Mac: the rundown is fetched while the globe forms, and spoken once it has. Locking the Mac cuts it off. */
  async function hello(full) {
    if (held || busy) { visit = true; return leave('settle'); } hideCard(); if (chatting) closeChat(); visit = false; if (mood) await quiet(); visit = true; const mine = ++turn; root.classList.add('booting'); let failed = '';
    const ready = call('/api/hello', { full: !!full }, 30000).then(r => { if (mine === turn) { wake(); lines = new Map([[breaths(r.say)[0], null]]); for (const k of lines.keys()) { const p = fetchLine(k); p.catch(() => {}); lines.set(k, p); } } return r; }).catch(e => { failed = e.message; });
    await globe.intro(() => root.classList.remove('booting')); root.classList.remove('booting'); const r = await ready; if (!r || mine !== turn) { if (failed) { console.warn('hello:', failed); leave('settle'); } return; }
    locked = false; misses = 0; asking = false; conv = offered = true; call('/api/fresh', {}).catch(() => {}); await speak(r.say, r.say.join(' '), mine); if (!locked) await call('/api/hello', { said: true }).catch(() => {});
  }
  let lines = null, locked = false; const lineOf = t => { const p = lines?.get(t); lines?.delete(t); return p || fetchLine(t); };
  const hushed = () => { locked = true; if (mood || conv) quiet(); };
  async function quiet() { clearTimeout(ending); clearTimeout(next); conv = false; leave('settle'); if (auto) unhear(); turn++; const was = mood; hush(); setMood(''); if (was === 'speak') away() ? window.speechSynthesis?.cancel() : call('/api/speak', {}).catch(() => {}); }
  /* The answer is made a breath at a time, the next while this one plays, so it starts quickly and never waits in the middle. */
  let ac = null, ear = null, playing = null, meter = 0;
  const wake = () => { ac ||= new AudioContext(); if (!ear) { ear = ac.createAnalyser(); ear.fftSize = 1024; ear.connect(ac.destination); } ac.resume().catch(() => {}); };
  const hush = () => { cancelAnimationFrame(meter); meter = 0; const p = playing; playing = null; if (p) { p.onended = null; try { p.stop(); } catch {} } };
  const fetchLine = async text => { const r = await fetch('/api/say', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text }) }); if (!r.ok) throw new Error('voice'); return ac.decodeAudioData(await r.arrayBuffer()); };
  const play = buf => new Promise(done => { const n = ac.createBufferSource(); n.buffer = buf; n.connect(ear); playing = n; n.onended = done; n.start(); });
  function listenToSelf() { const d = new Float32Array(ear.fftSize), go = () => { ear.getFloatTimeDomainData(d); let e = 0; for (const v of d) e += v * v; globe.heard = Math.min(1, Math.sqrt(e / d.length) * 5.5); meter = requestAnimationFrame(go); }; cancelAnimationFrame(meter); go(); }
  async function speak(said, shown, mine) {
    const text = said.join(' '), parts = breaths(said); finish(90000); const many = shown.length > 90 || parts.length > 3; // a long answer is shown a line at a time, as it is said
    try {
      wake(); let next = lineOf(parts[0]);
      for (let i = 0; i < parts.length; i++) { finish(90000);
        const buf = await next; if (mine !== turn) return; next = i + 1 < parts.length ? fetchLine(parts[i + 1]) : null; next?.catch(() => {});
        if (!i && next) { const need = 500 + parts[1].length * 40 - buf.duration * 1000; if (need > 0) await Promise.race([next.catch(() => {}), new Promise(r => setTimeout(r, Math.min(1400, need)))]); if (mine !== turn) return; } // start only once the next line can follow without a gap
        if (!i || many) tell(many ? parts[i].replace(/\.$/, '') : shown); if (!i) { setMood('speak'); listenToSelf(); } await play(buf); if (mine !== turn) return;
      }
      hush(); globe.heard = 0; after(mine);
    } catch { if (mine !== turn) return; hush(); tell(shown); setMood('speak'); try { if (away()) await ownVoice(text, mine); else await call('/api/speak', { text }); } catch { if (mine === turn) finish(6000); } }
  }
  /* If the Mac's voice does not arrive, a phone reads the answer itself rather than making the Mac talk to an empty room. */
  const ownVoice = (text, mine) => new Promise((ok, no) => { const S = window.speechSynthesis; if (!S) return no(); const u = new SpeechSynthesisUtterance(text); u.lang = 'en-GB'; u.onend = () => { if (mine === turn) after(mine); ok(); }; u.onerror = no; u.onboundary = () => { globe.heard = .55 + Math.random() * .45; }; S.cancel(); S.speak(u); });
  const heard = t => { globe.heard = 0; if (held) return; if (!t && conv && !misses++) return listen(true); if (!t && conv) return quiet(); if (t) { misses = 0; if (bye(t, asking)) return end(); conv = true; if (offered && YES.test(t.trim())) { offered = false; tell(t); turn++; return void speak(['Sure, sir. What do you need?'], 'Sure, sir. What do you need?', turn); } offered = false; } if (!t) { tell(`Sorry sir, I missed that. ${matchMedia('(pointer:coarse)').matches ? 'Double-tap' : 'Double-click'}, hold, and speak.`); finish(3500); } else { tell(t); send({ text: t }, '', true); } };
  /* On a phone its own microphone is used, and the words are worked out on the Mac. */
  let tape = null;
  async function listenHere(mine) {
    const asked = performance.now(), t = await record(ac, l => { if (mood !== 'listen') return; globe.heard = l; if (pause) noted(pause.level(l, performance.now())); });
    if (held && mine === turn) { tape = t; if (auto) pause = new Pause(performance.now()); else tell('Listening'); return; } t.stop(); // let go before the microphone was ready, usually because the phone asked first
    if (mine !== turn) return; globe.heard = 0; tell(performance.now() - asked > 900 ? 'The microphone is ready. Double-tap and hold again.' : 'Hold while you speak.'); finish(3500);
  }
  async function releaseHere() {
    const t = tape; tape = null; if (!t) return; const mine = turn, w = t.stop(); globe.heard = 0; if (w.seconds < .3) return heard('');
    try { const r = await fetch('/api/hear', { method: 'POST', headers: { 'content-type': 'audio/wav' }, body: w.blob, signal: AbortSignal.timeout(60000) }).catch(() => { throw new Error('Jarvis can’t reach your Mac right now.'); }), j = await r.json().catch(() => ({ error: 'Jarvis can’t reach your Mac right now.' })); if (mine !== turn) return; if (!r.ok || j.error) throw new Error(j.error); heard(j.text); }
    catch (e) { if (mine === turn) { tell(e.message); finish(6000); } }
  }
  document.addEventListener('pointerup', () => { if (away()) { wake(); if (!tape) speaker(); prepare(ac).catch(() => {}); } }, true); // phones only allow sound that a tap has started
  function connect() {
    if (live && live.readyState !== 2) return; live = new EventSource('/api/voice');
    live.onmessage = e => { const m = JSON.parse(e.data);
      if (m.event === 'level') { globe.heard = m.level; if (pause) noted(pause.level(m.level, performance.now())); } else if (m.event === 'word') globe.heard = .55 + Math.random() * .45;
      else if (m.event === 'heard' && mood === 'listen') { if (m.text || !auto) tell(m.text || 'Listening'); if (pause) noted(pause.hear(m.text, performance.now())); }
      else if (m.event === 'spoken' && mood === 'speak') { globe.heard = 0; after(turn); }
      else if (m.event === 'final' && (mood === 'listen' || mood === 'wait')) { globe.heard = 0; heard(m.text); }
    };
  }
  async function listen(again) {
    if (held) { if (!auto || again) return; unhear(); } held = true; auto = !!again; pause = null; if (!again) { conv = false; misses = 0; globe.lock = true; } clearTimeout(ending); clearTimeout(next); turn++; hush(); wake(); call('/api/say', {}).catch(() => {}); if (!away()) connect(); if (!again) tell(away() ? 'One moment' : 'Listening'); setMood('listen'); if (!again) globe.pulse(); const mine = turn;
    try { if (away()) return await listenHere(mine); await call('/api/listen', { on: true }); if (again && auto && mine === turn) pause = new Pause(performance.now(), { words: true }); if (!held) await call('/api/listen', { on: false }); }
    catch (e) { if (mine !== turn) return; conv = auto = false; tell(e.message); if (chatting) line('vesper', e.message); held = false; globe.lock = false; finish(7000); }
  }
  async function release() { if (!held) return; held = auto = false; pause = null; globe.lock = false; if (mood === 'listen') setMood('wait'); finish(130000); if (away()) return releaseHere(); try { await call('/api/listen', { on: false }); } catch { finish(0); } }

  /* ---- one click, or two with the second held ---- */
  let tapped = 0, tapTimer = 0, holdTimer = 0, pressing = false;
  core.addEventListener('pointerdown', e => {
    if (e.button || cardOpen() || chatting) return; pressing = true;
    if (performance.now() - tapped < 340) { clearTimeout(tapTimer); tapped = 0; holdTimer = setTimeout(() => { holdTimer = 0; if (!root.classList.contains('drag')) listen(); }, 170); }
  });
  addEventListener('pointerup', e => {
    if (held && !auto) { release(); pressing = false; return; } if (!pressing) return; pressing = false; const dragged = root.dataset.dragged === '1';
    if (holdTimer) { clearTimeout(holdTimer); holdTimer = 0; if (!dragged) openChat(); return; }
    if (dragged || !e.target.closest?.('#core')) return; if (mood) return void quiet(); tapped = performance.now(); clearTimeout(tapTimer); tapTimer = setTimeout(openChat, 340);
  }, true);
  addEventListener('pointercancel', () => { pressing = false; clearTimeout(holdTimer); holdTimer = 0; if (!auto) release(); }); addEventListener('blur', () => { if (!auto) release(); });
  core.addEventListener('contextmenu', e => e.preventDefault());
  /* Keyboard: Enter types, holding Space talks. Screen readers send a plain click. */
  const keys = (el, short) => { let t = 0; el.addEventListener('keydown', e => { if (e.key !== ' ' && e.key !== 'Enter') return; e.preventDefault(); if (e.repeat) return; if (e.key === 'Enter') return short(); t = setTimeout(() => { t = 0; listen(); }, 220); }); el.addEventListener('keyup', e => { if (e.key !== ' ') return; e.preventDefault(); if (t) { clearTimeout(t); t = 0; short(); } else release(); }); };
  keys(core, openChat); keys(mic, () => {}); core.addEventListener('click', e => { if (e.detail === 0) openChat(); });
  mic.addEventListener('pointerdown', e => { if (!e.button) { e.preventDefault(); if (auto) quiet(); else listen(); } }); mic.addEventListener('contextmenu', e => e.preventDefault());
  return { openChat, closeChat, hello, hushed };
}
