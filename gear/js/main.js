// Start-up and wiring: the address after the # decides the page, and the page decides what the model shows.
import { bus } from './bus.js';
import { S, STATUSES, MODES, save, set, track, reset, reread, isMine, isLists, changes, damaged, onFail } from './state.js';
import { D, BOTH, backup, restore, relist, loadData, sync, part, placeOf, item, step, place, setPlace, taken, setStatus, setPrice, keyOf, statusOf, label, capOf, load, fit, setFit, itemsIn, packed, setPacked, farOff, addOwn, dropOwn, fitted, stepDone, openIn, stillOut, setStep } from './data.js';
import { bikeView, partView, unitView, buildView, tightView, askView, stepView, openSheet, packView, fitView, leftView, placeView, itemView, listView, moreView, moveSheet, whereText, tagText } from './views.js';
import { morph } from './morph.js';
import { download, esc, ymd, low, weight } from './fmt.js';

const $ = id => document.getElementById(id), view = $('view');
const isPhone = () => matchMedia('(max-width:599px),(max-width:860px) and (max-aspect-ratio:1/1)').matches, sheet = () => $('app').dataset.sheet, setSheet = s => { $('app').dataset.sheet = s; };
let M = null, page = ['bike'], bagsOn = false, tab = 'bike', query = '', stay = new Set(), installEvt = null, turned = 0;
const scrolls = {};
for (const [e, by] of [['keydown', 'key'], ['pointerdown', 'tap']]) addEventListener(e, () => { document.documentElement.dataset.by = by; }, true);          // the title gets a frame only for someone who uses the keys

