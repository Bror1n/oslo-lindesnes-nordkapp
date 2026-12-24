// What lies ahead of a place on the route, also beyond the end of the stage: the next shop and whether it is open
// when you get there, water, places to sleep, boats, tunnels, climbs, and where the stage ends.
import { A } from './app.js';
import { farText, hm } from './fmt.js';
import { S } from './state.js';
import { stagePois, gravelBetween, upAt, GRAVEL } from './data.js';
import { ONE } from './icons.js';
import { openAt, osloClock, clock, hoursOn } from './hours.js';
import { boatMin, BOAT_WAIT } from './plan.js';
import { boatsText } from './boats.js';
import { hav } from './geo.js';

// How many crossings of a stage lie before a place on it. Both quays of a crossing have the same distance along the
// stage, so within 400 m of one the distance cannot tell: there the nearer quay says which shore the place is on.
export function boatsBefore(st, km, lat, lon) {
  let n = 0;
  for (const f of st.ferries) {
    if (lat != null && f.a && f.b && Math.abs(km - f.km) <= 0.4) { if (hav(lat, lon, f.b[0], f.b[1]) < hav(lat, lon, f.a[0], f.a[1])) n++; }
    else if (km > f.km) n++;
  }
  return n;
}
// Where on the stage the clock of the day is read for a place. A place on the far shore of a crossing has the same
// distance as the quay that is left, but the rider is there only after the boat: just past the crossing.
export function clockKm(st, km, lat, lon) {
  let at = km;
  if (lat != null) for (const f of st.ferries) if (f.a && f.b && Math.abs(km - f.km) <= 0.4 && hav(lat, lon, f.b[0], f.b[1]) < hav(lat, lon, f.a[0], f.a[1])) at = Math.max(at, f.km + 0.06);
  return at;
}
// Distance, climbing and riding hours from one place on the route to a later one: (stage index, km) to (stage index, km).
// h = hours in the saddle; t = hours on the clock, with the breaks from the Plan tab and, for every boat on the way, a wait and the crossing.
// end: the stretch runs to where the last stage ends, so a boat at its very end is part of it.
export function stretch(i0, km0, i1, km1, end = false) {
  let km = 0, up = 0, gravel = 0, boat = 0;
  for (let i = i0; i <= i1; i++) {
    const st = A.seq[i].st, a = i === i0 ? km0 : 0, b = i === i1 ? km1 : st.km;
    if (b < a) continue;
    km += b - a; gravel += gravelBetween(st, a, b); up += Math.max(0, upAt(st, b) - upAt(st, a));
    // a boat at the very end of a stage counts whenever the stretch goes on into the next stage
    for (const f of st.ferries) if (f.km >= a - 0.05 && (i < i1 || end || f.km < b - 0.05)) boat += f.bus ? 20 : BOAT_WAIT + boatMin(f);
  }
  const sp = S.speed, h = (km - gravel) / sp.flat + gravel / (sp.flat * sp.gravel) + up / sp.climb;
  return { km, up, gravel, h, t: h * (1 + (sp.breaks || 0) / 60) + boat / 60 };
}
const far = farText;

