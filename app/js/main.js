// Start-up and wiring: connects the map, the panel and the saved choices.
import { bus } from './bus.js';
import { A } from './app.js';
import { S, save, readHash, writeHash } from './state.js';
import { D, loadRoute, loadPois, sequence, overlaps, nearest, posAt } from './data.js';
import { calendar } from './plan.js';
import * as M from './map.js';
import { render, initViews, refreshTools } from './views.js';
import { setProfileCursor, openFerryRow } from './stageview.js';
import { Mz, toggleMeasure, measureClick } from './measure.js';
import { onPosition } from './locate.js';
import { stageTiles, saveTiles, clearSaved, usage, offlineBase } from './offline.js';
import { LABELS, iconUrl } from './icons.js';
import { todayYmd, num, esc } from './fmt.js';

const $ = id => document.getElementById(id);
const isPhone = () => matchMedia('(max-width:860px)').matches;
const sheet = () => $('app').dataset.sheet;
let mapReady = false;

// ---------- route choices ----------
function ghosts() {
  return D.variants.filter(v => !S.variants.includes(v.id)).map(v => ({ id: v.id, title: v.title, stages: v.stages.map(s => (S.gravel && s.g ? s.g : s)) }));
}
function recompute() {
  const keep = A.sel != null && A.seq[A.sel] ? { name: A.seq[A.sel].st.name, main: A.seq[A.sel].main } : null;
  A.seq = sequence(S.variants, S.gravel);
  A.cal = calendar(A.seq);
  if (keep) { let k = A.seq.findIndex(it => it.st.name === keep.name); if (k < 0) k = A.seq.findIndex(it => it.main === keep.main); A.sel = k < 0 ? null : k; }
  if (A.gps) A.gps = null;
  if (mapReady) { M.setRoute(A.seq, ghosts()); M.setSelected(A.sel); M.setMeasure(null); }
  Mz.a = Mz.b = Mz.result = null;
  writeHash(A.sel != null ? A.seq[A.sel].n : null);
}
function select(i, { fly = false, open = false } = {}) {
  A.sel = i == null || i < 0 || i >= A.seq.length ? null : i;
  if (open) { A.view = 'stage'; if (isPhone() && sheet() === 'peek') setSheet('half'); }
  if (mapReady) { M.setSelected(A.sel); M.setCursor(null); M.closePopup(); if (fly && A.sel != null) M.fitStage(A.seq[A.sel].st); }
  writeHash(A.sel != null ? A.seq[A.sel].n : null);
  render();
}
function setView(v) { A.view = v; if (isPhone() && sheet() === 'peek') setSheet('half'); render(); $('view').scrollTop = 0; }
function setSheet(s) { $('app').dataset.sheet = s; }

