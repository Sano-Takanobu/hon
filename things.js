// Geometry: the library (metres, room axes, origin at the middle of the picture), the lamp, the river bank (metres of the picture).
const random = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const FLOOR = -.87, DESK = -.152, PAGE = 99;

export function library() {
  const o = [], low = [], high = [], rnd = random(7), more = random(41), bag = [], WOOD = [.115, .058, .030], add = (c, h, yaw, col, kind = 0) => o.push(...c, yaw, ...h, ...col, kind + rnd() * .98);
  const CLOTH = [[.20, .045, .035], [.055, .090, .060], [.050, .062, .115], [.24, .155, .070], [.13, .070, .045], [.34, .29, .20], [.085, .080, .085], [.16, .030, .050], [.075, .115, .120]];
  // a bound book. h: half its thickness, height and depth; roll: how far it leans, or a right angle when it lies
  const deal = () => { if (!bag.length) { for (let i = 0; i < 64; i++) bag.push(i); for (let i = 63; i > 0; i--) { const j = Math.floor(more() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } } return bag.pop(); };      // no title comes twice before all have come once
  const bound = (to, c, h, yaw, col, roll = 0, kind = -1, title = -1) => { const pale = col[0] + col[1] + col[2] > .6, r = more(), k = kind >= 0 ? kind : pale ? (r < .8 ? 2 : 3) : r < .62 ? 0 : r < .87 ? 1 : r < .95 ? 3 : 2; to.push(...c, yaw, ...h, roll, ...(k === 2 && !pale ? [.27, .225, .155].map((v, i) => v * (.75 + .5 * more()) + col[i] * .45) : col), k + more() * .98, title >= 0 ? title : deal(), 0); };
  // the block of an open book, in the axes of its own page
  const tome = () => { const g = .091, mid = (4.854 - .80) / 2 / 22 - .1; add([g, mid, -.024], [.192, .137, .006], PAGE, [.17, .085, .045]); add([g, mid - .137, -.006], [.192, .006, .022], PAGE, [.17, .085, .045]);
    for (const e of [-1, 1]) { add([g + e * .0915, mid, -.0125], [.0885, .1278, .0055], PAGE, [.74, .66, .50], 3); add([g + e * .094, mid, -.0165], [.092, .1318, .0015], PAGE, [.10, .028, .024]); } };
  // a wall of shelves; its books face the way yaw turns +z
  const wall = (x, z, yaw, len, tall = 27) => { const c = Math.cos(yaw), s = Math.sin(yaw), at = (u, y, d) => [x + c * u + s * d, y, z - s * u + c * d]; let y = FLOOR + .08;
    for (let r = 0; r < 10; r++) { const H = r < 2 ? .40 : .30; add(at(0, y - .012, -.02), [len / 2, .012, .15], yaw, WOOD); for (let u = -len / 2 + .03; u < len / 2 - .04;) { const w = .016 + .030 * rnd() * rnd() + .004, bay = Math.floor((u + len / 2) / .9), lb = (u + len / 2) % .9; if (lb < .035 || lb + w > .9) { u += .012; continue; } if (rnd() < .012) { u += .05 + rnd() * .16; continue; }
          const h = (H - .07) * (.70 + .30 * rnd()), d = .085 + .035 * rnd(), k = CLOTH[(Math.floor(rnd() * 9) + (rnd() < .6 ? bay + r * 3 : 0)) % 9], g = .7 + .6 * rnd(); bound(r < 5 ? low : high, at(u + w / 2, y + h / 2, .115 - d - .012 * rnd()), [w / 2 - .0004, h / 2, d], yaw, k.map(v => v * g)); u += w; }
      y += H; }
    add(at(0, y + .02, .02), [len / 2 + .05, .035, .19], yaw, WOOD); y += .07;
    for (let r = 0; r < tall; r++, y += .30) { add(at(0, y - .012, -.02), [len / 2, .012, .15], yaw, WOOD); for (let u = -len / 2 + .45; u < len / 2; u += .9) add(at(u, y + .125, .01), [.43, .125, .10], yaw, [rnd(), rnd(), rnd()], 4); }
    for (let u = -len / 2; u <= len / 2 + .01; u += .9) add(at(u, (y + FLOOR) / 2, 0), [.018, (y - FLOOR) / 2, .16], yaw, WOOD); };
  wall(0, -1.75, 0, 5.4); wall(-2.75, .8, Math.PI / 2, 4.5); wall(2.75, .8, -Math.PI / 2, 4.5); wall(-2.45, 3.36, Math.PI, .9);
  add([0, FLOOR - .02, .8], [3, .02, 3], 0, [.060, .034, .022]);
  // desk and stand
  add([.12, DESK - .018, .16], [.92, .018, .46], 0, [1, 1, 1], 2); for (const [x, z] of [[-.74, -.24], [.98, -.24], [-.74, .56], [.98, .56]]) add([x, (DESK - .036 + FLOOR) / 2, z], [.028, (DESK - .036 - FLOOR) / 2, .028], 0, WOOD); add([.12, DESK - .075, .16], [.86, .04, .40], 0, WOOD);
  add([.09, DESK + .035, -.12], [.05, .035, .05], 0, WOOD);
  // a few books left on the desk, and the empty chair
  for (const [y, h, yaw, col, k, ti] of [[.0175, [.0175, .110, .076], .32, CLOTH[2], 1, 60], [.0500, [.0150, .100, .070], .10, CLOTH[0], 0, 59], [.0750, [.0100, .088, .062], .55, CLOTH[5], 2, 4]]) bound(low, [-.455, DESK + y, .02], h, yaw, col, Math.PI / 2, k, ti);
  const cx = .10, cz = 1.02; add([cx, -.42, cz], [.225, .022, .215], .10, WOOD); for (const [a, b] of [[-1, -1], [1, -1]]) add([cx + a * .19, -.655, cz + b * .18], [.018, .215, .018], .10, WOOD);
  for (const a of [-1, 1]) add([cx + a * .20 + .02, -.30, cz + .20 - a * .02], [.018, .57, .018], .10, WOOD); for (let i = -2; i <= 2; i++) add([cx + i * .072 + .02, -.06, cz + .20 - i * .007], [.011, .27, .008], .10, WOOD); add([cx + .02, .235, cz + .20], [.225, .045, .014], .10, WOOD); add([cx + .02, -.32, cz + .20], [.20, .018, .012], .10, WOOD);
  const book = o.length / 11, many = [low.length / 14, high.length / 14]; tome();
  const rear = o.length / 11; wall(0, 3.3, Math.PI, 5.4, 0);                                       // what is behind the chair as long as nobody has come in there
  const cube = []; for (let a = 0; a < 3; a++) for (const s of [-1, 1]) { const n = [0, 0, 0]; n[a] = s; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { const p = [0, 0, 0]; p[a] = s; p[(a + 1) % 3] = u; p[(a + 2) % 3] = v; cube.push(...p, ...n); } }
    // one book: [corner of the outline, what it is there, up or down]; the back and sides first, then the head, then the rest
  const shape = ring => { const v = [], q4 = (a, b, c, d) => v.push(...a, ...b, ...c, ...a, ...c, ...d), strip = (e, f, s, s2 = s) => { for (let i = 0; i + 1 < ring.length; i++) q4([ring[i], e, s], [ring[i + 1], e, s], [ring[i + 1], f, s2], [ring[i], f, s2]); }, end = s => { strip(1, 2, s); strip(3, 4, s); for (let i = 1; i + 1 < ring.length; i++) v.push(ring[0], 5, s, ring[i], 5, s, ring[i + 1], 5, s); };
  strip(0, 0, -1, 1); const wall0 = v.length / 3; end(1); const top = v.length / 3; end(-1); q4([9, 6, -1], [12, 6, -1], [12, 6, 1], [9, 6, 1]); for (const k of [9, 12]) { q4([k, 7, -1], [k, 8, -1], [k, 8, 1], [k, 7, 1]); q4([k, 9, -1], [k, 10, -1], [k, 10, 1], [k, 9, 1]); }
  return { v: new Float32Array(v), cuts: [wall0, top, v.length / 3] }; };
  return { cube: new Float32Array(cube), data: new Float32Array(o), book, rear, shape: shape([9, 8, 7, 6, 5, 4, 3, 2, 1, 0, 10, 11, 12]), afar: shape([9, 6, 3, 0, 12]), low: new Float32Array(low), high: new Float32Array(high), front: many };
}

// the reading lamp in room axes. The bulb is where main.js puts the light
export function lamp() {
  const T = 24 * Math.PI / 180, c = Math.cos(T), s = Math.sin(T), room = p => { const y = (p[1] - 2.2) / 22, z = p[2] / 22; return [p[0] / 22, c * y + s * z, -s * y + c * z]; }, B = room([2.4, 8.2, 6.6]), A = room([1.7, 2.0, 0]);
  const nrm = a => { const l = Math.hypot(...a); return a.map(x => x / l); }, crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], o = [];
  const quad = (a, b, c, d, na, nb, nc, nd, k) => { for (const [p, n] of [[a, na], [b, nb], [c, nc], [a, na], [c, nc], [d, nd]]) o.push(...p, ...n, k); };
  const turn = (base, up, prof, k, seg = 48) => { const u = nrm(up), x = nrm(crs(u, Math.abs(u[1]) < .9 ? [0, 1, 0] : [1, 0, 0])), y = crs(u, x); const at = (r, h, a) => base.map((v, i) => v + u[i] * h + (x[i] * Math.cos(a) + y[i] * Math.sin(a)) * r);
    for (let i = 0; i + 1 < prof.length; i++) { const [r0, h0] = prof[i], [r1, h1] = prof[i + 1], soft = prof.length > 7, P0 = soft && i ? prof[i - 1] : prof[i], P1 = prof[i + 1], Q1 = soft && i + 2 < prof.length ? prof[i + 2] : prof[i + 1], nm = (a, p, q) => nrm(u.map((v, j) => v * (p[0] - q[0]) + (x[j] * Math.cos(a) + y[j] * Math.sin(a)) * (q[1] - p[1]))), n0 = a => nm(a, P0, P1), n1 = a => nm(a, prof[i], Q1); for (let j = 0; j < seg; j++) { const a = j / seg * 2 * Math.PI, b = (j + 1) / seg * 2 * Math.PI; quad(at(r0, h0, a), at(r0, h0, b), at(r1, h1, b), at(r1, h1, a), n0(a), n0(b), n1(b), n1(a), k); } } };
  const tube = (pts, r) => { for (let i = 0; i + 1 < pts.length; i++) { const d = pts[i + 1].map((v, j) => v - pts[i][j]), l = Math.hypot(...d); turn(pts[i], d, [[r, -r * .3], [r, l + r * .3]], 0, 14); } };
  const up = nrm(B.map((v, i) => v - A[i])), arc = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => (a + (b - a) * i / n) * Math.PI / 180), bell = arc(4, 88, 12).map(a => [.104 * Math.sin(a) + .004, .098 * Math.cos(a) - .020]);
  turn(B, up, bell.slice().reverse(), 1); turn(B, up, bell.map(([r, h]) => [r * .965, h * .97 - .0004]), 2); turn(B, up, arc(0, 180, 8).map(a => [.019 * Math.sin(a) + .0001, .026 * Math.cos(a) + .012]), 3, 20); turn(B, up, [[.022, .074], [.022, .100], [.012, .112], [.0001, .114]], 0, 24);
  const top = B.map((v, i) => v + up[i] * .108), foot = [.52, DESK, -.10], pts = []; for (let i = 0; i <= 22; i++) { const u = i / 22, a = [foot[0], DESK + .02, foot[2]], b = [foot[0] + .02, .62, foot[2] + .01], c2 = [top[0] + .10, top[1] + .20, top[2] - .02], w = 1 - u; pts.push(a.map((v, j) => w ** 3 * v + 3 * w * w * u * b[j] + 3 * w * u * u * c2[j] + u ** 3 * top[j])); }
  tube(pts, .0062); turn([foot[0], DESK, foot[2]], [0, 1, 0], [[.088, 0], [.088, .010], [.076, .018], [.030, .024], [.016, .040], [.008, .060]], 0);
  return new Float32Array(o);
}

