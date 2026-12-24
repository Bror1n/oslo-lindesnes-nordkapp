// Files to take out of the app: GPX for the bike computer, calendar entries, and the plan as a table.
import { S } from './state.js';
import { A } from './app.js';
import { rideHours, daylight, seasonNotes, altaVisit } from './plan.js';
import { addDays, hm, hours, download, tunLen, dShort } from './fmt.js';
import { FERRY } from './data.js';
import { buildBook } from './roadbook.js';

const x = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
const slug = s => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/ø/g, 'o').replace(/Ø/g, 'O').replace(/æ/g, 'ae').replace(/å/g, 'a')
  .replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase();

// One track per stage; ferries break the track into segments. Waypoints for what the stage passes.
export function gpx(items, title, withPoints = true) {
  const out = ['<?xml version="1.0" encoding="UTF-8"?>',
    '<gpx version="1.1" creator="Oslo – Lindesnes – Nordkapp app (BRouter, OpenStreetMap data)" xmlns="http://www.topografix.com/GPX/1/1">',
    `<metadata><name>${x(title)}</name></metadata>`];
  // Points for the bike computer: what the road book of the stage lists, with the kinds that are switched on there.
  // A row that stands for several places (five shops in a town) becomes one point. Symbol names are the ones Garmin units know.
  const SYM = { sight: 'Scenic Area', detour: 'Scenic Area', hut: 'Lodging', ferry: 'Boat Ramp', tunnel: 'Tunnel', food: 'Shopping Center', water: 'Drinking Water',
    camp: 'Campground', shelter: 'Picnic Area', bike: 'Bike Trail', fix: 'Bike Trail', wc: 'Restroom', train: 'Ground Transportation', pharm: 'Pharmacy', hosp: 'Medical Facility', top: 'Summit' };
  if (withPoints) for (const it of items) {
    const st = it.st;
    for (const b of buildBook(st, S.book, null)) {
      if (!SYM[b.kind] || (b.kind !== 'top' && !b.ll)) continue;
      const ll = b.ll || (() => { let i = 0; while (i < st.n - 1 && st.cum[i + 1] < b.km) i++; return [st.lat[i], st.lon[i]]; })();
      const name = b.kind === 'ferry' ? (b.ferry && b.ferry.bus ? 'Bus ' : 'Ferry ') + b.t : b.kind === 'tunnel' ? `${b.t} ${tunLen((st.tunnels.find(t => t.n === b.t) || {}).len || 0)}` : b.t;
      out.push(`<wpt lat="${(+ll[0]).toFixed(5)}" lon="${(+ll[1]).toFixed(5)}"><name>${x(name)}</name><desc>${x([`km ${b.km.toFixed(1)}`, b.x, b.off].filter(Boolean).join('. '))}</desc><sym>${SYM[b.kind]}</sym></wpt>`);
    }
  }
  for (const it of items) {
    const st = it.st;
    const segs = [[]];
    for (let i = 0; i < st.n; i++) {
      const prevF = i > 0 && st.et[i - 1] === FERRY, nextF = i < st.n - 1 && st.et[i] === FERRY;
      if (prevF && nextF) continue;                                   // in the middle of a crossing
      if (!prevF && nextF && i === 0) continue;                       // the stage starts on a boat: skip the far quay
      if (prevF && !nextF && segs[segs.length - 1].length) segs.push([]);
      segs[segs.length - 1].push(i);
    }
    out.push(`<trk><name>${String(it.n).padStart(2, '0')} ${x(st.name)}</name>`);
    for (const sg of segs) {
      if (sg.length < 2) continue;
      out.push('<trkseg>');
      for (const i of sg) out.push(`<trkpt lat="${st.lat[i].toFixed(5)}" lon="${st.lon[i].toFixed(5)}"><ele>${Math.round(st.ele[i])}</ele></trkpt>`);
      out.push('</trkseg>');
    }
    out.push('</trk>');
  }
  out.push('</gpx>');
  return out.join('\n');
}
export function downloadStageGpx(it) { download(`${String(it.n).padStart(2, '0')}-${slug(it.st.name)}.gpx`, gpx([it], it.st.name), 'application/gpx+xml'); }
export function downloadRouteGpx() {
  const tag = [S.gravel ? 'gravel' : '', ...S.variants].filter(Boolean).join('-');
  download(`oslo-lindesnes-nordkapp${tag ? '-' + tag : ''}.gpx`, gpx(A.seq, 'Oslo – Lindesnes – Nordkapp', false), 'application/gpx+xml');
}

