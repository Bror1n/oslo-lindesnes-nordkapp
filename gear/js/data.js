// The published data with your own changes laid over it.
import { S, save, exportState, importState } from './state.js';
export const D = { units: [], parts: [], places: [], items: [], checks: [], groups: [], sections: [], priv: {} };
export const BOTH = { fork_b: ['fork_l', 'fork_r'], rack_b: ['rack_l', 'rack_r'] };
export const OTHER = { fork_b: 'Both fork bags, half in each', rack_b: 'Both rack bags, half in each', worn: 'Worn on you', bike: 'Fixed to the bike', none: 'Nothing to carry', hidden: 'Not shown in this copy' };
let U, P, L, I;
export const unit = id => U.get(id), part = id => P.get(id), placeOf = id => L.get(id), item = id => I.get(id);
const index = a => new Map(a.map(x => [x.id, x]));

export async function loadData() {
  const get = async f => { const r = await fetch(f); if (!r.ok) throw new Error(`${f} could not be read (${r.status}).`); return r.json(); };
  Object.assign(D, await get('data/gear.json'));
  try { D.priv = (await get('data/private.json')).entries || {}; D.hasPrivate = true; } catch (e) { D.priv = {}; }       // a published copy may come without it
  U = index(D.units); P = index(D.parts); L = index(D.places); I = index(D.items);
}
export const keyOf = it => (it.unit ? 'u:' + it.unit : 'i:' + it.id);
export const info = key => D.priv[key] || {};
export const statusOf = key => S.st[key] || info(key).status || (key.startsWith('u:') ? 'buy' : 'open');
export const priceOf = key => S.kr[key] ?? info(key).kr ?? null;
export const label = (st, key) => ({ open: 'Not checked', buy: 'To buy', ordered: 'Ordered', have: 'Have it', done: key.startsWith('u:') ? 'Fitted' : (I.get(key.slice(2)) || {}).place === 'none' ? 'Done' : 'Packed' }[st]);
export const grams = it => S.g[it.id] ?? it.g;
export const litres = it => S.l[it.id] ?? it.l;
export const place = it => S.place[it.id] || info('i:' + it.id).place || it.place;
export const taken = it => S.take[it.id] ?? !it.optional;
export const estimated = it => S.g[it.id] == null && !it.src && it.g > 0;
export const holds = (it, pl) => { const p = place(it); return p === pl ? 1 : BOTH[p] && BOTH[p].includes(pl) ? 0.5 : 0; };
export const itemsIn = pl => D.items.filter(it => taken(it) && holds(it, pl) > 0);
export function load(pl) {
  let g = 0, l = 0, n = 0; for (const it of D.items) if (taken(it)) { const h = holds(it, pl); if (h) { g += grams(it) * h; l += litres(it) * h; n++; } }
  const cap = placeOf(pl) ? placeOf(pl).cap : null; return { g, l, n, cap, over: cap != null && l > cap + 0.049 };
}
export function totals() {
  const z = { front: 0, frame: 0, rear: 0 }; let l = 0, cap = 0;
  for (const p of D.places) { const t = load(p.id); z[p.zone] += t.g; if (p.cap) { l += t.l; cap += p.cap; } }
  return { ...z, all: z.front + z.frame + z.rear, l, cap };
}
export function money() {                 // what is left to pay for the bike
  let sum = 0, blank = 0; for (const u of D.units) { const k = 'u:' + u.id; if (!['buy', 'open'].includes(statusOf(k))) continue; const p = priceOf(k); p == null ? blank++ : (sum += p); }
  return { sum, blank };
}
// A backup holds your own changes plus the statuses, prices and places that a published copy does not have.
export function backup() {
  const d = JSON.parse(exportState()), s = d.state;
  for (const [k, e] of Object.entries(D.priv)) { if (e.status) s.st[k] ??= e.status; if (e.kr != null) s.kr[k] ??= e.kr; if (e.place) s.place[k.slice(2)] ??= e.place; }
  return JSON.stringify(d, null, 1);
}
export function restore(text) {           // what this copy already says is left out, so that later updates of the lists still show
  importState(text);
  for (const k of Object.keys(S.st)) if (info(k).status === S.st[k]) delete S.st[k];
  for (const k of Object.keys(S.kr)) if (info(k).kr === S.kr[k]) delete S.kr[k];
  for (const i of Object.keys(S.place)) if (info('i:' + i).place === S.place[i]) delete S.place[i];
  save();
}
// Everything with a status, once: the bike's purchases, then the checklist items that are not bike purchases.
export const entries = () => [...D.units.map(u => ({ key: 'u:' + u.id, name: u.name, sub: u.product, group: u.group, unit: u })), ...D.items.filter(it => !it.unit && !it.extra).map(it => ({ key: 'i:' + it.id, name: it.name, sub: it.text, sec: it.sec, item: it }))];
