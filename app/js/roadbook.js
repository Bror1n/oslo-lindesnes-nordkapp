// The road book of a stage: everything along the way, ordered by distance.
import { D, stagePois, gravelBetween, posAt, FERRY, startName } from './data.js';
import { ONE, LABELS } from './icons.js';
import { num, dWk, tunLen, seaText, mins, farText } from './fmt.js';
import { hoursOn, openAt, osloClock, clock } from './hours.js';
import { hav } from './geo.js';
import { clockKm, boatsBefore } from './ahead.js';

export const GROUPS = [
  { id: 'sight', label: 'Sights', kinds: ['sight', 'detour'] },
  { id: 'food', label: 'Food', kinds: ['food', 'fuel', 'eat'] },
  { id: 'water', label: 'Water', kinds: ['water'] },
  { id: 'camp', label: 'Camping', kinds: ['camp'] },
  { id: 'shelter', label: 'Shelters', kinds: ['shelter'] },
  { id: 'hut', label: 'Cabins', kinds: ['hut'] },
  { id: 'train', label: 'Stations', kinds: ['train'] },
  { id: 'service', label: 'Services', kinds: ['bike', 'fix', 'wc', 'pharm', 'hosp'] },
];
const MANY = { food: 'shops', camp: 'campsites', water: 'water taps', bike: 'bike shops', wc: 'toilets', shelter: 'shelters', fix: 'repair stands',
  train: 'stations', pharm: 'pharmacies', hosp: 'hospitals', fuel: 'fuel stations', eat: 'cafés' };
// Remarks that come straight from map tags are only shown when they tell a rider something.
const NOTE = { 'lean to': 'lean-to, open on one side', 'picnic shelter': 'roof over a picnic table', 'weather shelter': 'weather shelter', 'basic hut': 'basic hut',
  gazebo: 'roofed, open sides', pavilion: 'roofed, open sides', lavvu: 'lavvo', hut: 'hut', 'turf hut': 'turf hut', fee: 'costs a few kroner', cabins: 'has cabins', free: 'free',
  basic: 'basic, no service', showers: 'showers', water: 'drinking water', repairs: 'does repairs', seasonal: 'summer only',
  emergency: 'has an emergency department', 'health centre': 'a health centre, not a hospital', 'sports shop': 'a sports shop, ask for the bike workshop',
  kiosk: 'with a kiosk', air: 'air for the tyres' };
// What a place is, in a word. A place to eat says which kind (the map data tells a café from a restaurant and a fast-food counter).
const EAT = { cafe: 'Café', restaurant: 'Restaurant', 'fast food': 'Fast food' };
export const kindOf = (p, cat) => (cat === 'eat' ? EAT[(p[4] || {}).note] || 'Café' : ONE[cat]);
export const noteText = n => (n ? n.split(', ').map(x => NOTE[x] || '').filter(Boolean).join(', ') : '');

