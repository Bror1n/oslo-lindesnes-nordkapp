// Turns a GPS position into "where am I on the route".
import { A } from './app.js';
import { S } from './state.js';
import { stagePois, climbBetween } from './data.js';
import { ONE } from './icons.js';
import { bus } from './bus.js';
import { hav, bearing } from './geo.js';
import { todayYmd } from './fmt.js';
import { matches } from './measure.js';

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

// What is remembered between fixes, to tell two passes of the same road apart:
// the last place matched, and the direction the rider was last seen moving in.
let last = null, anchor = null, heading = null;
export function resetLocate() { last = anchor = heading = null; }

const turn = (a, b) => Math.abs(((a - b + 540) % 360) - 180);       // angle between two directions, 0 to 180

// Where the route passes the same road twice the nearest point is a coin toss. Pick the pass that fits how the rider moves:
// first the direction of travel, then staying on the pass matched a moment ago, then (for a first fix) today's stage,
// the open stage, and a stage not yet marked as ridden.
function pick(list, pos) {
  if (list.length === 1) return list[0];
  const base = [];
  let sum = 0;
  A.seq.forEach((it, i) => { base[i] = sum; sum += it.st.km; });
  const moved = last ? hav(last.lat, last.lon, pos.lat, pos.lon) / 1000 : 0;
  const today = todayYmd();
  const cost = p => {
    let c = p.d;
    if (heading != null && turn(p.brg, heading) > 110) c += 150;
    if (last) {
      const d = base[p.i] + p.km - (base[last.i] + last.km);          // km further along the route than the last match
      if (d < -0.3 || d > moved * 2.5 + 1) c += 60;
    } else {
      if (A.seq[p.i].date === today) c -= 25; else if (p.i === A.sel) c -= 15;
      if (S.done[A.seq[p.i].st.name]) c += 20;
    }
    return c;
  };
  // The two passes of one road are drawn a few metres apart, so a small difference means nothing:
  // of the candidates that are as good as the best, take the one that comes first on the route.
  const scored = list.map(p => ({ p, c: cost(p) })), best = Math.min(...scored.map(s => s.c));
  return scored.find(s => s.c <= best + 6).p;
}

export function onPosition(pos) {
  const t = pos.time || Date.now();
  // after a long gap somewhere else (the app was closed, a ferry was taken) the old place says nothing about this one
  if (last && Math.abs(t - last.t) > 15 * 60000 && hav(last.lat, last.lon, pos.lat, pos.lon) > 300) resetLocate();
  // Direction of travel: from the device while it moves, else from how far the position has moved since the anchor.
  // A rider standing still must not get a direction from the scatter of the fixes, so the move has to be clear of it.
  const speed = typeof pos.speed === 'number' && !isNaN(pos.speed) ? pos.speed : null;
  const compass = typeof pos.heading === 'number' && !isNaN(pos.heading) && speed != null && speed > 1;
  if (compass) heading = pos.heading;
  if (!anchor) anchor = { lat: pos.lat, lon: pos.lon };
  else if (speed == null || speed > 0.8) {
    const need = speed == null ? Math.max(40, 3 * (pos.acc || 0)) : Math.max(30, 2 * (pos.acc || 0));
    if (hav(anchor.lat, anchor.lon, pos.lat, pos.lon) > need) {
      if (!compass) heading = bearing(anchor.lat, anchor.lon, pos.lat, pos.lon);
      anchor = { lat: pos.lat, lon: pos.lon };
    }
  }
  const list = matches(pos.lat, pos.lon, 30000, Math.max(30, Math.min(80, pos.acc || 30)));
  const raw = { lat: pos.lat, lon: pos.lon, acc: pos.acc, time: t, heading: pos.heading, speed: pos.speed };
  if (!list.length) { last = null; A.gps = Object.assign(raw, { i: null }); bus.emit('gps-update'); return; }
  const p = pick(list, pos);
  last = { i: p.i, km: p.km, lat: pos.lat, lon: pos.lon, t };
  const st = A.seq[p.i].st;
  A.gps = Object.assign(raw, { i: p.i, km: p.km, off: p.d, up: climbBetween(st, p.km, st.km).up, next: ahead(st, p.km) });
  bus.emit('gps-update');
}
