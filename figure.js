// The one who reads, seen from behind. Solids described by distances, turned into triangles once, and the hair laid over them. Metres, room axes (see things.js).
const M = Math, clamp = (x, a, b) => M.min(b, M.max(a, x)), sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, smin = (a, b, k) => { const h = M.max(k - M.abs(a - b), 0) / k; return M.min(a, b) - h * h * k * .25; };
const ell = (x, y, z, cx, cy, cz, a, b, c) => { x -= cx; y -= cy; z -= cz; const k = M.hypot(x / a, y / b, z / c); return k * (k - 1) / (M.hypot(x / a / a, y / b / b, z / c / c) + 1e-6); };
const cap = (x, y, z, ax, ay, az, bx, by, bz, r, s) => { const dx = bx - ax, dy = by - ay, dz = bz - az, px = x - ax, py = y - ay, pz = z - az, h = clamp((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz), 0, 1); return M.hypot(px - dx * h, py - dy * h, pz - dz * h) - r - (s - r) * h; };
const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = a => { const l = M.hypot(...a) || 1; return a.map(v => v / l); };
const slope = (f, x, y, z, e) => norm([f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)]);
export const EYE = [.091, .462, .915];                                       // where the reader's eyes are. x is measured from there in all that follows
const DESK = -.152, ELBOW = [.262, -.045, .865], WRIST = [.152, -.113, .560], HEM = [.1653, -.1052, .5970];

let kind = 0;
function clothes(sx, y, z) {
  const x = M.abs(sx);
  let c = smin(ell(x, y, z, 0, -.12, 1.115, .150, .19, .105), ell(x, y, z, 0, .085, 1.075, .172, .19, .112), .10);
  c = smin(c, cap(x, y, z, 0, .235, 1.045, .148, .205, 1.035, .062, .058), .07);
  c = smin(c, cap(x, y, z, .172, .190, 1.03, ...ELBOW, .055, .046), .035);
  c = smin(c, cap(x, y, z, ...ELBOW, ...HEM, .046, .0345), .03);
  c += .0032 * M.sin(y * 41 + sx * 17 + M.sin(z * 23 + y * 9) * 1.6) * clamp((.24 - y) * 8, 0, 1) * (.35 + .65 * sm(.62, .74, z)) + .0016 * M.sin(y * 90 - sx * 40);
  c = smin(c, M.hypot(M.hypot(x, z - 1.028) - .058, y - .292) - .014, .02);                       // the collar
  let l = M.min(cap(x, y, z, .085, -.335, 1.09, .105, -.33, .68, .078, .060), cap(x, y, z, .105, -.33, .68, .100, -.80, .72, .052, .040), ell(x, y, z, .100, -.842, .67, .045, .030, .12)); l = smin(l, ell(x, y, z, 0, -.32, 1.12, .165, .10, .12), .05);
  kind = 2; if (l < c) { kind = 3; return l; } return c;
}
const skin = (sx, y, z) => { const x = M.abs(sx), s = smin(cap(x, y, z, 0, .25, 1.035, 0, .38, 1.010, .049, .046), ell(x, y, z, 0, .470, .985, .074, .108, .092), .03);
  return smin(s, M.max(ell(x, y, z, .081, .462, .994, .012, .030, .019), -ell(x, y, z, .094, .466, .990, .006, .019, .011)), .006); };
const scalp = (x, y, z) => smin(ell(x, y, z, 0, .498, 1.001, .080, .097, .098), ell(x, y, z, 0, .428, 1.040, .060, .068, .046), .05);

