// Everything the app remembers on this device: route choices, dates, ridden stages, notes, settings.
import { bus } from './bus.js';
const KEY = 'olnk.v1';
const BASE_IDS = ['topo', 'gray', 'paper', 'street', 'sat'];
const defaults = {
  variants: [], gravel: false,
  base: 'topo', cycle: false, terrain: false,
  cats: { sight: true, detour: true, hut: true, home: true, tunnel: true, ferry: true, ghost: true, food: true, camp: true, water: true, bike: true,
          wc: false, shelter: false, fix: false, train: false, pharm: false, hosp: false, fuel: true, eat: true },
  start: null,            // start date, null = the suggested one
  rest: null,             // towns followed by a rest day, null = the suggested ones
  done: {},               // stage name -> date ridden
  notes: {},              // stage name -> text
  speed: { flat: 18, climb: 600, gravel: 0.8, startHour: 9, breaks: 10 },     // breaks: minutes of rest for every hour in the saddle
  leave: {},              // stage name -> minutes after midnight, for stages that do not leave at the usual hour
  followZoom: 0,          // the zoom the rider chose for the map while it follows them, 0 = the usual one
  text: 1,                // text size: 1, 1.15 or 1.3
  todo: {},               // things to arrange that have been ticked off: id -> true
  flight: '',             // the day of the flight home, when it is booked (YYYY-MM-DD)
  arctic: '',             // the day the Arctic Circle was crossed
  dim: false,             // the map dimmed, for reading in the dark
  maps: {},               // stage name -> { b (base map), d (date), n (tiles), f (tiles that failed) } for stages whose map was saved for offline use
  book: { sight: true, food: true, water: true, camp: true, shelter: false, hut: true, train: false, service: false },
};
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
export const isYmd = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(Date.parse(v + 'T12:00:00Z')) && v >= '2020-01-01' && v <= '2099-12-31';
const numIn = (v, lo, hi, d) => (typeof v === 'number' && isFinite(v) && v >= lo && v <= hi ? v : d);
const townOf = name => (/ – /.test(name) ? name.replace(/\s+\([^)]*\)$/, '').split(' – ').pop() : name);   // older versions stored stage names

