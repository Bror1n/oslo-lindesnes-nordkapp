// What you change in the app: statuses, weights, places, notes. Kept on this device, laid over the published data.
const KEY = 'bikegear.v1', APP = 'bike-and-gear';
export const STATUSES = ['open', 'buy', 'ordered', 'have', 'done'];
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const okKey = k => /^[\w:-]{1,60}$/.test(k), posNum = max => v => typeof v === 'number' && isFinite(v) && v >= 0 && v <= max;
const shape = {                                   // name -> test for a valid value
  st: v => STATUSES.includes(v), kr: posNum(1e6), g: posNum(1e5), l: posNum(200), place: v => typeof v === 'string' && okKey(v),
  take: v => typeof v === 'boolean', note: v => typeof v === 'string' && v.length <= 20000, chk: v => v === true,
};
function clean(d) {
  const s = { ghost: false, filter: 'all' };
  for (const k of Object.keys(shape)) { s[k] = {}; if (isObj(d) && isObj(d[k])) for (const [i, v] of Object.entries(d[k])) if (okKey(i) && shape[k](v)) s[k][i] = v; }
  if (isObj(d)) { if (typeof d.ghost === 'boolean') s.ghost = d.ghost; if (d.filter === 'all' || STATUSES.includes(d.filter)) s.filter = d.filter; }
  return s;
}
function load() { let d = null; try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { /* blocked storage or a damaged value */ } return clean(d); }
export const S = load();
export let saves = true;
export function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); saves = true; } catch (e) { saves = false; } }
export function set(group, id, value) { if (value === undefined || value === null || value === '') delete S[group][id]; else if (shape[group](value)) S[group][id] = value; save(); }
export const exportState = () => JSON.stringify({ app: APP, saved: new Date().toISOString(), state: S }, null, 1);
export function importState(text) {
  let d = null; try { d = JSON.parse(text); } catch (e) { /* not JSON */ }
  if (!isObj(d) || d.app !== APP || !isObj(d.state)) throw new Error('This is not a backup from this app.');
  Object.assign(S, clean(d.state)); save();
}
export function reset() { Object.assign(S, clean(null)); save(); }
