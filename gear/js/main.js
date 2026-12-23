// Start-up and wiring: the address after the # decides the page, the page decides what the model shows.
import { bus } from './bus.js';
import { S, STATUSES, save, set, exportState, importState, reset } from './state.js';
import { D, backup, restore, loadData, part, placeOf, item, place, taken, holds, statusOf, load, unit, BOTH } from './data.js';
import { bikeView, partView, unitView, packView, placeView, itemView, listView, listParts, moreView, fillText } from './views.js';
import { download, esc } from './fmt.js';

const $ = id => document.getElementById(id), view = $('view');
const isPhone = () => matchMedia('(max-width:860px)').matches, sheet = () => $('app').dataset.sheet, setSheet = s => { $('app').dataset.sheet = s; };
let M = null, page = ['bike'], bagsOn = false, tab = 'bike', query = '', installEvt = null, steps = 0;
const scrolls = {};

// ---------- pages ----------
const read = () => { const h = location.hash.replace(/^#/, '').split('/').filter(Boolean); return h.length ? h : ['bike']; };
const TAB = { bike: 'bike', buy: 'bike', pack: 'pack', list: 'list', more: 'more' };
function go(path) { if ('#' + path !== location.hash) { steps++; location.hash = path; } else render(); }
function route() {
  scrolls[page.join('/')] = view.scrollTop;
  const from = tab; page = read();
  tab = TAB[page[0]] || (page[0] === 'item' && ['pack', 'list'].includes(tab) ? tab : page[0] === 'item' ? 'list' : 'bike');
  if ((page[0] === 'bike' || page[0] === 'buy') && from === 'list' && steps) tab = 'list';           // a part opened from the list keeps you in the list
  if (tab !== from || page[1]) { if (tab === 'pack') bagsOn = true; else if (tab === 'bike') bagsOn = false; }
  render(); view.scrollTop = page[1] ? 0 : scrolls[page.join('/')] || 0;
  if (page[1] && isPhone() && sheet() === 'peek') setSheet('half');
}
function html() {
  const [a, b] = page;
  if (a === 'bike') return b ? partView(b) : bikeView();
  if (a === 'buy') return unitView(b);
  if (a === 'pack') return b ? placeView(b) : packView();
  if (a === 'item') return itemView(b);
  if (a === 'list') return listView(query);
  if (a === 'more') return moreView(!!installEvt);
  return bikeView();
}
function render() {
  view.innerHTML = html(); if (page[0] === 'list') results();
  document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.view === tab));
  model();
}
// After a change: draw the page again without moving it, and put the keyboard back where it was.
function refresh() {
  const top = view.scrollTop, el = document.activeElement, at = el && view.contains(el) ? Object.entries(el.dataset)[0] : null, val = el && el.dataset ? el.dataset.val : null;
  render(); view.scrollTop = top;
  if (at) { const name = at[0].replace(/[A-Z]/g, c => '-' + c.toLowerCase()), next = [...view.querySelectorAll(`[data-${name}]`)].find(x => x.dataset[at[0]] === at[1] && (val == null || x.dataset.val === val)); if (next) next.focus({ preventScroll: true }); }
}
function results() { const r = listParts(query); $('filters').innerHTML = r.filters; $('results').innerHTML = r.results; }

// ---------- the model follows the page ----------
function model() {
  let sel = null, kind = null; const [a, b] = page;
  if (a === 'bike' && b && part(b)) { sel = b; kind = 'part'; }
  if (a === 'pack' && b && placeOf(b)) { sel = b; kind = 'bag'; }
  if (a === 'item' && item(b) && taken(item(b))) { const p = place(item(b)), one = (BOTH[p] || [p])[0]; if (placeOf(one)) { sel = one; kind = 'bag'; } }
  if (sel === 'deck') { sel = null; kind = null; }                    // nothing to light up: these things are not drawn
  const ghost = S.ghost && tab !== 'pack' ? Object.fromEntries(D.parts.map(p => [p.id, statusOf('u:' + p.unit)])) : null;
  $('bags').setAttribute('aria-pressed', bagsOn); $('key').hidden = !ghost || !M;
  if (M) M.show({ sel, kind, bags: bagsOn, status: ghost, places: D.places.map(p => { const t = load(p.id); return { id: p.id, short: p.short, fill: fillText(t), over: t.over }; }) });
}
bus.on('pick', u => {
  if (!u) { if (page[1] && tab !== 'list') go(tab); return; }
  go((u.kind === 'bag' ? 'pack/' : 'bike/') + u.id);
});

