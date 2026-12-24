// Next ferry departures from Entur, the national journey planner.
import { ymdOslo } from './fmt.js';
const API = 'https://api.entur.io/journey-planner/v3/graphql';
const QUERY = `query($from:Location!,$to:Location!,$dt:DateTime,$w:Int){trip(from:$from,to:$to,dateTime:$dt,searchWindow:$w,numTripPatterns:10,
modes:{accessMode:foot,egressMode:foot,transportModes:[{transportMode:water}]}){tripPatterns{legs{mode expectedStartTime expectedEndTime fromPlace{name} toPlace{name} line{publicCode name} authority{name}}}}}`;

// Departures that have been looked up stay on the phone by crossing and day, so that they can still be read where there
// is no coverage. Days that are over are dropped. With them is kept which stretches of time the answers cover ("span|"):
// the service gives ten trips at a time, so a day that was asked from 09:00 says nothing about the boats before nine.
const KEEP = 'olnk.dep', HOUR = 3600000;
function keptAll() { try { return JSON.parse(localStorage.getItem(KEEP) || '{}') || {}; } catch (e) { return {}; } }
function keep(f, list, when) {
  try {
    if (!list.length) return;          // an empty answer says nothing: the timetable for that day may simply not be out yet
    const all = keptAll(), now = Date.now(), today = ymdOslo(new Date()), id = `${f.ea}>${f.eb}`;
    // a fresh answer takes the place of what was kept for the same hours (a boat that was taken out of the timetable goes)
    const upto = list.full ? list.last : +when + 24 * HOUR;
    for (const k of Object.keys(all)) if (k.startsWith(id + '|')) all[k].l = all[k].l.filter(x => x[0] < +when || x[0] > upto);
    for (const d of list) {
      const k = `${id}|${ymdOslo(d.dep)}`, o = all[k] || (all[k] = { t: now, l: [] });
      o.t = now;
      if (!o.l.some(x => x[0] === +d.dep)) o.l.push([+d.dep, +d.arr, d.op || '', d.from || '', d.to || '', now]);          // (the sixth: when this boat was read)
    }
    // a full answer ends at its last trip; a shorter one is everything in the 24 hours that were asked for.
    // (Times that were looked up days ahead are kept: they are shown with the moment they were read.)
    const to = list.full ? list.last : +when + 24 * HOUR;
    const spans = [...(all['span|' + id] || []), [+when, to, now]].filter(s => s[1] > now - 2 * HOUR).sort((a, b) => a[0] - b[0]), merged = [];
    for (const s of spans) { const p = merged[merged.length - 1]; if (p && s[0] <= p[1] + 120000) { p[1] = Math.max(p[1], s[1]); p[2] = Math.min(p[2], s[2] || now); } else merged.push([s[0], s[1], s[2] || now]); }
    all['span|' + id] = merged;
    for (const k of Object.keys(all)) if (!k.startsWith('span|') && k.split('|')[1] < today) delete all[k];
    localStorage.setItem(KEEP, JSON.stringify(all));
  } catch (e) { /* no storage */ }
}
// The kept departures of a crossing from a moment on, up to where the kept answers reach: a list that carries .kept (when
// it was fetched), .from and .upTo (ms, the stretch of time it covers). null when nothing is kept for the crossing, and
// 'hole' when something is, but not for that hour.
// slack (ms): kept times that only begin up to that much later than the moment asked are given from where they begin
// (.from then lies after the moment asked). For the fitting of a day, which asks from a while before the rider is there.
function keptFrom(f, when, slack = 0) {
  const all = keptAll(), out = [], id = `${f.ea}>${f.eb}`, spans = all['span|' + id] || [];
  let at = +when, span = spans.find(s => s[0] <= at + 60000 && s[1] > at);
  if (!span && slack) { span = spans.find(s => s[0] > at && s[0] <= at + slack && s[1] > at + slack); if (span) { at = span[0]; when = new Date(at); } }
  if (!span) return spans.length ? 'hole' : null;
  let t = 0, old = Infinity;          // old: the oldest reading among the boats that are given
  for (let day = ymdOslo(when), k = 0; k < 4 && day <= ymdOslo(new Date(span[1])); k++, day = ymdOslo(new Date(at + k * 24 * HOUR))) {
    const o = all[`${id}|${day}`];
    if (!o) continue;
    t = t ? Math.min(t, o.t) : o.t;
    for (const [dep, arr, op, from, to, read] of o.l) if (dep >= at && dep <= span[1]) { out.push({ dep: new Date(dep), arr: new Date(arr), min: Math.round((arr - dep) / 60000), op, from, to }); old = Math.min(old, read || o.t); }
  }
  out.sort((a, b) => a.dep - b.dep);
  // (how old: the oldest reading among the boats given, not the last time the day's list was added to)
  out.kept = isFinite(old) ? old : t || span[2] || Date.now();
  out.upTo = span[1];
  out.from = at;
  return out;
}
// Departures from a moment on. Without an answer from the timetable service: the ones kept on the phone, when they
// cover that moment. An error with .hole set means: boat times are kept for this crossing, but not for that hour.
export async function departures(f, when, slack = 0) {
  try { const list = await ask(f, when); keep(f, list, when); return list; }
  catch (e) {
    const old = keptFrom(f, when, slack);
    if (old === 'hole') throw Object.assign(new Error('No boat times are kept on the phone for that hour.'), { hole: true });
    if (old) return old;
    throw e;
  }
}
async function ask(f, when) {
  const place = (id, ll) => (id ? { place: id } : { coordinates: { latitude: ll[0], longitude: ll[1] } });
  const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', 'ET-Client-Name': 'private-biketourmap' },
    body: JSON.stringify({ query: QUERY, variables: { from: place(f.ea, f.a), to: place(f.eb, f.b), dt: when.toISOString(), w: 1440 } }) });
  if (!r.ok) throw new Error('The timetable service answered ' + r.status + '.');
  const d = await r.json();
  if (d.errors) throw new Error(d.errors[0].message);
  const out = [], seen = new Set(), pats = d.data.trip.tripPatterns || [];
  // The service gives ten trips at most. A full answer reaches no further than its last trip, also when some of the
  // ten were not plain boats and are left out below: the list carries that (.full, .last).
  let lastStart = 0;
  for (const tp of pats) { const w = tp.legs.find(l => l.mode === 'water') || tp.legs[0]; if (w) lastStart = Math.max(lastStart, +new Date(w.expectedStartTime)); }
  for (const tp of pats) {
    const legs = tp.legs.filter(l => l.mode !== 'foot');
    if (legs.length !== 1 || legs[0].mode !== 'water') continue;
    const l = legs[0];
    if (seen.has(l.expectedStartTime)) continue;
    seen.add(l.expectedStartTime);
    const dep = new Date(l.expectedStartTime), arr = new Date(l.expectedEndTime);
    out.push({ dep, arr, min: Math.round((arr - dep) / 60000), from: l.fromPlace.name, to: l.toPlace.name, line: l.line && l.line.name, op: l.authority && l.authority.name });
  }
  out.sort((a, b) => a.dep - b.dep);
  out.full = pats.length >= 10; out.last = lastStart;
  return out;
}
