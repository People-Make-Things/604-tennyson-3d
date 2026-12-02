// Builds the house: walls with real window and door assemblies, floors, fixtures, and a roof
// computed as a height field from the roof planes read off the aerial photo.
import * as THREE from 'three/webgpu';
import { OUTLINE, FY, ROOMS, OPEN, YARD, rectsOf, sx, sz, KX, KZ } from './data.js';

export const T = 0.35;          // wall thickness (ft)
export const WALL_TOP = 9;      // ground floor wall height

const indoor = (f, x, z) => ROOMS.some(r => r.f === f && !r.out && rectsOf(r).some(q => x > q[0] && x < q[2] && z > q[1] && z < q[3]));
const upperAbove = (x, z) => indoor(1, x, z);
const onOutline = (kind, at, m) => {
  for (let i = 0; i < OUTLINE.length; i++) {
    const [ax, az] = OUTLINE[i], [bx, bz] = OUTLINE[(i + 1) % OUTLINE.length];
    if (kind === 'h' && az === bz && Math.abs(az - at) < 0.01 && m > Math.min(ax, bx) && m < Math.max(ax, bx)) return true;
    if (kind === 'v' && ax === bx && Math.abs(ax - at) < 0.01 && m > Math.min(az, bz) && m < Math.max(az, bz)) return true;
  }
  return false;
};

// ---------- roof planes ----------
const Rr = (x0, z0, x1, z1) => [sx(x0), sz(z0), sx(x1), sz(z1)];
// Upper roof: gable with its ridge along Tennyson (plan z = 23), top 21.65 ft, slope 0.65 per plan ft.
const mainAt = zRaw => 21.65 - 0.65 * Math.abs(zRaw - 23);
const DORMERS = [[26.25, 12.5, 1.85], [53, 16.5, 3]];   // [x centre, front wall z, half width] in plan ft
const PARTS = [
  { rects: [Rr(16.8, 11.5, 28.1, 34.6), Rr(28.1, 19.4, 44.9, 34.6), Rr(44.9, 15.9, 62, 34.6)], ridge: 'x', at: sz(23), top: 21.65, s: 0.65 / KZ, mat: 'shingles', main: true },
  ...DORMERS.map(([c, zf, hw]) => ({ rects: [Rr(c - hw, zf, c + hw, zf + 9)], ridge: 'z', at: sx(c), top: mainAt(zf) + 3.6, s: 0.75 / KX, mat: 'shingles', dormer: { c: sx(c), zf: sz(zf) } })),
  { rects: [Rr(37.8, 25.6, 45.4, 34.1)], shed: { at0: sz(25.6), y0: 20, s: -0.2 / KZ }, mat: 'shingles' },          // shed dormer over the terrace door
  { rects: [Rr(-1.5, -1.5, 18.3, 12.5), Rr(-1.5, 12.5, 17.4, 40.3)], ridge: 'z', at: sx(8.85), top: 14.7, s: 0.56 / KX, mat: 'shingles' },   // gable over the den wing
  { rects: [Rr(17.4, 8.9, 28.7, 12.5)], shed: { at0: sz(8.9), y0: 8.7, s: 0.12 / KZ }, mat: 'shingles' },            // porch roof
  { rects: [Rr(-1.2, 40.3, 18.3, 52.7)], flat: 9.75, mat: 'roofSheet' },
  { rects: [Rr(6.6, 52.1, 18.3, 59.1)], flat: 9.75, mat: 'roofSheet' },
  { rects: [Rr(17.4, 33.5, 24.4, 49.8)], flat: 9.75, mat: 'roofSheet' },
  { rects: [Rr(24.4, 54.8, 45.5, 58.3)], flat: 9.75, mat: 'roofSheet' },
  { rects: [Rr(44.9, 33.5, 62, 52.4)], flat: 9.75, mat: 'roofSheet' },
];
const CUTS = [];
const SLAB = 0.45, FASCIA = 0.8;
const inRect = (r, x, z) => x > r[0] - 1e-6 && x < r[2] + 1e-6 && z > r[1] - 1e-6 && z < r[3] + 1e-6;
function partH(p, x, z) {
  if (p.flat != null) return p.flat;
  if (p.shed) return p.shed.y0 + p.shed.s * (z - p.shed.at0);
  return p.top - p.s * Math.abs((p.ridge === 'x' ? z : x) - p.at);
}
function planeId(p, x, z) {
  if (p.flat != null || p.shed) return 0;
  return ((p.ridge === 'x' ? z : x) >= p.at) ? 1 : 2;
}
function partsAt(x, z) {
  if (CUTS.some(c => inRect(c, x, z))) return [];
  return PARTS.filter(p => p.rects.some(r => inRect(r, x, z)));
}
export function roofTop(x, z) { const ps = partsAt(x, z); return ps.length ? Math.max(...ps.map(p => partH(p, x, z))) : -Infinity; }

