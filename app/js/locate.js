// Turns a GPS position into "where am I on the route".
import { A } from './app.js';
import { stagePois, climbBetween } from './data.js';
import { ONE } from './icons.js';
import { bus } from './bus.js';
import { snap } from './measure.js';

function ahead(st, km) {
  const out = [];
  const pois = stagePois(st);
  for (const [cat, max] of [['food', 1500], ['water', 500], ['camp', 2500]]) {
    const p = pois.filter(q => q.cat === cat && q.km > km + 0.2 && q.off <= max).sort((a, b) => a.km - b.km)[0];
    if (p) out.push({ d: p.km - km, t: `${ONE[cat]} in ${(p.km - km).toFixed(p.km - km < 10 ? 1 : 0)} km${p.p[3] && p.p[3] !== ONE[cat] ? ` (${p.p[3]})` : ''}` });
  }
  const f = st.ferries.find(q => q.km > km + 0.1);
  if (f) out.push({ d: f.km - km, t: `${f.bus ? 'Bus' : 'Ferry'} ${f.n} in ${(f.km - km).toFixed(f.km - km < 10 ? 1 : 0)} km` });
  const t = st.tunnels.find(q => q.km > km && q.len >= 300);
  if (t) out.push({ d: t.km - km, t: `${t.n} in ${(t.km - km).toFixed(1)} km, ${t.len >= 1000 ? (t.len / 1000).toFixed(1) + ' km' : t.len + ' m'} long` });
  const c = st.climbs.find(q => q[0] > km - 0.2 && q[2] >= 100);
  if (c) out.push({ d: Math.max(0, c[0] - km), t: `Climb of ${c[2]} m ${c[0] > km ? `starts in ${(c[0] - km).toFixed(1)} km` : 'starts here'}` });
  return out.sort((a, b) => a.d - b.d).map(o => o.t);
}
export function onPosition(pos) {
  const p = snap(pos.lat, pos.lon, 30000);
  if (!p) { A.gps = { lat: pos.lat, lon: pos.lon, acc: pos.acc, i: null }; bus.emit('gps-update'); return; }
  const st = A.seq[p.i].st;
  A.gps = { lat: pos.lat, lon: pos.lon, acc: pos.acc, i: p.i, km: p.km, off: p.d, up: climbBetween(st, p.km, st.km).up, next: ahead(st, p.km) };
  bus.emit('gps-update');
}
