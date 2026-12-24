// Forecast along a stage from MET Norway (api.met.no), with the wind turned into head- or tailwind for the direction of travel.
import { posAt, FERRY } from './data.js';
import { bearing, RAD } from './geo.js';
import { osloTime, hm, dShort, ymdOslo } from './fmt.js';

const MET = 'https://api.met.no/weatherapi/';
const cache = new Map();          // url -> { t, d } or { promise }: a request that is on its way is shared, not asked twice
// One answer from MET Norway, kept for `keep` minutes.
function ask(url, keep) {
  const hit = cache.get(url);
  if (hit && hit.promise) return hit.promise;
  if (hit && Date.now() - hit.t < keep * 60000) return Promise.resolve(hit.d);
  const stop = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = stop ? setTimeout(() => stop.abort(), 12000) : 0;          // a dead connection must not leave "Loading" on screen for ever
  const promise = fetch(url, stop ? { signal: stop.signal } : undefined)
    .then(r => { if (!r.ok) throw new Error('The forecast service answered ' + r.status + '.'); return r.json(); })
    .then(d => { cache.set(url, { t: Date.now(), d }); return d; }, e => { if (hit && hit.d) cache.set(url, hit); else cache.delete(url); throw e; })
    .finally(() => clearTimeout(timer));
  cache.set(url, { promise, d: hit && hit.d, t: hit && hit.t });
  return promise;
}
// The forecast for a place. With the height of the road given, the temperature is the one up there, not in the valley
// that the forecast model has at that spot.
const forecast = (lat, lon, ele) => ask(`${MET}locationforecast/2.0/complete?lat=${lat.toFixed(2)}&lon=${lon.toFixed(2)}${ele > 0 ? '&altitude=' + Math.round(ele / 50) * 50 : ''}`, 30);
// The last forecast shown for a stage and day stays on the phone, so that it can still be read where there is no coverage.
const KEEP = 'olnk.wx';
function kept() { try { return JSON.parse(localStorage.getItem(KEEP) || '{}') || {}; } catch (e) { return {}; } }
export function keepWeather(key, rows) {
  try {
    const all = kept();
    all[key] = { t: Date.now(), rows: rows.map(r => Object.assign({}, r, { when: +r.when })) };
    const keys = Object.keys(all).sort((a, b) => all[b].t - all[a].t);
    for (const k of keys.slice(14)) delete all[k];
    localStorage.setItem(KEEP, JSON.stringify(all));
  } catch (e) { /* no storage */ }
}
export function keptWeather(key) {
  const hit = kept()[key];
  return hit && Array.isArray(hit.rows) ? { t: hit.t, rows: hit.rows.map(r => Object.assign({}, r, { when: new Date(r.when) })) } : null;
}
const WORDS = { clearsky: 'Clear sky', fair: 'Fair', partlycloudy: 'Partly cloudy', cloudy: 'Cloudy', fog: 'Fog', rain: 'Rain', lightrain: 'Light rain', heavyrain: 'Heavy rain',
  rainshowers: 'Rain showers', lightrainshowers: 'Light showers', heavyrainshowers: 'Heavy showers', sleet: 'Sleet', lightsleet: 'Light sleet', heavysleet: 'Heavy sleet',
  sleetshowers: 'Sleet showers', lightsleetshowers: 'Light sleet showers', heavysleetshowers: 'Heavy sleet showers', snow: 'Snow', lightsnow: 'Light snow', heavysnow: 'Heavy snow',
  snowshowers: 'Snow showers', lightsnowshowers: 'Light snow showers', heavysnowshowers: 'Heavy snow showers' };