function buildRoof(B) {
  const lines = (vals, lo, hi, step) => {
    const s = new Set(vals.filter(v => v >= lo && v <= hi).map(v => +v.toFixed(3)));
    for (let v = lo; v <= hi + 1e-6; v += step) s.add(+v.toFixed(3));
    const a = [...s].sort((p, q) => p - q);
    return a.filter((v, i) => i === 0 || v - a[i - 1] > 0.04);
  };
  const xv = [...PARTS.filter(p => p.ridge === 'z').map(p => p.at), ...OUTLINE.map(p => p[0])], zv = [...PARTS.filter(p => p.ridge === 'x').map(p => p.at), ...OUTLINE.map(p => p[1])];
  PARTS.forEach(p => p.rects.forEach(r => { xv.push(r[0], r[2]); zv.push(r[1], r[3]); }));
  CUTS.forEach(r => { xv.push(r[0], r[2]); zv.push(r[1], r[3]); });
  const ar = PARTS.flatMap(p => p.rects);
  const xs = lines(xv, Math.min(...ar.map(r => r[0])), Math.max(...ar.map(r => r[2])), 0.25), zs = lines(zv, Math.min(...ar.map(r => r[1])), Math.max(...ar.map(r => r[3])), 0.25);
  const NX = xs.length - 1, NZ = zs.length - 1;
  // per cell: parts list, height function, pure plane key
  const cells = new Array(NX * NZ);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const cx = (xs[i] + xs[i + 1]) / 2, cz = (zs[j] + zs[j + 1]) / 2;
    const ps = partsAt(cx, cz);
    if (!ps.length) { cells[j * NX + i] = null; continue; }
    const H = (x, z) => Math.max(...ps.map(p => partH(p, x, z)));
    let win = ps[0], wh = -1e9; for (const p of ps) { const h = partH(p, cx, cz); if (h > wh) { wh = h; win = p; } }
    const corners = [[xs[i], zs[j]], [xs[i + 1], zs[j]], [xs[i + 1], zs[j + 1]], [xs[i], zs[j + 1]]];
    const hs = corners.map(([x, z]) => H(x, z));
    const pid = PARTS.indexOf(win) * 4 + planeId(win, cx, cz);
    const pure = corners.every(([x, z], k) => Math.abs(partH(win, x, z) - hs[k]) < 1e-5 && planeId(win, x, z) === planeId(win, cx, cz) || Math.abs(partH(win, x, z) - hs[k]) < 1e-5);
    cells[j * NX + i] = { ps, H, hs, pid, pure, mat: win.mat, key: ps.map(p => PARTS.indexOf(p)).join(',') };
  }
  const C_ = (i, j) => (i < 0 || j < 0 || i >= NX || j >= NZ) ? null : cells[j * NX + i];
  // top and underside surfaces, merging runs of coplanar cells along x
  for (let j = 0; j < NZ; j++) {
    let i = 0;
    while (i < NX) {
      const c = C_(i, j);
      if (!c) { i++; continue; }
      const z0 = zs[j], z1 = zs[j + 1];
      if (c.pure) {
        let k = i;
        while (k + 1 < NX) { const n = C_(k + 1, j); if (n && n.pure && n.pid === c.pid && n.key === c.key) k++; else break; }
        const x0 = xs[i], x1 = xs[k + 1];
        const a = [x0, c.H(x0, z0), z0], b = [x1, c.H(x1, z0), z0], cc = [x1, c.H(x1, z1), z1], d = [x0, c.H(x0, z1), z1];
        B.quad('roof', c.mat, d, cc, b, a);
        B.quad('roof', 'soffit', [a[0], a[1] - SLAB, a[2]], [b[0], b[1] - SLAB, b[2]], [cc[0], cc[1] - SLAB, cc[2]], [d[0], d[1] - SLAB, d[2]]);
        i = k + 1;
      } else {
        const x0 = xs[i], x1 = xs[i + 1];
        const P = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => [x, c.H(x, z), z]);
        const mid = c.H((x0 + x1) / 2, (z0 + z1) / 2);
        const dA = Math.abs((P[0][1] + P[2][1]) / 2 - mid), dB = Math.abs((P[1][1] + P[3][1]) / 2 - mid);
        const low = p => [p[0], p[1] - SLAB, p[2]];
        if (dA <= dB) { B.tri('roof', c.mat, P[3], P[2], P[0]); B.tri('roof', c.mat, P[2], P[1], P[0]); B.tri('roof', 'soffit', low(P[0]), low(P[2]), low(P[3])); B.tri('roof', 'soffit', low(P[0]), low(P[1]), low(P[2])); }
        else { B.tri('roof', c.mat, P[3], P[1], P[0]); B.tri('roof', c.mat, P[3], P[2], P[1]); B.tri('roof', 'soffit', low(P[0]), low(P[1]), low(P[3])); B.tri('roof', 'soffit', low(P[1]), low(P[2]), low(P[3])); }
        i++;
      }
    }
  }
  // edges: fascia on open edges, cheek walls where one roof stands above another
  const edge = (c, n, ex0, ez0, ex1, ez1, outward) => {
    const hA0 = c.H(ex0, ez0), hA1 = c.H(ex1, ez1);
    let bot0, bot1, open = !n;
    if (n) { bot0 = Math.min(hA0, n.H(ex0, ez0)); bot1 = Math.min(hA1, n.H(ex1, ez1)); if (hA0 - bot0 < 0.01 && hA1 - bot1 < 0.01) return; }
    const o = outward;
    const P = (x, y, z) => [x + o[0] * 0.001, y, z + o[1] * 0.001];
    // order so the face points along `outward`
    const flip = (o[0] * (ez1 - ez0) - o[1] * (ex1 - ex0)) > 0;
    const q = (ya0, ya1, yb0, yb1, key) => {
      const a = P(ex0, yb0, ez0), b = P(ex1, yb1, ez1), cc = P(ex1, ya1, ez1), d = P(ex0, ya0, ez0);
      if (flip) B.quad('roof', key, b, a, d, cc); else B.quad('roof', key, a, b, cc, d);
    };
    if (open) { q(hA0, hA1, hA0 - FASCIA, hA1 - FASCIA, 'trim'); return; }
    const f0 = Math.max(bot0, hA0 - FASCIA), f1 = Math.max(bot1, hA1 - FASCIA);
    q(hA0, hA1, f0, f1, 'trim');
    if (f0 - bot0 > 0.01 || f1 - bot1 > 0.01) q(f0, f1, bot0, bot1, 'siding');
  };
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const c = C_(i, j); if (!c) continue;
    edge(c, C_(i + 1, j), xs[i + 1], zs[j], xs[i + 1], zs[j + 1], [1, 0]);
    edge(c, C_(i - 1, j), xs[i], zs[j], xs[i], zs[j + 1], [-1, 0]);
    edge(c, C_(i, j + 1), xs[i], zs[j + 1], xs[i + 1], zs[j + 1], [0, 1]);
    edge(c, C_(i, j - 1), xs[i], zs[j], xs[i + 1], zs[j], [0, -1]);
  }
  // gable and frieze infill: siding from the top of the ground floor walls up to the roof underside, on every outer wall
  for (let k = 0; k < OUTLINE.length; k++) {
    const [ax, az] = OUTLINE[k], [bx, bz] = OUTLINE[(k + 1) % OUTLINE.length];
    const horiz = az === bz;
    const vals = horiz ? xs.filter(v => v > Math.min(ax, bx) - 1e-6 && v < Math.max(ax, bx) + 1e-6) : zs.filter(v => v > Math.min(az, bz) - 1e-6 && v < Math.max(az, bz) + 1e-6);
    // outward normal for a clockwise outline in x/z (outline runs x+ first along z=0, which faces -z)
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
    const out = [dz / len, -dx / len];
    const off = 0.03;
    for (let t = 0; t < vals.length - 1; t++) {
      const p0 = horiz ? [vals[t], az] : [ax, vals[t]], p1 = horiz ? [vals[t + 1], az] : [ax, vals[t + 1]];
      const mx = (p0[0] + p1[0]) / 2 - out[0] * 0.05, mz = (p0[1] + p1[1]) / 2 - out[1] * 0.05;
      const ps = partsAt(mx, mz); if (!ps.length) continue;
      const H = (x, z) => Math.max(...ps.map(p => partH(p, x, z))) - SLAB;
      const cap = upperAbove(mx, mz) ? FY[1] : Infinity;
      const h0 = Math.min(cap, H(p0[0], p0[1])), h1 = Math.min(cap, H(p1[0], p1[1]));
      if (h0 <= WALL_TOP + 0.02 && h1 <= WALL_TOP + 0.02) continue;
      const a = [p0[0] + out[0] * off, WALL_TOP, p0[1] + out[1] * off], b = [p1[0] + out[0] * off, WALL_TOP, p1[1] + out[1] * off];
      const cc = [b[0], Math.max(WALL_TOP, h1), b[2]], d = [a[0], Math.max(WALL_TOP, h0), a[2]];
      const flip = (out[0] * (p1[1] - p0[1]) - out[1] * (p1[0] - p0[0])) > 0;
      if (flip) B.quad('roof', 'siding', b, a, d, cc); else B.quad('roof', 'siding', a, b, cc, d);
    }
  }
}

