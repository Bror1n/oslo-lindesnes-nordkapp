// Everything the app remembers on this device: route choices, dates, ridden stages, notes, settings.
import { bus } from './bus.js';
const KEY = 'olnk.v1';
const defaults = {
  variants: [], gravel: false,
  base: 'topo', cycle: false, terrain: false,
  cats: { sight: true, detour: true, hut: true, home: true, tunnel: true, ferry: true, food: true, camp: true, water: true, bike: true,
          wc: false, shelter: false, fix: false, train: false, pharm: false, hosp: false },
  start: null,            // start date, null = the suggested one
  rest: null,             // stage names followed by a rest day, null = the suggested ones
  done: {},               // stage name -> date ridden
  notes: {},              // stage name -> text
  speed: { flat: 18, climb: 600, gravel: 0.8, startHour: 9 },
  book: { sight: true, food: true, water: true, camp: true, hut: true, service: false },
};
function load() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { /* private mode or blocked storage */ }
  const s = Object.assign({}, defaults, saved);
  s.cats = Object.assign({}, defaults.cats, saved.cats);
  s.speed = Object.assign({}, defaults.speed, saved.speed);
  s.book = Object.assign({}, defaults.book, saved.book);
  return s;
}
export const S = load();
export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* the app still works, it just forgets */ }
  bus.emit('saved');
}
export function exportState() { return JSON.stringify({ app: 'oslo-lindesnes-nordkapp', saved: new Date().toISOString(), state: S }, null, 1); }
export function importState(text) {
  const d = JSON.parse(text);
  if (!d || d.app !== 'oslo-lindesnes-nordkapp' || typeof d.state !== 'object') throw new Error('This is not a backup from this app.');
  for (const k of Object.keys(defaults)) if (k in d.state) S[k] = d.state[k];
  save();
}
// What the URL can carry, so that a link reproduces a route choice: #v=coast,havoysund&g=1&s=12
export function readHash() {
  const h = location.hash.replace(/^#/, '');
  const out = {};
  for (const part of h.split('&')) {
    const [k, v] = part.split('=');
    if (k === 'v') out.variants = (v || '').split(',').filter(Boolean);
    if (k === 'g') out.gravel = v === '1';
    if (k === 's') out.stage = parseInt(v, 10);
  }
  return out;
}
export function writeHash(stageNumber) {
  const parts = [];
  if (S.variants.length) parts.push('v=' + S.variants.join(','));
  if (S.gravel) parts.push('g=1');
  if (stageNumber) parts.push('s=' + stageNumber);
  try { history.replaceState(null, '', parts.length ? '#' + parts.join('&') : location.pathname + location.search); } catch (e) { /* file: or sandboxed */ }
}