// ---------- small UI pieces ----------
let toastTimer = null;
function toast(msg, action) {
  const el = $('toast');
  el.innerHTML = `<span>${esc(msg)}</span>${action ? `<button type="button">${esc(action.label)}</button>` : ''}`;
  if (action) el.querySelector('button').onclick = action.run;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, action ? 12000 : 4200);
}
function gpsBar() {
  let bar = $('gpsbar');
  const g = A.gps;
  if (!g || g.i == null || !A.follow) { if (bar) bar.remove(); return; }
  if (!bar) { bar = document.createElement('div'); bar.id = 'gpsbar'; bar.className = 'gpsbar'; $('tabs').after(bar); }
  const it = A.seq[g.i];
  bar.innerHTML = `<span>Stage ${it.n}: ${(it.st.km - g.km).toFixed(1)} km to ${esc(it.st.to)}</span><button type="button">Open</button>`;
  bar.querySelector('button').onclick = () => select(g.i, { open: true });
}
function initTabs() {
  $('tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setView(b.dataset.view); });
}
function initSheet() {
  const panel = $('panel');
  let start = null, moved = false, base = 0, from = null, swallow = false;
  const pos = () => { const h = panel.offsetHeight; return { peek: h - 138, half: h * 0.46, full: 0 }; };
  const move = e => {
    const dy = e.clientY - start;
    if (Math.abs(dy) > 8) moved = true;
    if (moved) panel.style.transform = `translateY(${Math.max(0, Math.min(pos().peek, base + dy))}px)`;
  };
  const up = e => {
    window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
    panel.classList.remove('drag'); panel.style.transform = '';
    const dy = e.clientY - start; start = null;
    if (!moved) { if (from === $('grab')) setSheet(sheet() === 'peek' ? 'half' : sheet() === 'half' ? 'full' : 'peek'); return; }
    const P = pos(), y = base + dy, order = ['full', 'half', 'peek'];
    let best = order.reduce((a, k) => (Math.abs(P[k] - y) < Math.abs(P[a] - y) ? k : a), 'half');
    if (best === sheet() && Math.abs(dy) > 36) best = order[Math.max(0, Math.min(2, order.indexOf(best) + (dy > 0 ? 1 : -1)))];
    setSheet(best);
    swallow = true; setTimeout(() => { swallow = false; }, 80);
  };
  const down = e => {
    if (!isPhone() || (e.pointerType === 'mouse' && e.button !== 0)) return;
    start = e.clientY; moved = false; base = pos()[sheet()]; from = e.currentTarget;
    panel.classList.add('drag');
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  };
  [$('grab'), $('tabs')].forEach(h => h.addEventListener('pointerdown', down));
  $('tabs').addEventListener('click', e => { if (swallow) { e.stopPropagation(); e.preventDefault(); } }, true);
  $('grab').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSheet(sheet() === 'peek' ? 'half' : sheet() === 'half' ? 'full' : 'peek'); } });
}
function initLayers() {
  const box = $('layers'), btn = $('btn-layers') || document.createElement('button');
  const check = c => `<label><input type="checkbox" data-cat="${c}"${S.cats[c] ? ' checked' : ''}><img src="${iconUrl(c)}" alt="">${LABELS[c]}</label>`;
  const draw = () => {
    box.innerHTML = `<div class="lyr">
      <h3>Map</h3><div class="opts">${M.BASES.map(b => `<button type="button" data-base="${b.id}" aria-pressed="${S.base === b.id}">${b.name}</button>`).join('')}</div>
      <label><input type="checkbox" data-opt="cycle"${S.cycle ? ' checked' : ''}>Signed cycle routes</label>
      <label><input type="checkbox" data-opt="terrain"${S.terrain ? ' checked' : ''}>3D terrain</label>
      <h3>On the route</h3>${['sight', 'detour', 'hut', 'ferry', 'tunnel', 'home'].map(check).join('')}
      <h3>Places nearby</h3>${['food', 'camp', 'water', 'bike', 'wc', 'shelter', 'fix', 'train', 'pharm', 'hosp'].map(check).join('')}
      <p class="small muted" style="margin:6px 14px 0">Places appear when you zoom in. They come from OpenStreetMap and are not checked.</p></div>`;
  };
  const close = () => { box.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
  bus.on('ui-layers', () => { if (box.hidden) { draw(); box.hidden = false; btn.setAttribute('aria-expanded', 'true'); } else close(); });
  box.addEventListener('click', async e => {
    const b = e.target.closest('[data-base]');
    if (b && mapReady) { if (await M.setBase(b.dataset.base)) draw(); }
  });
  box.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.cat) { S.cats[t.dataset.cat] = t.checked; save(); if (mapReady) M.refreshCats(); }
    if (t.dataset.opt === 'cycle' && mapReady) M.setCycle(t.checked);
    if (t.dataset.opt === 'terrain' && mapReady) M.setTerrain(t.checked);
  });
  document.addEventListener('pointerdown', e => { if (!box.hidden && !box.contains(e.target) && !btn.contains(e.target)) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
}

// ---------- events ----------
bus.on('select', d => select(d.i, d));
bus.on('view', setView);
bus.on('render', render);
bus.on('toast', toast);
bus.on('sheet', setSheet);
bus.on('config', () => { recompute(); render(); });
bus.on('dates', () => { A.cal = calendar(A.seq); render(); });
bus.on('gravel', on => { S.gravel = on; save(); recompute(); render(); });
bus.on('variant', ({ id, on }) => {
  const v = D.variants.find(x => x.id === id);
  if (!v) return;
  if (on) {
    const clash = S.variants.filter(o => overlaps(D.variants.find(x => x.id === o), v));
    S.variants = S.variants.filter(o => !clash.includes(o)).concat(id);
    if (clash.length) toast(`${clash.map(o => D.variants.find(x => x.id === o).title).join(' and ')} was switched off, because it covers the same stages.`);
  } else S.variants = S.variants.filter(o => o !== id);
  save(); recompute(); render();
});
bus.on('mapclick-route', ({ i, lat, lon }) => {
  if (Mz.on) { measureClick(lat, lon); return; }
  const it = A.seq[i]; if (!it) return;
  const r = nearest(it.st, lat, lon), p = posAt(it.st, r.km);
  if (A.sel !== i) select(i, { open: A.view === 'stage' });
  M.setCursor(r.lat, r.lon);
  setProfileCursor(r.km, true);
  if (A.view !== 'stage' || isPhone()) M.showPopupAt(r.lat, r.lon, `<h4>Stage ${it.n}, ${esc(it.st.from)} – ${esc(it.st.to)}</h4>
    <span class="x">km ${r.km.toFixed(1)} of ${Math.round(it.st.km)}, ${num(p.ele)} m above sea level${p.gravel ? ', gravel' : ''}</span><button class="go" data-go="${i}">Open this stage</button>`);
});
bus.on('mapclick', ({ lat, lon }) => { if (Mz.on) measureClick(lat, lon); });
bus.on('measure-toggle', () => { toggleMeasure(); if (Mz.on && isPhone()) setSheet('peek'); });
bus.on('measure', refreshTools);
bus.on('locate', () => { if (mapReady) { M.startLocate(); if (isPhone()) setSheet('peek'); } });
bus.on('gps', onPosition);
bus.on('gps-follow', on => { A.follow = on; gpsBar(); });
bus.on('gps-update', () => { refreshTools(); gpsBar(); if (A.gps && A.gps.i != null && A.gps.i === A.sel) setProfileCursor(A.gps.km); });
bus.on('gps-error', e => toast(e && e.code === 1 ? 'Location access was refused. Allow it in the browser settings to see where you are.' : 'Your position could not be found.'));
bus.on('ferry', ({ i, f }) => { select(i, { open: true }); openFerryRow(f.n); });
bus.on('goto', ({ i, lat, lon }) => { if (A.sel !== i) select(i, {}); if (mapReady) M.flyTo(lat, lon, 13); if (isPhone()) setSheet('peek'); });
bus.on('show-home', () => { S.cats.home = true; save(); if (mapReady) { M.refreshCats(); M.getMap().fitBounds([[22.9, 69.6], [26.4, 71.25]], { padding: 40 }); } if (isPhone()) setSheet('peek'); });
// keep the screen on (for the handlebars); the lock is lost when the app goes to the background, so take it again on return
let wake = null;
async function holdScreen() {
  try { wake = await navigator.wakeLock.request('screen'); }
  catch (e) { A.awake = false; toast('The screen could not be kept on. Battery saver may be blocking it.'); refreshTools(); }
}
bus.on('awake', on => { A.awake = on; if (on) holdScreen(); else if (wake) { wake.release().catch(() => {}); wake = null; } });
document.addEventListener('visibilitychange', () => { if (A.awake && document.visibilityState === 'visible') holdScreen(); });
bus.on('install', async () => { if (A.installEvt) { A.installEvt.prompt(); A.installEvt = null; render(); } });
bus.on('offline-stage', async ({ it, msg, detail }) => {
  const base = offlineBase(), name = M.BASES.find(b => b.id === base).name;
  const urls = stageTiles(it.st, detail ? 14 : 7, detail ? 14 : 13, base);
  msg.textContent = `Saving ${urls.length} map tiles…`;
  try {
    const r = await saveTiles(urls, (d, n) => { msg.textContent = `Saving map tiles: ${d} of ${n}`; });
    msg.innerHTML = `Saved the ${esc(name)} map for this stage, ${detail ? 'one zoom level closer' : 'detailed enough to navigate by'} (${num(r.done - r.failed)} tiles${r.failed ? `, ${r.failed} failed` : ''}). ${detail ? '' : '<button class="btn" data-act="offline-detail" style="min-height:30px;padding:0 10px;margin-left:6px">Save one zoom level closer</button>'}`;
  } catch (e) { msg.textContent = e.message; }
});
bus.on('offline-overview', async el => {
  const base = offlineBase();
  const urls = [...new Set(A.seq.flatMap(it => stageTiles(it.st, 4, 9, base, 6)))];
  el.textContent = `Saving ${urls.length} map tiles…`;
  try { const r = await saveTiles(urls, (d, n) => { el.textContent = `Saving map tiles: ${d} of ${n}`; }); el.textContent = `Saved the overview map of the whole route (${num(r.done - r.failed)} tiles). ` + await usage(); }
  catch (e) { el.textContent = e.message; }
});
bus.on('offline-clear', async el => { await clearSaved(); el.textContent = 'Saved maps removed. ' + await usage(); });

// ---------- start ----------
function registerSW() {
  if (!('serviceWorker' in navigator)) return;
  if (/[?&]nosw\b/.test(location.search)) {        // for testing: run straight from the network
    navigator.serviceWorker.getRegistrations().then(rs => rs.forEach(r => r.unregister()));
    return;
  }
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').catch(e => console.warn('service worker', e));
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) toast('The app was updated.', { label: 'Reload', run: () => location.reload() }); });
}
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); A.installEvt = e; if (A.view === 'tools') render(); });