const HFN = { '-1': () => 7.6, 0: () => 9, 1: (z, x) => Math.max(0.5, roofTop(x, z) - FY[1] - SLAB) };

// ---------- windows and doors ----------
// L: a box in wall-local coords (a = along the wall, w = across it).
function wallBox(B, group, kind, key, a0, a1, w0, w1, y0, y1) {
  if (kind === 'h') B.box(group, key, a0, w0, a1, w1, y0, y1); else B.box(group, key, w0, a0, w1, a1, y0, y1);
}
function windowAssembly(B, group, kind, at, dir, s, e, y0, sill, head, ext, inTrim, type) {
  const wo = at, wi = at - dir * T;                 // outer and inner faces
  const wmid = (wo + wi) / 2;
  const L = (key, a0, a1, w0, w1, b, t) => wallBox(B, group, kind, key, a0, a1, w0, w1, y0 + b, y0 + t);
  const fr = 0.16, fd = 0.14;                       // sash frame width and depth
  // glass
  L('glass', s + 0.05, e - 0.05, wmid - 0.015, wmid + 0.015, sill + 0.05, head - 0.05);
  // sash frame
  const sashKey = 'sash';
  L(sashKey, s, s + fr, wmid - fd, wmid + fd, sill, head); L(sashKey, e - fr, e, wmid - fd, wmid + fd, sill, head);
  L(sashKey, s + fr, e - fr, wmid - fd, wmid + fd, sill, sill + fr); L(sashKey, s + fr, e - fr, wmid - fd, wmid + fd, head - fr, head);
  if (type === 'casement') {
    const m = (s + e) / 2;
    L(sashKey, m - 0.1, m + 0.1, wmid - fd, wmid + fd * 0.4, sill + fr, head - fr);
    L(sashKey, s + fr, e - fr, wmid - 0.05, wmid + 0.05, head - 1.15, head - 1.08);
  } else if (type === 'win') {
    const m = (sill + head) / 2;
    L(sashKey, s + fr, e - fr, wmid - fd, wmid + fd * 0.2, m - 0.07, m + 0.07);
  } else if (type === 'french') {
    const cols = Math.max(1, Math.round((e - s) / 1.25)), rows = 5;
    for (let c = 1; c < cols; c++) { const a = s + (e - s) * c / cols; L(sashKey, a - (c === cols / 2 ? 0.1 : 0.035), a + (c === cols / 2 ? 0.1 : 0.035), wmid - 0.05, wmid + 0.05, sill + fr, head - fr); }
    for (let r = 1; r < rows; r++) { const y = sill + (head - sill) * r / rows; L(sashKey, s + fr, e - fr, wmid - 0.04, wmid + 0.04, y - 0.035, y + 0.035); }
  }
  // exterior casing in green, interior casing
  if (ext) {
    const o0 = wo, o1 = wo + dir * 0.1;
    L('trim', s - 0.35, s, o0, o1, sill - 0.1, head + 0.05); L('trim', e, e + 0.35, o0, o1, sill - 0.1, head + 0.05);
    L('trim', s - 0.45, e + 0.45, o0, o1 + dir * 0.03, head, head + 0.5);
    L('trim', s - 0.5, e + 0.5, o0, o1 + dir * 0.12, head + 0.5, head + 0.58);
    if (sill > 0.1) L('trim', s - 0.45, e + 0.45, o0, wo + dir * 0.22, sill - 0.14, sill);
  }
  const i0 = wi, i1 = wi - dir * 0.06;
  L(inTrim, s - 0.3, s, i0, i1, sill > 0.1 ? sill - 0.25 : 0, head + 0.05); L(inTrim, e, e + 0.3, i0, i1, sill > 0.1 ? sill - 0.25 : 0, head + 0.05);
  L(inTrim, s - 0.3, e + 0.3, i0, i1, head, head + 0.4);
  if (sill > 0.1) { L(inTrim, s - 0.35, e + 0.35, wi + dir * 0.02, wi - dir * 0.16, sill - 0.08, sill); L(inTrim, s - 0.3, e + 0.3, i0, i1, sill - 0.45, sill - 0.08); }
}
// A window applied on a face that has no opening behind it (dormer fronts, gable ends).
export function appliedWindow(B, kind, at, dir, s, e, y0, y1, group = 'roof', plain = false) {
  const L = (key, a0, a1, w0, w1, b, t) => wallBox(B, group, kind, key, a0, a1, w0, w1, b, t);
  const o = at, d = dir;
  L('glassDark', s, e, o, o + d * 0.04, y0, y1);
  const fr = 0.16;
  L('sash', s, s + fr, o, o + d * 0.1, y0, y1); L('sash', e - fr, e, o, o + d * 0.1, y0, y1);
  L('sash', s, e, o, o + d * 0.1, y0, y0 + fr); L('sash', s, e, o, o + d * 0.1, y1 - fr, y1);
  if (!plain) L('sash', s, e, o, o + d * 0.08, (y0 + y1) / 2 - 0.07, (y0 + y1) / 2 + 0.07);
  L('trim', s - 0.35, s, o, o + d * 0.14, y0 - 0.1, y1 + 0.05); L('trim', e, e + 0.35, o, o + d * 0.14, y0 - 0.1, y1 + 0.05);
  L('trim', s - 0.45, e + 0.45, o, o + d * 0.16, y1, y1 + 0.45); L('trim', s - 0.45, e + 0.45, o, o + d * 0.26, y0 - 0.14, y0);
}
function shutters(B, kind, at, dir, s, e, y0, y1, w = 1.45) {
  const o = at + dir * 0.08;
  for (const [a0, a1] of [[s - 0.3 - w, s - 0.3], [e + 0.3, e + 0.3 + w]]) {
    const st = 0.17, mid = (y0 + y1) / 2;
    // stiles and rails
    wallBox(B, 'f0', kind, 'trim', a0, a0 + st, o, o + dir * 0.13, y0, y1); wallBox(B, 'f0', kind, 'trim', a1 - st, a1, o, o + dir * 0.13, y0, y1);
    for (const y of [y0, mid - 0.09, y1 - 0.2]) wallBox(B, 'f0', kind, 'trim', a0 + st, a1 - st, o, o + dir * 0.13, y, y + 0.2);
    wallBox(B, 'f0', kind, 'glassDark', a0 + st, a1 - st, o, o + dir * 0.02, y0, y1);
    // louvers: thin slats tilted down and out so each one catches light on top and drops a shadow line
    const len = a1 - a0 - 2 * st, ca = (a0 + a1) / 2;
    for (let y = y0 + 0.28; y < y1 - 0.24; y += 0.16) {
      if (Math.abs(y - mid) < 0.16) continue;
      const wc = o + dir * 0.065;
      if (kind === 'h') B.obox('f0', 'trim', ca, y, wc, len, 0.025, 0.15, 0, dir * 0.75, 0);
      else B.obox('f0', 'trim', wc, y, ca, 0.15, 0.025, len, 0, 0, -dir * 0.75);
    }
  }
}
// ---------- walls ----------
// den front window [s, e, sill, head]: a tall casement pair with a central mullion, narrower than the data default
const DEN_WIN = [4.4, 8.6, 2.3, 7.0];
function spec(type, H, o) {
  if (type === 'casement') return { sill: o.sill, head: o.head, glass: true };
  if (type === 'win') return { sill: 3, head: Math.min(6.8, H - 0.4), glass: true };
  if (type === 'french') return { sill: 0, head: Math.min(7.4, H - 0.3), glass: true };
  if (type === 'open') return { sill: 0, head: Math.min(7.6, H - 0.3) };
  return { sill: 0, head: Math.min(7, H - 0.3) };
}
function wallLine(B, f, kind, at, a0, a1, inset, wallKey) {
  const group = f === 0 ? 'f0' : f === 1 ? 'f1' : 'fb';
  const dir = inset > 0 ? -1 : 1;                  // points to the outer side of this wall
  const outFace = kind === 'h' ? (dir > 0 ? 'pz' : 'nz') : (dir > 0 ? 'px' : 'nx');
  const inFace = { pz: 'nz', nz: 'pz', px: 'nx', nx: 'px' }[outFace];
  const y0 = FY[f], hfn = HFN[f];
  const ops = OPEN.filter(o => o[0] === f && o[1] === kind && Math.abs(o[2] - at) < 0.01 && o[3] > a0 && o[3] < a1).map(o => ({ c: o[3], w: o[4], type: o[5] }));
  const gaps = OPEN.filter(o => o[0] === f && o[5] === 'gap' && o[1] === kind && Math.abs(o[2] - at) < 0.01);
  if (f === 0 && kind === 'h' && Math.abs(at) < 0.01) ops.forEach(o => { if (o.type === 'win') { o.c = (DEN_WIN[0] + DEN_WIN[1]) / 2; o.w = DEN_WIN[1] - DEN_WIN[0]; o.type = 'casement'; o.sill = DEN_WIN[2]; o.head = DEN_WIN[3]; } });
  const pts = new Set([a0, a1]);
  ops.forEach(o => { pts.add(Math.max(a0, o.c - o.w / 2)); pts.add(Math.min(a1, o.c + o.w / 2)); });
  if (f === 1) for (let v = Math.ceil(a0); v < a1; v++) pts.add(v);
  const arr = [...pts].sort((p, q) => p - q);
  const inTrim = f === 0 && !['paintGreen', 'paintGrey'].includes(wallKey) ? 'woodtrim' : 'sash';
  const baseKey = f === 0 ? 'woodtrim' : 'sash';
  for (let i = 0; i < arr.length - 1; i++) {
    const s = arr[i], e = arr[i + 1]; if (e - s < 0.02) continue;
    const m = (s + e) / 2, H = kind === 'h' ? hfn(at, m) : hfn(m, at);
    if (gaps.some(g => m > g[3] - g[4] / 2 && m < g[3] + g[4] / 2)) continue;
    const o = ops.find(o => m > o.c - o.w / 2 && m < o.c + o.w / 2);
    const ext = kind === 'h' ? !indoor(f, m, at + dir * 0.5) : !indoor(f, at + dir * 0.5, m);
    const outline = f === 1 ? false : onOutline(kind, at, m);
    // upstairs walls on the outline are covered by the gable infill; leave their outer face out
    const key = { def: wallKey, [outFace]: ext && f !== -1 ? 'siding' : wallKey };
    const skip = f === 1 && outline ? outFace : '';
    const put = (b, t) => kind === 'h'
      ? B.box(group, key, s, at, e, at - dir * T, y0 + b, y0 + t, skip)
      : B.box(group, key, at, s, at - dir * T, e, y0 + b, y0 + t, skip);
    const base = (a, b2) => { if (b2 - a > 0.05) wallBox(B, group, kind, baseKey, a, b2, at - dir * T, at - dir * (T + 0.05), y0, y0 + 0.42); };
    if (!o) { put(0, H); if (H > 1) base(s, e); continue; }
    const sp = spec(o.type, H, o);
    if (sp.sill > 0) put(0, sp.sill);
    if (H > sp.head) put(sp.head, H);
    if (sp.sill > 0 && H > 1) base(s, e);
    const isFirst = Math.abs(s - Math.max(a0, o.c - o.w / 2)) < 0.01;
    if (sp.glass && isFirst) {
      const os = Math.max(a0, o.c - o.w / 2), oe = Math.min(a1, o.c + o.w / 2);
      windowAssembly(B, group, kind, at, dir, os, oe, y0, sp.sill, sp.head, ext && !(f === 1 && outline), inTrim, o.type);
      if (f === 1 && outline && ext) appliedWindow(B, kind, at + dir * 0.035, dir, os, oe, y0 + sp.sill, y0 + sp.head);
    }
    if (!sp.glass && isFirst && (o.type === 'door' || o.type === 'front' || o.type === 'cdoor')) {
      const os = Math.max(a0, o.c - o.w / 2), oe = Math.min(a1, o.c + o.w / 2);
      const L = (k, q0, q1, w0, w1, b, t) => wallBox(B, group, kind, k, q0, q1, w0, w1, y0 + b, y0 + t);
      for (const side of [at + dir * 0.0, at - dir * T]) {
        const sd = side === at ? dir : -dir;
        const k = ext && side === at ? 'trim' : inTrim;
        L(k, os - 0.3, os, side, side + sd * 0.06, 0, sp.head + 0.05); L(k, oe, oe + 0.3, side, side + sd * 0.06, 0, sp.head + 0.05);
        L(k, os - 0.3, oe + 0.3, side, side + sd * 0.06, sp.head, sp.head + 0.4);
      }
      // outside doors other than the front door: a closed wood door with four raised panels and a brass knob
      if ((o.type === 'door' && ext) || o.type === 'cdoor') {
        const w0 = at - dir * 0.1, w1 = at - dir * 0.24, inset = 0.35, mid = (os + oe) / 2;
        L('cabinet', os + 0.04, oe - 0.04, w0, w1, 0, sp.head);
        for (const [a0, a1] of [[os + inset, mid - 0.12], [mid + 0.12, oe - inset]]) for (const [b0, b1] of [[0.6, 3.0], [3.4, sp.head - 0.5]]) {
          L('cabinet', a0, a1, w0, w0 + dir * 0.05, b0, b1); L('cabinet', a0, a1, w1, w1 - dir * 0.05, b0, b1);
        }
        L('metal', oe - 0.4, oe - 0.25, w0, w0 + dir * 0.14, 3.1, 3.4);
      }
    }
  }
}