// ---------- pages ----------
// Every step forward is remembered in the browser's own history: how deep it is, and which section it was opened from.
const read = () => { const h = location.hash.replace(/^#/, '').split('/').filter(Boolean); return h.length ? h : ['bike']; };
const TAB = { bike: 'bike', buy: 'bike', build: 'build', pack: 'pack', item: 'list', list: 'list', more: 'more' }, GUEST = { bike: ['build', 'list'], buy: ['build', 'list'], item: ['pack'] };
const here = () => history.state || {};
function go(path, { swap = false, from = tab, picked = false } = {}) {
  if ('#' + path === location.hash) { view.scrollTop = 0; return; }
  if (swap && here().under === '#' + path) { history.back(); return; }          // the page underneath is the one you want
  scrolls[page.join('/')] = view.scrollTop;
  history[swap ? 'replaceState' : 'pushState']({ depth: (here().depth || 0) + (swap ? 0 : 1), from, picked, under: swap ? here().under : location.hash || '#bike' }, '', '#' + path); route();
}
function route(e) {
  if (view.contains(document.activeElement)) document.activeElement.blur();          // finish the number you were typing, also in Safari
  if ($('ask').open) $('ask').close();
  const was = page.join('/'), last = tab; if (e) scrolls[was] = view.scrollTop;
  page = read(); const from = here().from; tab = page[1] && (GUEST[page[0]] || []).includes(from) ? from : TAB[page[0]] || 'bike';
  if (tab !== last) bagsOn = tab === 'pack' ? true : tab === 'bike' || tab === 'build' ? false : bagsOn;
  if (tab !== last) query = ''; if (tab !== last || page[1] === 'left') stay = new Set();
  turned = performance.now(); view.innerHTML = html(); show(); view.scrollTop = e || !page[1] ? scrolls[page.join('/')] || 0 : 0;
  // for the keyboard and screen readers: back to the row you came from, otherwise to the top of the new page
  const row = e && view.querySelector(`[data-go="${CSS.escape(was)}"]`), h = view.querySelector('h2'), to = row || h; if (to) { if (to === h) h.tabIndex = -1; to.focus({ preventScroll: true }); }
  if (page[1] && isPhone() && sheet() === 'peek') setSheet('half');
}
function html() {
  const [a, b] = page; sync();
  if (a === 'buy') return unitView(b);
  if (a === 'build') return b === 'tight' ? tightView() : b === 'ask' ? askView() : b ? stepView(b) : buildView();
  if (a === 'pack') return b === 'fit' ? fitView() : b === 'left' ? leftView(stay) : b ? placeView(b) : packView(query, stay);
  if (a === 'item') return itemView(b);
  if (a === 'list') return listView(query, stay);
  if (a === 'more') return moreView(!!installEvt);
  return a === 'bike' && b ? partView(b) : bikeView();
}
function show() { $('tabs').querySelectorAll('button').forEach(b => (b.dataset.view === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'))); model(); }
// The same page after a change. When the button you pressed is gone, the keyboard goes on from the same row.
function refresh() {
  const at = view.contains(document.activeElement) ? document.activeElement : null, row = at && at.closest('[data-k]'), k = row && row.dataset.k;
  morph(view, html()); show();
  if (at && !at.isConnected) { const r = k && view.querySelector(`[data-k="${CSS.escape(k)}"]`), h = view.querySelector('h2'), to = (r && r.querySelector('button,select,input')) || h; if (to) { if (to === h) h.tabIndex = -1; to.focus({ preventScroll: true }); } }
}

// ---------- the model follows the page ----------
function model() {
  let sel = null, kind = null, build = null; const [a, b] = page;
  if (a === 'bike' && b && part(b)) { sel = b; kind = 'part'; }
  if (a === 'pack' && b && placeOf(b)) { sel = b; kind = 'bag'; }
  if (a === 'item' && item(b) && taken(item(b))) { const p = place(item(b)), one = (BOTH[p] || [p])[0]; if (placeOf(one)) { sel = one; kind = 'bag'; } }
  if (sel === 'deck') { sel = null; kind = null; }                    // nothing to light up: these things are not drawn
  if (a === 'build') {
    const s = b && step(b), done = fitted(); done.add('frame');
    if (s) { D.steps.slice(0, D.steps.indexOf(s)).forEach(x => x.parts.forEach(p => done.add(p))); build = { id: s.id, fitted: done, now: new Set([...s.parts, ...(s.also || [])]), bags: s.bags || [], marks: !!s.marks }; }
    else if (!b && !D.steps.every(stepDone)) build = { id: 'all', all: true, fitted: done, now: new Set() };
  }
  const worst = ids => ['buy', 'open', 'ordered', 'have'].find(s => ids.some(i => statusOf(keyOf(item(i))) === s)) || 'have';
  const ghost = S.ghost && tab === 'bike' ? Object.fromEntries([...D.parts.map(p => [p.id, statusOf('u:' + p.unit)]), ...D.places.map(p => ['bag:' + p.id, worst([...(p.id === 'bar' ? ['tent'] : []), ...(p.self || []).filter(i => !item(i).unit)])])]) : null;
  const f = a === 'pack' && b === 'fit' ? fit() : { caps: {}, moves: {} };                  // the model shows the suggestion while you read about it
  $('bags').setAttribute('aria-pressed', bagsOn); $('bags').hidden = !!build; const tubes = (build && !build.all && build.now.has('hoses')) || sel === 'hoses'; $('key').hidden = !(ghost || tubes) || !M; $('key').dataset.is = tubes ? 'tubes' : 'status';
  if (M) M.show({ sel, kind, bags: bagsOn && !build, status: ghost, build, places: D.places.map(p => { const t = load(p.id, f.moves, f.caps), l = S.mode === 'pack' ? itemsIn(p.id) : []; return { id: p.id, short: p.short, fill: tagText(p.id, t), num: S.mode === 'pack', over: S.mode !== 'pack' && (t.over || t.heavy), part: S.mode === 'pack' && l.length ? l.filter(packed).length / l.length : 1, size: p.cap ? t.cap / p.cap : 1 }; }) });
}
bus.on('pick', u => {
  if (isPhone() && sheet() === 'full') { setSheet('half'); return; }       // a tap on the strip above a full list brings the model back
  const quiet = here().picked;                                          // tapping from part to part does not pile up pages to go back through
  if (!u) { if (page[1] && quiet) ACTS.back(); return; }
  go((u.kind === 'bag' ? 'pack/' : 'bike/') + u.id, { swap: quiet, from: u.kind === 'bag' ? 'pack' : quiet ? here().from : tab, picked: true });
});

// ---------- messages and choices ----------
// The second tap of a double tap must not land on what has just come up under the finger.
view.addEventListener('click', e => { if (e.isTrusted && e.detail && performance.now() - turned < 350) { e.preventDefault(); e.stopPropagation(); } }, true);
let toastTimer = null, lost = false;          // lost: what this message is about could not be saved
function toast(msg, action) {
  const el = $('toast'); el.innerHTML = `<span>${esc(msg)}${lost ? ' But it could not be saved, and is lost when you close the page.' : ''}</span>${action ? `<button type="button">${esc(action.label)}</button>` : ''}`;
  if (action) el.querySelector('button').onclick = () => { el.hidden = true; turned = performance.now(); action.run(); };
  el.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, action ? 9000 : 4200);
}
// Do something and offer the way back.
function undoable(msg, act) { const t = track(act); refresh(); toast(msg, { label: 'Undo', run() { t.undo(); refresh(); } }); }
// A question over the page. The second tap of a double tap is not an answer.
function ask(content, answer) {
  const box = $('ask'), t0 = performance.now(); box.innerHTML = content; box.showModal(); box.scrollTop = 0;
  box.onclick = e => { if (performance.now() - t0 < 350) return; const b = e.target.closest('button'); if (!b) { if (e.target === box) { box.close(); turned = performance.now(); } return; } box.close(); turned = performance.now(); if (b.dataset.to) answer(b.dataset.to); };
}
function askMove(id) {
  ask(moveSheet(id), to => {
    const it = item(id);
    if (to === 'home') { if (taken(it)) undoable(`${it.name}: staying at home.`, () => set('take', id, it.optional ? null : false)); return; }
    if (to === place(it) && taken(it)) return;
    const t = track(() => { if (!taken(it)) set('take', id, it.optional ? true : null); setPlace(it, to); }); refresh(); toast(`${it.name}: ${low(whereText(it))}.`, { label: 'Undo', run() { t.undo(); refresh(); } });
  });
}
function finish(s) {
  const t = track(() => setStep(s, true)), names = t.result, next = D.steps[D.steps.indexOf(s) + 1]; if (next) go('build/' + next.id, { swap: true }); else refresh();
  toast(`Step ${s.no} is done.${names.length ? ` Now fitted: ${names.map(low).join(', ')}.` : ''}`, { label: 'Undo', run() { t.undo(); if (page.join('/') === 'build/' + (next || s).id) { if (next) go('build/' + s.id, { swap: true }); else refresh(); } else refresh(); } });
}
const ACTS = {
  back() { if (here().depth > 0) history.back(); else go({ buy: 'bike', item: 'list' }[page[0]] || page[0], { swap: true }); },
  ghost() { S.ghost = !S.ghost; save(); refresh(); },
  replay() { if (isPhone() && sheet() !== 'half') setSheet('half'); if (M) M.replay(); },
  done() { const s = step(page[1]); if (openIn(s).length || stillOut(s).length) ask(openSheet(s), () => finish(s)); else finish(s); },
  undone() { setStep(step(page[1]), false); refresh(); },
  fit() { undoable('The suggested plan is in use.', () => setFit(true)); },
  unfit() { undoable('It is packed as it was before.', () => setFit(false)); },
  unpack() { undoable('All ticks are cleared.', () => { for (const id of Object.keys(S.pk)) { const it = item(id), key = it && keyOf(it), had = it && !it.extra && statusOf(key) === 'have'; set('pk', id, null); if (had && statusOf(key) !== 'have') setStatus(key, 'have'); } }); },          // what has been in a bag is here, also when the ticks go
  async export() { const now = Date.now(); if (await download(`bike-and-gear-${ymd(now)}.json`, backup(), 'application/json')) { S.saved = now; save(); if (page[0] === 'more') refresh(); } },
  import() { $('file').click(); },
  reset() { if (confirm('Remove everything you have changed on this device? Statuses, weights, places, ticks and notes go back to the lists.')) undoable('Your changes are removed.', reset); },
  install() { if (installEvt) { installEvt.prompt(); installEvt = null; refresh(); } },
};

// ---------- typing and tapping in the panel ----------
const mates = u => D.units.filter(x => u.box && x.box === u.box && x !== u && statusOf('u:' + x.id) === 'ordered');
function status(key, v) {
  setStatus(key, v); refresh(); const u = key.startsWith('u:') && D.units.find(x => 'u:' + x.id === key), rest = u && v === 'have' ? mates(u) : [];
  if (rest.length) toast(`Did the rest of the ${u.box} order come too?`, { label: 'Mark it all', run() { undoable('All of it is here.', () => mates(u).forEach(x => setStatus('u:' + x.id, 'have'))); } });
}
view.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.go) go(d.go, { swap: 'swap' in d });
  else if (d.act) ACTS[d.act]();
  else if (d.list) { S.filter = d.list; save(); go('list'); }
  else if (d.new) { const id = addOwn(d.new, null); query = ''; go('item/' + id, { from: 'list' }); toast(`${d.new} is added.`); }
  else if (d.set) status(d.set, d.val);
  else if (d.move) askMove(d.move);
  else if (d.mode) { if (MODES.includes(d.mode)) S.mode = d.mode; save(); query = ''; stay = new Set(); refresh(); }
  else if ('rest' in d) { S.rest = !!d.rest; save(); stay = new Set(); refresh(); }
  else if (d.take) { const it = item(d.take), on = !taken(it); set('take', it.id, on === !it.optional ? null : on); refresh(); }
  else if (d.orig) { set('g', d.orig, null); set('l', d.orig, null); refresh(); }
  else if (d.origCap) { set('cap', d.origCap, null); refresh(); }
  else if (d.drop) { const it = item(d.drop), name = it.name, t = track(() => dropOwn(it.id)); ACTS.back(); toast(`${name} is removed.`, { label: 'Undo', run() { t.undo(); refresh(); } }); }
  else if (d.filter) { S.filter = d.filter; save(); query = ''; stay = new Set(); refresh(); $('q').value = ''; view.scrollTop = 0; view.querySelector(`[data-filter="${d.filter}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
});
view.addEventListener('submit', e => { e.preventDefault(); const f = e.target, name = f.elements.name.value.trim(); if (!name) return; const id = addOwn(name, f.dataset.add || null); f.elements.name.value = ''; stay.add('i:' + id); refresh(); toast(`${name} is added.`, { label: 'Open it', run: () => go('item/' + id) }); });
// Number fields. They are saved while you type, so nothing is lost if the app is closed, and checked when you leave the field.
const NUM = { g: { now: id => S.g[id], put: (id, v) => set('g', id, v) }, l: { now: id => S.l[id], put: (id, v) => set('l', id, v) }, kr: { now: id => S.kr[id] ?? null, put: setPrice }, cap: { now: id => S.cap[id], put: (id, v) => set('cap', id, v === placeOf(id).cap ? null : v) } };
const numKind = t => (t.dataset ? Object.keys(NUM).find(k => t.dataset[k] !== undefined) : null);
// 1,250 kr and 1.250 kr are a thousand and something, but 1,5 L is one and a half. A price from a shop, “1 250,-”, or “250 g” can be pasted in.
const parse = t => {
  const s = t.value.replace(/\s/g, '').replace(/^(\d.*?)([.,]?[-–]|kr|g|l)$/i, '$1'), whole = (t.dataset.kr !== undefined || t.dataset.g !== undefined) && /^\d{1,3}([.,]\d{3})+$/.test(s), v = whole ? s.replace(/[.,]/g, '') : s.replace(',', '.');
  return v === '' ? null : /^(\d+\.?\d*|\.\d+)$/.test(v) ? parseFloat(v) : NaN;
};
function sure(it) { if (it && farOff(it)) toast(`${weight(S.g[it.id])}? The estimate for ${low(it.name)} was ${weight(it.g)}.`, { label: 'Change it', run() { const f = () => view.querySelector(`[data-g="${CSS.escape(it.id)}"]`); if (!f()) go('item/' + it.id); if (f()) f().focus(); } }); }
let before = null, typed = false;
view.addEventListener('focusin', e => {
  const t = e.target, k = numKind(t); if (t.id === 'q' && t.value) setTimeout(() => { if (document.activeElement === t) t.select(); }, 0); if (k) { before = { t, text: t.value, was: NUM[k].now(t.dataset[k]) }; setTimeout(() => { if (document.activeElement === t) t.select(); }, 0); }
  if (isPhone() && t.matches('input:not([type=checkbox]):not([type=file]),textarea')) setSheet('full');           // room for the keyboard
});
view.addEventListener('input', e => {
  const t = e.target, k = numKind(t); if (k) { const v = parse(t); typed = true; if (!Number.isNaN(v)) NUM[k].put(t.dataset[k], v); }
  else if (t.id === 'q') { query = t.value; if (page[0] === 'pack') stay = new Set(); morph(view, html()); }          // the model does not change while you type, so it is not drawn again
  else if (t.dataset.note) { set('note', t.dataset.note, t.value); if (t.dataset.note.startsWith('c:')) morph(view, html()); }          // a measurement is held against the drawing as you type
});
view.addEventListener('focusout', () => { if (typed) { typed = false; setTimeout(refresh, 0); } });          // the same number typed again counts too, but is no change to the browser
view.addEventListener('keydown', e => {                    // Enter and Tab go on to the next weight
  if (!['Enter', 'Tab'].includes(e.key) || !numKind(e.target)) return; const all = [...view.querySelectorAll('.w input')], at = all.indexOf(e.target), next = at < 0 ? null : all[at + (e.shiftKey ? -1 : 1)];
  if (next) { e.preventDefault(); next.focus(); next.scrollIntoView({ block: 'nearest' }); } else if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); }
});
view.addEventListener('change', e => {
  const t = e.target, d = t.dataset, k = numKind(t);
  if (k) {
    const v = parse(t), ok = !Number.isNaN(v) && NUM[k].put(d[k], v) !== false;
    if (!ok) { if (before && before.t === t) { NUM[k].put(d[k], before.was); t.value = before.text; } toast(Number.isNaN(v) ? 'Type a number that is zero or more.' : 'That number is not possible here.'); }
    else if (v !== null) t.value = String(v);
    typed = false; refresh(); if (ok && k === 'g' && v !== null) sure(item(d.g));
  } else if (d.st && STATUSES.includes(t.value)) status(d.st, t.value);
  else if (d.pk) {
    const it = item(d.pk), key = keyOf(it), was = statusOf(key), did = track(() => setPacked(it, t.checked)); refresh();
    if (t.checked && ['buy', 'ordered'].includes(was) && statusOf(key) === 'have') toast(`${it.name} was marked as ${low(label(was, key))}. Now it counts as here.`, { label: 'Undo', run() { did.undo(); refresh(); } });
  }
  else if (d.chk) { set('chk', d.chk, t.checked || null); refresh(); }
  else if (t.id === 'file' && t.files[0]) t.files[0].text().then(x => { const r = restore(x); refresh(); toast(r.n || r.lists ? `Done. ${r.n ? `${r.n} ${r.n === 1 ? 'thing' : 'things'} changed here` : 'The lists are up to date'}.` : 'This device already had everything in it.', r.n || r.lists ? { label: 'Undo', run() { r.undo(); refresh(); } } : null); }).catch(err => toast(err.message)).finally(() => { t.value = ''; });
});
$('tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (isPhone() && sheet() === 'peek') setSheet('half'); go(b.dataset.view); });
$('tags').addEventListener('click', e => { const b = e.target.closest('[data-place]'); if (b) go('pack/' + b.dataset.place, { swap: !!here().picked, picked: true }); });
$('views').addEventListener('click', e => { const b = e.target.closest('[data-cam]'); if (b && M) M.setView(b.dataset.cam); });
$('zin').onclick = () => M && M.zoom(0.8); $('zout').onclick = () => M && M.zoom(1.25);
$('bags').onclick = () => { bagsOn = !bagsOn; model(); };

$('app').addEventListener('scroll', () => { $('app').scrollTop = 0; });          // an older browser may push the whole page up when a field gets the keyboard; newer ones cannot (overflow:clip)

// the sheet on a phone: drag the handle or the tabs, or tap the handle
(function initSheet() {
  const panel = $('panel'), order = ['full', 'half', 'peek']; let start = null, moved = false, base = 0, swallow = false;
  const pos = () => { const h = panel.offsetHeight; return { peek: h - 138, half: h * 0.46, full: 0 }; };
  const move = e => { const dy = e.clientY - start; if (!moved && Math.abs(dy) > 8) { moved = true; panel.classList.add('drag'); } if (moved) panel.style.transform = `translateY(${Math.max(0, Math.min(pos().peek, base + dy))}px)`; };
  const end = e => {
    ['pointermove', 'pointerup', 'pointercancel'].forEach((t, k) => window.removeEventListener(t, k ? end : move)); panel.classList.remove('drag'); panel.style.transform = '';
    const dy = e.clientY - start; start = null; if (!moved || e.type === 'pointercancel') return;
    const P = pos(), y = base + dy; let best = order.reduce((a, k) => (Math.abs(P[k] - y) < Math.abs(P[a] - y) ? k : a), 'half');
    if (best === sheet() && Math.abs(dy) > 36) best = order[Math.max(0, Math.min(2, order.indexOf(best) + (dy > 0 ? 1 : -1)))];
    setSheet(best); swallow = true; setTimeout(() => { swallow = false; }, 80);
  };
  const downOn = e => { if (!isPhone() || (e.pointerType === 'mouse' && e.button !== 0)) return; start = e.clientY; moved = false; base = pos()[sheet()]; ['pointermove', 'pointerup', 'pointercancel'].forEach((t, k) => window.addEventListener(t, k ? end : move)); };
  [$('grab'), $('tabs')].forEach(h => h.addEventListener('pointerdown', downOn));
  $('tabs').addEventListener('click', e => { if (swallow) { e.stopPropagation(); e.preventDefault(); } }, true);
  $('grab').addEventListener('click', () => { if (!swallow && isPhone()) setSheet(sheet() === 'peek' ? 'half' : sheet() === 'half' ? 'full' : 'peek'); });
})();

// ---------- start ----------
function registerSW() {
  if (!('serviceWorker' in navigator)) return;
  if (/[?&]nosw\b/.test(location.search)) { navigator.serviceWorker.getRegistration().then(r => r && r.unregister()); return; }       // for testing
  const had = !!navigator.serviceWorker.controller; navigator.serviceWorker.register('sw.js').catch(e => console.warn('service worker', e));
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) toast('The app was updated.', { label: 'Reload', run: () => location.reload() }); });
}
window.addEventListener('popstate', route);
onFail(() => { lost = false; toast('This could not be saved, because the browser is blocking storage or is full. It is lost when you close the page.'); lost = true; setTimeout(() => { lost = false; }, 0); });          // a message that follows at once says so too
// the same app in another window has saved something
window.addEventListener('storage', e => { if (!D.units.length) return; if (isLists(e)) { relist(); refresh(); } else if (isMine(e) && e.newValue && reread()) refresh(); });
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (page[0] === 'more') refresh(); });
async function boot() {
  try { await loadData(); }
  catch (e) { view.innerHTML = `<div class="empty"><h2>The lists did not load</h2><p>${esc(e.message || 'Check your connection.')}</p><button type="button" class="btn primary" onclick="location.reload()">Try again</button></div>`; return; }
  page = read(); const from = here().from; tab = page[1] && (GUEST[page[0]] || []).includes(from) ? from : TAB[page[0]] || 'bike'; bagsOn = tab === 'pack' || page[0] === 'item'; view.innerHTML = html(); show();
  try {
    const mod = await import('./scene.js'); mod.initScene($('gl'), $('tags')); M = mod; window.__model = mod;
    M.setNames(u => (u.kind === 'bag' ? placeOf(u.id) : part(u.id) || {}).name); model();
  } catch (e) { console.error(e); $('stage').insertAdjacentHTML('beforeend', '<p class="nogl">The 3D model could not start on this device. The lists still work.</p>'); $('views').hidden = $('tools').hidden = true; }
  registerSW(); if (damaged) toast('What was saved here could not be read, so the app starts empty. Open your last backup under More.');
  if (changes() && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});          // ask the browser not to clear what you have typed in
}
boot();
