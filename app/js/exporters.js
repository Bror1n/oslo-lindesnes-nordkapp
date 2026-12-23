// Files to take out of the app: GPX for the bike computer, calendar entries, and the plan as a table.
import { S } from './state.js';
import { A } from './app.js';
import { rideHours, daylight } from './plan.js';
import { addDays, hm, hours, download } from './fmt.js';
import { FERRY } from './data.js';

const x = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
const slug = s => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/ø/g, 'o').replace(/Ø/g, 'O').replace(/æ/g, 'ae').replace(/å/g, 'a')
  .replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase();

// One track per stage; ferries break the track into segments. Waypoints for what the stage passes.
export function gpx(items, title, withPoints = true) {
  const out = ['<?xml version="1.0" encoding="UTF-8"?>',
    '<gpx version="1.1" creator="Oslo – Lindesnes – Nordkapp app (BRouter, OpenStreetMap data)" xmlns="http://www.topografix.com/GPX/1/1">',
    `<metadata><name>${x(title)}</name></metadata>`];
  if (withPoints) for (const it of items) {
    const st = it.st;
    st.lm.forEach(l => out.push(`<wpt lat="${l.ll[0]}" lon="${l.ll[1]}"><name>${x(l.n)}</name><desc>${x((l.k === 'd' ? 'Detour. ' : '') + l.t)}</desc><sym>${l.k === 'd' ? 'Scenic Area' : 'Summit'}</sym></wpt>`));
    st.huts.forEach(h => out.push(`<wpt lat="${h.ll[0]}" lon="${h.ll[1]}"><name>${x(h.n)}</name><desc>${x(h.c)}</desc><sym>Lodging</sym></wpt>`));
    st.ferries.forEach(f => out.push(`<wpt lat="${f.a[0]}" lon="${f.a[1]}"><name>${x((f.bus ? 'Bus ' : 'Ferry ') + f.n)}</name><sym>Boat Ramp</sym></wpt>`));
    st.tunnels.forEach(t => out.push(`<wpt lat="${t.ll[0]}" lon="${t.ll[1]}"><name>${x(t.n)}</name><desc>${x('Tunnel, ' + t.len + ' m')}</desc><sym>Danger Area</sym></wpt>`));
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
  for (const c of A.cal) {
    const it = c.type === 'ride' ? c.it : c.after, st = it.st;
    const sum = c.type === 'ride' ? `Stage ${it.n}: ${st.name}` : `Rest day in ${st.to}`;
    const desc = c.type === 'ride' ? [`${Math.round(st.km)} km, ${st.asc} m up, ${st.desc} m down`, st.unp >= 1 ? `${Math.round(st.unp)} km gravel` : '',
      st.ferries.length ? 'Ferries: ' + st.ferries.map(f => f.n).join(', ') : '', `Riding time about ${hours(rideHours(st))}`].filter(Boolean).join('\n') : '';
    L.push('BEGIN:VEVENT', `UID:${c.type}-${it.n}-${icsDate(c.date)}@oslo-lindesnes-nordkapp`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${icsDate(c.date)}`,
      `DTEND;VALUE=DATE:${icsDate(addDays(c.date, 1))}`, fold('SUMMARY:' + icsText(sum)));
    if (desc) L.push(fold('DESCRIPTION:' + icsText(desc)));
    if (c.type === 'ride') L.push(fold('LOCATION:' + icsText(`${st.from} to ${st.to}`)));
    L.push('TRANSP:TRANSPARENT', 'END:VEVENT');
  }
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