// ---------- floors, rooms, fixtures ----------
export function buildHouse(B, floorDefs) {
  for (const rm of ROOMS) {
    if (YARD.includes(rm.id) || rm.raw) continue;
    floorDefs.push(rm);
    if (!rm.out) {
      const wk = rm.wall || 'paint';
      for (const [x0, z0, x1, z1] of rectsOf(rm)) {
        wallLine(B, rm.f, 'h', z0, x0, x1, T / 2, wk);
        wallLine(B, rm.f, 'h', z1, x0, x1, -T / 2, wk);
        wallLine(B, rm.f, 'v', x0, z0, z1, T / 2, wk);
        wallLine(B, rm.f, 'v', x1, z0, z1, -T / 2, wk);
        // ceilings for the main level (shown with the roof); the kitchen keeps its vaulted ceiling
        if (rm.f === 0 && rm.id !== 'kitchen') B.box('ceil', rm.id === 'den' ? 'paneling' : 'ceiling', x0, z0, x1, z1, 9.0, 9.08);
      }
    }
  }
  const F0 = 'f0', F1 = 'f1';
  // foundation skirt below the siding
  for (let k = 0; k < OUTLINE.length; k++) {
    const [ax, az] = OUTLINE[k], [bx, bz] = OUTLINE[(k + 1) % OUTLINE.length];
    if (az === bz) B.box(F0, 'foundation', Math.min(ax, bx) - 0.08, az - 0.08, Math.max(ax, bx) + 0.08, az + 0.08, -1.7, -0.25);
    else B.box(F0, 'foundation', ax - 0.08, Math.min(az, bz) - 0.08, ax + 0.08, Math.max(az, bz) + 0.08, -1.7, -0.25);
  }
  // water table board between siding and foundation
  for (let k = 0; k < OUTLINE.length; k++) {
    const [ax, az] = OUTLINE[k], [bx, bz] = OUTLINE[(k + 1) % OUTLINE.length];
    if (az === bz) B.box(F0, 'sash', Math.min(ax, bx) - 0.12, az - 0.12, Math.max(ax, bx) + 0.12, az + 0.12, -0.3, 0.25);
    else B.box(F0, 'sash', ax - 0.12, Math.min(az, bz) - 0.12, ax + 0.12, Math.max(az, bz) + 0.12, -0.3, 0.25);
  }
  // corner boards
  OUTLINE.forEach(([x, z]) => B.box(F0, 'sash', x - 0.22, z - 0.22, x + 0.22, z + 0.22, 0, WALL_TOP));
  buildFixtures(B);
  buildRoof(B);
  buildGutters(B);
}