// Stored and restored settings are brought back to a shape the rest of the app can rely on: unknown keys are dropped
// and anything of the wrong type falls back to its default. A broken backup or stored value cannot stop the app from starting.
function clean(saved) {
  const s = JSON.parse(JSON.stringify(defaults));
  if (!isObj(saved)) return s;
  if (Array.isArray(saved.variants)) s.variants = [...new Set(saved.variants.filter(v => typeof v === 'string' && /^[\w-]{1,40}$/.test(v)))];
  for (const k of ['gravel', 'cycle', 'terrain']) if (typeof saved[k] === 'boolean') s[k] = saved[k];
  if (BASE_IDS.includes(saved.base)) s.base = saved.base;
  for (const k of ['cats', 'book']) if (isObj(saved[k])) for (const c of Object.keys(defaults[k])) if (typeof saved[k][c] === 'boolean') s[k][c] = saved[k][c];
  // stations used to be listed with the services: a rider who had those on keeps the stations
  if (isObj(saved.book) && typeof saved.book.train !== 'boolean' && saved.book.service === true) s.book.train = true;
  if (isYmd(saved.start)) s.start = saved.start;
  // a town named twice means two days there; never more than five in one place
  if (Array.isArray(saved.rest)) { const n = {}; s.rest = saved.rest.filter(v => typeof v === 'string' && v && v.length <= 120).map(townOf).filter(v => (n[v] = (n[v] || 0) + 1) <= 5).slice(0, 80); }
  if (isObj(saved.done)) for (const [k, v] of Object.entries(saved.done)) if (isYmd(v)) s.done[k] = v;
  if (isObj(saved.notes)) for (const [k, v] of Object.entries(saved.notes)) if (typeof v === 'string' && v.trim()) s.notes[k] = v.slice(0, 20000);
  if (isObj(saved.speed)) {
    const d = defaults.speed, q = saved.speed;
    s.speed = { flat: numIn(q.flat, 5, 45, d.flat), climb: numIn(q.climb, 100, 3000, d.climb), gravel: numIn(q.gravel, 0.3, 1, d.gravel),
                startHour: Math.round(numIn(q.startHour, 0, 23, d.startHour)), breaks: Math.round(numIn(q.breaks, 0, 30, d.breaks)) };
  }
  if ([1, 1.15, 1.3].includes(saved.text)) s.text = saved.text;
  if (typeof saved.dim === 'boolean') s.dim = saved.dim;
  if (isYmd(saved.flight)) s.flight = saved.flight;
  if (isYmd(saved.arctic)) s.arctic = saved.arctic;
  if (isObj(saved.todo)) for (const [k, v] of Object.entries(saved.todo)) if (v === true && /^[a-z0-9-]{1,24}$/.test(k)) s.todo[k] = true;
  if (isObj(saved.maps)) for (const [k, v] of Object.entries(saved.maps)) if (isObj(v) && typeof v.n === 'number' && k.length <= 160) s.maps[k] = { b: String(v.b || 'topo').slice(0, 12), d: isYmd(v.d) ? v.d : '', n: v.n, f: +v.f || 0 };
  // by stage name, so that the hour stays with its stage when the dates move (a key that is a date is from before that, and is dropped)
  if (isObj(saved.leave)) for (const [k, v] of Object.entries(saved.leave)) if (k && k.length <= 160 && !isYmd(k) && typeof v === 'number' && v >= 0 && v < 1440) s.leave[k] = Math.round(v);
  s.followZoom = numIn(saved.followZoom, 11, 17, 0);
  return s;
}
function load() {
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { /* private mode, blocked storage or a damaged value */ }
  return clean(saved);
}
export const S = load();
export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { bus.emit('save-failed'); /* the app still works, it just forgets */ }
  bus.emit('saved');
}
// Another window or tab of the app saved something. Take over what belongs to the device as a whole (notes, ridden stages,
// dates, speeds, what is shown), so that a later save here does not wipe it out. The route choice stays this window's own.
if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('storage', e => {
  if (e.key !== KEY || e.newValue == null) return;
  let other = null;
  try { other = clean(JSON.parse(e.newValue)); } catch (err) { return; }
  const changed = [];
  for (const k of ['done', 'notes', 'start', 'rest', 'speed', 'leave', 'book', 'cats', 'todo', 'maps', 'flight', 'arctic', 'text', 'dim']) {
    if (JSON.stringify(S[k]) !== JSON.stringify(other[k])) changed.push(k);
    S[k] = other[k];
  }
  if (changed.length) bus.emit('synced', changed);
});
// A backup holds what was typed and chosen. Which maps are saved is left out: the maps themselves stay on the device they were saved on.
export function exportState() { return JSON.stringify({ app: 'oslo-lindesnes-nordkapp', saved: new Date().toISOString(), state: Object.assign({}, S, { maps: undefined }) }, null, 1); }
// A backup file read and checked, without touching anything yet: { state, saved (ISO date or '') }.
export function readBackup(text) {
  let d = null;
  try { d = JSON.parse(text); } catch (e) { /* not JSON */ }
  if (!isObj(d) || d.app !== 'oslo-lindesnes-nordkapp' || !isObj(d.state)) throw new Error('This is not a backup from this app.');
  return { state: clean(d.state), saved: typeof d.saved === 'string' && isYmd(d.saved.slice(0, 10)) ? d.saved.slice(0, 10) : '' };
}
// What is saved now, as a copy that can be put back (for Undo).
export const snapshot = () => JSON.parse(JSON.stringify(S));
export function putBack(snap) { const c = clean(snap); for (const k of Object.keys(defaults)) S[k] = c[k]; save(); }
// Replace everything by the backup, or only add what this device lacks: notes for stages without one here,
// ridden marks and ticked errands. Dates, route and settings then stay as they are on this device.
export function importState(c, { merge = false } = {}) {
  if (!isObj(c)) throw new Error('There is nothing in that backup.');
  c = clean(c);                      // whatever is handed in, only checked values are taken over
  // the list of saved maps is this device's own: a backup from another phone must not claim maps that are not here
  if (!merge) { for (const k of Object.keys(defaults)) if (k !== 'maps') S[k] = c[k]; save(); return; }
  for (const [k, v] of Object.entries(c.notes)) if (!S.notes[k]) S.notes[k] = v;
  for (const [k, v] of Object.entries(c.done)) if (!S.done[k]) S.done[k] = v;
  for (const k of Object.keys(c.todo || {})) S.todo[k] = true;
  save();
}
// What the URL carries, so that a link reproduces a route choice: #v=coast,havoysund&g=1&s=12
// Both choices are always written, also when they are the defaults. Otherwise the same link would open
// another route on a device that has other choices saved.
// text: a whole link pasted from somewhere else, instead of this page's own address.
export function readHash(text) {
  // (pasted text: from the last "#" that begins the choices, up to the first space, without the full stop or bracket of a sentence)
  const h = text == null ? location.hash.replace(/^#/, '') : (/#[vgsdr]=/.test(text) ? String(text).replace(/^[\s\S]*#(?=[vgsdr]=)/, '').split(/\s/)[0].replace(/[.,;:!?)>\]'"]+$/, '') : '');
  const out = {};
  for (const part of h.split('&')) {
    const [k, v] = part.split('=');
    if (k === 'v') out.variants = (v || '').split(',').filter(x => x && x !== 'main');
    if (k === 'g') out.gravel = v === '1';
    if (k === 's' && /^\d+$/.test(v || '')) out.stage = parseInt(v, 10);
    if (k === 'd' && isYmd(v)) out.start = v;
    if (k === 'r') { try { out.rest = decodeURIComponent(v || '').split('|').map(x => x.trim()).filter(x => x && x.length <= 120).slice(0, 80); } catch (e) { /* a mangled link */ } }
  }
  return out;
}
// The same link with the plan's dates added: the start date and the towns with a rest day. For sending the whole plan to the other riders.
export function planLink(startYmd, restTowns) {
  const base = location.href.replace(/#.*$/, '');
  return `${base}#v=${S.variants.length ? S.variants.join(',') : 'main'}&g=${S.gravel ? 1 : 0}&d=${startYmd}&r=${encodeURIComponent(restTowns.join('|'))}`;
}
export function writeHash(stageNumber) {
  const parts = ['v=' + (S.variants.length ? S.variants.join(',') : 'main'), 'g=' + (S.gravel ? 1 : 0)];
  if (stageNumber) parts.push('s=' + stageNumber);
  try { history.replaceState(null, '', '#' + parts.join('&')); } catch (e) { /* file: or sandboxed */ }
}
