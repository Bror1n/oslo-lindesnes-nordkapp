// Everything the app remembers on this device: route choices, dates, ridden stages, notes, settings.
import { bus } from './bus.js';
const KEY = 'olnk.v1';
const BASE_IDS = ['topo', 'gray', 'paper', 'street', 'sat'];
const defaults = {
  variants: [], gravel: false,
  base: 'topo', cycle: false, terrain: false,
  cats: { sight: true, detour: true, hut: true, home: true, tunnel: true, ferry: true, food: true, camp: true, water: true, bike: true,
          wc: false, shelter: false, fix: false, train: false, pharm: false, hosp: false },
  start: null,            // start date, null = the suggested one
  rest: null,             // towns followed by a rest day, null = the suggested ones
  done: {},               // stage name -> date ridden
  notes: {},              // stage name -> text
  speed: { flat: 18, climb: 600, gravel: 0.8, startHour: 9 },
  book: { sight: true, food: true, water: true, camp: true, hut: true, service: false },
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
  if (isYmd(saved.start)) s.start = saved.start;
  if (Array.isArray(saved.rest)) s.rest = [...new Set(saved.rest.filter(v => typeof v === 'string' && v && v.length <= 120).map(townOf))];
  if (isObj(saved.done)) for (const [k, v] of Object.entries(saved.done)) if (isYmd(v)) s.done[k] = v;
  if (isObj(saved.notes)) for (const [k, v] of Object.entries(saved.notes)) if (typeof v === 'string' && v.trim()) s.notes[k] = v.slice(0, 20000);
  if (isObj(saved.speed)) {
    const d = defaults.speed, q = saved.speed;
    s.speed = { flat: numIn(q.flat, 5, 45, d.flat), climb: numIn(q.climb, 100, 3000, d.climb), gravel: numIn(q.gravel, 0.3, 1, d.gravel),
                startHour: Math.round(numIn(q.startHour, 0, 23, d.startHour)) };
  }
  return s;
}
function load() {
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { /* private mode, blocked storage or a damaged value */ }
  return clean(saved);
}
export const S = load();
export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* the app still works, it just forgets */ }
  bus.emit('saved');
}
export function exportState() { return JSON.stringify({ app: 'oslo-lindesnes-nordkapp', saved: new Date().toISOString(), state: S }, null, 1); }
export function importState(text) {
  let d = null;
  try { d = JSON.parse(text); } catch (e) { /* not JSON */ }
  if (!isObj(d) || d.app !== 'oslo-lindesnes-nordkapp' || !isObj(d.state)) throw new Error('This is not a backup from this app.');
  const c = clean(d.state);
  for (const k of Object.keys(defaults)) S[k] = c[k];
  save();
}
// What the URL carries, so that a link reproduces a route choice: #v=coast,havoysund&g=1&s=12
// Both choices are always written, also when they are the defaults. Otherwise the same link would open
// another route on a device that has other choices saved.
export function readHash() {
  const h = location.hash.replace(/^#/, '');
  const out = {};
  for (const part of h.split('&')) {
    const [k, v] = part.split('=');
    if (k === 'v') out.variants = (v || '').split(',').filter(x => x && x !== 'main');
    if (k === 'g') out.gravel = v === '1';
    if (k === 's' && /^\d+$/.test(v || '')) out.stage = parseInt(v, 10);
  }
  return out;
}
export function writeHash(stageNumber) {
  const parts = ['v=' + (S.variants.length ? S.variants.join(',') : 'main'), 'g=' + (S.gravel ? 1 : 0)];
  if (stageNumber) parts.push('s=' + stageNumber);
  try { history.replaceState(null, '', '#' + parts.join('&')); } catch (e) { /* file: or sandboxed */ }
}
