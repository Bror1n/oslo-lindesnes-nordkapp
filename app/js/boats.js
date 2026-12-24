// The boats of a stage fitted into the day: when the rider reaches each quay at the planned pace,
// which departure that gives, how long the wait is, and when the day then ends.
import { S } from './state.js';
import { rideTo, leaveMin, dayClock, boatMin, BOAT_WAIT } from './plan.js';
import { osloTime, ymdOslo, dWk, dShort } from './fmt.js';
import { departures } from './ferries.js';

const MIN = 60000;
const cache = new Map();
// Timetable look-ups are kept for ten minutes, so that leafing through stages does not ask twice.
async function lookup(f, when, slack = 0) {
  const key = `${f.ea}>${f.eb}@${Math.floor(when.getTime() / (10 * MIN))}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.t < 10 * MIN) return hit.d;
  const d = await departures(f, when, slack);
  if (!d.kept) cache.set(key, { t: Date.now(), d });          // an old copy is not held on to: the next look asks again
  return d;
}

// The boat a rider takes who is at the quay at `arrive` (ms), from departures in order of time.
// A boat that only leaves on the next day, after a wait of more than four hours, is not "the next boat": the last one of
// the day has gone. -> { d, later } | { none: true, next (the first boat of the next day, when there is one) }
export function takeBoat(list, arrive) {
  const later = list.filter(d => +d.dep >= arrive), d = later[0];
  if (!d) return { none: true, next: null };
  if (ymdOslo(new Date(+d.dep)) !== ymdOslo(new Date(arrive)) && +d.dep - arrive > 4 * 60 * MIN) return { none: true, next: d };
  return { d, later };
}
// How far in time a list of departures reaches: a kept list says so itself; a full answer of ten trips ends at its
// last trip; a shorter one covers the whole day and night that was asked for.
const reach = (list, asked) => list.upTo || ((list.full === undefined ? list.length >= 10 : list.full) ? list.last || +list[list.length - 1].dep : asked + 24 * 60 * MIN);

// What the last fitting found, by stage: the departures at each crossing, so that the clock of the day can be worked
// out again as the rider moves without asking the timetable every time.
const fits = new Map();          // stage name -> { st, t, legs }

// -> { legs: [{ f, arrive, dep, arr, wait (min), cross (min), later: [Date], missed: { dep, by (min) } | null,
//               none (no boat left that day), next (Date, the first boat of the next day),
//               unknown (a bus, or no timetable; with .empty: the timetable has no boat that day; with .hole: no connection, and the kept
//               times do not cover the hour; with .noanswer: no answer, and nothing kept for this crossing),
//               after (it follows a boat that cannot be had) }],
//      end: Date | null (null when the last boat of the day at some crossing has gone), rough (a crossing was guessed),
//      kept (ms, when the times were read, if they come from the phone), riding: Date (the end with riding time only) }
// from: { time (ms), km } to start later in the day than the planned morning, for a rider already on the way.
export async function boatDay(st, ymd, { get = lookup, from = null } = {}) {
  const pace = 1 + (S.speed.breaks || 0) / 60;                    // riding hours with the breaks on top
  const start = from ? from.time : osloTime(ymd, leaveMin(st) / 60).getTime();
  let t = start, km = from ? from.km : 0, kept = 0, rough = false, stuck = false, got = 0, failed = null;
  const legs = [];
  const opts = list => list.map(d => ({ dep: +d.dep, min: d.min }));
  for (const f of st.ferries) {
    if (f.km < km - 0.05) continue;                              // already behind the rider
    if (stuck) { legs.push({ f, after: true }); continue; }      // beyond a boat that cannot be had that day: not timed
    const arrive = t + Math.max(0, rideTo(st, f.km) - rideTo(st, km)) * pace * 3600000;
    const guess = why => { legs.push(Object.assign({ f, arrive: new Date(arrive), unknown: true }, why)); t = arrive + (f.bus ? 20 : BOAT_WAIT + boatMin(f)) * MIN; km = f.km; rough = true; };
    // a bus, or a crossing the timetable service does not have: the usual allowance, and on to the next boat
    if (f.bus || !f.ea) { guess(); continue; }
    // Asked from 45 minutes before the rider is there, to name the boat that is just missed. Without a connection the
    // times kept on the phone may begin later than that (the rider is ahead of the look-up): they are then read from
    // where they begin, and the minutes before count as not known. Where they do not cover the hour at all, this one
    // crossing is not known: the usual allowance, and on to the next boat.
    let asked = arrive - 45 * MIN, list;
    try { list = await get(f, new Date(asked), 45 * MIN); }
    // (no answer and nothing kept for this crossing: it is guessed like the others, and the day fails only when no crossing has times)
    catch (e) { failed = e; guess(e && e.hole ? { hole: true } : { noanswer: true }); continue; }
    got++;
    if (list.from > asked) asked = list.from;
    const upTo = reach(list, asked);
    const before = list.filter(d => d.dep.getTime() < arrive);
    let last = before.length ? before[before.length - 1] : null;
    const pick = takeBoat(list, arrive);
    if (pick.none && !pick.next && arrive > upTo) { guess(list.kept ? { hole: true } : undefined); continue; }         // the list ends before the rider is there: not known, rather than "no boat"
    if (pick.none) {
      // the last boat of the day may have left hours before the rider is there: look further back for it
      if (!last) { try { const early = (await get(f, new Date(arrive - 6 * 60 * MIN))).filter(d => d.dep.getTime() < arrive); if (early.length) last = early[early.length - 1]; } catch (e) { /* not known */ } }
      // no boat at all in a day and a night, before or after: the timetable for that day is not out, or the crossing does not sail then
      if (!list.length && !last) { guess({ empty: true }); continue; }
      if (list.kept) kept = kept ? Math.min(kept, list.kept) : list.kept;
      legs.push({ f, arrive: new Date(arrive), none: true, next: pick.next ? pick.next.dep : null, missed: last ? { dep: last.dep, by: Math.round((arrive - last.dep.getTime()) / MIN) } : null,
        opts: opts(list), asked, upTo });
      stuck = true;
      continue;
    }
    const d = pick.d;
    if (list.kept) kept = kept ? Math.min(kept, list.kept) : list.kept;          // not a fresh answer: read from what the phone has kept
    legs.push({ f, arrive: new Date(arrive), dep: d.dep, arr: d.arr, wait: Math.round((d.dep.getTime() - arrive) / MIN), cross: d.min,
      later: pick.later.slice(1, 4).map(x => x.dep), missed: last ? { dep: last.dep, by: Math.round((arrive - last.dep.getTime()) / MIN) } : null, op: d.op || '',
      opts: opts(list), asked, upTo });
    t = d.arr.getTime(); km = f.km;
  }
  if (failed && !got && !(failed && failed.hole)) throw failed;          // nothing at all from the timetable, and nothing kept: the caller keeps what it had
  fits.set(st.name, { st, t: Date.now(), legs });
  return { legs, kept, rough, end: stuck ? null : new Date(t + Math.max(0, rideTo(st, st.km) - rideTo(st, km)) * pace * 3600000),
    riding: new Date(start + (rideTo(st, st.km) - rideTo(st, from ? from.km : 0)) * pace * 3600000) };
}

// The clock of a day on a stage (as plan.dayClock), with the boats as they were last fitted: at each quay the first
// departure the rider can make from where they are now. A crossing that was not looked up, or whose list does not
// reach the moment the rider is there, keeps the usual allowance.
// -> the clock, with .late = { f, arrive (Date), next (ms | null) } when the last boat of the day at a crossing will have gone
export function fittedClock(st, ymd, from = null) {
  const fit = fits.get(st.name), known = [];
  let late = null;
  if (fit && fit.st === st) {               // however old: a list only counts for the hours it covers (asked to upTo)
    for (const f of st.ferries) {
      if (from && f.km < from.km - 0.05) continue;
      const leg = fit.legs.find(l => l.f === f);
      if (leg && leg.unknown) continue;                          // guessed then, guessed now
      if (!leg || !leg.opts) break;
      const arrive = dayClock(st, ymd, { from, known }).at(f.km).getTime();
      if (arrive < leg.asked || arrive > leg.upTo) break;        // outside what was looked up
      const pick = takeBoat(leg.opts, arrive);
      if (pick.none) { late = { f, arrive: new Date(arrive), next: pick.next ? pick.next.dep : null }; break; }
      known.push({ f, wait: (pick.d.dep - arrive) / MIN, cross: pick.d.min });
    }
  }
  const c = dayClock(st, ymd, { from, known });
  c.late = late;
  return c;
}
export const fittedAt = st => { const fit = fits.get(st.name); return fit && fit.st === st ? fit.t : 0; };

// The departures of a crossing from now on: { list: [ms], t (when they were read), kept (read from the phone, without a connection) },
// or null for a bus or a crossing without a timetable. Asked at most every ten minutes per crossing.
export async function nextBoats(f) {
  if (!f || f.bus || !f.ea) return null;
  const list = await lookup(f, new Date());
  return { list: list.map(d => +d.dep), t: list.kept || Date.now(), kept: !!list.kept };
}
// The same as words, read at this moment: "Boats 11:05, 12:45, 14:55". Boats that have left are dropped, a boat on
// another day carries its weekday, and times that were read a while ago say when.
export function boatsText(q, hm, now = Date.now()) {
  if (!q || !q.list) return '';
  const today = ymdOslo(new Date(now)), up = q.list.filter(t => t >= now - 30000).slice(0, 3);
  if (!up.length) return '';
  const w = t => (ymdOslo(new Date(t)) === today ? hm(new Date(t)) : `${dWk(ymdOslo(new Date(t)))} ${hm(new Date(t))}`);
  // (times read on another day say the day, not the hour)
  const age = q.kept || now - q.t > 20 * MIN ? ` (as of ${ymdOslo(new Date(q.t)) === today ? hm(new Date(q.t)) : dShort(ymdOslo(new Date(q.t)))})` : '';
  return (ymdOslo(new Date(up[0])) !== today ? `No more boats today, the next ${w(up[0])}` : `Boats ${up.map(w).join(', ')}`) + age;
}
