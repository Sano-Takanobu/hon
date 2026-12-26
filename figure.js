// The one who reads, seen from behind. A solid described by distances, turned into triangles once. Metres, room axes (see things.js).
const M = Math, clamp = (x, a, b) => M.min(b, M.max(a, x)), smin = (a, b, k) => { const h = M.max(k - M.abs(a - b), 0) / k; return M.min(a, b) - h * h * k * .25; };
const ell = (x, y, z, cx, cy, cz, a, b, c) => { x -= cx; y -= cy; z -= cz; const k = M.hypot(x / a, y / b, z / c); return k * (k - 1) / (M.hypot(x / a / a, y / b / b, z / c / c) + 1e-6); };
const cap = (x, y, z, ax, ay, az, bx, by, bz, r, s) => { const dx = bx - ax, dy = by - ay, dz = bz - az, px = x - ax, py = y - ay, pz = z - az, h = clamp((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz), 0, 1); return M.hypot(px - dx * h, py - dy * h, pz - dz * h) - r - (s - r) * h; };
export const EYE = [.091, .462, .915];                                       // where the reader's eyes are
let kind = 0;
function sdf(wx, y, z) {
  const sx = wx - EYE[0], x = M.abs(sx);
  let c = smin(ell(x, y, z, 0, -.12, 1.115, .150, .19, .105), ell(x, y, z, 0, .085, 1.075, .172, .19, .112), .10);
  c = smin(c, cap(x, y, z, 0, .235, 1.045, .148, .205, 1.035, .062, .058), .07);
  c = smin(c, cap(x, y, z, .172, .190, 1.03, .262, -.045, .865, .055, .046), .035);
  c = smin(c, cap(x, y, z, .262, -.045, .865, .152, -.108, .56, .046, .034), .03);
  c += .0032 * M.sin(y * 41 + sx * 17 + M.sin(z * 23 + y * 9) * 1.6) * clamp((.24 - y) * 8, 0, 1) + .0016 * M.sin(y * 90 - sx * 40);
  c = smin(c, M.hypot(M.hypot(x, z - 1.028) - .058, y - .292) - .014, .02);                       // the collar
  let s = cap(x, y, z, 0, .25, 1.035, 0, .38, 1.010, .049, .046); s = smin(s, ell(x, y, z, 0, .470, .985, .074, .108, .092), .03);
  s = M.min(s, ell(x, y, z, .080, .462, .992, .013, .030, .020), ell(x, y, z, .137, -.120, .505, .040, .019, .064));
  const a = M.atan2(sx, z - 1.0), lean = a * 1 + (y - .5) * 2.4 + .5 * M.sin(a * 2 + 1), tuft = .0052 * M.pow(M.abs(M.sin(lean * 5.5 + M.sin(y * 21 + a * 3) * .5)), 1.6), lock = -tuft + .0026 * M.sin(a * 19 + y * 34 + M.sin(a * 5) * 2) + .0013 * M.sin(a * 43 - y * 41);
  let h = smin(ell(x, y, z, 0, .502, 1.006, .089, .102, .104), ell(x, y, z, 0, .425, 1.046, .070, .074, .054), .05) + lock * clamp((.62 - y) * 9, 0, 1);
  h = M.max(h, .930 - z - M.max(0, y - .505) * 2.2, .340 + .30 * M.abs(sx) + .010 * M.sin(a * 23) * M.sin(a * 7 + 1) - y);
  let l = M.min(cap(x, y, z, .085, -.335, 1.09, .105, -.33, .68, .078, .060), cap(x, y, z, .105, -.33, .68, .100, -.80, .72, .052, .040), ell(x, y, z, .100, -.842, .67, .045, .030, .12)); l = smin(l, ell(x, y, z, 0, -.32, 1.12, .165, .10, .12), .05);
  kind = 0; let d = h; if (s < d) { d = s; kind = 1; } if (c < d) { d = c; kind = 2; } if (l < d) { d = l; kind = 3; } return d;
}
export function figure(cell = .0095) {                                       // surface nets
  const lo = [-.27, -.88, .42], n = [M.ceil(.72 / cell), M.ceil(1.52 / cell), M.ceil(.84 / cell)], [nx, ny, nz] = n, v = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1), at = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[at(i, j, k)] = sdf(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell);
  const out = [], idx = []; let count = 0;
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0, sx = 0, sy = 0, sz = 0, c = 0; for (let q = 0; q < 8; q++) if (v[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))] < 0) m |= 1 << q; if (!m || m === 255) continue;
    for (let q = 0; q < 8; q++) for (const b of [1, 2, 4]) { if (q & b || (m >> q & 1) === (m >> (q | b) & 1)) continue; const p = v[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))], r = v[at(i + ((q | b) & 1), j + ((q | b) >> 1 & 1), k + ((q | b) >> 2))], t = p / (p - r); sx += (q & 1) + (b === 1 ? t : 0); sy += (q >> 1 & 1) + (b === 2 ? t : 0); sz += (q >> 2) + (b === 4 ? t : 0); c++; }
    const x = lo[0] + (i + sx / c) * cell, y = lo[1] + (j + sy / c) * cell, z = lo[2] + (k + sz / c) * cell, e = .003; sdf(x, y, z); const kd = kind;
    const gx = sdf(x + e, y, z) - sdf(x - e, y, z), gy = sdf(x, y + e, z) - sdf(x, y - e, z), gz = sdf(x, y, z + e) - sdf(x, y, z - e), g = M.hypot(gx, gy, gz) || 1; id[at(i, j, k)] = count++; out.push(x, y, z, gx / g, gy / g, gz / g, kd);
  }
  const quad = (a, b, c, d, f) => f ? idx.push(a, b, c, a, c, d) : idx.push(a, c, b, a, d, c);
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = v[at(i, j, k)] < 0;
    if (a !== v[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], a);
    if (a !== v[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], a);
    if (a !== v[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], a); }
  return { v: new Float32Array(out), idx: new Uint32Array(idx) };
}