// ---- the hands. u: from the wrist to the finger tips, v: to the thumb, w: up from the desk; millimetres
const FINGERS = [[90, 26, 27, 3, 44, 26, 20, 9.6, 8.5, 7.6, 6.7], [94, 5, 29, 0, 48, 30, 21, 9.8, 8.7, 7.7, 6.8], [88, -15, 27, -3, 44, 28, 21, 9.3, 8.2, 7.3, 6.5], [77, -33, 23, -8, 34, 20, 18, 8.2, 7.1, 6.3, 5.6]];
function hand(side, yaw, rise, bend) {                                       // bend: how much each joint takes of what is needed for the tip to touch the desk
  const F = [-side * M.sin(yaw), 0, -M.cos(yaw)], V = [-side * M.cos(yaw), 0, M.sin(yaw)], O = [side * (WRIST[0] - .005), DESK, WRIST[2] - .016], at = (u, v, w) => [0, 1, 2].map(i => O[i] + (F[i] * u + V[i] * v + (i === 1 ? w : 0)) / 1000);
  const bones = [], tips = [], joints = [], mm = r => r / 1000;
  FINGERS.forEach(([u, v, w, splay, a, b, c, r0, r1, r2, r3], i) => { w += rise * [1, 1.15, 1, .7][i]; const s = splay * M.PI / 180, L = [a, b, c], run = q => { let p = [u, v, w]; const o = [p]; L.forEach((l, j) => { const g = q * bend[i][j]; p = [p[0] + l * M.cos(g) * M.cos(s), p[1] + l * M.cos(g) * M.sin(s), p[2] - l * M.sin(g)]; o.push(p); }); return o; };
    let lo = 0, hi = 1.5; for (let n = 0; n < 24; n++) { const q = (lo + hi) / 2; run(q)[3][2] > r3 + .3 ? lo = q : hi = q; } const p = run(lo).map(q => at(...q)), R = [r0, r1, r2, r3].map(mm);
    bones.push([0, 1, 2].map(j => [...p[j], ...p[j + 1], R[j], R[j + 1]])); joints.push([p[1], .008], [p[2], .006], [p[3], .007]); tips.push([p[2], p[3], R[3]]); });
  const T = [[20, 24, 18], [47, 42, 14.5], [74, 51, 10.5], [96, 53, 8.4]].map(q => at(...q)), palm = FINGERS.map(([u, v, w], i) => [...at(6, v * .42, 25), ...at(u, v, w + rise * [1, 1.15, 1, .7][i] - 1), .0125, .0095]);
  bones.push([[...T[0], ...T[1], .0125, .0105], [...T[1], ...T[2], .0105, .0092], [...T[2], ...T[3], .0092, .0078]]); joints.push([T[2], .008], [T[3], .008]); tips.push([T[2], T[3], .0078]);
  const heel = [[...at(10, 18, 17), ...at(52, 30, 18), .0150, .0120], [...at(10, -14, 17), ...at(56, -26, 17), .0140, .0110]], arm = [[...at(-62, 8, 36), ...at(8, 9, 25), .0195, .0165], [...at(-62, -8, 36), ...at(8, -9, 25), .0195, .0165]];
  const nails = tips.map(([a, b, r], i) => { const d = norm(add(b, a, -1)), out = i < 4 ? [0, 1, 0] : norm([-side * V[0] * -.5 + 0, .85, V[2] * .5]), n = norm(add(out, d, -dot(out, d))); return { c: add(add(b, n, r * .8), d, -.0016), d, n, s: cross(d, n), r }; });
  const f = (x, y, z) => { let p = 1; for (const b of palm) p = smin(p, cap(x, y, z, ...b), .011); for (const b of heel) p = smin(p, cap(x, y, z, ...b), .012); for (const b of arm) p = smin(p, cap(x, y, z, ...b), .016);
    let g = 1; bones.forEach((B, i) => { let q = 1; for (const b of B) q = smin(q, cap(x, y, z, ...b), .0025); if (i < 4) g = smin(g, q, .0014); else p = smin(p, q, .013); }); p = smin(p, g, .007);
    return p; };
  const tint = (x, y, z) => { for (const n of nails) { const e = [x - n.c[0], y - n.c[1], z - n.c[2]], q = M.hypot(dot(e, n.d) / .0066, dot(e, n.s) / n.r / .80); if (q < 1.3 && M.abs(dot(e, n.n)) < .0035) return 4 + sm(1.2, .8, q); } let red = 0; for (const [c, r] of joints) red = M.max(red, M.exp(-((x - c[0]) ** 2 + (y - c[1]) ** 2 + (z - c[2]) ** 2) / r / r / 1.6)); return 4 - .4 * red; };
  return { f, tint, lo: add(O, [side > 0 ? -.125 : -.065, -.002, -.215]), size: [.19, .085, .285] };
}
function cuff(side) { const a = norm(add(WRIST, ELBOW, -1)), up = norm(cross(a, [0, 1, 0])), w = cross(up, a); return (sx, y, z) => { const p = [sx * side - WRIST[0], y - WRIST[1], z - WRIST[2]], t = dot(p, a), r = M.hypot(dot(p, up), dot(p, w)), g = M.atan2(dot(p, up), dot(p, w)); return smin(M.max(M.abs(r - .0275) - .0042 - .0009 * M.cos(g * 34), t - .013, -.040 - t), M.hypot(r - .0275, t - .0125) - .0044 - .0009 * M.cos(g * 34), .002); }; }

