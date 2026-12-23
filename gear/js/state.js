// What you change in the app: statuses, weights, places, ticks, notes. Kept on this device, laid over the lists.
// Every change also gets a time in S.at, so that two devices can be brought together and the newest change wins.
const KEY = 'bikegear.v1', APP = 'bike-and-gear';
export const STATUSES = ['open', 'buy', 'ordered', 'have', 'done'];
export const MODES = ['plan', 'weigh', 'pack'];
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const okKey = k => /^[\w:-]{1,60}$/.test(k) && k !== '__proto__', posNum = max => v => typeof v === 'number' && isFinite(v) && v >= 0 && v <= max;
const shape = {                                   // name -> test for a valid value
  st: v => STATUSES.includes(v), kr: posNum(1e6), g: posNum(1e5), l: posNum(200), cap: v => posNum(200)(v) && v > 0, place: v => typeof v === 'string' && okKey(v),
  take: v => typeof v === 'boolean', pk: v => v === true, chk: v => v === true, note: v => typeof v === 'string' && v.length <= 20000,
  own: v => typeof v === 'string' && v.trim().length > 0 && v.length <= 120,                  // things you added: id -> name
};
export const GROUPS = Object.keys(shape);
export function clean(d) {
  const s = { ghost: false, rest: false, filter: 'all', mode: 'plan', saved: 0, at: {} };          // saved: when a backup was last made here
  for (const k of GROUPS) { s[k] = {}; if (isObj(d) && isObj(d[k])) for (const [i, v] of Object.entries(d[k])) if (okKey(i) && shape[k](v) && (k !== 'own' || i.startsWith('my-'))) s[k][i] = v; }
  if (!isObj(d)) return s;
  for (const k of ['ghost', 'rest']) if (typeof d[k] === 'boolean') s[k] = d[k];
  if (typeof d.filter === 'string' && okKey(d.filter)) s.filter = d.filter;
  if (MODES.includes(d.mode)) s.mode = d.mode;
  if (isObj(d.pre)) { const { place, cap, take } = clean({ place: d.pre.place, cap: d.pre.cap, take: d.pre.take }); s.pre = { place, cap, take }; }          // where things were before the suggested packing moved them
  if (posNum(1e14)(d.saved)) s.saved = d.saved;
  if (isObj(d.at)) for (const [i, t] of Object.entries(d.at)) if (/^\w{1,6}\/[\w:-]{1,60}$/.test(i) && posNum(1e14)(t)) s.at[i] = t;
  // The first version had "Packed" as a status for gear. Packing now has ticks of its own.
  if (!isObj(d.pk)) for (const [i, v] of Object.entries(s.st)) if (v === 'done' && i.startsWith('i:')) { s.pk[i.slice(2)] = true; }
  return s;
}
const read = key => { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; } };      // blocked storage or a damaged value
// What cannot be read is put aside before anything is written over it.
export const damaged = (() => {
  try {
    const t = localStorage.getItem(KEY); if (!t) return false; let ok = false;
    try { ok = isObj(JSON.parse(t)); } catch (e) { /* not JSON */ }
    if (!ok) localStorage.setItem(KEY + '.damaged', t); return !ok;
  } catch (e) { return false; }
})();
export const S = clean(read(KEY));
export let saves = (() => { try { localStorage.setItem(KEY + '.test', '1'); localStorage.removeItem(KEY + '.test'); return true; } catch (e) { return false; } })();
let failed = () => {}; export const onFail = fn => { failed = fn; };                       // called each time a change could not be kept
export function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); saves = true; } catch (e) { saves = false; failed(); } return saves; }
// Returns false when the value is not allowed, and then nothing is changed.
export function set(group, id, value) {
  const gone = value === undefined || value === null || value === ''; if (!gone && !shape[group](value)) return false;
  if (gone) delete S[group][id]; else S[group][id] = value;
  const a = group + '/' + id; S.at[a] = Math.max(Date.now(), (S.at[a] || 0) + 1); save(); return true;          // always newer than what it replaces, also when the clock of the other device is ahead
}
// Does something and gives back a way to take back exactly that. What you have changed since then stays.
export function track(act) {
  const old = JSON.parse(JSON.stringify(S)), result = act(), saved = S.saved, pre = JSON.stringify(S.pre), keys = new Set(), did = [];
  for (const s of [old, S]) { for (const k of GROUPS) for (const id of Object.keys(s[k])) keys.add(k + '/' + id); for (const a of Object.keys(s.at)) keys.add(a); }
  for (const a of keys) { const i = a.indexOf('/'), k = a.slice(0, i), id = a.slice(i + 1); if (GROUPS.includes(k) && (old[k][id] !== S[k][id] || old.at[a] !== S.at[a])) did.push([k, id, a, old[k][id], old.at[a], S[k][id]]); }
  return { result, undo() {
    if (S.saved === saved) S.saved = old.saved; if (JSON.stringify(S.pre) === pre) { if (old.pre) S.pre = old.pre; else delete S.pre; }
    for (const [k, id, a, v, t, then] of did) { if (S[k][id] !== then) continue; if (v === undefined) delete S[k][id]; else S[k][id] = v; if (t === undefined) delete S.at[a]; else S.at[a] = t; }
    save();
  } };
}
// The app is open in two windows: take over what the other one has saved, but keep this window's own view of it.
export function reread() {
  const d = read(KEY); if (!d) return false; const s = clean(d); let news = false, old = false;
  for (const k of [...GROUPS, 'at']) { if (!isObj(d[k])) { old = true; continue; } if (JSON.stringify(S[k]) !== JSON.stringify(s[k])) news = true; S[k] = s[k]; }          // a window with an older version leaves out what it does not know, and that is not a deletion
  S.saved = Math.max(S.saved, s.saved); if (s.pre) S.pre = s.pre; if (old) save(); return news;
}
export const isMine = e => e.key === KEY, isLists = e => e.key === LISTS;
export function reset() { for (const k of [...GROUPS, 'at']) S[k] = {}; S.saved = 0; delete S.pre; save(); }
export const sinceBackup = () => Object.values(S.at).filter(t => t > S.saved).length;
export const changes = (s = S) => GROUPS.reduce((n, k) => n + Object.keys(s[k]).length, 0);

