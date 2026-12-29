// What one hears follows what one sees: the same time, the same path, the same train. It begins with the visitor's first press; before that a browser lets nothing sound.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k, sm = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, any = n => Math.floor(Math.random() * n);
const X0 = -2.34, X1 = 5.46, PITCH = 9.36;                                                                                                  // the coach, from car.js
const FILES = ['shots', 'beds', 'arrive', 'coach'], N = { wood: 6, deck: 6, stone: 8, creak: 5 };                              // cut from recordings by tools/sound.py; whose they are: assets/sound/CREDITS.txt

export class Sound {
  // k: the story's constants and its functions camera, stroll, train
  constructor(k) { this.k = k; this.on = false; this.steps = null; }

  // where a foot comes down: every so far along the very path the camera takes
  walk() {
    const { A0, B0, C0, BL, camera, stroll, train } = this.k, out = [], along = (t0, t1, stride, at, put) => { let p = at(t0), d = stride * .45, n = 0; for (let t = t0; t <= t1; t += .02) { const q = at(t); d += Math.hypot(q[0] - p[0], q[2] - p[2]); p = q; if (d >= stride) { d -= stride; put(t, n++); } } };
    along(18.4, C0 - .5, .34, stroll, (t, n) => { const near = sm(18.4, C0, t); out.push({ T: A0 + B0 + t, kind: 'wood', v: .26, pan: n % 2 ? .10 : -.10, n }); if (t > C0 - BL) out.push({ T: BL - C0 + t, kind: 'wood', v: mix(.07, .30, near ** 1.5), pan: (n % 2 ? .16 : .02) + .1 * (1 - near), n, wet: mix(1.6, .5, near) }); });      // one's own feet at the end are the ones heard at the beginning, from behind
    const bank = t => camera(A0 + t, 1.6, 0, 0).C, deck = t => { const c = bank(t), r = train(t); return [c[0] - r[0], 0, c[2] - r[2]]; };
    along(16.6, 43.6, .62, bank, (t, n) => out.push({ T: A0 + t, kind: 'stone', v: .34, pan: n % 2 ? .14 : -.14, n }));
    along(44.2, 53.0, .52, deck, (t, n) => out.push({ T: A0 + t, kind: 'deck', v: t < 47.4 ? .34 : .30, pan: n % 2 ? .10 : -.10, n, car: t > 47.4 }));
    return out.sort((a, b) => a.T - b.T);
  }

