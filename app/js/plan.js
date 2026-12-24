// Dates, rest days, riding time and daylight.
import { S } from './state.js';
import { D, gravelBetween, upAt } from './data.js';
import { addDays, osloTime, dShort, dWk } from './fmt.js';
import { sun } from './geo.js';

export const startDate = () => S.start || D.startDefault;
// Rest days go by town (an extra night where a stage ends), so they stay in place when an alternative changes the stages.
export const restSet = () => new Set(S.rest || D.restDefault);
// The same as a list, where a town named twice means two days there, and how many days each town has.
export const restList = () => (S.rest || D.restDefault).slice();
export const restCount = () => { const m = new Map(); for (const t of restList()) m.set(t, (m.get(t) || 0) + 1); return m; };

// The chosen stages laid out on the calendar: [{ type: 'ride', it, date } | { type: 'rest', after: it, date }]
export function calendar(seq) {
  const out = [];
  const rest = restCount();
  let d = startDate();
  seq.forEach((it, k) => {
    out.push({ type: 'ride', it, date: d });
    it.date = d;
    d = addDays(d, 1);
    const n = k < seq.length - 1 ? rest.get(it.st.to) || 0 : 0;          // rest days that follow this stage
    it.rest = n > 0;
    for (let j = 0; j < n; j++) { out.push({ type: 'rest', after: it, date: d, of: n, nth: j + 1 }); d = addDays(d, 1); }
  });
  return out;
}
// Hours in the saddle: flat speed, a slower factor on gravel, and extra time for every metre climbed.
export function rideHours(st) {
  const sp = S.speed;
  return (st.km - st.unp) / sp.flat + st.unp / (sp.flat * sp.gravel) + st.asc / sp.climb;
}
// The same up to a distance along the stage, so that a long climb takes its time where it lies.
export function rideTo(st, km) {
  const sp = S.speed, k = Math.max(0, Math.min(st.km, km)), g = gravelBetween(st, 0, k);
  return (k - g) / sp.flat + g / (sp.flat * sp.gravel) + upAt(st, k) / sp.climb;
}
// Minutes on board: from the timetable when the data has it, else guessed from the length of the crossing.
export const boatMin = f => (f.bus ? 0 : f.min || Math.round(f.len * 2.6 + 8));
export const BOAT_WAIT = 15;            // minutes allowed at a quay when the real departure is not known
// When the riders leave on a stage, in minutes after midnight: the hour from the Plan tab, unless the stage has one of its own.
export function leaveMin(st) { const own = S.leave && S.leave[st.name]; return typeof own === 'number' ? own : S.speed.startHour * 60; }
export const hhmm = min => String(Math.floor(min / 60)).padStart(2, '0') + ':' + String(Math.round(min % 60)).padStart(2, '0');

// The clock of a day on a stage: riding time, the breaks from the Plan tab, and for every boat a wait and the crossing.
// from: { km, time (ms) } starts the clock at a place and moment (a rider on the way, or one who leaves later than planned).
// known: [{ f, wait, cross }] real waits and crossings, when the timetable has been asked.
// -> { at(km) -> Date, start, end, ride, boat, pause (hours), from }
export function dayClock(st, ymd, { from = null, known = null } = {}) {
  const pause = (S.speed.breaks || 0) / 60;
  const km0 = from ? from.km : 0, t0 = from ? from.time : osloTime(ymd, leaveMin(st) / 60).getTime(), r0 = rideTo(st, km0);
  const boats = st.ferries.filter(f => f.km >= km0 - 0.05).map(f => {
    const real = known && known.find(q => q.f === f);
    return { km: f.km, min: real ? real.wait + real.cross : (f.bus ? 20 : BOAT_WAIT + boatMin(f)) };
  });
  const at = km => {
    let m = 0;
    for (const b of boats) if (km > b.km + 0.05) m += b.min;
    return new Date(t0 + Math.max(0, rideTo(st, km) - r0) * (1 + pause) * 3600000 + m * 60000);
  };
  const ride = Math.max(0, rideTo(st, st.km) - r0);
  return { at, start: new Date(t0), end: at(st.km + 1), ride, boat: boats.reduce((a, b) => a + b.min, 0) / 60, pause: ride * pause, from };
}
// The moment the rider passes a distance on a day ridden as planned.
export function clockAt(st, ymd, km) { return dayClock(st, ymd).at(km); }
// Sunrise where the stage starts and sunset where it ends: { rise, set, hours } or { polar: 'day' | 'night' }.
export function daylight(st, ymd) {
  const a = sun(ymd, st.lat[0], st.lon[0]);
  const b = sun(ymd, st.lat[st.n - 1], st.lon[st.n - 1]);
  if (a.polar === 'day' || b.polar === 'day') return { polar: 'day' };
  if (a.polar === 'night' || b.polar === 'night') return { polar: 'night' };
  return { rise: a.rise, set: b.set, hours: (b.set - a.rise) / 3600000 };
}
// The same as words for a table cell or a line of text.
export function sunText(dl, fmt, sep = ' to ') {
  return dl.polar === 'day' ? 'Midnight sun' : dl.polar === 'night' ? 'No sun, polar night' : fmt(dl.rise) + sep + fmt(dl.set);
}

// A date outside the usual season of a road or a boat on the stage -> the sentences to show, or an empty list.
// The dates in the data are the usual ones, so the wording stays careful.
export function seasonNotes(st, ymd) {
  const md = ymd.slice(5), out = [], T = D.season || {};
  const chk = r => {
    if (!r) return;
    if (r[0] && md < r[0]) out.push(`${dShort(ymd)} may be too early. ${r[2]}`);
    else if (r[1] && md > r[1]) out.push(`${dShort(ymd)} may be too late. ${r[2]}`);
  };
  chk((T.road || {})[st.name]);
  st.ferries.forEach(f => chk((T.ferry || {})[f.n]));
  return out;
}
// The day to go by the bike shop in Alta: the day the riders get there, or, when that is a Sunday, the next day they are
// still in town (a rest day there, or the morning they ride on).
// -> { it (the stage into Alta), date, late (not the day of arrival), leave (the day they ride on), next (that stage) } or null
export function altaVisit(seq) {
  const k = seq.findIndex(it => it.st.to === 'Alta');
  if (k < 0) return null;
  const it = seq[k], next = seq[k + 1] || null, leave = next ? next.date : addDays(it.date, 1);
  let d = it.date;
  while (dWk(d) === 'Sun' && d < leave) d = addDays(d, 1);
  return { it, date: d, late: d !== it.date, leave, next };
}
