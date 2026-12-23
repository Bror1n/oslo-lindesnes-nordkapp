// The route: loads data/route.json, decodes every stage, and answers questions about the chosen route.
import { decInts, decPoly, hav } from './geo.js';

export const D = {};          // the loaded data set
export const P = { cats: [], pois: [], ready: false };
export const PAVED = 0, GRAVEL = 1, FERRY = 2;

function mk(o) {
  const { lat, lon } = decPoly(o.p);
  const n = lat.length;
  const ele = Float32Array.from(decInts(o.e, true));
  const et = new Uint8Array(Math.max(0, n - 1));
  let k = 0;
  for (const [t, c] of o.r) { et.fill(t, k, k + c); k += c; }
  const cum = new Float64Array(n);
  let tot = 0;
  for (let i = 0; i < n - 1; i++) { if (et[i] !== FERRY) tot += hav(lat[i], lon[i], lat[i + 1], lon[i + 1]); cum[i + 1] = tot; }
  const f = tot > 0 ? o.km / (tot / 1000) : 1;                 // stretch to the headline distance
  const gcum = new Float64Array(n);
  let w = 180, s = 90, e = -180, nn = -90;
  for (let i = 0; i < n; i++) {
    cum[i] = cum[i] / 1000 * f;
    if (lon[i] < w) w = lon[i]; if (lon[i] > e) e = lon[i]; if (lat[i] < s) s = lat[i]; if (lat[i] > nn) nn = lat[i];
  }
  for (let i = 0; i < n - 1; i++) gcum[i + 1] = gcum[i] + (et[i] === GRAVEL ? cum[i + 1] - cum[i] : 0);
  const st = Object.assign({}, o, { lat, lon, ele, et, cum, gcum, n, bbox: [w, s, e, nn], g: null, _poi: null });
  delete st.p; delete st.e; delete st.r;
  if (o.g) { st.g = mk(o.g); st.g.isGravelVersion = true; }
  return st;
}

export async function loadRoute() {
  const r = await fetch('data/route.json');
  if (!r.ok) throw new Error('Could not load the route data (' + r.status + ').');
  const raw = await r.json();
  Object.assign(D, raw);
  D.main = raw.main.map(mk);
  D.gblock = Object.assign({}, raw.gblock, { stages: raw.gblock.stages.map(mk) });
  D.variants = raw.variants.map(v => Object.assign({}, v, { stages: v.stages.map(mk) }));
  return D;
}

export async function loadPois() {
  if (P.ready) return P;
  try {
    const r = await fetch('data/poi.json');
    if (r.ok) { const d = await r.json(); P.cats = d.cats; P.pois = d.pois; }
  } catch (e) { /* places are optional */ }
  P.ready = true;
  return P;
}

// The stages of the route as currently chosen. active = ids of the alternatives switched on.
export function sequence(active, gravel) {
  const out = [];
  const B = D.gblock;
  const act = D.variants.filter(v => active.includes(v.id));
  const blockOK = gravel && !act.some(v => v.first <= B.last && B.first <= v.last);
  const eff = s => (gravel && s.g ? s.g : s);
  let i = 1;
  while (i <= D.main.length) {
    const v = act.find(x => x.first === i);
    if (v) { v.stages.forEach(s => out.push({ st: eff(s), alt: v, gm: gravel && !!s.g, main: i })); i = v.last + 1; }
    else if (blockOK && i === B.first) { B.stages.forEach(s => out.push({ st: s, alt: null, gm: true, main: i })); i = B.last + 1; }
    else { const s = D.main[i - 1]; out.push({ st: eff(s), alt: null, gm: gravel && !!s.g, main: i }); i++; }
  }
  out.forEach((it, k) => { it.n = k + 1; it.part = D.parts.findIndex(p => it.main >= p.first && it.main <= p.last); });
  return out;
}

export function totals(seq) {
  const t = { n: seq.length, km: 0, asc: 0, desc: 0, unp: 0, ferries: 0, tunnels: 0 };
  for (const it of seq) {
    t.km += it.st.km; t.asc += it.st.asc; t.desc += it.st.desc; t.unp += it.st.unp;
    t.ferries += it.st.ferries.length; t.tunnels += it.st.tunnels.length;
  }
  return t;
}

// Alternatives that share stages cannot be on together.
export function overlaps(a, b) { return a.first <= b.last && b.first <= a.last; }