// Everything of interest in the next `max` km from (i, km), nearest first:
// [{ k (kind), t (name), d (km ahead), i, km, h (riding hours to it), ll, off (metres from the road), poi, hours, shut, ferry, len, gain,
//    after ('boat' | 'bus' when a crossing lies between the rider and it) }]
// `at` is the moment the rider is at (i, km); with it, shops know whether they are open on arrival. `clock` is the clock
// of the rider's own stage from there (boats.fittedClock): on that stage it knows the real boats.
export function ahead(i, km, { max = 60, at = null, clock: ck = null, cats = ['food', 'fuel', 'eat', 'water', 'camp', 'shelter', 'bike', 'wc', 'pharm'], offMax = { food: 1500, fuel: 800, eat: 800, water: 500, camp: 2500, shelter: 800, bike: 2500, wc: 300, pharm: 1500 } } = {}) {
  const out = [], seen = new Set();                         // a place at a stage boundary belongs to both stages: name it once
  let base = -km, crossed = 0;                              // km from the rider to the start of stage j, and the crossings on the way there
  for (let j = i; j < A.seq.length && base <= max; j++) {
    const it = A.seq[j], st = it.st, from = j === i ? km : 0;
    const behind = j === i ? st.ferries.filter(f => f.km < from - 0.05).length : 0, busOnly = st.ferries.length > 0 && st.ferries.every(f => f.bus);
    // on a later stage its very start counts too: a boat that leaves from where the stage before ends
    const push = (o, k) => {
      const d = base + k;
      if (!(j > i ? k >= 0 : k > from + 0.05) || d > max) return;
      const nb = boatsBefore(st, k, o.ll ? o.ll[0] : null, o.ll ? o.ll[1] : null) - behind + crossed;
      const atKm = o.ll ? clockKm(st, k, o.ll[0], o.ll[1]) : k;          // on the far shore of a crossing: after that boat
      out.push(Object.assign(o, { d, i: j, km: k, atKm, after: nb > 0 ? (busOnly && !crossed ? 'bus' : 'boat') : '' }));
    };
    for (const p of stagePois(st)) {
      if (!cats.includes(p.cat) || p.off > (offMax[p.cat] || 1000) || seen.has(p.p)) continue;
      if (j > i || p.km > from + 0.05) seen.add(p.p);
      push({ k: p.cat, t: p.p[3] || ONE[p.cat], named: !!p.p[3], ll: [p.p[0], p.p[1]], off: p.off, poi: p, oh: (p.p[4] || {}).oh || null }, p.km);
    }
    st.huts.forEach(h => { if (h.off <= 1.5 && !seen.has(h.n)) { if (j > i || h.km > from + 0.05) seen.add(h.n); push({ k: 'hut', t: h.n, named: true, ll: h.ll, off: h.off * 1000, hut: h }, h.km); } });
    st.ferries.forEach(f => push({ k: 'ferry', t: f.n, named: true, ll: f.a, ferry: f, bus: !!f.bus }, f.km));
    st.tunnels.forEach(t => { if (t.len >= 300) push({ k: 'tunnel', t: t.n, named: true, ll: t.ll, len: t.len, tunnel: t }, t.km); });
    st.climbs.forEach(c => {
      if (c[2] < 100) return;
      // half way up, what counts is what is left of it
      if (j === i && c[0] <= km && km < c[1] - 0.3) out.push({ k: 'climbing', t: `On the climb: ${(c[1] - km).toFixed(1)} km and ${Math.round((upAt(st, c[1]) - upAt(st, km)) / 10) * 10} m to the top`, d: 0, i: j, km });
      else push({ k: 'climb', t: `Climb of ${c[2]} m`, gain: c[2], len: c[1] - c[0], grade: c[3] }, c[0]);
    });
    (st.walk || []).forEach(w => push({ k: 'walk', t: `Walk the bike for ${w.len} m`, len: w.len }, w.km));
    // the next stretch of gravel of a kilometre or more (or what is left of the one the rider is on)
    if (!out.some(o => o.k === 'gravel')) {
      for (let q = 0; q < st.n - 1; q++) {
        if (st.et[q] !== GRAVEL) continue;
        let e = q; while (e < st.n - 2 && st.et[e + 1] === GRAVEL) e++;
        const a = st.cum[q], b = st.cum[e + 1];
        if (b - a >= 1 && b > from + 0.3) {
          if (a <= from) { if (j === i) out.push({ k: 'gravel', t: `Gravel for another ${(b - from).toFixed(1)} km`, d: 0, i: j, km: from, here: true }); }
          else push({ k: 'gravel', t: `Gravel for ${(b - a).toFixed(b - a < 10 ? 1 : 0)} km`, len: b - a }, a);
          break;
        }
        q = e;
      }
    }
    push({ k: 'end', t: st.to, named: true, ll: [st.lat[st.n - 1], st.lon[st.n - 1]], stage: it.n, last: j === A.seq.length - 1 }, st.km);
    base += st.km; crossed += st.ferries.length - behind;
  }
  out.sort((a, b) => a.d - b.d);
  for (const o of out) {
    const s = stretch(i, km, o.i, o.km, o.k === 'end');
    o.h = s.h; o.up = s.up;
    if (at) {
      // (on the rider's own stage the clock of the day knows the real boats; the end of the stage comes after its last one)
      o.eta = ck && o.i === i ? ck.at(o.k === 'end' ? o.km + 0.06 : o.atKm) : new Date(at.getTime() + s.t * 3600000);
      if (o.oh) {
        const c = osloClock(o.eta), st = openAt(o.oh, c.ymd, c.min);
        if (st) { o.open = st.open; o.hours = st.open ? `open until ${clock(st.closes)}` : st.closed ? 'closed that day' : st.opens != null ? `opens ${clock(st.opens)}` : 'closed by then'; }
      }
    }
  }
  return out;
}
// The first of each kind, for a glance: at most `n` lines, nearest first. A shop that is shut on arrival is passed over
// only when a shop that is known to be open follows on the same stage: else the shut one is named, with its hours.
export function glance(list, n = 5) {
  const pick = [], seen = new Set(), i0 = list.length ? Math.min(...list.map(o => o.i)) : 0;
  for (const o of list) {
    const kind = o.k === 'hut' || o.k === 'shelter' ? 'camp' : o.k;
    if (seen.has(kind) && kind !== 'here') continue;
    if (kind === 'food' && o.open === false && list.some(q => q.k === 'food' && q.d > o.d && q.open === true && q.i === i0)) continue;
    if (['bike', 'wc', 'pharm'].includes(kind)) continue;
    seen.add(kind); pick.push(o);
    if (pick.length >= n) break;
  }
  return pick;
}
export const kmText = d => (d < 10 ? d.toFixed(1) : String(Math.round(d))) + ' km';
// One line of words for a thing ahead: "Drinking water in 4.2 km".
// Read at the moment it is shown: the boats of a crossing are the ones still to come.
const FAR_SIDE = new Set(['food', 'fuel', 'eat', 'water', 'camp', 'shelter', 'hut', 'bike', 'wc', 'pharm', 'end']);
export function aheadText(o, now = Date.now()) {
  const d = kmText(o.d) + (o.after && FAR_SIDE.has(o.k) ? `, after the ${o.after}` : '');
  const boats = o.ferry && !o.bus ? boatsText(A.deps && A.deps[o.t], hm, now) : '';
  switch (o.k) {
    case 'food': return `${o.named ? o.t : 'Groceries'} in ${d}${o.hours ? `, ${o.hours}` : ''}`;
    case 'water': return `Drinking water in ${d}`;
    case 'fuel': return `Fuel station in ${d}${o.named ? ` (${o.t})` : ''}`;
    case 'eat': return `${o.named ? o.t : 'Café'} in ${d}${o.hours ? `, ${o.hours}` : ''}`;
    case 'camp': return `Campsite in ${d}${o.named ? ` (${o.t})` : ''}`;
    case 'shelter': return `Shelter in ${d}${o.named ? ` (${o.t})` : ''}`;
    case 'hut': return `Cabin in ${d} (${o.t})`;
    case 'ferry': return `${o.bus ? 'Bus' : 'Ferry'} ${o.t} in ${d}${boats ? `. ${boats}` : ''}`;
    case 'tunnel': return `${o.t} in ${d}, ${o.len >= 1000 ? (o.len / 1000).toFixed(1) + ' km' : o.len + ' m'} long${o.tunnel && o.tunnel.note ? '. ' + o.tunnel.note : o.tunnel && o.tunnel.sea ? `, ${o.tunnel.sea} m down under the sea` : ''}`;
    case 'climb': return `${o.t} starts in ${d}`;
    case 'climbing': return o.t;
    case 'gravel': return o.here ? o.t : `${o.t} starts in ${d}`;
    case 'walk': return `${o.t} in ${d}`;
    case 'quay': return `At the quay: ${o.t}${boats ? `. ${boats}` : ''}`;
    case 'onboat': return `On the boat: ${o.t}`;
    case 'here': return `${o.t}${o.hours ? `, ${o.hours}` : ''}`;
    case 'end': return o.last ? `Nordkapp in ${d}` : `${o.t}, the end of stage ${o.stage}, in ${d}`;
    default: return `${o.t} in ${d}`;
  }
}
export const offText = o => (o.off >= 200 ? `, ${far(o.off)} off the road` : '');
// The shops of one stage on one calendar day: how many are open at all, and the ones that are.
export function shopDay(st, ymd) {
  const shops = stagePois(st).filter(p => p.cat === 'food' && p.off <= 1500);
  let open = 0, shut = 0, unknown = 0;
  const openList = [];
  for (const p of shops) {
    const h = hoursOn((p.p[4] || {}).oh, ymd);
    if (!h) unknown++; else if (h.closed) shut++; else { open++; openList.push({ p, text: h.text }); }
  }
  return { n: shops.length, open, shut, unknown, openList };
}