function net(f, lo, size, cell, look, gap = 6) {                                      // surface nets
  const n = size.map(s => M.ceil(s / cell)), [nx, ny, nz] = n, v = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1), at = (i, j, k) => i + nx * (j + ny * k);
  for (let K = 0; K < nz; K += 4) for (let J = 0; J < ny; J += 4) for (let I = 0; I < nx; I += 4) {                          // blocks of 4 x 4 x 4, looked into only where the surface may be
    const c = f(lo[0] + (I + 1.5) * cell, lo[1] + (J + 1.5) * cell, lo[2] + (K + 1.5) * cell), far = M.abs(c) > cell * gap; for (let k = K; k < M.min(nz, K + 4); k++) for (let j = J; j < M.min(ny, J + 4); j++) for (let i = I; i < M.min(nx, I + 4); i++) v[at(i, j, k)] = far ? c : f(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell); }
  const out = [], idx = []; let count = 0;
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0, sx = 0, sy = 0, sz = 0, c = 0; for (let q = 0; q < 8; q++) if (v[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))] < 0) m |= 1 << q; if (!m || m === 255) continue;
    for (let q = 0; q < 8; q++) for (const b of [1, 2, 4]) { if (q & b || (m >> q & 1) === (m >> (q | b) & 1)) continue; const p = v[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))], r = v[at(i + ((q | b) & 1), j + ((q | b) >> 1 & 1), k + ((q | b) >> 2))], t = p / (p - r); sx += (q & 1) + (b === 1 ? t : 0); sy += (q >> 1 & 1) + (b === 2 ? t : 0); sz += (q >> 2) + (b === 4 ? t : 0); c++; }
    const x = lo[0] + (i + sx / c) * cell, y = lo[1] + (j + sy / c) * cell, z = lo[2] + (k + sz / c) * cell, g = slope(f, x, y, z, M.min(.003, cell * .4)); id[at(i, j, k)] = count++; out.push(x + EYE[0], y, z, ...g, ...look(x, y, z, g));
  }
  const quad = (a, b, c, d, f) => f ? idx.push(a, b, c, a, c, d) : idx.push(a, c, b, a, d, c);
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = v[at(i, j, k)] < 0;
    if (a !== v[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], a);
    if (a !== v[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], a);
    if (a !== v[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], a); }
  return [out, idx];
}

