// Dates, rest days, riding time and daylight.
import { S } from './state.js';
import { D } from './data.js';
import { addDays, osloTime } from './fmt.js';
import { sun } from './geo.js';

export const startDate = () => S.start || D.startDefault;
export const restSet = () => new Set(S.rest || D.restDefault);

// The chosen stages laid out on the calendar: [{ type: 'ride', it, date } | { type: 'rest', after: it, date }]
export function calendar(seq) {
  const out = [];
  const rest = restSet();
  let d = startDate();
  seq.forEach((it, k) => {
    out.push({ type: 'ride', it, date: d });
    it.date = d;
    d = addDays(d, 1);
    if (rest.has(it.st.name) && k < seq.length - 1) { out.push({ type: 'rest', after: it, date: d }); d = addDays(d, 1); }
  });
  return out;
}
// Hours in the saddle: flat speed, a slower factor on gravel, and extra time for every metre climbed.
export function rideHours(st) {
  const sp = S.speed;
  return (st.km - st.unp) / sp.flat + st.unp / (sp.flat * sp.gravel) + st.asc / sp.climb;
}
// Share of the riding time that has passed at a given distance into the stage (climbing weighs in through the whole-stage average).
export function clockAt(st, ymd, km) {
  const h = rideHours(st) * (st.km ? km / st.km : 0);
  return new Date(osloTime(ymd, S.speed.startHour).getTime() + h * 3600000);
}
export function daylight(st, ymd) {
  const a = sun(ymd, st.lat[0], st.lon[0]);
  const b = sun(ymd, st.lat[st.n - 1], st.lon[st.n - 1]);
  if (a.polar === 'day' || b.polar === 'day') return { polar: 'day' };
  if (a.polar === 'night') return { polar: 'night' };
  return { rise: a.rise, set: b.set, hours: (b.set - a.rise) / 3600000 };
}