  async load(c) {
    const get = async f => { const r = await fetch(new URL(`./assets/sound/${f}`, import.meta.url)); if (!r.ok) throw new Error(`${f}: ${r.status}`); return r; };
    const [map, ...files] = await Promise.all([get('map.json').then(r => r.json()), ...FILES.map(async f => c.decodeAudioData(await (await get(f + '.m4a')).arrayBuffer()))]); return { map, files };
  }
  // fetched and decoded while the first picture waits, so that the story begins with its sound
  ready() { return this.data ??= this.load(new OfflineAudioContext(1, 1, 48000)).catch(e => { this.data = null; throw e; }); }
  // c: a context, offline for the tests
  build(c, { map, files }) {
    this.c = c; this.steps ||= this.walk(); const G = (v, to) => { const g = c.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }, L = (f, to) => { const b = c.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = f; b.Q.value = .5; b.connect(to); return b; };
    const shift = files.map(b => { const d = b.getChannelData(0), n = Math.floor(.4 * b.sampleRate); let k = 0; for (let i = 1; i < n; i++) if (Math.abs(d[i]) > Math.abs(d[k])) k = i; return k / b.sampleRate - .2; });      // every file begins with a click at 0.2 s: how far has this decoder moved it?
    this.P = Object.fromEntries(Object.entries(map).map(([k, [f, at, len]]) => [k, { buf: files[f], at: at + shift[f], len }])); this.run = {};
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -8; lim.knee.value = 6; lim.ratio.value = 8; lim.attack.value = .003; lim.release.value = .2; lim.connect(c.destination); this.main = G(0, lim);
    // each world has one way out to the ear: how loud, and how dull when it is heard through a page or a wall
    const world = () => { const g = G(0, this.main), f = L(18000, g); return { g: g.gain, f: f.frequency, in: G(1, f), send: null }; };
    this.lib = world(); this.bank = world(); this.car = world(); this.rail = world();
    const { buf, at, len } = this.P.hall, k = Math.round(at * buf.sampleRate), n = Math.floor(len * buf.sampleRate), ir = c.createBuffer(2, n, buf.sampleRate), v = c.createConvolver(); for (const i of [0, 1]) ir.copyToChannel(buf.getChannelData(i).slice(k, k + n), i); v.buffer = ir; v.connect(this.lib.in); this.lib.send = v;
    const bed = (name, to) => { const P = this.P[name], s = c.createBufferSource(), g = G(0, to.in); s.buffer = P.buf; s.loop = true; s.loopStart = P.at; s.loopEnd = P.at + P.len; s.connect(g); s.start(0, P.at); return g.gain; };
    this.g = { room: bed('room', this.lib), clock: bed('clock', this.lib), water: bed('water', this.bank), reeds: bed('reeds', this.bank) };
    this.when = -1;
  }
  toggle() {
    if (!this.c) { const c = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 48000 }); c.resume(); this.c = c; this.main = null; this.ready().then(d => { this.build(c, d); this.fade(); }).catch(e => { console.error('sound:', e); c.close(); this.c = null; }); }      // after a failure the next press tries again
    this.on = !this.on; this.fade(); return this.on;
  }
  fade() { const c = this.c; if (!c || !this.main) return; if (this.on) c.resume(); this.main.gain.cancelScheduledValues(c.currentTime); this.main.gain.setTargetAtTime(this.on ? 1 : 0, c.currentTime, this.on ? .5 : .12); }
  hush(away) { if (this.c && this.on) away ? this.c.suspend() : this.c.resume(); }                                                          // while the page is out of sight

  play(name, to, v, pan = 0, rate = 1, wet = 0, at = 0) {
    if (v < .002) return; const c = this.c, P = this.P[name], n = this.now + at, s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = P.buf; s.playbackRate.value = rate; g.gain.value = v; p.pan.value = clamp(pan, -1, 1); s.connect(g).connect(p); p.connect(to.in); if (to.send && wet) { const w = c.createGain(); w.gain.value = wet; p.connect(w).connect(to.send); } s.start(n, P.at, P.len);
  }
  // a piece that belongs to one stretch of the story, u seconds after its beginning. It runs by itself while the story keeps its pace, is set right when the reader hurries on, and falls silent when time is held
  track(name, to, u, pan, hurry, held) {
    const c = this.c, P = this.P[name], now = this.now; let q = this.run[name]; const gone = held || u < 0 || u > P.len - .05, soft = hurry ? .11 : .035;      // while one hurries the pieces overlap for longer, and follow each other slowly enough to be heard as wheels
    if (q && (gone || Math.abs(now - q.t0 - u) > .16 && (!hurry || now - q.born > .8))) { q.g.gain.cancelScheduledValues(now); q.g.gain.setTargetAtTime(0, now, soft); q.s.stop(now + .8); q = this.run[name] = null; } if (gone) return;
    if (!q) { const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = P.buf; g.gain.value = 0; g.gain.setTargetAtTime(1, now, soft); p.pan.value = pan; s.connect(g).connect(p).connect(to.in); s.start(now, P.at + u, P.len - u); q = this.run[name] = { s, g, p, t0: now - u, born: now }; }
    q.p.pan.setTargetAtTime(pan, now, .08);
  }

  // from a to b in the story's time, seen from cam. at: the context's time, only when it is not running by itself
  tick(a, b, cam, at) {
    if (!this.main || !this.on) return; const { A0, B0, C0, BL, LEAF, train } = this.k, now = this.now = at ?? this.c.currentTime, t1 = b - A0, t2 = t1 - B0, t3 = t2 - C0, first = t2 < 0, C = cam.C, tr = train(t1), dt = now - (this.was ?? now); this.was = now; const pace = this.pace = dt > 0 ? mix(this.pace ?? 1, clamp((b - a) / dt, 0, 8), .12) : this.pace ?? 1;
    // ---- how much of each world reaches the ear
    if (now - this.when > .035 || now < this.when) {
      this.when = now; const set = (p, v, k = .09) => p.setTargetAtTime(v, now, k), e1 = sm(13.8, 17.6, t1), e2 = sm(14.2, 17.6, t2), door = sm(46.7, 49.6, t1), back = first && t1 > 16 && t1 < 45 ? clamp(cam.F[2]) : 0, live = sm(14.4, 21, t1);
      const libA = mix(1, .16 + .30 * back, e1) * (1 - sm(33, 42, t1)), libB = mix(.34 * sm(1.5, 13, t2), 1, e2);
      set(this.lib.g, Math.max(libA, libB)); set(this.lib.f, t2 > 0 ? mix(mix(500, 1700, sm(2, 13, t2)), 18000, e2 ** 2) : mix(18000, 900 + 1700 * back, Math.sqrt(e1)));
      set(this.bank.g, mix(.42 * sm(-1.6, 11, t1), 1, e1) * mix(1, .40, door) * (1 - .55 * sm(51, 58, t1)) * (1 - e2)); set(this.bank.f, Math.min(mix(mix(420, 1900, sm(0, 12, t1)), 18000, e1 * live ** 1.5), mix(18000, 950, door)));      // from a print, thin; it opens as the picture comes to life
      set(this.car.g, .84 * sm(46.6, 47.4, t1) * mix(1, .20, e2) * (1 - sm(17, 25, t2))); set(this.car.f, mix(18000, 420, Math.sqrt(e2))); set(this.rail.g, first ? .76 * mix(1, .3, door) : 0); set(this.rail.f, 18000);
      set(this.g.room, .034); set(this.g.clock, .02); set(this.g.water, .58); set(this.g.reeds, .62 * (first && t1 < 46 ? 1 + .5 * back : 1));
    }
    // ---- the train: composed beforehand to its very motion, see tools/sound.py
    const held = b <= a, hurry = pace > 1.25, X = clamp(C[0], tr[0] + X0 - 2 * PITCH - 7, tr[0] + X1) - C[0], Z = tr[2] - C[2]; this.track('arrive', this.rail, t1 - 25.5, clamp(.85 * (X * cam.R[0] + Z * cam.R[2]) / (Math.hypot(X, Z) + 2), -.85, .85), hurry, held); this.track('coach', this.car, t1 - 49, 0, hurry, held);
    if (held || b - a > .6) return; const leaf = T => clamp((T - LEAF[0]) / (LEAF[1] - LEAF[0])), To = t3 >= 0 ? BL + t3 : b, x = T => a < T && b >= T, y = T => To - (b - a) < T && To >= T;
    // ---- a leaf of the book
    if (y(LEAF[0] + .02)) this.play(t3 >= 0 ? 'leaf1' : 'leaf0', this.lib, .62, 0, clamp(pace, 1, 2.2) ** .5, .22);
    // ---- feet
    for (const s of this.steps) if (x(s.T)) { const kind = s.kind === 'deck' && !s.car ? 'wood' : s.kind, to = s.kind === 'stone' ? this.bank : s.kind === 'deck' ? (s.car ? this.car : this.rail) : this.lib, i = (s.n * 5 + (s.n >> 1)) % N[kind]; this.play(kind + i, to, s.v * (.80 + .30 * Math.random()), s.pan, .95 + .08 * Math.random(), s.wet ?? .4); if (s.kind === 'wood' && s.n % 3 === 1) this.play('creak' + any(N.creak), to, s.v * .5, s.pan, .92 + .12 * Math.random(), s.wet ?? .4, .07); }
    if (x(A0 + 53.75)) this.play('sit', this.car, .28);
  }
}