// ---- the hair: locks that grow round a whorl, lie on the head and fall; every lock is a bundle of flat strands that meet at its tip
const line = K => a => { a = M.abs(a); let i = 0; while (i < K.length - 2 && a > K[i + 1][0]) i++; const [p, q] = [K[i], K[i + 1]]; return p[1] + (q[1] - p[1]) * sm(p[0], q[0], a); };
const ROOTS = line([[0, .400], [.8, .415], [1.35, .470], [1.9, .490], [2.4, .545], [3.15, .560]]), ENDS = line([[0, .368], [.6, .376], [1.1, .405], [1.45, .452], [1.8, .456], [2.1, .436], [2.5, .492], [3.15, .505]]);
function hair(locks, each, seg, wide) {
  let seed = 11; const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = M.imul(seed ^ seed >>> 15, 1 | seed); t = t + M.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const WHORL = [.014, .588, 1.036], hold = (x, y, z) => M.min(scalp(x, y, z), skin(x, y, z)), az = p => M.atan2(p[0], p[2] - 1.0), all = [];
  for (let i = 0; i < locks; i++) {
    const h = 1 - 2 * (i + .5) / locks, r = M.sqrt(1 - h * h), g = i * 2.39996 + rnd() * .5; let p = [r * M.cos(g) * .08, .498 + h * .097, 1.001 + r * M.sin(g) * .098]; if (p[1] < .375) continue;
    for (let n = 0; n < 4; n++) p = add(p, slope(scalp, ...p, .002), -scalp(...p)); if (p[1] < ROOTS(az(p))) continue;
    // the way the lock takes
    const lift = (.0035 + .0085 * rnd() ** 1.4) * (.35 + .65 * sm(.015, .075, M.hypot(...add(p, WHORL, -1)))), long = .080 + .060 * rnd(), stop = ENDS(az(p)) + .030 * rnd() ** 2, turn = (rnd() - .5) * .7, ds = .006, way = [], nor = [];
    for (let n = 0; n * ds < long; n++) { const N = slope(hold, ...p, .002), A = add(p, WHORL, -1), a = M.hypot(...A) + 1e-4, s = n * ds / long; way.push(p); nor.push(N); if (p[1] < stop && n > 3) break;
      let d = add(add(A.map(v => v / a), [turn * N[2], -(.25 + 9 * a), -turn * N[0]], 1), cross(N, A), .9 / a * M.exp(-a / .05)); d = norm(add(d, N, -dot(d, N))); p = add(p, d, ds); const G = slope(hold, ...p, .002), want = .001 + lift * sm(0, .3, s) * (1 - .35 * sm(.6, 1, s)), e = want - hold(...p); p = add(p, G, e > 0 ? e : e * .3); }
    const last = way.length - 1; if (last < 3) continue; for (let r = 0; r < 4; r++) for (let n = 1; n < last; n++) way[n] = way[n].map((v, q) => v * .5 + (way[n - 1][q] + way[n + 1][q]) * .25); const pick = (a, t) => { const j = M.min(last - 1, M.floor(t)), k = t - j; return a[j].map((v, q) => v + (a[j + 1][q] - v) * k); }, body = .0075 + .004 * rnd();
    for (let c = 0; c < each; c++) {
      const side = (rnd() + rnd() - 1), high = rnd(), len = .72 + .28 * rnd(), stray = rnd() < .03 ? .3 + .7 * rnd() : 0, w = wide * (.7 + .6 * rnd()) * (stray ? .55 : 1), tilt = (rnd() - .5) * 1.5, ph = rnd() * 6.3, meet = .55 + .35 * rnd(), tone = rnd(), pt = [];
      for (let n = 0; n <= seg; n++) { const s = n / seg, t = s * len * last, N = norm(pick(nor, t)), T = norm(add(pick(way, M.min(last, t + .6)), pick(way, M.max(0, t - .6)), -1)), B = norm(cross(T, N)), q = side * body * (1 - meet * s ** 1.6) + .0011 * M.sin(s * 5 + ph) + stray * .012 * s * s * M.sin(ph), u = (high - .35) * .0048 * (1 - .5 * s) + stray * .006 * s * s; pt.push([add(add(pick(way, t), B, q), N, u), N, B, u]); }
      const out = []; all.push([scalp(...pt[seg >> 1][0]), out]);
      pt.forEach(([P, N, B, u], n) => { const s = n / seg, T = norm(add(pt[M.min(seg, n + 1)][0], pt[M.max(0, n - 1)][0], -1)), W = add(B.map(v => v * M.cos(tilt)), N, M.sin(tilt)), hw = w * .5 * (1 - s ** 2 * .94) * sm(-.15, .12, s), ao = clamp(.22 + .78 * sm(-.002, .011, scalp(...P)), 0, 1) * (1 - .45 * side * side) * (.55 + .45 * high) * sm(-.25, .3, s);
        for (const e of [-1, 1]) { const q = add(P, W, e * hw); out.push(q[0] + EYE[0], q[1], q[2], ...T, -1 - tone, ao); } });
    }
  }
  const v = [], idx = []; all.sort((a, b) => b[0] - a[0]).forEach(([, o], i) => { for (const x of o) v.push(x); for (let n = 0; n < seg; n++) { const a = (i * (seg + 1) + n) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });      // the outermost first: they hide the rest, and from afar they are enough
  return [v, idx];
}

export function figure(cell = .0095) {
  const small = cell > .008, fine = small ? .0030 : .0021, R = hand(1, .20, 1, [[.40, 1, 1.05], [.50, 1, 1.10], [.45, 1, 1.15], [.30, 1, 1.10]]), L = hand(-1, .30, 5, [[.05, 1, 1.15], [.18, 1, 1.20], [.24, 1, 1.25], [.20, 1, 1.20]]), sides = [[R, cuff(1)], [L, cuff(-1)]];
  // how open to the light a spot is, from how fast things come nearer along its normal
  const open = f => (x, y, z, g) => { let o = 0; for (const d of [.004, .010, .022]) o += clamp((d - f(x + g[0] * d, y + g[1] * d, z + g[2] * d)) / d, 0, 1); return 1 - .8 * o / 3; }, cloth = (x, y, z) => { clothes(x, y, z); return [kind, 1]; };
  const about = open((x, y, z) => M.min(skin(x, y, z), clothes(x, y, z), scalp(x, y, z) - .006));
  const parts = [net(clothes, [-.361, -.88, .42], [.72, 1.52, .84], cell, cloth), net(skin, [-.105, .235, .88], [.21, .36, .23], small ? .0060 : .005, (...a) => [1, about(...a)]), net((x, y, z) => M.max(scalp(x, y, z), ROOTS(M.atan2(x, z - 1.0)) - .012 - y), [-.09, .34, .885], [.18, .27, .235], small ? .008 : .007, () => [0, 1], 1e9)];
  for (const [h, c] of sides) { const o = open((x, y, z) => M.min(h.f(x, y, z), c(x, y, z), y - DESK)), m = h === R ? 1 : -1; parts.push(net(h.f, h.lo, h.size, fine, (x, y, z, g) => [h.tint(x, y, z), o(x, y, z, g)]), net(c, [m * WRIST[0] - .045, WRIST[1] - .045, WRIST[2] - .035], [.095, .095, .095], small ? .0032 : .0024, (x, y, z, g) => [2, o(x, y, z, g)])); }
  parts.push(small ? hair(420, 13, 7, .0019) : hair(620, 22, 11, .00125));
  const v = new Float32Array(parts.reduce((a, p) => a + p[0].length, 0)), idx = new Uint32Array(parts.reduce((a, p) => a + p[1].length, 0)); let a = 0, b = 0; for (const [o, i] of parts) { v.set(o, a); for (let n = 0; n < i.length; n++) idx[b + n] = i[n] + a / 8; a += o.length; b += i.length; }
  return { v, idx, hair: parts.at(-1)[1].length };
}
