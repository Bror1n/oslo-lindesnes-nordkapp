// The lists with your own changes laid over them.
import { S, STATUSES, save, set, track, merge, wrap, unwrap, keptLists, keepLists } from './state.js';
export const D = { fit: { caps: {}, bags: {}, moves: {}, leave: {} }, units: [], parts: [], places: [], items: [], checks: [], steps: [], groups: [], sections: [], tight: [], ports: [], priv: {}, known: false };
export const BOTH = { fork_b: ['fork_l', 'fork_r'], rack_b: ['rack_l', 'rack_r'] };
export const OTHER = { fork_b: 'Both fork bags, half in each', rack_b: 'Left and right rack bag, half in each', worn: 'Worn on you', bike: 'Fixed to the bike', none: 'Nothing to carry, just to do', hidden: 'Not shown in this copy' };
let U, P, L, I, W = new Map(), listed = [], lists = null;
export const unit = id => U.get(id), part = id => P.get(id), placeOf = id => L.get(id), item = id => I.get(id), step = id => D.steps.find(s => s.id === id);
const index = a => new Map(a.map(x => [x.id, x]));

export async function loadData() {
  const get = async f => { const r = await fetch(f); if (!r.ok) throw new Error(`${f} could not be read (${r.status}).`); return r.json(); };
  Object.assign(D, await get('data/gear.json')); listed = D.items; D.sections = [...D.sections, 'Added by you'];
  U = index(D.units); P = index(D.parts); L = index(D.places); W = new Map(); for (const it of listed) if (it.unit) W.set('u:' + it.unit, [...(W.get('u:' + it.unit) || []), it]);
  // {top} in a name is the size of that bag, and {fork_b} both sizes, so that the lists follow the size you type in
  const caps = p => { const c = (BOTH[p] || [p]).map(x => String(+capOf(L.get(x)).toFixed(1))); return (c.length < 2 ? c[0] : c[0] === c[1] ? `2 x ${c[0]}` : c.join(' and ')) + ' L'; };
  for (const it of listed) if (it.name.includes('{')) { const t = it.name; Object.defineProperty(it, 'name', { get: () => t.replace(/\{(\w+)\}/g, (_, p) => caps(p)) }); }
  try { if (D.public) throw 0; useLists({ saved: Date.now(), entries: (await get('data/private.json')).entries }); D.file = true; } catch (e) { useLists(keptLists()); }       // the public copy comes without it, and does not ask
  sync();
}
function useLists(d) { lists = d; D.priv = d ? d.entries : {}; D.known = !!d; }
export function relist() { if (!D.file) { useLists(keptLists()); sync(); } }          // another window has opened a backup with lists in it
// Things you have added yourself have a name in S.own. Weight, place and status are kept like for everything else.
export function sync() { D.items = [...listed, ...Object.entries(S.own).map(([id, name]) => ({ id, name, sec: D.sections.length - 1, g: 0, l: 0, place: 'top', own: true }))]; I = index(D.items); }
export function addOwn(name, pl) { const id = 'my-' + Date.now().toString(36); set('own', id, name.trim().slice(0, 120)); if (pl) set('place', id, pl); sync(); return id; }
export function dropOwn(id) { for (const k of ['own', 'g', 'l', 'place', 'take', 'pk']) if (id in S[k]) set(k, id, null); for (const k of ['st', 'kr', 'note']) if ('i:' + id in S[k]) set(k, 'i:' + id, null); sync(); }

// ---------- status and price: your change counts unless the lists have been changed after it ----------
export const keyOf = it => (it.unit ? 'u:' + it.unit : 'i:' + it.id);
export const info = key => D.priv[key] || {};
const mine = (group, key, t) => S[group][key] !== undefined && (S.at[group + '/' + key] || 0) >= (t || 0);
const thing = key => (key.startsWith('i:') ? I.get(key.slice(2)) : null);
// The lines on the checklist that are the same thing as something for the bike.
export const linesOf = uid => W.get('u:' + uid) || [];
const every = (key, test) => { const it = thing(key), l = it ? [it] : W.get(key) || []; return l.length > 0 && l.every(test); };
export const listStatus = key => info(key).status || 'open';
export function statusOf(key) {
  const s = mine('st', key, info(key).t) ? S.st[key] : listStatus(key), it = thing(key);
  if (it && isTask(it)) return s === 'have' || s === 'done' ? 'done' : 'open';                                          // a task is only done or not
  if (s === 'done') return it ? 'have' : s;                                                                             // gear is not "fitted"
  return every(key, x => S.pk[x.id]) || (s === 'open' && every(key, weighed)) ? 'have' : s;                             // what is weighed or in a bag must be here
}
export const choices = key => { const it = thing(key); if (it && isTask(it)) return ['open', 'done']; const open = !every(key, weighed) && (it || listStatus(key) === 'open' || statusOf(key) === 'open'); return [...(open ? ['open'] : []), 'buy', 'ordered', 'have', ...(it ? [] : ['done'])]; };
export function setStatus(key, v) {
  const it = thing(key); if (!(it && isTask(it)) && !['have', 'done'].includes(v)) for (const x of it ? [it] : W.get(key) || []) if (S.pk[x.id]) set('pk', x.id, null);          // what is still to come cannot be in a bag
  return set('st', key, v === listStatus(key) ? null : v);
}
export const here = key => ['have', 'done'].includes(statusOf(key));
export const priceOf = key => (mine('kr', key, info(key).tk) ? S.kr[key] : info(key).kr ?? null);
export const setPrice = (key, v) => set('kr', key, v != null && v === info(key).kr ? null : v);
export const label = (st, key) => { const it = thing(key), task = it && isTask(it); return { open: task ? 'To do' : 'Not sorted', buy: 'To buy', ordered: 'Ordered', have: 'Have it', done: task ? 'Done' : 'Fitted' }[st]; };