const icsDate = ymd => ymd.replace(/-/g, '');
const icsText = s => String(s).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
// calendar lines may be 75 bytes long at most, and letters like ø and – take two or three, so fold early
function fold(line) { const out = []; let s = line; while (s.length > 58) { out.push(s.slice(0, 58)); s = ' ' + s.slice(58); } out.push(s); return out.join('\r\n'); }
export function ics() {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//oslo-lindesnes-nordkapp//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Oslo – Lindesnes – Nordkapp'];
  const seq = Math.floor(Date.now() / 60000) % 100000000;
  const extra = (uid, ymd, sum, desc) => { L.push('BEGIN:VEVENT', `UID:${uid}@oslo-lindesnes-nordkapp`, `DTSTAMP:${stamp}`, `LAST-MODIFIED:${stamp}`, `SEQUENCE:${seq}`, `DTSTART;VALUE=DATE:${icsDate(ymd)}`,
    `DTEND;VALUE=DATE:${icsDate(addDays(ymd, 1))}`, fold('SUMMARY:' + icsText(sum))); if (desc) L.push(fold('DESCRIPTION:' + icsText(desc))); L.push('TRANSP:TRANSPARENT', 'END:VEVENT'); };
  for (const c of A.cal) {
    const it = c.type === 'ride' ? c.it : c.after, st = it.st;
    const sum = c.type === 'ride' ? `Stage ${it.n}: ${st.name}` : `Rest day in ${st.to}`;
    const desc = c.type === 'ride' ? [`${Math.round(st.km)} km, ${st.asc} m up, ${st.desc} m down`, st.unp >= 1 ? `${Math.round(st.unp)} km gravel` : '',
      st.ferries.length ? 'Ferries: ' + st.ferries.map(f => f.n).join(', ') : '', `Riding time about ${hours(rideHours(st))}`,
      ...seasonNotes(st, c.date), S.notes[st.name] ? 'My note: ' + S.notes[st.name] : ''].filter(Boolean).join('\n') : (S.notes['rest:' + st.to] || '');
    // The name of an entry does not hold its date: a calendar that is given the file again after the dates have
    // moved can then move the entry, instead of adding a second set. SEQUENCE grows with every export.
    const uid = c.type === 'ride' ? `stage-${it.n}` : `rest-${slug(st.to)}-${c.nth || 1}`;
    L.push('BEGIN:VEVENT', `UID:${uid}@oslo-lindesnes-nordkapp`, `DTSTAMP:${stamp}`, `LAST-MODIFIED:${stamp}`, `SEQUENCE:${seq}`, `DTSTART;VALUE=DATE:${icsDate(c.date)}`,
      `DTEND;VALUE=DATE:${icsDate(addDays(c.date, 1))}`, fold('SUMMARY:' + icsText(sum)));
    if (desc) L.push(fold('DESCRIPTION:' + icsText(desc)));
    if (c.type === 'ride') L.push(fold('LOCATION:' + icsText(`${st.from} to ${st.to}`)));
    L.push('TRANSP:TRANSPARENT', 'END:VEVENT');
  }
  // the way home, and the two phone calls that have a day
  const lastDay = A.cal[A.cal.length - 1].date, alta = A.seq.find(it => it.st.to === 'Alta');
  if (/Nordkapp/.test(A.seq[A.seq.length - 1].st.to)) {
    extra('home-bus', addDays(lastDay, 1), 'Bus Honningsvåg – Alta', 'Snelandia, with a change in Olderfjord. Take the first departure of the day. Pick up the bike boxes and pack.');
    extra('home-flight', S.flight || addDays(lastDay, 2), S.flight ? 'Fly home from Alta' : 'Fly home from Alta (earliest day)', 'The bike travels as sports equipment.');
    extra('call-bus', addDays(lastDay, -3), 'Call Snelandia about the bikes on the bus to Alta', 'With more than one bike, ask for room on the bus from Honningsvåg.');
  }
  // three weeks ahead, and not on a Sunday, when the shops do not answer
  const callDay = alta ? addDays(alta.date, -21) : '', visit = altaVisit(A.seq);
  if (alta) extra('call-boxes', new Date(callDay + 'T12:00:00Z').getUTCDay() === 0 ? addDays(callDay, 1) : callDay, 'Call the bike shops in Alta about boxes', 'Utover AS, XXL Alta or Sport 1 Alta: one bike box per bike, with your name on it. Confirm in person ' + (visit && visit.late ? 'on ' + dShort(visit.date) + ': you reach Alta on a Sunday, when the shops are closed.' : 'on stage ' + alta.n + '.'));
  L.push('END:VCALENDAR');
  return L.join('\r\n');
}
export function csv() {
  const q = v => `"${String(v).replace(/"/g, '""')}"`;
  const rows = [['Date', 'Stage', 'From', 'To', 'km', 'Climb m', 'Descent m', 'Gravel km', 'Ferries', 'Riding time', 'Sunrise', 'Sunset']];
  for (const c of A.cal) {
    if (c.type === 'rest') { rows.push([c.date, '', 'Rest day', c.after.st.to, '', '', '', '', '', '', '', '']); continue; }
    const st = c.it.st, dl = daylight(st, c.date);
    rows.push([c.date, c.it.n, st.from, st.to, st.km, st.asc, st.desc, st.unp, st.ferries.map(f => f.n).join(' + '), hours(rideHours(st)),
      dl.polar === 'day' ? 'midnight sun' : dl.polar === 'night' ? 'polar night' : hm(dl.rise), dl.polar ? '' : hm(dl.set)]);
  }
  return rows.map(r => r.map(q).join(',')).join('\r\n');
}
