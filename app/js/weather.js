// Forecast along a stage from MET Norway (api.met.no), with the wind turned into head- or tailwind for the direction of travel.
import { posAt } from './data.js';
import { bearing, RAD } from './geo.js';
import { clockAt } from './plan.js';

const cache = new Map();
async function forecast(lat, lon) {
  const key = lat.toFixed(2) + ',' + lon.toFixed(2);
  const hit = cache.get(key);
  if (hit && Date.now() - hit.t < 30 * 60000) return hit.d;
  const r = await fetch(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${lat.toFixed(3)}&lon=${lon.toFixed(3)}`);
  if (!r.ok) throw new Error('The forecast service answered ' + r.status + '.');
  const d = await r.json();
  cache.set(key, { t: Date.now(), d });
  return d;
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
export async function stageWeather(st, ymd) {
  const fr = st.km < 45 ? [0, 0.5, 1] : [0, 1 / 3, 2 / 3, 1];
  const rows = [];
  for (const f of fr) {
    const km = st.km * f, p = posAt(st, km), when = clockAt(st, ymd, km);
    const d = await forecast(p.lat, p.lon);
    const ts = d.properties.timeseries;
    let best = null;
    for (const e of ts) { const dt = Math.abs(new Date(e.time) - when); if (!best || dt < best.dt) best = { e, dt }; }
    if (!best || best.dt > 3.6 * 3600000) { rows.push({ km, when, missing: true }); continue; }
    const det = best.e.data.instant.details;
    const nxt = best.e.data.next_1_hours || best.e.data.next_6_hours || {};
    const a = posAt(st, Math.max(0, km - 3)), b = posAt(st, Math.min(st.km, km + 3));
    const head = bearing(a.lat, a.lon, b.lat, b.lon);
    const ws = det.wind_speed, wd = det.wind_from_direction;
    rows.push({ km, when, temp: det.air_temperature, ws, wd, along: -ws * Math.cos((wd - head) * RAD),
      text: symbolText(nxt.summary && nxt.summary.symbol_code), rain: nxt.details ? nxt.details.precipitation_amount : null,
      hours: best.e.data.next_1_hours ? 1 : 6 });
  }
  return rows;
}