// Opening hours of a place on the day of the stage, as a short line for the road book, or null when it has none.
// day = { ymd, km (length of the stage), clockAt(km) -> the moment the rider passes that km, lateKm (the day ends at this km: the
//   last boat from there will have gone), from (the clock runs from where the rider is) }.
// atKm: where the clock is read for the place, when that is not its own km (the far shore of a crossing, see ahead.clockKm).
// -> { state: 'open' | 'early' (not open yet when the rider is there) | 'late' (shut by then) | 'closed' (all day) | 'unknown'
//      | 'beyond' (past a boat that cannot be had that day), span, text, warn }
export function hoursLine(p, km, day, atKm = km) {
  const oh = (p[4] || {}).oh;
  if (!oh) return null;
  if (!day || !hoursOn(oh, day.ymd)) return { state: 'unknown', text: 'Hours: ' + oh };
  // past a boat that will have gone: the rider is not there that day, so only the plain hours are given
  if (day.lateKm != null && atKm > day.lateKm + 0.05) { const h0 = hoursOn(oh, day.ymd), w0 = dWk(day.ymd); return { state: 'beyond', span: h0.closed ? '' : h0.text, text: h0.closed ? `Closed on ${w0}` : `Open ${w0} ${h0.text}`, wk: w0 }; }
  const inStart = km <= 1.5 && atKm === km;                       // in the town where the day starts, what counts is when you leave
  const c = osloClock(day.clockAt(inStart ? 0 : atKm));
  // the hours of the day the rider is really there: a late boat can carry the end of a stage past midnight
  const ymd = c.ymd > day.ymd ? c.ymd : day.ymd, h = hoursOn(oh, ymd), wk = dWk(ymd);
  if (h.closed) return { state: 'closed', span: '', text: `Closed on ${wk}`, warn: true, wk };
  const s = openAt(oh, c.ymd, c.min);
  if (!s || s.open) return { state: 'open', span: h.text, text: `Open ${wk} ${h.text}`, wk };
  const early = s.opens != null;
  const when = inStart ? (early ? `after you leave at ${clock(c.min)}` : `shut before you leave at ${clock(c.min)}`)
    : km >= day.km - 1.5 ? (early ? `not yet open when you arrive about ${clock(c.min)}` : `shut when you arrive about ${clock(c.min)}`)
    : (early ? `not yet open when you pass about ${clock(c.min)}` : `shut when you pass about ${clock(c.min)}`);
  return { state: early ? 'early' : 'late', span: h.text, text: `Open ${wk} ${h.text}, ${when}`, warn: true, wk };
}
// Several places in one row: say it only when not all of them can be used. at(p): where the clock is read for a place.
function groupHours(near, day, at = p => p.km) {
  if (!day) return null;
  const hs = near.map(p => hoursLine(p.p, p.km, day, at(p))).filter(q => q && q.state !== 'unknown' && q.state !== 'beyond');
  if (!hs.length) return null;
  // counted among the places whose hours are known; the others are named apart, never as shut
  const wk = hs[0].wk || dWk(day.ymd), unk = near.length - hs.length, all = !unk, rest = unk ? `, hours of ${unk} not known` : '';
  const openDay = hs.filter(q => q.state !== 'closed'), openNow = hs.filter(q => q.state === 'open');
  const km = near[0].km, far = at(near[0]) !== km, c = clock(osloClock(day.clockAt(km <= 1.5 && !far ? 0 : at(near[0]))).min), none = all ? 'None open' : 'None known to be open';
  if (!openDay.length) return { text: all ? `All closed on ${wk}` : `None known to be open on ${wk}`, warn: true };
  if (!openNow.length) {
    const early = openDay.some(q => q.state === 'early');
    const n = `${openDay.length} open${early ? ' later' : ' earlier'} on ${wk}`;
    return { text: km <= 1.5 && !far ? `${none} before you leave at ${c}. ${n}` : km >= day.km - 1.5 ? `${none} when you arrive about ${c}. ${n}` : `${none} when you pass about ${c}. ${n}`, warn: true };
  }
  if (openNow.length < hs.length) return { text: `${openNow.length} of ${hs.length} open when you ${km <= 1.5 && !far ? 'leave' : km >= day.km - 1.5 ? 'arrive' : 'pass'} on ${wk}${rest}` };
  return null;
}

// A boat in one line: how long you are on board, how far it is, and what is worth knowing before the day.
export const ferryText = f => `${f.bus ? 'Bus' : 'Ferry'}${f.min ? `, ${mins(f.min)} on board` : ''}, ${f.len >= 10 ? Math.round(f.len) : f.len} km${(D.ferryNotes || {})[f.n] ? '. ' + D.ferryNotes[f.n] : ''}`;