// ---------- weight, volume and place ----------
export const grams = it => S.g[it.id] ?? it.g;
export const litres = it => S.l[it.id] ?? it.l;
const isPlace = p => L.has(p) || Object.hasOwn(OTHER, p);                                                              // a place that does not exist does not count
export const listPlace = it => { const p = info('i:' + it.id).place; return isPlace(p) ? p : it.place; };
export const place = it => { const p = S.place[it.id]; return isPlace(p) ? p : listPlace(it); };
export const setPlace = (it, p) => set('place', it.id, p === listPlace(it) ? null : p);
export const taken = it => S.take[it.id] ?? !it.optional;
export const dropped = it => S.take[it.id] === false;                // you have decided to leave it at home, so it need not be bought either
export const isTask = it => !it.unit && place(it) === 'none';
export const weighed = it => S.g[it.id] != null;
export const estimated = it => !weighed(it) && !it.src;
export const farOff = it => { const e = it.g, v = S.g[it.id]; return e >= 20 && v != null && (v > e * 3 || v < e / 3); };          // often a digit too many or too few
export const packed = it => (isTask(it) ? statusOf('i:' + it.id) === 'done' : !!S.pk[it.id]);
export const setPacked = (it, on) => (isTask(it) ? setStatus('i:' + it.id, on ? 'done' : 'open') : set('pk', it.id, on || null));
export const capOf = p => S.cap[p.id] ?? p.cap;
const share = (p, pl) => (p === pl ? 1 : BOTH[p] && BOTH[p].includes(pl) ? 0.5 : 0);
export const holds = (it, pl) => share(place(it), pl);
export const itemsIn = pl => D.items.filter(it => taken(it) && holds(it, pl) > 0);
// moves (item id -> place) and caps (place -> litres) give the figures as they would be with those changes.
export function load(pl, moves = {}, caps = {}) {
  let g = 0, l = 0, n = 0;
  for (const it of D.items) { const h = it.id in moves ? share(moves[it.id], pl) : taken(it) ? holds(it, pl) : 0; if (h) { g += grams(it) * h; l += litres(it) * h; n++; } }
  const p = placeOf(pl), cap = p && p.cap != null ? caps[pl] ?? capOf(p) : null, max = p ? p.max : null; return { g, l, n, cap, max, over: cap != null && l > cap + 0.049, heavy: max != null && g > max };
}
export function totals(moves, caps) {
  const z = { front: 0, frame: 0, rear: 0 }; let l = 0, cap = 0;
  for (const p of D.places) { const t = load(p.id, moves, caps); z[p.zone] += t.g; if (t.cap) { l += t.l; cap += t.cap; } }
  return { ...z, all: z.front + z.frame + z.rear, l, cap, over: l > cap + 0.049 };
}

// The suggested packing, where everything has room. A bag you have typed in the size of yourself keeps that size.
export function fit() {
  const f = D.fit, caps = {}, moves = {}, all = []; for (const [p, c] of Object.entries(f.caps)) if (S.cap[p] == null || S.cap[p] === c) caps[p] = c;
  for (const [p, ids] of Object.entries(f.moves)) for (const id of ids) { const it = item(id); if (!it) continue; all.push([it, p]); if (taken(it)) moves[id] = p; }
  const size = p => caps[p] ?? capOf(placeOf(p)), leave = Object.entries(f.leave).filter(([, x]) => !x.over || size(x.over[0]) > x.over[1]).map(([id]) => item(id)).filter(Boolean); for (const it of leave) moves[it.id] = 'home';
  return { caps, moves, all, leave, on: leave.every(it => !taken(it)) && all.every(([it, p]) => place(it) === p) && Object.entries(f.caps).every(([p, c]) => !(p in caps) || S.cap[p] === c) };
}
// Going back gives your own packing again: S.pre holds where each thing was the last time the suggestion moved it.
export function setFit(on) {
  const f = fit(), pre = S.pre || { place: {}, cap: {}, take: {} }, first = (k, id, now, to) => { if (now !== to || !(id in pre[k])) pre[k][id] = now; };
  const move = (it, to) => { if (place(it) !== to) setPlace(it, to); }, size = (p, c) => { if (capOf(p) !== c) set('cap', p.id, c === p.cap ? null : c); }, bring = (it, x) => { if (taken(it) !== x) set('take', it.id, x === !it.optional ? null : x); };
  if (on) {
    for (const [it, p] of f.all) { first('place', it.id, place(it), p); move(it, p); }
    for (const [id, c] of Object.entries(f.caps)) { first('cap', id, capOf(placeOf(id)), c); size(placeOf(id), c); }
    for (const it of f.leave) { first('take', it.id, taken(it), false); bring(it, false); }
    S.pre = pre;
  } else {
    for (const [it] of f.all) move(it, isPlace(pre.place[it.id]) ? pre.place[it.id] : listPlace(it));
    for (const id of Object.keys(f.caps)) size(placeOf(id), pre.cap[id] ?? placeOf(id).cap);
    for (const it of Object.keys(D.fit.leave).map(item).filter(Boolean)) bring(it, pre.take[it.id] ?? true);
    delete S.pre;
  }
  save();
}

