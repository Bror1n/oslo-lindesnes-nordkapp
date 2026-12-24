// Finding places on the route, and measuring along it between two taps, across stage boundaries.
import { A } from './app.js';
import { S } from './state.js';
import { nearest, passes, inBox, gravelBetween, climbBetween } from './data.js';
import { bus } from './bus.js';
import * as M from './map.js';

export const Mz = { on: false, a: null, b: null, result: null };

// Every place on the chosen route close to a point, in riding order: [{ i (stage index), n, km, d (metres off), lat, lon, brg }].
// Where the route rides the same road twice (out to a lighthouse and back, or a stage that returns along the
// previous one) there is more than one. tol is how much further off than the nearest a place may be and still count.
export function matches(lat, lon, maxM = 3000, tol = 30) {
  let dmin = Infinity;
  const near = [];
  A.seq.forEach((it, i) => {
    if (!inBox(it.st, lat, lon, maxM / 1000 + 1)) return;
    near.push(i);
    const r = nearest(it.st, lat, lon);
    if (r.d < dmin) dmin = r.d;
  });
  if (dmin > maxM) return [];
  const out = [];
  for (const i of near) for (const p of passes(A.seq[i].st, lat, lon, dmin + tol)) out.push(Object.assign(p, { i, n: A.seq[i].n }));
  return out;
}
// The single nearest place on the route, or null.
export function snap(lat, lon, maxM = 3000) {
  const m = matches(lat, lon, maxM, 0.5);
  return m.length ? m.reduce((a, b) => (b.d < a.d ? b : a)) : null;
}

const order = p => p.i * 1e5 + p.km;
// Of several passes, take the one on the stage that was tapped, and for the end of a stretch the first one after its start.
function choose(list, hint, after) {
  let c = list;
  if (after) { const later = c.filter(p => order(p) >= order(after) - 0.05); if (later.length) c = later; }
  const tapped = c.filter(p => p.i === hint);
  return (tapped.length ? tapped : c)[0];
}
function between(a, b) {
  let km = 0, up = 0, down = 0, gravel = 0, ferries = 0;
  const coords = [];
  for (let i = a.i; i <= b.i; i++) {
    const st = A.seq[i].st, k0 = i === a.i ? a.km : 0, k1 = i === b.i ? b.km : st.km;
    km += k1 - k0; gravel += gravelBetween(st, k0, k1);
    // a boat at the very end of a stage belongs to the stretch whenever the stretch goes on into the next stage
    ferries += st.ferries.filter(f => !f.bus && f.km >= k0 - 0.05 && (i < b.i || f.km < k1 - 0.05)).length;
    const c = climbBetween(st, k0, k1, coords); up += c.up; down += c.down;
  }
  const sp = S.speed;
  return { a, b, km, up, down, gravel, ferries, coords, h: (km - gravel) / sp.flat + gravel / (sp.flat * sp.gravel) + up / sp.climb };
}
function finish() {
  const [a, b] = order(Mz.a) <= order(Mz.b) ? [Mz.a, Mz.b] : [Mz.b, Mz.a];
  Mz.a = a; Mz.b = b;
  Mz.result = between(a, b);
  M.setMeasure(Mz.result.coords); M.setCursor(null);
  bus.emit('measure');
}
export function toggleMeasure() {
  Mz.on = !Mz.on; Mz.a = Mz.b = Mz.result = null;
  M.setMeasure(null); M.setMeasuring(Mz.on);
  if (!Mz.on) M.setCursor(null);
  bus.emit('measure');
}
// What measuring is waiting for, or what it found, in one line. Shown in the bar under the tabs on every tab.
export function measureLine() {
  const r = Mz.result;
  if (r) return `${r.km.toFixed(1)} km, ${Math.round(r.up)} m up, ${Math.round(r.down)} m down`;
  return Mz.a ? 'now tap where the stretch ends' : 'tap where the stretch starts, on the route';
}
export function resetMeasure() { Mz.a = Mz.b = Mz.result = null; M.setMeasure(null); }
// hint: index of the stage whose line was tapped, when the map knows it
export function measureClick(lat, lon, hint) {
  const list = matches(lat, lon);
  if (!list.length) { bus.emit('toast', 'Tap closer to the route line.'); return; }
  const starting = !Mz.a || Mz.b;
  const p = choose(list, hint, starting ? null : Mz.a);
  p.alts = list.filter(q => q !== p);
  if (starting) {
    Mz.a = p; Mz.b = null; Mz.result = null;
    M.setMeasure(null); M.setCursor(p.lat, p.lon);
    bus.emit('measure');
    return;
  }
  Mz.b = p;
  finish();
}
// The route passes this place more than once: move one end of the stretch to another pass.
export function measureAlt(which, k) {
  const p = Mz[which], q = p && p.alts && p.alts[k];
  if (!q) return;
  q.alts = [p, ...p.alts.filter(x => x !== q)];
  delete p.alts;
  Mz[which] = q;
  if (Mz.a && Mz.b) finish(); else { M.setCursor(q.lat, q.lon); bus.emit('measure'); }
}
