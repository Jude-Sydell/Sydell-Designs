import { Clock } from './clock.js';
import { Under } from './under.js';
/* A globe of dots (WebGL) you can turn by dragging. Each update is pinned to a spot on its surface;
   as that spot comes round to the front, a line grows out of it and its label appears. */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), step = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, TAU = Math.PI * 2, wrap = a => a - TAU * Math.round(a / TAU);
const VERT = `attribute vec4 p;uniform vec2 R,C;uniform float S,T,K,DP,F,YW,PT,LV,OP,PH,WV;uniform float BT;uniform vec3 D;varying float a;
float n3(vec3 q){return sin(q.x*2.3+T*.31+1.7*sin(q.y*1.9-T*.21))*.5+sin(q.y*3.7-T*.27+1.3*sin(q.z*2.6+T*.17))*.3+sin(q.z*5.3+q.x*4.1+T*.23)*.2;}
float fold(vec3 q){return 1.-abs(n3(q*2.3+3.)*1.5);}
/* p.w = layer + random. 0 fine mesh, 1 second crumpled mesh, 2 clumps, 3 spray, 4 bright specks inside */
void main(){float k=floor(p.w),s=fract(p.w),L=length(p.xyz);vec3 o=p.xyz/L,q=o;float is1=step(.5,k)*step(k,1.5),is2=step(1.5,k)*step(k,2.5),is3=step(2.5,k)*step(k,3.5),is4=step(3.5,k);
 vec3 f=o*(1.+is1*.35)+is1*vec3(3.1,1.7,5.3);float n=n3(f),m=n3(f.zxy*3.1+4.),cr=pow(max(0.,fold(f)),3.),mask=smoothstep(-.25,.55,n3(o.yzx*2.6+vec3(1.,T*.05,2.))+m*.35);
 q=normalize(o+vec3(n3(f.yzx*2.6),n3(f.zxy*2.6+2.),n3(f*2.2+6.))*(.085+.05*is1)*(1.-is3*.5));
 float rad=1.+n*.05+m*.034+cr*.075*(1.-2.*is1*.5)-is1*.015+K*(.10+.10*n)+mix(LV,LV*.35,OP)*(.015+.03*abs(n3(o*4.5+vec3(0.,T*.9,0.))))+WV*.02*abs(n3(o*4.5))+(L-1.)*(is2+is3*(.35+1.1*mask));rad=mix(rad,1.+(rad-1.)*.34,OP);q*=mix(rad,L,is4);
 float cy=cos(YW),sy=sin(YW),cx=cos(PT),sx=sin(PT);q=vec3(q.x*cy+q.z*sy,q.y,q.z*cy-q.x*sy);q=vec3(q.x,q.y*cx-q.z*sx,q.z*cx+q.y*sx);
 float near=pow(max(0.,dot(normalize(q),normalize(vec3(D.xy,.0001)))),26.)*D.z*(1.-is4);q.xy+=D.xy*near*(.04+.20*s);
 float rim=1.-abs(q.z)/max(length(q),.001),big=pow(s,7.);float back=q.z<0.?.6:1.;
 a=(.19+.62*pow(rim,2.)+.34*cr*(1.-rim))*(.55+.6*s)*(.6+.6*mask);
 a=mix(a,(.09+.66*pow(rim,1.7))*(.4+.8*s)*(.4+.9*mask),is1);a=mix(a,(.035+.72*pow(rim,1.9))*(.2+.9*s)*(.3+.8*mask),is2);a=mix(a,(.05+.75*pow(rim,1.5))*(.3+.9*s)*(.3+.9*mask),is3);
 a=mix(a,(.45+.55*sin(T*(.5+s)+s*40.))*.9+.1,is4);a=a*back+near*.5;
 a*=F*mix(mix(.34,1.,is4),1.,smoothstep(.30,.78,length(q.xy)));float w=length(q.xy),wv=pow(.5+.5*sin(w*24.+PH),5.)*WV;a*=1.+wv*2.6*smoothstep(.5,.85,w)+(LV-WV)*.55;q.xy*=1.+wv*.05*smoothstep(.8,1.,w);a*=mix(1.,smoothstep(.80,1.,w)*(1.+1.5*smoothstep(.93,1.,w)),OP*.9);q*=mix(1.5,1.,F);
 /* The way in. Loose dots wind down into one point of light, which throws them out again as the globe; a band of light then runs down it. */
 if(BT<5.){float h=fract(s*57.31),h2=fract(s*191.7),j=fract(s*911.3),dl=h2*.45,
  g1=clamp((BT-dl)/(1.72-dl),0.,1.),fall=pow(1.-g1*g1*g1,1.2),R0=.18-.98*log(1.-h*.975),rr=R0*fall,arm=floor(j*3.)/3.*6.2832,sp0=fract(j*3.)-.5,an=arm+sp0*(h2>.72?2.1:1.+2.2*abs(sp0))-R0*1.5+1.1/(rr+.16)+BT*.7,wob=(h2-.5)*.34*fall;
  vec3 disc=vec3(rr*cos(an),rr*sin(an)*.30+wob*(.5+rr*.3),rr*sin(an)*.8);disc.xy=mat2(.956,.292,-.292,.956)*disc.xy;
  float u=clamp((BT-1.78-h*.34)/(1.05+h2*.35),0.,1.),o=1.-pow(1.-u,4.),sp=pow(1.-u,2.)*(3.4+h*1.6),out1=o+.55*sin(u*3.14159)*pow(1.-u,1.3)*(.35+j);
  vec3 b=vec3(q.x*cos(sp)+q.z*sin(sp),q.y,q.z*cos(sp)-q.x*sin(sp))*out1;float two=step(1.78+h*.34,BT);
  q=mix(disc,b,two);float dA=(.17+.83*pow(h2,4.))*smoothstep(0.,.6,BT-h*.35)*mix(.12,1.,smoothstep(0.,.7,rr))*(1.-smoothstep(3.2,4.2,rr));
  float arrive=smoothstep(.0,.9,u),band=exp(-pow((q.y-(-1.25+(BT-2.75)*2.3))*9.,2.))*step(2.6,BT);
  a=mix(dA,mix(.46*(.3+h2)*smoothstep(0.,.35,o),a,arrive),two)+band*two*(.35+.5*s)*step(.35,length(q.xy));}
 vec2 v=C+q.xy*S*(1.+q.z*.06);gl_Position=vec4(v.x/R.x*2.-1.,1.-v.y/R.y*2.,0.,1.);
 float z=1.15+rim*.35+s*.35;z=mix(z,1.2+s*.9+big*1.2,is1);z=mix(z,1.1+s*.9+big*1.9,is2);z=mix(z,1.1+s*1.1+big*1.9,is3);z=mix(z,2.+s*1.6,is4);
 gl_PointSize=DP*(z+near*.8)*clamp(S/290.,.72,1.3+OP*.25);}`;
