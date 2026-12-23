// Next ferry departures from Entur, the national journey planner.
const API = 'https://api.entur.io/journey-planner/v3/graphql';
const QUERY = `query($from:Location!,$to:Location!,$dt:DateTime,$w:Int){trip(from:$from,to:$to,dateTime:$dt,searchWindow:$w,numTripPatterns:10,
modes:{accessMode:foot,egressMode:foot,transportModes:[{transportMode:water}]}){tripPatterns{legs{mode expectedStartTime expectedEndTime fromPlace{name} toPlace{name} line{publicCode name} authority{name}}}}}`;

export async function departures(f, when) {
  const place = (id, ll) => (id ? { place: id } : { coordinates: { latitude: ll[0], longitude: ll[1] } });
  const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', 'ET-Client-Name': 'private-biketourmap' },
    body: JSON.stringify({ query: QUERY, variables: { from: place(f.ea, f.a), to: place(f.eb, f.b), dt: when.toISOString(), w: 1440 } }) });
  if (!r.ok) throw new Error('The timetable service answered ' + r.status + '.');
  const d = await r.json();
  if (d.errors) throw new Error(d.errors[0].message);
  const out = [], seen = new Set();
  for (const tp of (d.data.trip.tripPatterns || [])) {
    const legs = tp.legs.filter(l => l.mode !== 'foot');
    if (legs.length !== 1 || legs[0].mode !== 'water') continue;
    const l = legs[0];
    if (seen.has(l.expectedStartTime)) continue;
    seen.add(l.expectedStartTime);
    const dep = new Date(l.expectedStartTime), arr = new Date(l.expectedEndTime);
    out.push({ dep, arr, min: Math.round((arr - dep) / 60000), from: l.fromPlace.name, to: l.toPlace.name, line: l.line && l.line.name, op: l.authority && l.authority.name });
  }
  return out.sort((a, b) => a.dep - b.dep);
}
