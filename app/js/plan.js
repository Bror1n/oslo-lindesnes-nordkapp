// Dates, rest days, riding time and daylight.
import { S } from './state.js';
import { D } from './data.js';
import { addDays, osloTime } from './fmt.js';
import { sun } from './geo.js';

export const startDate = () => S.start || D.startDefault;
// Rest days go by town (an extra night where a stage ends), so they stay in place when an alternative changes the stages.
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
    if (rest.has(it.st.to) && k < seq.length - 1) { out.push({ type: 'rest', after: it, date: d }); d = addDays(d, 1); }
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