export function symbolText(code) {
  if (!code) return '';
  const base = code.replace(/_(day|night|polartwilight)$/, '');
  if (WORDS[base]) return WORDS[base];
  if (base.includes('thunder')) return (WORDS[base.replace('andthunder', '')] || 'Showers') + ' and thunder';
  return base;
}
// The earliest and latest day the forecast covers, as YYYY-MM-DD in Norwegian time.
export function forecastRange() {
  const f = d => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Oslo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
  return [f(new Date()), f(new Date(Date.now() + 8.5 * 86400000))];
}
// ck: the clock of the day (plan.dayClock). A rider who is on the way gets the forecast for what lies ahead of them.
export async function stageWeather(st, ck) {
  // ck.late: the last boat at a crossing will have gone before the rider is there. The day, and the forecast, end at that quay.
  const kmEnd = ck.late ? Math.min(st.km, ck.late.f.km) : st.km;
  const k0 = ck.from ? Math.min(kmEnd, ck.from.km) : 0, left = kmEnd - k0;
  const fr = left < 12 ? [0, 1] : left < 45 ? [0, 0.5, 1] : [0, 1 / 3, 2 / 3, 1];
  // A stage that begins on a boat: its first row is the quay where the riding starts, at the time the boat is in.
  let b = 0; while (b < st.n - 2 && st.et[b] === FERRY) b++;
  const landing = b > 0 && k0 < 0.05 ? { lat: st.lat[b], lon: st.lon[b], ele: st.ele[b] } : null;
  const pts = fr.map(f => { const km = k0 + left * f; return f === 0 && landing ? { km, p: landing, when: ck.at(km + 0.06) } : { km, p: posAt(st, km), when: ck.at(km + (f === 1 && !ck.late ? 1 : 0)) }; });        // at the end: after the last boat too
  // The top of the day gets a row of its own when none of the others is near its height: that is where it is coldest and windiest.
  if (st.hiKm > k0 + 1 && st.hiKm < kmEnd && st.hi >= 400 && pts.every(q => st.hi - q.p.ele >= 150 && Math.abs(q.km - st.hiKm) > 2)) {
    pts.push({ km: st.hiKm, p: posAt(st, st.hiKm), when: ck.at(st.hiKm), top: true });
    pts.sort((a, b) => a.km - b.km);
  }
  const data = await Promise.all(pts.map(q => forecast(q.p.lat, q.p.lon, q.p.ele)));
  return pts.map(({ km, when, top, p }, n) => {
    const ts = data[n].properties.timeseries;
    let best = null;
    for (const e of ts) { const dt = Math.abs(new Date(e.time) - when); if (!best || dt < best.dt) best = { e, dt }; }
    if (!best || best.dt > 3.6 * 3600000) return { km, when, missing: true, top: !!top, ele: Math.round(p.ele) };
    const det = best.e.data.instant.details;
    const nxt = best.e.data.next_1_hours || best.e.data.next_6_hours || {};
    const a = posAt(st, Math.max(0, km - 3)), b = posAt(st, Math.min(st.km, km + 3));
    const head = bearing(a.lat, a.lon, b.lat, b.lon);
    const ws = det.wind_speed, wd = det.wind_from_direction;
    const num = v => (typeof v === 'number' ? v : null);
    return { km, when, temp: det.air_temperature, ws, wd, along: -ws * Math.cos((wd - head) * RAD),
      text: symbolText(nxt.summary && nxt.summary.symbol_code), rain: nxt.details ? nxt.details.precipitation_amount : null,
      hours: best.e.data.next_1_hours ? 1 : 6, top: !!top, ele: Math.round(p.ele),
      gust: num(det.wind_speed_of_gust), feels: num(det.apparent_air_temperature), fog: num(det.fog_area_fraction) };
  });
}
// The wind of the day in words, in riding order: one sentence when it is the same all day, its parts in turn when it changes.
export function windWords(rows) {
  const ok = rows.filter(r => !r.missing);
  if (!ok.length) return '';
  const kind = r => (Math.abs(r.along) < 1.5 ? 0 : r.along > 0 ? 1 : -1);
  const say = (k, list) => { const v = list.map(r => Math.abs(r.along)), lo = Math.round(Math.min(...v)), hi = Math.round(Math.max(...v));
    return k === 0 ? 'little wind help or hindrance' : `${k > 0 ? 'tailwind' : 'headwind'} ${lo === hi ? hi : lo + ' to ' + hi} m/s`; };
  const cap = s => s[0].toUpperCase() + s.slice(1);
  if (Math.max(...ok.map(r => Math.abs(r.along))) < 2.5) return 'Little wind help or hindrance';
  // the rows in runs of the same kind, each said from its own rows
  let runs = [];
  for (const r of ok) { const k = kind(r), last = runs[runs.length - 1]; if (last && last.k === k) last.rows.push(r); else runs.push({ k, rows: [r] }); }
  const between = (a, b) => Math.round((a.rows[a.rows.length - 1].km + b.rows[0].km) / 2);
  // a single calm reading between a tailwind and a headwind is where the wind turns, not a part of its own
  if (runs.length === 3 && runs[1].k === 0 && runs[1].rows.length === 1 && runs[0].k && runs[2].k && runs[0].k !== runs[2].k)
    return `${cap(say(runs[0].k, runs[0].rows))} to about km ${Math.round(runs[1].rows[0].km)}, then ${say(runs[2].k, runs[2].rows)}`;
  if (runs.length === 1) return cap(say(runs[0].k, runs[0].rows));
  if (runs.length === 2) return `${cap(say(runs[0].k, runs[0].rows))} to about km ${between(runs[0], runs[1])}, then ${say(runs[1].k, runs[1].rows)}`;
  if (runs.length === 3) return `${cap(say(runs[0].k, runs[0].rows))} to about km ${between(runs[0], runs[1])}, ${say(runs[1].k, runs[1].rows)} to about km ${between(runs[1], runs[2])}, then ${say(runs[2].k, runs[2].rows)}`;
  // back and forth more often than that: the strongest of each, or of the one there is
  const top = k => Math.round(Math.max(0, ...ok.filter(r => kind(r) === k).map(r => Math.abs(r.along)))), h = top(-1), t = top(1);
  return !t ? `Headwind on and off, up to ${h} m/s` : !h ? `Tailwind on and off, up to ${t} m/s` : `Changing wind: headwind up to ${h} m/s, tailwind up to ${t} m/s`;
}
// The day in one line for the day box: "12 to 17°, light rain, tailwind 3 m/s".
export function weatherLine(rows) {
  const ok = rows.filter(r => !r.missing);
  if (!ok.length) return '';
  const t = ok.map(r => Math.round(r.temp)), lo = Math.min(...t), hi = Math.max(...t);
  const wet = ok.filter(r => r.rain >= 0.1), worst = ok.slice().sort((a, b) => (b.rain || 0) - (a.rain || 0))[0];
  const sky = wet.length ? (wet.length === ok.length ? worst.text.toLowerCase() : `${worst.text.toLowerCase()} for part of the day`) : ok[0].text.toLowerCase();
  return `${lo === hi ? hi : lo + ' to ' + hi}°, ${sky}`;
}
// What in a forecast row calls for a second look: strong gusts, cold that bites in the wind, fog on the road.
export function rowWarn(r) {
  if (r.missing) return '';
  return [r.gust >= 15 ? `gusts ${Math.round(r.gust)} m/s` : '', r.feels != null && r.feels <= 0 && r.rain >= 0.1 ? 'feels like freezing, and wet' : '', r.fog >= 60 ? 'fog' : ''].filter(Boolean).join(', ');
}