// silver grass on both sides of the path: x, z, height, kind + seed (0..1 plume, 1..2 leaf, below 0 gentian)
export function bank(small) {
  const rnd = random(23), o = [], path = z => { const s = Math.min(1, Math.max(0, (z + 1.2) / -2.8)), k = s * s * (3 - 2 * s); return (.55 * Math.sin(z * .33 + .35) - .10) * k; }, N = small ? 1500 : 2600; let n = 0;
  while (n < N) { const x = (rnd() - .5) * 64, z = 24 - rnd() * 36, r = x * x + (z + 4) * (z + 4), w = Math.abs(x - path(z)); if (rnd() > 1 / (1 + r / 45) || w < (z > .2 ? 0 : .72 + .5 * rnd()) || (z > -.35 && z < .5 && Math.abs(x) < 2.1) || z < -8.6) continue; n++;
    const H = (1.05 + .85 * Math.pow(rnd(), .8)) * (.72 + .28 * Math.min(1, w / 2.4)); o.push([x, z, H, rnd() * .999]); for (let k = 0; k < (small ? 2 : 3); k++) o.push([x + (rnd() - .5) * .42, z + (rnd() - .5) * .3, H * (.45 + .45 * rnd()), 1 + rnd() * .999]); }
  for (let c = 0; c < (small ? 16 : 26); c++) { const z = -.9 - rnd() * 8.4, e = rnd() < .5 ? -1 : 1, x = path(z) + e * (.74 + rnd() * .5); for (let i = 0; i < 5; i++) o.push([x + (rnd() - .5) * .5, z + (rnd() - .5) * .6, .34 + rnd() * .26, -1 - rnd() * .99]); }
  return new Float32Array(o.flat());
}

export function sign() {
  const H = 12.5, w = 3.0, o = [], leg = [[-1, -1], [1, -1], [1, 1], [-1, 1]], at = (i, u) => [leg[i][0] * w * (1 - u), H * u, leg[i][1] * w * (1 - u)], L = [0, .24, .44, .61, .76, .88];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; o.push(...at(i, 0), 0, H, 0); L.forEach((u, k) => { if (k) o.push(...at(i, u), ...at(j, u)); if (k + 1 < L.length) o.push(...at(i, u), ...at(j, L[k + 1]), ...at(j, u), ...at(i, L[k + 1])); }); } return new Float32Array(o);
}