// ---------- lists and money ----------
// Everything with a status, once: the bike's purchases, then the checklist things that are not bike purchases.
export const entries = () => [...D.units.map(u => ({ key: 'u:' + u.id, name: u.name, sub: u.product, group: u.group, unit: u })), ...D.items.filter(it => !it.unit && !it.extra).map(it => ({ key: 'i:' + it.id, name: it.name, sub: it.text, sec: it.sec, item: it }))];
// What is still to buy, for the bike, for the gear or for both. blank counts what has no price yet.
export function money(which) {
  let sum = 0, blank = 0, n = 0;
  for (const e of entries()) { if ((which && (which === 'bike') !== !!e.unit) || statusOf(e.key) !== 'buy' || (e.item && dropped(e.item))) continue; const p = priceOf(e.key); n++; p == null ? blank++ : (sum += p); }
  return { sum, blank, n };
}

// ---------- the build ----------
export const stepDone = s => !!S.chk['step:' + s.id];
export const checksFor = ids => D.checks.filter(c => c.parts.some(p => ids.includes(p)));
export const checksIn = s => (s.checks || []).map(c => D.checks.find(x => x.id === c)).filter(Boolean);
export const openIn = s => checksIn(s).filter(c => !S.chk[c.id]);
// Rows of [what, how much, source, link, parts, tool, another maker's figure]. A bolt that comes up in several steps is one row. Without ids: every one.
export const torqueFor = ids => { const seen = new Set(); return D.steps.flatMap(s => s.torque || []).filter(t => (!ids || t[4].split(' ').some(p => ids.includes(p))) && !seen.has(t[1] + t[4]) && seen.add(t[1] + t[4])); };
export const fitted = () => new Set(D.steps.filter(stepDone).flatMap(s => s.parts));
export const unitsOf = s => [...new Set([...s.parts.map(p => part(p).unit), ...(s.units || [])])].map(unit);
// Parts a step is built with that are still marked as to buy or ordered.
export const stillOut = s => unitsOf(s).filter(u => u.group !== 'tools' && ['buy', 'ordered'].includes(statusOf('u:' + u.id)));
// The first step that needs it. Things no step needs come last.
export const neededIn = uid => D.steps.find(s => unitsOf(s).some(u => u.id === uid));
// Finishing the last step that something you bought is used in sets it to Fitted; opening the step again sets it back.
// What you have built with must be here, also when its last step is still to come. A step leaves what it does not use alone.
export function setStep(s, on) {
  set('chk', 'step:' + s.id, on || null); const out = [], used = unitsOf(s);
  for (const u of D.units) {
    if (u.group === 'tools') continue;
    const uses = D.steps.filter(x => x.parts.length && unitsOf(x).includes(u)), all = uses.length ? uses : D.steps, last = all.includes(s) && all.every(x => x === s || stepDone(x)), key = 'u:' + u.id;          // steps that only check do not fit anything; the frame is finished when the bike is
    if (on && last && statusOf(key) !== 'done') { setStatus(key, 'done'); out.push(u.name); } else if (on && used.includes(u) && !here(key)) setStatus(key, 'have'); else if (!on && last && statusOf(key) === 'done') setStatus(key, 'have');
  }
  return out;
}

// ---------- backup ----------
export const backup = () => wrap(lists);
// Adds the changes in a backup to yours, newest first, and takes over its lists when this copy has none of its own.
// Returns how many things changed and a way back.
export function restore(text) {
  const b = unwrap(text), oldLists = D.file ? null : keptLists();
  const fresh = b.lists && !D.file && (!lists || b.lists.saved >= lists.saved); if (fresh) { keepLists(b.lists); useLists(b.lists); }
  const further = (a, z) => STATUSES.indexOf(a) > STATUSES.indexOf(z);
  const m = track(() => merge(b.state, (k, id, v) => (k === 'st' ? (I.has(id.slice(2)) || U.has(id.slice(2))) && further(v, statusOf(id)) : k === 'kr' ? priceOf(id) == null : S[k][id] === undefined)));
  sync(); return { n: m.result, lists: !!fresh, undo() { m.undo(); if (fresh) { keepLists(oldLists); useLists(oldLists); } sync(); } };
}