const FRAG = `precision mediump float;varying float a;void main(){vec2 c=gl_PointCoord-.5;float e=smoothstep(.52,.28,length(c));gl_FragColor=vec4(vec3(a*e),1.);}`;

export class Globe {
  constructor(root, { onMove, onDrag, onSwing }) {
    this.clock = new Clock(); this.under = new Under(root.querySelector('#main'), root); this.clockY = 0; this.spin = 0; this.onSwing = onSwing; Object.assign(this, { grow: 0, level: 0, phase: 0, drop: 0, sink: 0, sky: 0, ring: 0, heard: 0, mood: '', chat: false, lock: false, big: 0, r0: 0 });
    this.boot = 9; Object.assign(this, { root, onMove, onDrag, yaw: 0, pitch: 0, vy: 0, vp: 0, goal: null, slots: new Map(), size: 0, dots: root.querySelector('#dots'), ink: root.querySelector('#ink'), t: 20, k: 0, f: 0, nudge: 0, dir: [0, 0, 0], lines: new Map(), active: '' });
    this.g = this.ink.getContext('2d'); this.still = matchMedia('(prefers-reduced-motion: reduce)'); this.still.addEventListener('change', () => this.wake());
    const v = [], rnd = Math.random, gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) * .87, add = (x, y, z, r, k) => { const m = r / Math.hypot(x, y, z); v.push(x * m, y * m, z * m, k + rnd() * .999); }, any = () => { const y = rnd() * 2 - 1, r = Math.sqrt(1 - y * y), a = rnd() * TAU; return [r * Math.cos(a), y, r * Math.sin(a)]; };
    const mesh = (rings, around, k) => { for (let i = 0; i < rings; i++) { const th = (i + .5) / rings * Math.PI, n = Math.round(around * Math.sin(th)) + 3; for (let j = 0; j < n; j++) { const a = (j + (i & 1) / 2) / n * TAU; add(Math.sin(th) * Math.cos(a), Math.cos(th), Math.sin(th) * Math.sin(a), 1, k); } } };
    mesh(116, 232, 0); mesh(84, 176, 1);
    // Clumps are drawn out into strands that follow the surface, thick in places and thin in others.
    for (let i = 0; i < 300; i++) { const c = any(), q = any(), t = [c[1] * q[2] - c[2] * q[1], c[2] * q[0] - c[0] * q[2], c[0] * q[1] - c[1] * q[0]], tl = Math.hypot(...t) || 1, len = .06 + rnd() * .30, fat = .008 + rnd() ** 2 * .035, h = rnd() ** 2 * .07, n = 14 + Math.round(len * (90 + rnd() * 190)), w = rnd() * 6; for (let j = 0; j < n; j++) { const u = gauss(), e = u * len, f = fat * (1 + .8 * Math.sin(u * 5 + w)), z = Math.sin(u * 3 + w) * .03; add(c[0] + t[0] / tl * e + gauss() * f + z * q[0], c[1] + t[1] / tl * e + gauss() * f + z * q[1], c[2] + t[2] / tl * e + gauss() * f + z * q[2], 1 + h * Math.cos(u * 2) + gauss() * .014, 2); } }
    for (let i = 0; i < 7500; i++) add(...any(), 1 + rnd() ** 2.6 * .26, 3);
    for (let i = 0; i < 70; i++) add(...any(), .35 + rnd() * .5, 4);
    this.data = new Float32Array(v); this.setup(); this.dots.addEventListener('webglcontextlost', e => { e.preventDefault(); this.gl = null; }); this.dots.addEventListener('webglcontextrestored', () => { this.setup(); this.wake(); });
    document.addEventListener('visibilitychange', () => this.wake()); this.handle();
  }
  setup() {
    const gl = this.gl = this.dots.getContext('webgl', { antialias: false, alpha: false }); if (!gl) return; const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
    gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { this.gl = null; return; } this.p = p; this.buf = gl.createBuffer(); this.clock.setup(gl); gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferData(gl.ARRAY_BUFFER, this.data, gl.STATIC_DRAW); gl.enableVertexAttribArray(0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); this.u = Object.fromEntries(['R', 'C', 'S', 'T', 'K', 'DP', 'F', 'D', 'YW', 'PT', 'LV', 'OP', 'PH', 'WV', 'BT'].map(n => [n, gl.getUniformLocation(p, n)]));
  }
  handle() {
    let from = null, moved = false; const root = this.root;
    root.addEventListener('pointerdown', e => { root.dataset.dragged = ''; if (this.open || e.button || e.target.closest('#card,#chat')) return; from = { x: e.clientX, y: e.clientY, t: e.timeStamp, id: e.pointerId }; moved = false; this.vy = this.vp = 0; });
    addEventListener('pointermove', e => {
      if (!from || e.pointerId !== from.id || this.lock) return; const dx = e.clientX - from.x, dy = e.clientY - from.y; if (!moved && Math.hypot(dx, dy) < 6) return;
      if (!moved) { moved = true; root.dataset.dragged = '1'; this.goal = null; root.classList.add('drag'); this.onDrag?.(); from.x = e.clientX; from.y = e.clientY; from.t = e.timeStamp; return; }
      const dt = Math.max(.008, (e.timeStamp - from.t) / 1000), y = dx / this.r * .95, p = -dy / this.r * .7; this.yaw += y; this.pitch = clamp(this.pitch + p, -.16, .16); this.vy += (y / dt - this.vy) * .4; this.vp += (p / dt - this.vp) * .4; Object.assign(from, { x: e.clientX, y: e.clientY, t: e.timeStamp }); this.wake();
    });
    const end = e => { if (!from || e.pointerId !== from.id) return; if (e.timeStamp - from.t > 90) this.vy = this.vp = 0; this.vy = clamp(this.vy, -9, 9); from = null; root.classList.remove('drag'); if (moved) setTimeout(() => { moved = false; }); }; addEventListener('pointerup', end); addEventListener('pointercancel', end);
    root.addEventListener('click', e => { if (moved) { e.stopPropagation(); e.preventDefault(); } }, true); // a drag that ends on a label is not a click
  }
  /* marks come most pressing first and take the spots nearest the front; nobody moves unless the number of spots changes. */
  layout({ w, h, r, narrow, marks }) {
    const dp = Math.min(devicePixelRatio || 1, 2); if (w !== this.w || h !== this.h || dp !== this.dp) { Object.assign(this, { w, h, dp }); for (const c of [this.dots, this.ink]) { c.width = Math.round(w * dp); c.height = Math.round(h * dp); } this.gl?.viewport(0, 0, this.dots.width, this.dots.height); }
    Object.assign(this, { cx: w / 2, cy: h / 2, r0: r, r: r * Math.pow((this.big || r) / r, this.grow), narrow }); const size = Math.max(10, Math.ceil(marks.length / 2) * 2), ids = new Set(marks.map(m => m.id)); if (size !== this.size) { this.slots.clear(); this.size = size; } for (const id of this.slots.keys()) if (!ids.has(id)) this.slots.delete(id);
    const half = size / 2, used = new Set(this.slots.values()), free = Array.from({ length: size }, (_, i) => i).filter(i => !used.has(i)), spot = i => wrap(((i >> 1) + (i & 1 ? .5 : 0)) / half * TAU + .32); free.sort((a, b) => Math.abs(spot(a)) - Math.abs(spot(b)));
    for (const m of marks) if (!this.slots.has(m.id)) this.slots.set(m.id, free.shift());
    for (const [id, l] of this.lines) if (!ids.has(id)) l.out = true;
    for (const m of marks) { const i = this.slots.get(m.id), j = i >> 1, a = spot(i), lat = (i & 1 ? 1 : -1) * (narrow ? .92 : j % 2 ? .74 : .9), l = this.lines.get(m.id), set = { id: m.id, a, lat, tier: !narrow ? 0 : half % 2 && j === half - 1 ? 104 : j % 2 ? 52 : 0, hot: m.hot, out: false }; if (l) Object.assign(l, set); else this.lines.set(m.id, { ...set, p: 0, b: 0, ph: Math.random() }); }
    this.wake();
  }
  /* Where a line starts and ends for a given turn of the globe. */
  where(l, yaw = this.yaw, pitch = this.pitch, cx = this.cx) {
    const t = l.a + yaw, c = Math.cos(l.lat), x = c * Math.sin(t), y0 = Math.sin(l.lat), z0 = c * Math.cos(t), y = y0 * Math.cos(pitch) - z0 * Math.sin(pitch), m = Math.hypot(x, y) || 1, ux = x / m, uy = y / m, r = this.r, d = r * 1.36 + 10 + l.tier;
    return { sx: cx + x * r, sy: this.cy + this.drop + y * r, x: cx + ux * (d + (this.narrow ? 0 : 26)), y: this.cy + this.drop + uy * d, ux, uy, see: this.narrow ? step(.22, .62, Math.cos(t)) : step(.0, .34, Math.cos(t)) };
  }
  spinTo(id, beside) { const l = this.lines.get(id); if (!l) return; const t = wrap(l.a + this.yaw), side = this.narrow || !beside ? clamp(t, -.7, .7) * (this.narrow ? 0 : 1) : (t < 0 ? -1 : 1) * clamp(Math.abs(t), .75, 1.05); this.vy = this.vp = 0; this.goal = this.yaw + wrap(side - t); this.wake(); return this.where(l, this.goal); }
  turn(by) { this.goal = (this.goal ?? this.yaw) + by; this.wake(); }
  /* Plays the way in from the start. `seen` is called when the clock appears and `done` once everything is in place. */
  intro(seen) { this.told = false; this.onBoot = seen; this.boot = this.still.matches ? 4.99 : 0; this.vy = this.vp = 0; this.goal = null; return new Promise(r => { this.booted = r; this.wake(); }); }
  /* The point of light everything falls into, and the two rings it leaves behind. */
  flare(g, cx, cy, r) {
    const b = this.boot, up = step(.5, 1.74, b) ** 2, down = 1 - step(1.76, 2.5, b), l = up * down, put = (R, o) => { const q = g.createRadialGradient(cx, cy, 0, cx, cy, R); q.addColorStop(0, `rgba(255,255,255,${o})`); q.addColorStop(.25, `rgba(255,255,255,${o * .32})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(cx - R, cy - R, R * 2, R * 2); };
    if (l > .002) { const squeeze = 1 - .55 * step(1.45, 1.76, b), pop = b > 1.76 ? 1 + (b - 1.76) * 5 : 1; put(r * .62 * squeeze * pop + 2, Math.min(1, l)); put(r * .10 * pop + 2, Math.min(1, l * 1.3)); const w = r * 2.6 * l * squeeze * pop, h = g.createLinearGradient(cx - w, 0, cx + w, 0); h.addColorStop(0, 'rgba(255,255,255,0)'); h.addColorStop(.5, `rgba(255,255,255,${.75 * l})`); h.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = h; g.fillRect(cx - w, cy - .75, w * 2, 1.5); }
    for (const [at, o, sq] of [[1.78, .8, 1], [1.96, .4, 1]]) { const u = (b - at) / 1.15; if (u <= 0 || u >= 1) continue; const e = 1 - (1 - u) ** 3; g.strokeStyle = `rgba(255,255,255,${o * (1 - u) ** 1.6})`; g.lineWidth = 2.2 * (1 - u) + .4; g.beginPath(); g.ellipse(cx, cy, e * r * 3.1, e * r * 3.1 * sq, 0, 0, TAU); g.stroke(); }
  }
  pulse() { this.k = 1; this.wake(); }
  wake() { if (this.raf || !this.w) return; this.last = 0; this.raf = requestAnimationFrame(t => this.frame(t)); }
  frame(now) {
    this.raf = 0; if (document.hidden) return; const still = this.still.matches, dt = this.last ? clamp((now - this.last) / 1000, .001, .12) : .016; this.last = now; const go = (v, to, sp) => (still ? to : v + (to - v) * (1 - Math.exp(-dt * sp)));
    if (!still) this.t += dt; if (this.boot < 5) { this.boot = still ? 5 : this.boot + Math.min(dt, .04); this.f = 1; if (this.boot > 2.95 && !this.told) { this.told = true; this.onBoot?.(); } if (this.boot >= 5) this.booted?.(); } this.f = still ? 1 : Math.min(1, this.f + dt * .75); this.k = still ? 0 : this.k * Math.exp(-dt * 2.2);
    if (this.goal != null) { this.yaw = go(this.yaw, this.goal, 5); if (Math.abs(this.yaw - this.goal) < .0005) this.goal = null; }
    else if (!this.root.classList.contains('drag') && !still) { this.yaw += this.vy * dt; this.pitch = clamp(this.pitch + this.vp * dt, -.16, .16); const f = Math.exp(-dt * 2.1); this.vy *= f; this.vp *= f; }
    this.spin = still ? 0 : go(this.spin, (this.yaw - (this.was ?? this.yaw)) / dt, 16); this.was = this.yaw;
    /* Home to chat and back is one timed move, eased at both ends and free to turn round half way. The top edge of the globe travels in a straight line while its size changes by proportion, so it never lurches. */
    const aim = this.chat ? 1 : 0; this.gp = still ? aim : clamp((this.gp || 0) + Math.sign(aim - (this.gp || 0)) * Math.min(Math.abs(aim - (this.gp || 0)), dt / 1.05), 0, 1); const x = this.gp; this.grow = x * x * x * (x * (x * 6 - 15) + 10);
    const big = this.big || this.r0, top0 = this.cy - this.r0, top1 = this.cy + this.sink - big; this.r = this.r0 * Math.pow(big / this.r0, this.grow); this.drop = this.grow ? top0 + (top1 - top0) * this.grow + this.r - this.cy : 0;
    const want0 = this.mood === 'think' || this.mood === 'wait' ? .16 + .08 * Math.sin(this.t * 5) : this.mood ? this.heard : 0; this.level = go(this.level, want0, this.mood === 'speak' ? (want0 > this.level ? 11 : 4.5) : want0 > this.level ? 18 : 6); this.ring = go(this.ring, this.mood === 'listen' ? this.level : 0, 8); this.phase = (this.phase + dt * 9) % TAU;
    const A = this.lines.get(this.active), act = A && !A.out ? A : null; this.nudge = go(this.nudge, act && !this.narrow && this.open ? -Math.sign(this.where(act).ux) * Math.min(40, this.r * .14) : 0, 4); const cx = this.cx + this.nudge, cy = this.cy + this.drop, r = this.r, g = this.g, dp = this.dp;
    const want = act ? (({ ux, uy, see }) => [ux, uy, see])(this.where(act)) : [this.dir[0], this.dir[1], 0]; for (let i = 0; i < 3; i++) this.dir[i] = go(this.dir[i], want[i], 6);
    const gl = this.gl; if (gl) { gl.useProgram(this.p); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); const u = this.u, e = 1 - Math.pow(1 - this.f, 3); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform2f(u.R, this.dots.width, this.dots.height); gl.uniform2f(u.C, cx * dp, cy * dp); gl.uniform1f(u.S, r * dp); gl.uniform1f(u.T, this.t); gl.uniform1f(u.K, this.k * (1 - .8 * this.grow)); gl.uniform1f(u.DP, dp); gl.uniform1f(u.F, e); gl.uniform1f(u.YW, this.yaw); gl.uniform1f(u.PT, this.pitch); gl.uniform1f(u.LV, this.level); gl.uniform1f(u.OP, this.grow); gl.uniform1f(u.PH, this.phase); gl.uniform1f(u.WV, this.ring); gl.uniform1f(u.BT, this.boot); gl.uniform3f(u.D, ...this.dir); gl.drawArrays(gl.POINTS, 0, this.data.length / 4);
      this.clock.draw(gl, { w: this.dots.width, h: this.dots.height, dp, cx, cy: this.cy + this.clockY + (this.sky - this.cy - this.clockY) * this.grow, r: this.r0, size: 1 - (this.narrow ? .5 : .66) * this.grow, mood: this.chat ? '' : this.mood, level: this.level, spin: this.spin + (this.boot < 5 ? 7.5 * (1 - step(2.9, 3.15, this.boot)) : 0), held: this.root.classList.contains('drag'), dt, still, t: this.t, f: e * step(2.85, 3.35, this.boot) }); this.under.draw(gl, this.clock, { w: this.dots.width, h: this.dots.height, dp, cx, cy: this.cy, r: this.r0, dt, still, t: this.t, show: !this.mood && !this.chat && !this.grow && !this.clock.morph && e > .98 && this.boot > 3.35 }); this.onSwing?.(this.under.whole, cx - this.cx); }
    g.setTransform(dp, 0, 0, dp, 0, 0); g.clearRect(0, 0, this.w, this.h); if (gl) { this.clock.type(g); this.under.type(g); } g.lineCap = 'round'; if (this.boot < 5 && !still) this.flare(g, cx, cy, r);
    for (const [id, l] of this.lines) {
      const q = this.where(l, this.yaw, this.pitch, cx), on = act === l, dim = (this.open || this.mood) && !on, full = this.boot > 3.7 && this.f > .85 && !l.out && !this.chat && this.grow < .02 + l.ph * .2 ? q.see : 0; l.p = go(l.p, full, l.out ? 7 : 9); if (l.out && l.p < .02) { this.lines.delete(id); continue; }
      this.onMove(id, q, step(.55, 1, l.p)); if (l.p < .01) continue;
      l.b = go(l.b, on ? 1 : dim ? .13 : l.hot ? .8 : .45, 9); const bx = cx + q.ux * r * 1.12, by = cy + q.uy * r * 1.12, at = u => { const v = 1 - u; return [v * v * q.sx + 2 * v * u * bx + u * u * q.x, v * v * q.sy + 2 * v * u * by + u * u * q.y]; }, al = l.b * Math.min(1, l.p * 1.6);
      g.strokeStyle = `rgba(255,255,255,${al})`; g.lineWidth = on ? 1.5 : 1; g.beginPath(); g.moveTo(q.sx, q.sy); for (let i = 1; i <= 18; i++) g.lineTo(...at(i / 18 * l.p)); g.stroke();
      const dot = (x, y, s, o) => { g.fillStyle = `rgba(255,255,255,${o})`; g.beginPath(); g.arc(x, y, s, 0, 6.3); g.fill(); }; dot(q.sx, q.sy, on ? 4 : 3, Math.min(1, al * 1.5)); dot(...at(l.p), on ? 3 : 2, Math.min(1, al * 1.4));
      if (!still && l.p > .97 && !dim) { const u = (this.t * (on ? .6 : l.hot ? .34 : .15) + l.ph) % 1; dot(...at(u), 1.7, Math.sin(u * Math.PI)); }
    }
    if (!still) this.raf = requestAnimationFrame(t => this.frame(t));
  }
}