// ---------- questions about one stage ----------
function seg(st, km) {
  const c = st.cum;
  let lo = 0, hi = st.n - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (c[m] <= km) lo = m; else hi = m; }
  while (lo < st.n - 2 && st.et[lo] === FERRY && c[lo + 1] <= km) lo++;
  return lo;
}
export function posAt(st, km) {
  km = Math.max(0, Math.min(st.km, km));
  const i = seg(st, km), L = st.cum[i + 1] - st.cum[i];
  const t = L > 0 ? (km - st.cum[i]) / L : 0;
  return { lat: st.lat[i] + t * (st.lat[i + 1] - st.lat[i]), lon: st.lon[i] + t * (st.lon[i + 1] - st.lon[i]),
           ele: st.ele[i] + t * (st.ele[i + 1] - st.ele[i]), i, gravel: st.et[i] === GRAVEL };
}
export function eleAt(st, km) { return posAt(st, km).ele; }
export function gravelBetween(st, a, b) {
  const g = km => { const i = seg(st, km), L = st.cum[i + 1] - st.cum[i]; return st.gcum[i] + (L > 0 && st.et[i] === GRAVEL ? km - st.cum[i] : 0); };
  return Math.max(0, g(Math.min(st.km, b)) - g(Math.max(0, a)));
}
// Nearest point on the road part of a stage: { km, d (metres off), lat, lon }.
export function nearest(st, lat, lon) {
  const k = Math.cos(lat * Math.PI / 180);
  let best = Infinity, bi = 0, bt = 0;
  for (let i = 0; i < st.n - 1; i++) {
    if (st.et[i] === FERRY) continue;
    const ax = (st.lon[i] - lon) * k, ay = st.lat[i] - lat, bx = (st.lon[i + 1] - lon) * k, by = st.lat[i + 1] - lat;
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l2));
    const ex = ax + t * dx, ey = ay + t * dy, d2 = ex * ex + ey * ey;
    if (d2 < best) { best = d2; bi = i; bt = t; }
  }
  return { km: st.cum[bi] + bt * (st.cum[bi + 1] - st.cum[bi]), d: Math.sqrt(best) * 111195,
           lat: st.lat[bi] + bt * (st.lat[bi + 1] - st.lat[bi]), lon: st.lon[bi] + bt * (st.lon[bi + 1] - st.lon[bi]) };
}
// Metres up and down between two distances of a stage (same 12 m smoothing as the stage totals), with the points in between.
export function climbBetween(st, a, b, coords) {
  a = Math.max(0, a); b = Math.min(st.km, b);
  let up = 0, down = 0, ref = null;
  const feed = (lat, lon, e) => {
    if (coords) coords.push([lon, lat]);
    if (ref === null) { ref = e; return; }
    if (e - ref >= 12) { up += e - ref; ref = e; } else if (ref - e >= 12) { down += ref - e; ref = e; }
  };
  const p0 = posAt(st, a); feed(p0.lat, p0.lon, p0.ele);
  for (let i = p0.i + 1; i < st.n && st.cum[i] < b; i++) if (st.cum[i] > a) feed(st.lat[i], st.lon[i], st.ele[i]);
  const p1 = posAt(st, b); feed(p1.lat, p1.lon, p1.ele);
  return { up, down };
}
export function inBox(st, lat, lon, padKm) {
  const p = padKm / 111, b = st.bbox, k = Math.max(0.2, Math.cos(lat * Math.PI / 180));
  return lat >= b[1] - p && lat <= b[3] + p && lon >= b[0] - p / k && lon <= b[2] + p / k;
}
// Shops, water, campsites and so on along a stage: [{ p: [lat, lon, cat, name, extra], cat, km, off (metres) }]
export function stagePois(st) {
  if (st._poi) return st._poi;
  const out = [];
  if (st.poi && P.pois.length) {
    const v = decInts(st.poi, false);
    for (let i = 0; i + 2 < v.length; i += 3) {
      const p = P.pois[v[i]];
      if (p) out.push({ p, cat: P.cats[p[2]], km: Math.min(st.km, v[i + 1] / 10), off: v[i + 2] * 10 });
    }
  }
  if (P.ready) st._poi = out;
  return out;
}
// Coordinates of the runs of one surface type, for drawing: [{ type, coords: [[lon, lat], ...] }]
export function runs(st) {
  const out = [];
  let i = 0;
  while (i < st.n - 1) {
    let j = i;
    while (j < st.n - 2 && st.et[j + 1] === st.et[i]) j++;
    const coords = [];
    for (let q = i; q <= j + 1; q++) coords.push([st.lon[q], st.lat[q]]);
    out.push({ type: st.et[i], coords });
    i = j + 1;
  }
  return out;
}
export function stageKey(st) { return st.name; }