// Places to sleep around the end of a stage: campsites, cabins and shelters on the last kilometres and on the first of the next stage.
// A boat is never crossed for them: on the next stage the list stops at its first crossing, and a place that lies before
// the last boat of this stage says so (boat: that crossing).
// -> [{ k, t, named, where (words), d (km from the end, negative = before it), i (stage index), km, off (metres), ll, poi, hut, boat }],
//    the ones on the shore where the stage ends first, each lot nearest to the end first
export function nightSpots(i, { before = 10, after = 8 } = {}) {
  const out = [], seen = new Set();
  const take = (j, from, to, rel) => {
    const it = A.seq[j];
    if (!it) return;
    const st = it.st, all = st.ferries.length;
    const add = (o, km) => {
      if (km < from || km > to) return;
      const nb = boatsBefore(st, km, o.ll[0], o.ll[1]);
      if (j === i ? nb <= all : nb === 0) out.push(Object.assign(o, { i: j, km, d: rel(km), boat: j === i && nb < all ? st.ferries[nb] : null }));
    };
    for (const p of stagePois(st)) {
      if ((p.cat !== 'camp' && p.cat !== 'shelter') || seen.has(p.p) || p.off > (p.cat === 'camp' ? 3000 : 1200)) continue;
      if (p.km >= from && p.km <= to) seen.add(p.p);
      add({ k: p.cat, t: p.p[3] || ONE[p.cat], named: !!p.p[3], ll: [p.p[0], p.p[1]], off: p.off, poi: p }, p.km);
    }
    st.huts.forEach(h => { if (h.off <= 2 && !seen.has(h.n)) { if (h.km >= from && h.km <= to) seen.add(h.n); add({ k: 'hut', t: h.n, named: true, ll: h.ll, off: h.off * 1000, hut: h }, h.km); } });
  };
  const st = A.seq[i].st;
  take(i, Math.max(0, st.km - before), st.km + 0.01, km => km - st.km);
  take(i + 1, -0.01, after, km => km);
  for (const o of out) {
    const d = Math.abs(o.d), far = `${d < 10 ? d.toFixed(1) : Math.round(d)} km`;
    o.where = o.boat ? `${d < 0.5 ? '' : far + ' before the end, '}before the ${o.boat.bus ? 'bus' : 'boat'} to ${o.boat.n.split(' – ').pop()}`
      : d < 0.5 ? 'at the end of the stage' : o.d < 0 ? `${far} before the end` : `${far} into the next stage`;
  }
  return out.sort((a, b) => (a.boat ? 1 : 0) - (b.boat ? 1 : 0) || Math.abs(a.d) - Math.abs(b.d));
}
