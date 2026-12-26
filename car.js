// The carriage, in metres. x runs along the train (it travels towards -x), y is up, the seat in the story faces the window at z = -1.
// Used twice: by tools/bake.mjs, which works out how the light spreads, and by the page, which draws it. Both must build the same vertices.
export const BAY = 1.56, X0 = -1.5 * BAY, X1 = 3.5 * BAY, GLASS = 1.03, WIN = { x: .475, y0: .84, y1: 1.60 }, LAMP = { y: 2.13, r: .058 };
export const ceil = z => 2.12 + .20 * (1 - z * z), lamps = [-1, 0, 1, 2, 3].map(k => k * BAY);
export const WALL = 0, WOOD = 1, VELVET = 2, BRASS = 3, CEIL = 4, FLOOR = 5, GLOBE = 6, PANE = 7, WOODV = 8, WOODZ = 9;   // WOOD: grain along x, WOODV: upright, WOODZ: across

export function build() {
  const pos = [], nor = [], mat = [], idx = [], boxes = [], own = []; let self = -1;
  const vert = (p, n, m) => { pos.push(...p); nor.push(...n); mat.push(m); own.push(self); return mat.length - 1; };
  const grid = (nu, nv, f, m) => { const a = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const [p, n] = f(i / nu, j / nv, i, j); a.push(vert(p, n, m)); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = a[j * (nu + 1) + i], l = a[j * (nu + 1) + i + 1], q = a[(j + 1) * (nu + 1) + i], r = a[(j + 1) * (nu + 1) + i + 1]; idx.push(k, l, q, l, r, q); } };
  const lines = (h, r, cell) => { const inner = h - r, n = Math.max(1, Math.round(2 * inner / cell)), l = [-h, -h + r * .35]; for (let i = 0; i <= n; i++) l.push(-inner + 2 * inner * i / n); l.push(h - r * .35, h); return l; };
  // box with rounded edges; `skip` drops faces nobody can see ('-x+y' …), `puff` swells cushions
  const box = (c, s, r, m, { cell = .09, skip = '', puff = 0, solid = true } = {}) => {
    const h = s.map(v => v / 2); r = Math.min(r, ...h); if (solid) self = boxes.push([c[0] - h[0], c[1] - h[1], c[2] - h[2], c[0] + h[0], c[1] + h[1], c[2] + h[2], m]) - 1;
    for (let ax = 0; ax < 3; ax++) for (const sg of [-1, 1]) {
      if (skip.includes((sg < 0 ? '-' : '+') + 'xyz'[ax])) continue; const u = (ax + 1) % 3, v = (ax + 2) % 3, lu = lines(h[u], r, cell), lv = lines(h[v], r, cell);
      grid(lu.length - 1, lv.length - 1, (_, __, i, j) => { const q = [0, 0, 0]; q[ax] = sg * h[ax]; q[u] = lu[i]; q[v] = lv[j]; const k = q.map((x, n) => Math.min(h[n] - r, Math.max(r - h[n], x))), d = q.map((x, n) => x - k[n]), l = Math.hypot(...d) || 1, n = d.map(x => x / l), a = lu[i] / h[u], b = lv[j] / h[v], w = puff * (1 - a * a) * (1 - b * b), p = k.map((x, n0) => c[n0] + x + n[n0] * r); p[ax] += sg * w; const t = [...n]; t[u] += sg * sg * 2 * puff * a / h[u] * (1 - b * b); t[v] += 2 * puff * b / h[v] * (1 - a * a); const tl = Math.hypot(...t); return [p, t.map(x => x / tl)]; }, m);
    }
    self = -1;
  };
  const rod = (a, b, r, m, seg = 8, cuts = 1) => { const d = a.map((x, i) => b[i] - x), l = Math.hypot(...d), t = d.map(x => x / l), up = Math.abs(t[1]) > .9 ? [1, 0, 0] : [0, 1, 0], cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], nz = v => { const k = Math.hypot(...v); return v.map(x => x / k); }, e = nz(cr(t, up)), f = cr(t, e); grid(seg, cuts, (u, v) => { const w = u * 2 * Math.PI, n = e.map((x, i) => x * Math.cos(w) + f[i] * Math.sin(w)); return [a.map((x, i) => x + d[i] * v + n[i] * r), n]; }, m); };
  const hoop = (pts, r, m, seg = 8) => grid(seg, pts.length - 1, (u, _, i, j) => { const a = pts[Math.max(j - 1, 0)], b = pts[Math.min(j + 1, pts.length - 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), w = u * 2 * Math.PI, n = [(b[1] - a[1]) / l * Math.cos(w), (a[0] - b[0]) / l * Math.cos(w), Math.sin(w)]; return [pts[j].map((x, k) => x + n[k] * r), n]; }, m);   // lies in a plane of constant z
  const lathe = (c, ax, prof, m, seg = 20, f = prof[prof.length - 1][1] < prof[0][1] ? -1 : 1) => grid(seg, prof.length - 1, (u, _, i, j) => { const w = u * 2 * Math.PI, [r, h] = prof[j], [r1, h1] = prof[Math.min(j + 1, prof.length - 1)], [r0, h0] = prof[Math.max(j - 1, 0)], tr = r1 - r0, th = h1 - h0, tl = Math.hypot(tr, th) || 1, nr = f * th / tl, nh = -f * tr / tl, cs = Math.cos(w), sn = Math.sin(w), put = (a, b) => ax === 1 ? [a * cs, b, a * sn] : [b, a * cs, a * sn]; const p = put(r, h), n = put(nr, nh); return [p.map((x, k) => x + c[k]), n]; }, m);

  const L = X1 - X0, cx = (X0 + X1) / 2;
  box([cx, -.03, 0], [L, .06, 2.1], .004, FLOOR, { cell: .11, skip: '-x+x-y-z+z' });
  grid(Math.round(L / .11), 22, (u, v) => { const z = (v * 2 - 1) * 1.02, n = [0, -1, -.4 * z], l = Math.hypot(...n); return [[X0 + u * L, ceil(z), z], n.map(x => x / l)]; }, CEIL);
  for (const s of [-1, 1]) {
    const inward = s < 0 ? '+z' : '-z', out = s < 0 ? '-z' : '+z';
    box([cx, .39, s * 1.05], [L, .80, .10], .004, WALL, { skip: '-x+x-y' + out });
    box([cx, .815, s * 1.0], [L, .05, .15], .014, WOOD, { skip: '-x+x' + out, cell: .08 });                         // sill
    box([cx, 1.89, s * 1.05], [L, .52, .10], .004, WALL, { skip: '-x+x+y' + out });
    box([cx, 2.115, s * .975], [L, .06, .07], .02, WOOD, { skip: '-x+x' + out, cell: .10 });                        // cornice
    box([cx, .05, s * .99], [L, .10, .03], .006, WOOD, { skip: '-x+x-y' + out, cell: .12 });
    for (let k = -1; k <= 3; k++) {
      const x = k * BAY, w = WIN.x, ym = (WIN.y0 + WIN.y1) / 2, hh = WIN.y1 - WIN.y0;
      for (const e of [-1, 1]) {
        const pw = BAY / 2 - w - .03; box([x + e * (BAY / 2 - pw / 2), 1.235, s * 1.05], [pw, .80, .10], .006, WALL, { skip: '-y+y' + out, cell: .07 });
        box([x + e * (w + .022), ym, s * 1.02], [.050, hh + .09, .07], .010, WOODV, { skip: out, cell: .07 });          // sash, sides
        box([x + e * .40, 1.80, s * .885], [.014, .014, .21], .004, BRASS, { cell: .2, solid: false }); box([x + e * .40, 1.745, s * .985], [.018, .12, .012], .004, BRASS, { cell: .2, solid: false });
      }
      box([x, WIN.y1 + .022, s * 1.02], [2 * w + .09, .050, .07], .010, WOOD, { skip: out, cell: .07 }); box([x, WIN.y0 + .016, s * 1.02], [2 * w + .02, .036, .07], .008, WOOD, { skip: out, cell: .07 });
      for (const e of [-1, 1]) box([x + e * .16, WIN.y0 + .040, s * .979], [.055, .012, .022], .005, BRASS, { cell: .2, solid: false });     // finger lifts
      for (const e of [-1, 1]) {                                                                                   // two seats face each other in every bay
        const b = x + e * BAY / 2, near = '-+'[e < 0 ? 0 : 1] + 'x';
        box([x + e * .515, .425, s * .625], [.47, .15, .71], .055, VELVET, { cell: .062, puff: .022, skip: near + '-y' });
        box([x + e * .535, .185, s * .625], [.40, .35, .67], .006, WOOD, { skip: near + '-y+y', cell: .09 });
        box([b - e * .058, .82, s * .625], [.085, .62, .69], .040, VELVET, { cell: .062, puff: .018, skip: near });
      }
      const b = x + BAY / 2, edge = k === 3; if (k === -1) end(X0, s, 1); if (edge) end(X1, s, -1); else {
        box([b, 1.155, s * .62], [.15, .055, .74], .022, WOODZ, { cell: .06 }); box([b, .57, s * .255], [.15, 1.14, .035], .015, WOODV, { cell: .07, skip: '-y' });
        const top = Array.from({ length: 13 }, (_, i) => { const a = i / 12 * Math.PI; return [b - .048 * Math.cos(a), 1.175 + .070 * Math.sin(a) ** .7, s * .268]; }); hoop(top, .0075, BRASS);
      }
    }
    for (let q = 0; q < 6; q++) rod([X0, 1.81, s * (.79 + q * .036)], [X1, 1.81, s * (.79 + q * .036)], q ? .0035 : .009, BRASS, q ? 5 : 8, 30);   // luggage rack
  }
  // end walls: grey varnish, a door, and on the front one the two big brass buttons
  function end(x, s, d) {
    if (s < 0) { box([x - d * .04, 1.2, 0], [.08, 2.4, 2.1], .004, WALL, { cell: .07, skip: (d > 0 ? '-x' : '+x') + '-y+y-z+z' }); box([x + d * .012, .98, 0], [.024, 1.92, .60], .008, WOODV, { cell: .08, skip: d > 0 ? '-x' : '+x' }); box([x + d * .026, 1.36, 0], [.012, .52, .36], .005, PANE, { cell: .1, solid: false }); box([x + d * .026, .55, 0], [.012, .70, .42], .010, WOODV, { cell: .1, solid: false }); lathe([x + d * .03, 1.02, .235], 0, [[.0, .055 * d], [.020, .050 * d], [.026, .036 * d], [.018, .018 * d], [.010, .008 * d], [.010, 0]], BRASS, 14); }
    lathe([x + d * .002, 1.46, s * .60], 0, [[0, .034 * d], [.022, .032 * d], [.042, .024 * d], [.054, .013 * d], [.060, .007 * d], [.070, .006 * d], [.074, 0]], BRASS, 28);
  }
  for (const x of lamps) {
    lathe([x, LAMP.y, 0], 1, Array.from({ length: 11 }, (_, i) => { const a = -Math.PI / 2 + i / 10 * Math.PI * .86; return [Math.cos(a) * LAMP.r, Math.sin(a) * LAMP.r]; }), GLOBE, 20);
    lathe([x, LAMP.y, 0], 1, [[.034, .046], [.040, .052], [.034, .066], [.020, .074], [.018, .12], [.030, .135], [.060, .165], [.074, .180], [.076, .195]], BRASS, 20);
  }
  // leave out what lies wholly inside another piece
  const hid = new Uint8Array(mat.length), to = new Int32Array(mat.length).fill(-1), P = [], N = [], M = [], I = [];
  for (let i = 0; i < hid.length; i++) { const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], e = .0015; for (let q = 0, b; b = boxes[q]; q++) if (q !== own[i] && x > b[0] + e && x < b[3] - e && y > b[1] + e && y < b[4] - e && z > b[2] + e && z < b[5] - e) { hid[i] = 1; break; } }
  for (let i = 0; i < idx.length; i += 3) { if (hid[idx[i]] && hid[idx[i + 1]] && hid[idx[i + 2]]) continue; for (let k = 0; k < 3; k++) { const v = idx[i + k]; if (to[v] < 0) { to[v] = M.length; P.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); N.push(nor[v * 3], nor[v * 3 + 1], nor[v * 3 + 2]); M.push(mat[v]); } I.push(to[v]); } }
  return { pos: new Float32Array(P), nor: new Float32Array(N), mat: new Float32Array(M), idx: new Uint32Array(I), boxes, n: M.length };
}