export function buildBook(st, on, day) {
  const want = new Set(GROUPS.filter(g => on[g.id]).flatMap(g => g.kinds));
  const items = [];
  let b = 0; while (b < st.n - 2 && st.et[b] === FERRY) b++;
  // a stage that begins on a boat: the crossing comes first, then the quay where the riding starts
  items.push({ km: 0, order: b > 0 ? 2.5 : 0, kind: 'end', t: startName(st), x: `${num(st.ele[b])} m above sea level`, ll: [st.lat[b], st.lon[b]] });
  st.ferries.forEach(f => items.push({ km: f.km, order: 2, kind: 'ferry', t: f.n, x: ferryText(f), ll: f.a, ferry: f }));
  st.tunnels.forEach(t => items.push({ km: t.km, order: 3, kind: 'tunnel', t: t.n, ll: t.ll,
    x: `Tunnel, ${tunLen(t.len)}${t.sea ? ', ' + seaText(t) : ''}${t.own ? ', with its own lane for bikes' : ''}${t.lit === true ? ', lit' : t.lit === false ? ', not lit' : ''}${t.note ? '. ' + t.note : t.ban ? '. Tagged as closed to bikes, check it' : ''}`, warn: !!t.note }));
  (st.walk || []).forEach(w => items.push({ km: w.km, order: 3, kind: 'walk', t: `Walk the bike for ${w.len} m`,
    x: w.k === 'steps' ? 'Steps' : 'Cycling is not allowed on this short stretch' }));
  st.climbs.forEach(c => items.push({ km: c[0], order: 4, kind: 'climb', t: `Climb of ${num(c[2])} m`, x: `${(c[1] - c[0]).toFixed(1)} km at ${c[3]} % on average, steepest kilometre ${c[4]} %`, toKm: c[1] }));
  // long descents: worth knowing with a loaded bike, and more so on gravel
  (st.descents || []).forEach(c => { const g = gravelBetween(st, c[0], c[1]); items.push({ km: c[0], order: 5.5, kind: 'descent', t: `Descent of ${num(c[2])} m`,
    x: `${(c[1] - c[0]).toFixed(1)} km at ${c[3]} % on average, steepest kilometre ${c[4]} %${g >= 1 ? `, ${g.toFixed(g >= 10 ? 0 : 1)} km of it on gravel` : ''}`, toKm: c[1] }); });
  if (st.hi - st.lo >= 150) items.push({ km: st.hiKm, order: 5, kind: 'top', t: `Highest point, ${num(st.hi)} m`, x: '' });
  if (want.has('sight')) st.lm.forEach(l => items.push({ km: l.km, order: 6, kind: l.k === 'd' ? 'detour' : 'sight', t: l.n, x: l.t, ll: l.ll,
    off: l.k === 'd' && l.x ? l.x : '' }));
  if (want.has('hut')) st.huts.forEach(h => items.push({ km: h.km, order: 7, kind: 'hut', t: h.n, ll: h.ll, hut: h,
    x: [h.c, h.e ? num(h.e) + ' m' : '', h.cap ? h.cap + ' beds' : '', h.lock ? 'DNT key' : ''].filter(Boolean).join(', '),
    off: h.off > 1 ? `${h.off} km off, on foot` : (h.off >= 0.3 ? `${farText(h.off * 1000)} off` : '') }));
  // shops, water and so on: neighbours of the same kind are folded into one row
  const pois = stagePois(st).filter(p => want.has(p.cat));
  const byCat = {};
  pois.forEach(p => (byCat[p.cat] || (byCat[p.cat] = [])).push(p));
  // A place at a ferry quay has the same distance along the stage whichever side of the water it is on. Which side it
  // belongs to is read from the map: nearer the quay you leave from (-1, listed before the boat) or the one you land at (1).
  const sideOf = new Map();
  for (const p of pois) for (const f of st.ferries) if (Math.abs(p.km - f.km) <= 0.4 && f.a && f.b) {
    sideOf.set(p, { s: hav(p.p[0], p.p[1], f.a[0], f.a[1]) <= hav(p.p[0], p.p[1], f.b[0], f.b[1]) ? -1 : 1, km: f.km });
  }
  const side = p => (sideOf.get(p) || { s: 0 }).s;
  for (const [cat, list] of Object.entries(byCat)) {
    list.sort((a, c) => a.km - c.km || side(a) - side(c));
    let group = [];
    const flush = () => {
      if (!group.length) return;
      const near = group.slice().sort((a, c) => a.off - c.off);
      const names = [...new Set(group.map(p => p.p[3]).filter(Boolean))];          // in riding order
      const first = near[0], q = sideOf.get(group[0]), span = group[group.length - 1].km - group[0].km;
      // hours on the day: one place says its own, several say how many of them are open
      // (a place on the far shore of a crossing is reached after the boat: the clock is read just past it)
      const at = p => clockKm(st, p.km, p.p[0], p.p[1]);
      const h = group.length === 1 ? hoursLine(first.p, first.km, day, at(first)) : groupHours(near, day, at);
      items.push({ km: q ? (q.s < 0 ? Math.min(group[0].km, q.km) : Math.max(group[0].km, q.km)) : group[0].km, order: q && q.s < 0 ? 1.5 : 8, kind: cat, ll: [first.p[0], first.p[1]], poi: first, members: near, h,
        t: group.length === 1 ? (first.p[3] || kindOf(first.p, cat)) : `${group.length} ${MANY[cat] || LABELS[cat].toLowerCase()}${span > 0.5 ? `, to km ${group[group.length - 1].km.toFixed(1)}` : ''}`,
        x: group.length === 1 ? [first.p[3] && first.p[3] !== ONE[cat] ? kindOf(first.p, cat) : '', noteText((first.p[4] || {}).note)].filter(Boolean).join(', ')
          : names.slice(0, 4).join(', ') + (names.length > 4 ? ` and ${names.length - 4} more` : ''),
        off: first.off >= 200 ? `${farText(first.off)} off` : '' });
      group = [];
    };
    // one row for neighbours: up to a kilometre apart, two kilometres in all, and never across a boat
    for (const p of list) { if (group.length && (p.km - group[group.length - 1].km > 1.0 || p.km - group[0].km > 2 || side(p) !== side(group[0]))) flush(); group.push(p); }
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
// What the day itself adds to a stage: shops that are shut on that weekday, a long way without an open one, and shops
// at the end that close before the rider is in. -> [{ text, short }], at most three. said = the hand-written notes of the stage.
export function dayNotes(st, day, said = []) {
  const out = [];
  const shops = stagePois(st).filter(p => p.cat === 'food' && p.off <= 1500).sort((a, b) => a.km - b.km);
  const full = dLongDay(day.ymd), wk = dWk(day.ymd);
  const rows = shops.map(p => ({ p, h: hoursLine(p.p, p.km, day, clockKm(st, p.km, p.p[0], p.p[1])) }));
  const known = rows.filter(r => r.h && r.h.state !== 'unknown');
  const openDay = known.filter(r => r.h.state !== 'closed');
  const name = r => `${r.p.p[3] || 'a shop'} at km ${Math.round(r.p.km)}${r.h && r.h.span ? `, ${r.h.span}` : ''}`;
  if (known.length >= 3 && openDay.length <= 4 && openDay.length * 2 < known.length) {
    const kms = [...new Set(openDay.map(r => Math.round(r.p.km)))];
    out.push({ short: `${wk}: ${openDay.length} of ${known.length} shops open`,
      text: openDay.length === 0 ? `${full}: none of the ${known.length} shops along this stage is open. Buy food the day before.`
      : `${full}: only ${openDay.length} of the ${known.length} shops along this stage ${openDay.length === 1 ? 'is' : 'are'} open (${
        openDay.length <= 2 ? openDay.map(name).join('; ') : 'at km ' + kms.join(', ')}). Buy what you need the day before.` });
  }
  // usable = open when the rider is there at the planned pace, or hours not known
  const usable = rows.filter(r => !r.h || r.h.state === 'open' || r.h.state === 'unknown');
  const mentioned = said.some(s => /shop|food/i.test(s));
  if (st.km >= 45) {
    if (!shops.length) { if (!mentioned) out.push({ short: 'no shop on the way', text: `No shop along this stage. Carry food for the whole day.` }); }
    else {
      let a = 0, best = [0, 0, 0];
      for (const k of [...usable.map(r => r.p.km), st.km]) { if (k - a > best[0]) best = [k - a, a, k]; a = k; }
      const from = best[1] <= 1.5 ? 'the start' : 'km ' + Math.round(best[1]), to = best[2] >= st.km - 1.5 ? 'the end of the stage' : 'km ' + Math.round(best[2]);
      if (best[0] >= 50 && !(mentioned && usable.length === rows.length)) out.push({ short: `${Math.round(best[0])} km without an open shop`,
        text: `No open shop for ${Math.round(best[0])} km, from ${from} to ${to}${usable.length < rows.length ? `. Shops that are shut when you pass on ${full} are not counted` : ''}.` });
    }
  }
  // the shops of the town where the stage ends: on its shore, not on the near side of a last boat
  const atEnd = rows.filter(r => r.p.km >= st.km - 2 && boatsBefore(st, r.p.km, r.p.p[0], r.p.p[1]) === st.ferries.length);
  if (atEnd.length && atEnd.every(r => r.h && r.h.state === 'late')) {
    const last = Math.max(...atEnd.map(r => closing(r.p.p, day.ymd)));
    out.push({ short: `shops in ${st.to} shut by ${clock(last)}`,
      text: `The shops in ${st.to} close at ${clock(last)} on a ${wk}, and at this pace you are in about ${clock(osloClock(day.clockAt(st.km + 1)).min)}. ${day.from ? 'Shop on the way.' : 'Leave earlier, or shop on the way.'}` });
  }
  return out.slice(0, 3);
}
const closing = (p, ymd) => { const h = hoursOn((p[4] || {}).oh, ymd); return h && h.ranges.length ? Math.max(...h.ranges.map(r => r[1])) : 0; };
const dLongDay = ymd => new Intl.DateTimeFormat('en-GB', { weekday: 'long', timeZone: 'UTC' }).format(new Date(ymd + 'T12:00:00Z'));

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
