// The road book of a stage: everything along the way, ordered by distance.
import { stagePois, gravelBetween, posAt, FERRY } from './data.js';
import { ONE, LABELS } from './icons.js';
import { num } from './fmt.js';

export const GROUPS = [
  { id: 'sight', label: 'Sights', kinds: ['sight', 'detour'] },
  { id: 'food', label: 'Groceries', kinds: ['food'] },
  { id: 'water', label: 'Water', kinds: ['water'] },
  { id: 'camp', label: 'Camping', kinds: ['camp', 'shelter'] },
  { id: 'hut', label: 'Cabins', kinds: ['hut'] },
  { id: 'service', label: 'Services', kinds: ['bike', 'fix', 'wc', 'train', 'pharm', 'hosp'] },
];
const MANY = { food: 'shops', camp: 'campsites', water: 'water taps', bike: 'bike shops', wc: 'toilets', shelter: 'shelters', fix: 'repair stands',
  train: 'stations', pharm: 'pharmacies', hosp: 'hospitals' };
const tunLen = m => (m >= 1000 ? (m / 1000).toFixed(1) + ' km' : m + ' m');

export function buildBook(st, on) {
  const want = new Set(GROUPS.filter(g => on[g.id]).flatMap(g => g.kinds));
  const items = [];
  let b = 0; while (b < st.n - 2 && st.et[b] === FERRY) b++;
  // a stage that begins on a boat: the crossing comes first, then the quay where the riding starts
  items.push({ km: 0, order: b > 0 ? 2.5 : 0, kind: 'end', t: st.from || st.name, x: `${num(st.ele[b])} m above sea level`, ll: [st.lat[b], st.lon[b]] });
  st.ferries.forEach(f => items.push({ km: f.km, order: 2, kind: 'ferry', t: f.n, x: `${f.bus ? 'Bus' : 'Ferry'}, ${f.len >= 10 ? Math.round(f.len) : f.len} km`, ll: f.a, ferry: f }));
  st.tunnels.forEach(t => items.push({ km: t.km, order: 3, kind: 'tunnel', t: t.n, ll: t.ll,
    x: `Tunnel, ${tunLen(t.len)}${t.own ? ', with its own lane for bikes' : ''}${t.lit === true ? ', lit' : t.lit === false ? ', not lit' : ''}${t.ban ? '. Tagged as closed to bikes, check it' : ''}` }));
  (st.walk || []).forEach(w => items.push({ km: w.km, order: 3, kind: 'walk', t: `Walk the bike for ${w.len} m`,
    x: w.k === 'steps' ? 'Steps' : 'Cycling is not allowed on this short stretch' }));
  st.climbs.forEach(c => items.push({ km: c[0], order: 4, kind: 'climb', t: `Climb of ${num(c[2])} m`, x: `${(c[1] - c[0]).toFixed(1)} km at ${c[3]} % on average, steepest kilometre ${c[4]} %`, toKm: c[1] }));
  if (st.hi - st.lo >= 150) items.push({ km: st.hiKm, order: 5, kind: 'top', t: `Highest point, ${num(st.hi)} m`, x: '' });
  if (want.has('sight')) st.lm.forEach(l => items.push({ km: l.km, order: 6, kind: l.k === 'd' ? 'detour' : 'sight', t: l.n, x: l.t, ll: l.ll,
    off: l.k === 'd' && l.x ? l.x : '' }));
  if (want.has('hut')) st.huts.forEach(h => items.push({ km: h.km, order: 7, kind: 'hut', t: h.n, ll: h.ll, hut: h,
    x: [h.c, h.e ? h.e + ' m' : '', h.cap ? h.cap + ' beds' : '', h.lock ? 'DNT key' : ''].filter(Boolean).join(', '),
    off: h.off > 1 ? `${h.off} km off, on foot` : (h.off >= 0.3 ? `${Math.round(h.off * 1000)} m off` : '') }));
  // shops, water and so on: neighbours of the same kind are folded into one row
  const pois = stagePois(st).filter(p => want.has(p.cat));
  const byCat = {};
  pois.forEach(p => (byCat[p.cat] || (byCat[p.cat] = [])).push(p));
  for (const [cat, list] of Object.entries(byCat)) {
    list.sort((a, c) => a.km - c.km);
    let group = [];
    const flush = () => {
      if (!group.length) return;
      const near = group.slice().sort((a, c) => a.off - c.off);
      const names = [...new Set(near.map(p => p.p[3]).filter(Boolean))];
      const first = near[0];
      items.push({ km: group[0].km, order: 8, kind: cat, ll: [first.p[0], first.p[1]], poi: first, members: near,
        t: group.length === 1 ? (first.p[3] || ONE[cat]) : `${group.length} ${MANY[cat] || LABELS[cat].toLowerCase()}`,
        x: group.length === 1 ? [first.p[3] && first.p[3] !== ONE[cat] ? ONE[cat] : '', (first.p[4] || {}).note || '', (first.p[4] || {}).oh ? 'Hours: ' + first.p[4].oh : ''].filter(Boolean).join(', ')
          : names.slice(0, 4).join(', ') + (names.length > 4 ? ` and ${names.length - 4} more` : ''),
        off: first.off >= 200 ? (first.off >= 1000 ? `${(first.off / 1000).toFixed(1)} km off` : `${Math.round(first.off / 50) * 50} m off`) : '' });
      group = [];
    };
    for (const p of list) { if (group.length && p.km - group[group.length - 1].km > 1.0) flush(); group.push(p); }
    flush();
  }
  const last = st.n - 1;
  items.push({ km: st.km, order: 9, kind: 'end', t: st.to || 'End of the stage', x: `${num(st.ele[last])} m above sea level`, ll: [st.lat[last], st.lon[last]] });
  items.sort((a, c) => a.km - c.km || a.order - c.order);
  // surface of the road between one row and the next, shown on the rail
  items.forEach((it, i) => {
    const nx = items[i + 1];
    if (!nx) { it.surface = 'paved'; return; }
    const len = nx.km - it.km;
    if (it.kind === 'ferry' && len <= 0.05) { it.surface = 'ferry'; return; }       // nothing but the crossing before the next row
    const g = len > 0.05 ? gravelBetween(st, it.km, nx.km) / len : (posAt(st, it.km).gravel ? 1 : 0);
    it.surface = g > 0.5 ? 'gravel' : g > 0.12 ? 'mixed' : 'paved';
  });
  return items;
}
// Longest stretches without a grocery shop along a list of stages: [{ km, from: {i, km}, to: {i, km} }]
export function foodGaps(seq) {
  const pts = [];
  let base = 0;
  seq.forEach((it, i) => {
    stagePois(it.st).filter(p => p.cat === 'food' && p.off <= 1500).forEach(p => pts.push({ at: base + p.km, i, km: p.km, name: p.p[3] }));
    base += it.st.km;
  });
  pts.sort((a, b) => a.at - b.at);
  const gaps = [];
  let prev = { at: 0, i: 0, km: 0, name: 'the start' };
  for (const p of [...pts, { at: base, i: seq.length - 1, km: seq.length ? seq[seq.length - 1].st.km : 0, name: 'the finish' }]) {
    if (p.at - prev.at >= 40) gaps.push({ km: p.at - prev.at, from: prev, to: p });
    prev = p;
  }
  return gaps.sort((a, b) => b.km - a.km);
}