// ---------- the panel ----------
let toastTimer = null;
function toast(msg, action) {
  const el = $('toast'); el.innerHTML = `<span>${esc(msg)}</span>${action ? `<button type="button">${esc(action.label)}</button>` : ''}`;
  if (action) el.querySelector('button').onclick = () => { el.hidden = true; action.run(); };
  el.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, action ? 9000 : 4200);
}
const ACTS = {
  back() { if (steps > 0) { steps -= 2; history.back(); steps++; } else go(page[0] === 'buy' ? 'bike' : page[0] === 'item' ? 'list' : page[0]); },
  ghost() { S.ghost = !S.ghost; save(); refresh(); },
  export() { download(`bike-and-gear-${new Date().toISOString().slice(0, 10)}.json`, backup(), 'application/json'); },
  import() { $('file').click(); },
  reset() { const old = exportState(); reset(); refresh(); toast('Your changes are removed.', { label: 'Undo', run() { importState(old); refresh(); } }); },
  install() { if (installEvt) { installEvt.prompt(); installEvt = null; render(); } },
};
view.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.go) go(d.go);
  else if (d.act) ACTS[d.act]();
  else if (d.set) { set('st', d.set, d.val); refresh(); }
  else if (d.take) { const it = item(d.take); set('take', it.id, !taken(it)); refresh(); }
  else if (d.orig) { set('g', d.orig, null); set('l', d.orig, null); refresh(); }
  else if (d.filter) { S.filter = d.filter; save(); results(); const n = view.querySelector(`[data-filter="${d.filter}"]`); n.focus({ preventScroll: true }); n.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
});
view.addEventListener('change', e => {
  const t = e.target, d = t.dataset;
  const number = (group, id, was) => { const v = parseFloat(t.value.replace(',', '.')); if (t.value.trim() === '') set(group, id, null); else if (isFinite(v) && v >= 0) { if (v !== was) set(group, id, v); } else toast('Type a number that is zero or more.'); refresh(); };
  if (d.st && STATUSES.includes(t.value)) {
    set('st', d.st, t.value);
    if (page[0] === 'list') { const top = view.scrollTop, k = [...view.querySelectorAll('[data-st]')].indexOf(t); results(); view.scrollTop = top; const all = view.querySelectorAll('[data-st]'), same = view.querySelector(`[data-st="${d.st}"]`) || all[Math.min(k, all.length - 1)]; if (same) same.focus({ preventScroll: true }); model(); } else refresh();
  } else if (d.place) { set('place', d.place, t.value); refresh(); }
  else if (d.g) number('g', d.g, item(d.g).g);
  else if (d.l) number('l', d.l, item(d.l).l);
  else if (d.kr) number('kr', d.kr, NaN);
  else if (d.chk) set('chk', d.chk, t.checked || null);
  else if (t.id === 'file' && t.files[0]) t.files[0].text().then(x => { restore(x); refresh(); toast('The backup is in place.'); }).catch(err => toast(err.message)).finally(() => { t.value = ''; });
});
view.addEventListener('input', e => { const t = e.target; if (t.id === 'q') { query = t.value; results(); } else if (t.dataset.note) set('note', t.dataset.note, t.value); });
$('tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (isPhone() && sheet() === 'peek') setSheet('half'); if (page.join('/') === b.dataset.view) view.scrollTop = 0; tab = b.dataset.view === tab ? tab : tab; go(b.dataset.view); });
$('tags').addEventListener('click', e => { const b = e.target.closest('[data-place]'); if (b) go('pack/' + b.dataset.place); });
$('views').addEventListener('click', e => { const b = e.target.closest('[data-cam]'); if (b && M) M.setView(b.dataset.cam); });
$('zin').onclick = () => M && M.zoom(0.8); $('zout').onclick = () => M && M.zoom(1.25);
$('bags').onclick = () => { bagsOn = !bagsOn; model(); };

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
// An iPhone zooms the whole page when a small menu is tapped. This stops that, and pinching still works there.
if (/iPhone|iPod/.test(navigator.userAgent)) document.querySelector('meta[name=viewport]').content += ',maximum-scale=1';
window.addEventListener('hashchange', route);
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (page[0] === 'more') render(); });
async function boot() {
  try { await loadData(); }
  catch (e) { view.innerHTML = `<div class="empty"><h2>The lists did not load</h2><p>${esc(e.message || 'Check your connection.')}</p><button type="button" class="btn primary" onclick="location.reload()">Try again</button></div>`; return; }
  page = read(); tab = TAB[page[0]] || (page[0] === 'item' ? 'list' : 'bike'); bagsOn = tab === 'pack' || page[0] === 'item'; render();
  try {
    const mod = await import('./scene.js'); mod.initScene($('gl'), $('tags')); M = mod; window.__model = mod;
    M.setNames(u => (u.kind === 'bag' ? placeOf(u.id) : part(u.id) || {}).name); model();
  } catch (e) { console.error(e); $('stage').insertAdjacentHTML('beforeend', '<p class="nogl">The 3D model could not start on this device. The lists still work.</p>'); $('views').hidden = $('tools').hidden = true; }
  registerSW();
}
boot();