export const wrap = lists => JSON.stringify({ app: APP, v: 2, saved: new Date().toISOString(), lists, state: S }, null, 1);
export function unwrap(text) {
  let d = null; try { d = JSON.parse(text); } catch (e) { /* not JSON */ }
  if (!isObj(d) || d.app !== APP || !isObj(d.state)) throw new Error('This is not a backup from this app.');
  const state = clean(d.state), had = GROUPS.some(k => isObj(d.state[k]) ? Object.keys(d.state[k]).length : d.state[k] != null);
  if (had && !changes(state) && !Object.keys(state.at).length) throw new Error('This backup is damaged. Nothing was changed.');
  return { state, old: d.v !== 2, saved: Date.parse(d.saved) || 0, lists: cleanLists(d.lists) };
}
// Bring in the changes of another device. Where both have changed the same thing the newest counts, deletions too.
// tie(group, id, theirs) decides when neither has a time, which only happens with backups from the first version.
export function merge(state, tie) {
  let n = 0;
  for (const k of GROUPS) {
    const ids = new Set([...Object.keys(state[k]), ...Object.keys(state.at).filter(a => a.startsWith(k + '/')).map(a => a.slice(k.length + 1))]);
    for (const id of ids) {
      const a = k + '/' + id, mine = S.at[a] || 0, theirs = state.at[a] || 0, v = state[k][id];
      if (theirs < mine || (theirs === mine && (v === undefined || !tie(k, id, v)))) continue;
      if (S[k][id] !== v) n++;
      if (v === undefined) delete S[k][id]; else S[k][id] = v;
      if (theirs) S.at[a] = theirs;
    }
  }
  if (state.pre && !S.pre) S.pre = state.pre; save(); return n;
}

// The lists with statuses, prices and shops. The copy on the Mac reads them from its own file; a published copy gets them with a backup.
const LISTS = 'bikegear.lists.v1', text = max => v => typeof v === 'string' && v.length <= max, time = posNum(1e14);
const entry = { status: v => STATUSES.includes(v), kr: shape.kr, paid: text(200), note: text(4000), text: text(4000), wait: text(1000), place: shape.place, t: time, tk: time };
const okShop = s => isObj(s) && text(200)(s.shop) && text(60)(s.price) && /^\d{4}-\d\d-\d\d$/.test(s.read) && !Number.isNaN(Date.parse(s.read)) && (s.url == null || /^https:\/\/\S{1,600}$/.test(s.url));
// Lists out of a file or from storage: only what the app knows how to show.
export function cleanLists(d) {
  if (!isObj(d) || !isObj(d.entries)) return null; const entries = {};
  for (const [k, e] of Object.entries(d.entries)) if (/^[ius]:[\w-]{1,60}$/.test(k) && isObj(e)) {
    const x = entries[k] = {}; for (const [f, ok] of Object.entries(entry)) if (e[f] !== undefined && ok(e[f])) x[f] = e[f];
    if (Array.isArray(e.shops)) x.shops = e.shops.filter(okShop).slice(0, 40).map(({ shop, price, url, read: day }) => ({ shop, price, url: url || null, read: day }));
  }
  return { saved: Math.min(time(d.saved) ? d.saved : 0, Date.now() + 864e5), entries };
}
export const keptLists = () => cleanLists(read(LISTS));
export function keepLists(d) { try { if (d) localStorage.setItem(LISTS, JSON.stringify(d)); else localStorage.removeItem(LISTS); } catch (e) { saves = false; } }