export { PARTS };

// ---------- fixtures (written in plan feet, scaled like the rooms) ----------
function buildFixtures(B) {
  const bx = (g, key, x0, z0, x1, z1, y0, y1) => B.box(g, key, sx(x0), sz(z0), sx(x1), sz(z1), y0, y1);
  const F0 = 'f0', F1 = 'f1', FB = 'fb';
  // main stair: 14 steps on the east side of the living room, rising toward the back
  {
    const X0 = sx(41), X1 = sx(44.5), Z0 = sz(22.5), Z1 = sz(32.7), d = (Z1 - Z0) / 14;
    for (let i = 0; i < 14; i++) {
      const z = Z0 + i * d, y = (i + 1) * 10 / 14;
      B.box(F0, 'paint', X0 + 0.04, z, X1, z + 0.06, y - 10 / 14, y - 0.12);   // riser
      if (i >= 2) B.box(F0, 'paint', sx(40.9) - T / 2, z, sx(40.9) + T / 2, z + d, 0, y - 0.12);   // closed wall under the stair, open above with balusters
      B.box(F0, 'stair', X0, z - 0.06, X1, z + d, y - 0.12, y);
      B.box(F0, 'woodtrim', X0 - 0.14, z + d / 2 - 0.04, X0 - 0.06, z + d / 2 + 0.04, y, y + 2.9);
    }
    const L = Math.hypot(Z1 - Z0, 10);
    B.obox(F0, 'woodtrim', X0 - 0.1, 5 + 3, (Z0 + Z1) / 2, 0.2, 0.22, L, 0, -Math.atan2(10, Z1 - Z0), 0);
    B.box(F0, 'woodtrim', X0 - 0.25, Z0 - 0.15, X0 + 0.05, Z0 + 0.15, 0, 3.6);
    // landing rail around the stair opening upstairs
    B.box(F1, 'woodtrim', sx(40.75), Z0, sx(40.9), Z1, 12.8, 13);
    for (let z = Z0 + 0.3; z < Z1; z += 0.45) B.box(F1, 'woodtrim', sx(40.8), z - 0.03, sx(40.86), z + 0.03, 10, 12.8);
  }
  // basement stair: 10 steps behind the main stair, going down toward the front
  {
    const X0 = sx(41), X1 = sx(44.5), Za = sz(34.5), Zb = sz(24.5), d = (Za - Zb) / 10;   // under the main stair, top at the stair hall door
    for (let i = 0; i < 10; i++) { const z = Za - (i + 1) * d, y = -(i + 1) * 0.8; B.box(FB, 'foundation', X0, z, X1, z + d, -8, y - 0.1); B.box(FB, 'stair', X0, z, X1, z + d + 0.05, y - 0.1, y); }
  }
  // living room fireplace on the back wall, den stone fireplace on the entry wall
  // living room: fireplace on the back wall near the stair end, wood mantel and light surround
  bx(F0, 'woodtrim', 34.1, 40.45, 38.5, 40.95, 0, 4.8); bx(F0, 'sash', 34.6, 40.35, 38, 40.45, 0, 4.0); bx(F0, 'firebox', 35.4, 40.28, 37.2, 40.36, 0.2, 3.0);
  bx(F0, 'woodtrim', 33.8, 40.15, 38.8, 41, 4.75, 4.95);
  // built-in bookcase in the corner left of the stair
  bx(F0, 'woodtrim', 40.0, 20.75, 40.9, 22.35, 0, 7.0); bx(F0, 'cabinet', 39.95, 20.95, 40.9, 22.15, 0.3, 6.7);
  for (let k = 1; k < 5; k++) bx(F0, 'woodtrim', 39.95, 20.95, 40.9, 22.15, 0.3 + k * 1.3, 0.38 + k * 1.3);
  // door to the stair hall, standing open into the living room
  { const zx = sz(37) + 2.8 * KZ / 2, wx = sx(40.9) - T / 2; B.box(F0, 'sash', wx - 2.6, zx - 0.16, wx - 0.05, zx - 0.02, 0, 6.9); B.box(F0, 'metal', wx - 2.4, zx - 0.28, wx - 2.25, zx - 0.16, 3.0, 3.3); }
  bx(F0, 'stone', 15.7, 16.4, 17.55, 20.4, 0, 5.2); bx(F0, 'firebox', 15.55, 17.5, 15.72, 19.3, 0.2, 2.8);
  // den built-ins along the dining room wall
  for (const [a, b] of [[13.2, 16.9], [0.6, 10.9]]) { bx(F0, 'paneling', a, 26.4, b, 27.3, 0, 7.2); for (let k = 1; k < 5; k++) bx(F0, 'woodtrim', a, 26.2, b, 26.45, k * 1.6, k * 1.6 + 0.12); }
  // beamed ceilings: den, dining room, family room
  for (const x of [4.4, 8.85, 13.3]) { bx('ceil', 'woodtrim', x - 0.3, 11, x + 0.3, 27.3, 8.4, 9.0); bx('ceil', 'woodtrim', x - 0.3, 27.7, x + 0.3, 39.5, 8.45, 9.0); }
  for (const z of [45.5, 49.5, 53.5]) bx('ceil', 'woodtrim', 24.6, z - 0.3, 44.7, z + 0.3, 8.45, 9.0);
  // kitchen: counter with sink on the east wall, stove in the nook, back counter, peninsula, fridge
  bx(F0, 'cabinet', 15.4, 44.5, 17.5, 58.2, 0.3, 2.9); bx(F0, 'firebox', 15.5, 44.5, 17.5, 58.2, 0, 0.3); bx(F0, 'counter', 15.25, 44.4, 17.55, 58.3, 2.9, 3.05);
  bx(F0, 'cabinet', 16.5, 44.5, 17.55, 58.2, 4.6, 7.2); bx(F0, 'metal', 15.6, 50, 17.2, 52, 3.05, 3.07);
  bx(F0, 'cabinet', 7.4, 56.2, 10.6, 58.3, 0.3, 2.9); bx(F0, 'darkMetal', 7.4, 56.2, 10.6, 58.3, 2.9, 3.08);
  bx(F0, 'cabinet', 0.2, 49.8, 7.2, 51.9, 0.3, 2.9); bx(F0, 'counter', 0.15, 49.6, 7.2, 51.95, 2.9, 3.05);
  bx(F0, 'cabinet', 6, 40, 13.2, 41.8, 0.3, 2.9); bx(F0, 'firebox', 6.1, 40.1, 13.1, 41.7, 0, 0.3); bx(F0, 'counter', 5.9, 39.85, 13.3, 41.95, 2.9, 3.05);
  bx(F0, 'porcelain', 0.2, 40.2, 2.8, 43, 0, 6.2); bx(F0, 'cabinet', 0.2, 40.2, 2.8, 43, 6.2, 7.6);
  // laundry, half bath
  bx(F0, 'porcelain', 18.1, 46.3, 20.8, 49, 0, 3); bx(F0, 'porcelain', 21, 46.3, 23.7, 49, 0, 3);
  bx(F0, 'porcelain', 15.9, 2.4, 17.5, 4.2, 0, 1.4); bx(F0, 'porcelain', 16.9, 2.6, 17.5, 4, 1.4, 2.8); bx(F0, 'porcelain', 16.9, 0.4, 17.5, 2, 2.4, 3);
  // main-level full bath
  bx(F0, 'porcelain', 52.1, 38.7, 59, 40.9, 0, 1.8); bx(F0, 'porcelain', 59.6, 36.6, 61.2, 38.3, 0, 1.4); bx(F0, 'porcelain', 60.6, 36.8, 61.2, 38.1, 1.4, 2.8);
  bx(F0, 'porcelain', 54, 34.4, 55.6, 35.1, 0, 2.9);
  bx(F0, 'tileWhite', 51.9, 34.35, 61.3, 34.4, 0, 4); bx(F0, 'tileWhite', 51.9, 40.9, 61.3, 40.95, 0, 4);
  // upstairs bath
  bx(F1, 'porcelain', 31.8, 20.9, 36.8, 22.8, 10, 11.7); bx(F1, 'porcelain', 36.4, 24.8, 38, 26.6, 10, 11.4); bx(F1, 'porcelain', 31.9, 24.4, 32.5, 26, 12.4, 13.2);
  // roof terrace on top of the family room: deck, edge, railing
  {
    const x0 = sx(24.4), x1 = sx(44.9), z0 = sz(33.5), z1 = sz(54.8);
    B.box(F1, { def: 'siding', py: 'deck' }, x0, z0, x1, z1, 9.0, 9.95);
    for (let x = x0 + 0.05; x < x1; x += 0.5) B.box(F1, 'deck', x, z0, Math.min(x1, x + 0.44), z1, 9.95, 10.05);
    B.box(F1, 'trim', x0 - 0.08, z0, x1 + 0.08, z1 + 0.08, 9.0, 9.25);
    const rail = (a0, b0, a1, b1) => {
      B.box(F1, 'sash', a0, b0, a1, b1, 12.8, 13.05); B.box(F1, 'sash', a0, b0, a1, b1, 10.05, 10.25);
      const len = Math.max(a1 - a0, b1 - b0), horiz = a1 - a0 > b1 - b0;
      for (let t = 0.3; t < len; t += 0.4) { const x = horiz ? a0 + t : a0, z = horiz ? b0 : b0 + t; B.box(F1, 'sash', x - 0.04 + (horiz ? 0 : 0.04), z - 0.04 + (horiz ? 0.04 : 0), x + 0.04 + (horiz ? 0 : 0.04), z + 0.04 + (horiz ? 0.04 : 0), 10.25, 12.8); }
    };
    rail(x0, z1 - 0.2, x1, z1); rail(x0, z0, x0 + 0.2, z1); rail(x1 - 0.2, z0, x1, z1);
  }
  // band under the upstairs bedroom where it sits over the porch
  B.box(F1, 'trim', sx(17.4), sz(12.5) - 0.05, sx(28.1), sz(12.5) + 0.3, 9.0, 10.05);
  B.box(F1, 'trim', sx(28.1) - 0.3, sz(12.5), sx(28.1) + 0.05, sz(15.4), 9.0, 10.05);
  // front porch: brick floor and steps, one slim post, beam, red door with glass side panels (straight ahead from the walk)
  {
    const zf = sz(9.5), at = sz(15.4);
    bx(F0, 'porchBrick', 17.7, 9.5, 28.1, 15.4, -0.35, 0);
    for (let k = 0; k < 3; k++) B.box(F0, 'brick', sx(19.4), zf - (k + 1) * 1.0, sx(27.6), zf, -0.35 - (k + 1) * 0.45, -0.35 - k * 0.45);
    const px = sx(27.8), pz = sz(9.8);
    B.box(F0, 'sash', px - 0.2, pz - 0.2, px + 0.2, pz + 0.2, 0, 8.7); B.box(F0, 'sash', px - 0.28, pz - 0.28, px + 0.28, pz + 0.28, 0, 0.4);
    B.box(F0, 'trim', sx(17.7), zf - 0.3, sx(28.4), zf + 0.3, 8.2, 8.75);
    const s = sx(24.4) - 2.885, e = sx(24.4) + 2.885, d0 = sx(24.4) - 1.5, d1 = sx(24.4) + 1.5;
    B.box(F0, 'door', d0, at + 0.02, d1, at + 0.17, 0, 7);
    for (const [y0, y1] of [[0.6, 3.1], [3.5, 6.4]]) { B.box(F0, 'door', d0 + 0.35, at - 0.04, (d0 + d1) / 2 - 0.15, at + 0.02, y0, y1); B.box(F0, 'door', (d0 + d1) / 2 + 0.15, at - 0.04, d1 - 0.35, at + 0.02, y0, y1); }
    B.box(F0, 'metal', d1 - 0.35, at - 0.12, d1 - 0.2, at + 0.02, 3.1, 3.5);
    for (const [a, b] of [[s, d0], [d1, e]]) { B.box(F0, 'sash', a, at + 0.02, b, at + 0.17, 0, 7); B.box(F0, 'glass', a + 0.18, at - 0.02, b - 0.18, at + 0.2, 1.0, 6.7); }
    B.box(F0, 'sash', s, at + 0.02, e, at + 0.17, 7, 7.0001);
  }
  // patio and back steps: brick at grade
  bx(F0, 'brick', 44.9, 51.8, 56.1, 57.3, -1.6, -0.25); bx(F0, 'brick', 31.4, 57.7, 37.4, 62.4, -1.6, -0.25); bx(F0, 'brick', 10.5, 58.5, 16.6, 63, -1.6, -0.25);
  // shutters on the office front window, attic window in the den gable
  shutters(B, 'h', 0, -1, DEN_WIN[0], DEN_WIN[1], DEN_WIN[2], DEN_WIN[3]);
  appliedWindow(B, 'h', -0.035, -1, 6.9, 9.6, 10.5, 11.8, 'roof', true);
  // chimney for the den fireplace, standing against the upstairs west wall
  bx('roof', 'brickWall', 15.8, 16.6, 17.35, 20, 9.6, 23.4); bx('roof', 'foundation', 15.6, 16.4, 17.55, 20.2, 23.4, 23.75); bx('roof', 'darkMetal', 16.1, 17.2, 17.05, 19.4, 23.75, 24.3);
  // kitchen skylights on the flat roof
  for (const [a, b] of [[4.5, 8], [10.5, 14]]) { bx('roof', 'sash', a - 0.2, 41.3, b + 0.2, 45.2, 9.75, 10.0); bx('roof', 'glass', a, 41.5, b, 45, 10.0, 10.08); }
  // basement posts
  for (const x of [15, 25, 35]) bx(FB, 'foundation', x - 0.35, 34.6, x + 0.35, 35.4, -8, -0.3);
}

function buildGutters(B) {
  const gut = (x0, x1, z, out) => { const y = roofTop((x0 + x1) / 2, z - out * 0.05); if (!isFinite(y)) return; B.box('roof', 'trim', x0, out < 0 ? z - 0.42 : z - 0.02, x1, out < 0 ? z + 0.02 : z + 0.42, y - 0.95, y - 0.55); };
  gut(sx(16.8), sx(28.1), sz(11.5), -1); gut(sx(28.1), sx(44.9), sz(19.4), -1); gut(sx(44.9), sx(62), sz(15.9), -1);
  gut(sx(16.8), sx(24.4), sz(34.6), 1); gut(sx(44.9), sx(62), sz(34.6), 1);
}