// ---------- official warnings ----------
// Warnings that MET Norway has out for places along the stage on the given day (start, middle and end are asked).
// -> [{ level: 'yellow' | 'orange' | 'red', name, text, advice, to (Date) }], most serious first
const LEVEL = { yellow: 1, orange: 2, red: 3 };
export async function stageAlerts(st, ymd) {
  const pts = [0, 0.5, 1].map(f => posAt(st, st.km * f));
  const res = await Promise.all(pts.map(p => ask(`${MET}metalerts/2.0/current.json?lang=en&lat=${p.lat.toFixed(2)}&lon=${p.lon.toFixed(2)}`, 20)));
  const d0 = osloTime(ymd, 0), d1 = new Date(d0.getTime() + 24 * 3600000), seen = new Set(), out = [];
  for (const d of res) for (const f of (d && d.features) || []) {
    const q = f.properties || {}, iv = (f.when && f.when.interval) || [];
    const a = new Date(iv[0] || 0), b = new Date(iv[1] || q.eventEndingTime || 0);
    const level = String(q.riskMatrixColor || (q.awareness_level || '').split(';')[1] || '').trim().toLowerCase();
    if (!LEVEL[level] || seen.has(q.id) || !(a < d1 && b > d0)) continue;
    seen.add(q.id);
    out.push({ level, name: q.eventAwarenessName || q.event || 'Weather warning', text: q.description || '', advice: q.instruction || '', from: a, to: b });
  }
  return out.sort((x, y) => LEVEL[y.level] - LEVEL[x.level] || x.from - y.from);
}
export function alertText(w) {
  const day = d => (ymdOslo(d) === ymdOslo(new Date()) ? '' : dShort(ymdOslo(d)) + ' ');
  return `${w.level[0].toUpperCase() + w.level.slice(1)} warning: ${w.name.toLowerCase()}, ${day(w.from)}${hm(w.from)} to ${day(w.to)}${hm(w.to)}. ${w.text}${w.advice ? ' ' + w.advice : ''}`.trim();
}

// ---------- rain in the next hour and a half ----------
// From the rain radar, where it reaches (most of the country, not the far north-east): five-minute values for about two hours.
// -> a sentence, or '' when the radar does not cover the place
export async function rainSoon(lat, lon) {
  const d = await ask(`${MET}nowcast/2.0/complete?lat=${lat.toFixed(2)}&lon=${lon.toFixed(2)}`, 5);
  const P0 = d && d.properties;
  if (!P0 || !P0.meta || P0.meta.radar_coverage !== 'ok') return '';
  const now = Date.now(), ts = (P0.timeseries || []).map(e => ({ t: new Date(e.time), r: ((e.data.instant || {}).details || {}).precipitation_rate }))
    .filter(e => typeof e.r === 'number' && e.t - now > -6 * 60000 && e.t - now < 95 * 60000);
  if (ts.length < 6) return '';
  const wet = e => e.r >= 0.2;                 // less than that is not worth a jacket
  const i0 = ts.findIndex(wet);
  if (i0 < 0) return 'Dry for the next hour and a half';
  const peak = ts.reduce((a, e) => (e.r > a.r ? e : a), ts[0]);
  const hard = peak.r >= 4 ? 'heavy' : peak.r >= 1 ? '' : 'light';
  if (i0 === 0) {
    const stop = ts.findIndex((e, i) => i > 0 && !wet(e) && ts.slice(i, i + 3).every(x => !wet(x)));
    return stop < 0 ? `Rain for the next hour and a half${hard ? ', ' + hard : ''}` : `Rain until about ${hm(ts[stop].t)}`;
  }
  const mins = Math.max(5, Math.round((ts[i0].t - now) / 300000) * 5);
  return `${hard ? hard[0].toUpperCase() + hard.slice(1) + ' rain' : 'Rain'} in about ${mins} minutes, from ${hm(ts[i0].t)}${peak.r >= 1 && peak.t > ts[i0].t ? `, heaviest around ${hm(peak.t)}` : ''}`;
}
