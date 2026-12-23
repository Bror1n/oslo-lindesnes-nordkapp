// Measure along the route between two taps, across stage boundaries.
import { A } from './app.js';
import { S } from './state.js';
import { nearest, inBox, gravelBetween, climbBetween } from './data.js';
import { bus } from './bus.js';
import * as M from './map.js';

export const Mz = { on: false, a: null, b: null, result: null };

export function snap(lat, lon, maxM = 3000) {
  let best = null;
  A.seq.forEach((it, i) => {
    if (!inBox(it.st, lat, lon, maxM / 1000 + 1)) return;
    const r = nearest(it.st, lat, lon);
    if (!best || r.d < best.d) best = { i, n: it.n, km: r.km, d: r.d, lat: r.lat, lon: r.lon };
  });
  return best && best.d <= maxM ? best : null;
}
function between(a, b) {
  let km = 0, up = 0, down = 0, gravel = 0, ferries = 0;
  const coords = [];
  for (let i = a.i; i <= b.i; i++) {
    const st = A.seq[i].st, k0 = i === a.i ? a.km : 0, k1 = i === b.i ? b.km : st.km;
    km += k1 - k0; gravel += gravelBetween(st, k0, k1);
    ferries += st.ferries.filter(f => f.km >= k0 - 0.05 && f.km < k1 - 0.05).length;
    const c = climbBetween(st, k0, k1, coords); up += c.up; down += c.down;
  }
  const sp = S.speed;
  return { a, b, km, up, down, gravel, ferries, coords, h: (km - gravel) / sp.flat + gravel / (sp.flat * sp.gravel) + up / sp.climb };
}
export function toggleMeasure() {
  Mz.on = !Mz.on; Mz.a = Mz.b = Mz.result = null;
  M.setMeasure(null);
  bus.emit('measure');
  if (Mz.on) bus.emit('toast', 'Tap where the stretch starts, on the route line.');
}
export function measureClick(lat, lon) {
  const p = snap(lat, lon);
  if (!p) { bus.emit('toast', 'Tap closer to the route line.'); return; }
  if (!Mz.a || Mz.b) { Mz.a = p; Mz.b = null; Mz.result = null; M.setMeasure(null); M.setCursor(p.lat, p.lon); bus.emit('measure'); bus.emit('toast', 'Now tap where it ends.'); return; }
  Mz.b = p;
  const [a, b] = (Mz.a.i < p.i || (Mz.a.i === p.i && Mz.a.km <= p.km)) ? [Mz.a, p] : [p, Mz.a];
  Mz.result = between(a, b);
  M.setMeasure(Mz.result.coords); M.setCursor(null);
  const r = Mz.result;
  bus.emit('measure');
  bus.emit('toast', `${r.km.toFixed(1)} km, ${Math.round(r.up)} m up, ${Math.round(r.down)} m down`);
}