async function boot() {
  initViews(); initTabs(); initSheet();
  try { await loadRoute(); }
  catch (e) {
    $('view').innerHTML = `<div class="empty"><h2>The route did not load</h2><p>${esc(e.message || 'Check your connection.')}</p><div class="btns"><button class="btn primary" id="retry">Try again</button></div></div>`;
    $('retry').onclick = () => location.reload();
    return;
  }
  const h = readHash();
  if (h.variants) S.variants = h.variants;
  if ('gravel' in h) S.gravel = h.gravel;
  S.variants = S.variants.filter((id, k, all) => { const v = D.variants.find(x => x.id === id); return v && !all.slice(0, k).some(o => { const w = D.variants.find(x => x.id === o); return w && overlaps(w, v); }); });
  recompute();
  if (h.stage && A.seq[h.stage - 1]) { A.sel = h.stage - 1; A.view = 'stage'; }
  else { const k = A.seq.findIndex(it => it.date === todayYmd()); if (k >= 0) A.sel = k; }
  writeHash(A.sel != null ? A.seq[A.sel].n : null);
  render();
  try { await M.initMap($('map')); mapReady = true; }
  catch (e) { console.error(e); $('map').innerHTML = '<p class="pad">The map could not start on this device. The lists and profiles still work.</p>'; }
  initLayers();
  if (mapReady) {
    M.setHome(); M.setRoute(A.seq, ghosts()); M.setSelected(A.sel);
    if (A.sel != null) M.fitStage(A.seq[A.sel].st, { duration: 0 }); else M.fitAll({ duration: 0 });
  }
  loadPois().then(() => { if (mapReady) M.setPois(); bus.emit('pois'); if (A.view === 'info') render(); });
  registerSW();
}
boot();
