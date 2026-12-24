// Start-up and wiring: connects the map, the panel and the saved choices.
import { bus } from './bus.js';
import { A, isSheet } from './app.js';
import { S, save, readHash, writeHash } from './state.js';
import { D, P, loadRoute, loadPois, sequence, tidyVariants, nearest, posAt } from './data.js';
import { calendar } from './plan.js';
import * as M from './map.js';
import { render, initViews, refreshTools, refreshPlan, whereText, viewKey, switchOn, switchText, applyText, mapsLine } from './views.js';
import { setProfileCursor, setProfileRider, openFerryRow, keepAlerts } from './stageview.js';
import { Mz, toggleMeasure, measureClick, resetMeasure, measureLine } from './measure.js';
import { onPosition, resetLocate } from './locate.js';
import { stageTiles, stageSet, saveTiles, clearSaved, usage, offlineBase } from './offline.js';
import { LABELS, iconUrl } from './icons.js';
import { todayYmd, num, esc, hm, dShort, addDays, IOS, legName } from './fmt.js';
import { startDate, restSet, restList } from './plan.js';
import { tracking, stale, offRoute, roughText, dur } from './ride.js';
import { aheadText, kmText } from './ahead.js';
import { nextBoats, boatDay, fittedAt, boatsText } from './boats.js';
import { rainSoon, stageWeather, stageAlerts, keepWeather } from './weather.js';
import { departures } from './ferries.js';
import { dayClock } from './plan.js';

const $ = id => document.getElementById(id);
const isPhone = isSheet;
const sheet = () => $('app').dataset.sheet;
let mapReady = false;

// ---------- route choices ----------
// Drawn faintly beside the chosen route: the alternatives that are switched off, and for each one that is on,
// the stages it has taken the place of (so that the two can be compared, and switched back, on the map). An option of
// an alternative takes the place of stages of that alternative.
function ghosts() {
  const eff = s => (S.gravel && s.g ? s.g : s), find = id => D.variants.find(x => x.id === id);
  // (never where the chosen route itself rides: a side trip repeats a stage of the default, an option shares stages with it)
  // A stage is drawn once: the stretches that were replaced first, and an alternative that is off gives way where one of those already runs.
  const drawn = new Set(A.seq.map(it => it.st.name)), free = L => L.filter(s => !drawn.has(s.name) && drawn.add(s.name)).map(eff);
  const on = D.variants.filter(v => S.variants.includes(v.id)).map(v => { const parent = v.of ? find(v.of) : null;
    return { id: v.id, title: parent ? parent.title : 'The default route', back: true, stages: free((parent ? parent.stages : D.main).slice(v.first - 1, v.last)) }; });
  const off = D.variants.filter(v => !S.variants.includes(v.id)).map(v => ({ id: v.id, title: v.title, stages: free(v.stages) }));
  return [...on, ...off].filter(g => g.stages.length);
}
// Only alternatives that exist, never two that replace the same stages, and an option together with the alternative it belongs to.
function cleanVariants() { S.variants = tidyVariants(S.variants); }
function recompute() {
  const old = A.sel != null && A.seq[A.sel] ? A.seq[A.sel] : null;
  A.seq = sequence(S.variants, S.gravel);
  A.cal = calendar(A.seq);
  if (old) {
    // the same stage when the new route still has it, else the stage that covers the same part of the way
    const mid = (old.span[0] + old.span[1]) / 2;
    let k = A.seq.findIndex(it => it.st.name === old.st.name);
    if (k < 0) k = A.seq.findIndex(it => mid >= it.span[0] && mid < it.span[1]);
    A.sel = k < 0 ? null : k;
  }
  // everything that pointed into the old list of stages goes: popups, the measured stretch, the last GPS match
  if (mapReady) { M.closePopup(); M.setCursor(null); M.setRoute(A.seq, ghosts()); M.setSelected(A.sel); }
  resetMeasure(); resetLocate();
  if (A.gps) onPosition(A.gps); else gpsBar();        // place the rider on the new route straight away
  writeHash(A.sel != null ? A.seq[A.sel].n : null);
}
function select(i, { fly = false, open = false } = {}) {
  A.sel = i == null || i < 0 || i >= A.seq.length ? null : i;
  if (open) { A.view = 'stage'; if (isPhone() && sheet() === 'peek') setSheet('half'); }
  if (mapReady) { M.setSelected(A.sel); M.setCursor(null); M.closePopup(); if (fly && A.sel != null) M.fitStage(A.seq[A.sel].st); }
  writeHash(A.sel != null ? A.seq[A.sel].n : null);
  document.title = A.sel != null ? `${A.seq[A.sel].n}. ${legName(A.seq[A.sel].st)} · Oslo – Lindesnes – Nordkapp` : 'Oslo – Lindesnes – Nordkapp';
  if (A.offNote && (A.sel == null || A.seq[A.sel].st.name !== A.offNote.name)) A.offNote = null;
  noteAt(); keepSession();
  render();
}
// Which stage the address names, and on which day this phone wrote it: an address left over from yesterday must not
// bring yesterday's stage back tomorrow, and a link from someone else can be told from the app's own address.
function noteAt() { try { localStorage.setItem('olnk.at', JSON.stringify({ d: todayYmd(), s: A.sel != null ? A.seq[A.sel].n : null })); } catch (e) { /* no storage */ } }
// ---------- today ----------
const todayIndex = () => { const t = todayYmd(); return A.seq.findIndex(it => it.date === t); };
const restToday = () => A.cal.find(c => c.date === todayYmd() && c.type === 'rest') || null;
// Show what today is: its stage, or on a rest day the rest-day screen with the map on the town.
function openToday({ fly = true } = {}) {
  const k = todayIndex(), rest = restToday();
  if (k >= 0) { select(k, { open: true, fly }); return true; }
  if (!rest) return false;
  A.sel = null; A.view = 'stage';
  if (mapReady) { const st = rest.after.st; M.setSelected(null); M.closePopup(); M.flyTo(st.lat[st.n - 1], st.lon[st.n - 1], 12); }
  writeHash(null); noteAt(); keepSession(); render();
  return true;
}
// The date has changed while the app was open (or asleep in the background): move on with the calendar, when the app was
// showing "today" and nobody is in the middle of typing.
let dayShown = null, hiddenAt = 0;
function newDay() {
  const today = todayYmd();
  if (!dayShown || today === dayShown || !A.seq.length) return;
  const el = document.activeElement;
  if (el && /^(TEXTAREA|INPUT)$/.test(el.tagName)) return;
  const was = dayShown;
  dayShown = today;
  const old = A.seq.findIndex(it => it.date === was), k = todayIndex();
  if ((A.sel == null || A.sel === old) && openToday()) { if (k >= 0) toast(`A new day: stage ${A.seq[k].n}, ${A.seq[k].st.name}.`); } else render();
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') { hiddenAt = Date.now(); return; }
  newDay();
  gpsBar(); if (A.gps) refreshTools(!tracking());          // (the age of the last position is right at once after the phone was locked)
  if (hiddenAt && Date.now() - hiddenAt > 20 * 60000 && A.view === 'stage' && !/^(TEXTAREA|INPUT)$/.test((document.activeElement || {}).tagName || '')) render();     // after a while away the forecast and the boats are asked again
  hiddenAt = 0;
});
window.addEventListener('pageshow', newDay);
// Which tab was open and how far the panel was up. A phone that has thrown the app out of memory (after the camera,
// say) loads it afresh when the rider comes back: within two hours it comes back as it was left.
const keepSession = () => { try { localStorage.setItem('olnk.ses', JSON.stringify({ view: A.view, sheet: sheet(), t: Date.now() })); } catch (e) { /* no storage */ } };
function lastSession() {
  try { const o = JSON.parse(localStorage.getItem('olnk.ses') || 'null'); return o && Date.now() - o.t < 2 * 3600000 && ['route', 'stage', 'plan', 'tools', 'info'].includes(o.view) && ['peek', 'half', 'full'].includes(o.sheet) ? o : null; }
  catch (e) { return null; }
}
function setView(v) {
  const same = v === A.view, wasPeek = isPhone() && sheet() === 'peek';
  A.view = v;
  if (wasPeek) setSheet('half');
  keepSession();
  render();
  if (same && !wasPeek) $('view').scrollTop = 0;            // a tap on the tab that is showing goes to its top
}
// In its lowest position the panel shows the top of the view, never a slice from the middle of a list.
// The place in the list is kept (A.peek, by view) and comes back when the panel is opened again.
function setSheet(s) {
  const app = $('app'), view = $('view'), was = app.dataset.sheet;
  if (s === was) return;
  app.dataset.sheet = s;
  if (s === 'peek') { A.peek = { key: viewKey(), top: view.scrollTop }; view.scrollTop = 0; }
  else if (was === 'peek') restoreScroll(true);
  keepSession();
  // what the map was showing (a stage, the rider) moves into the part the panel now leaves free
  if (mapReady && s !== 'full') setTimeout(() => { M.uncover(); M.refit(); }, 240);
}
function restoreScroll(forget) {
  if (A.peek && A.peek.key === viewKey()) $('view').scrollTop = A.peek.top;
  else if (A.peek && forget) A.left = A.peek;                // raised for another view: the next draw files the old place away
  if (forget) A.peek = null;
}

// ---------- small UI pieces ----------
// One message at a time, the latest one: it is the answer to what the rider just did. A message with a button (an
// offer, an Undo) that is still unanswered when a later message comes is not lost: it steps aside and comes back when
// that one is done.
let toastTimer = null, toastOn = null;
const toastQ = [];                    // messages with a button that stepped aside, the latest first
// key: a name for a message that may have to be taken back when its question is answered elsewhere (see untoast)
function toast(msg, action, key) {
  if (toastOn && toastOn.action) toastQ.unshift({ msg: toastOn.msg, action: toastOn.action, key: toastOn.key, t: Date.now() });
  const el = $('toast'), mine = { msg, action, key };
  toastOn = mine;
  el.innerHTML = `<span>${esc(msg)}</span>${action ? `<button type="button">${esc(action.label)}</button>` : ''}`;
  const gone = () => {
    if (toastOn !== mine) return;
    clearTimeout(toastTimer); el.hidden = true; toastOn = null;
    // (one that has waited for minutes is about something long past, and is dropped)
    setTimeout(() => { while (!toastOn && toastQ.length) { const q = toastQ.shift(); if (Date.now() - q.t < 120000) toast(q.msg, q.action, q.key); } }, 300);
  };
  mine.close = gone;
  if (action) el.querySelector('button').onclick = () => { gone(); action.run(); };
  // a tap on the text closes a plain message; one with a button closes by its button or by itself, so that a tap beside the button does not throw the offer away
  el.onclick = e => { if (!action && !e.target.closest('button')) gone(); };
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(gone, action ? 12000 : Math.max(4200, 1500 + 70 * String(msg).length));
}
// Take a message back, on screen or waiting: its question has been answered somewhere else.
function untoast(key) {
  for (let k = toastQ.length - 1; k >= 0; k--) if (toastQ[k].key === key) toastQ.splice(k, 1);
  if (toastOn && toastOn.key === key) toastOn.close();
}
// A view is not drawn again under someone who is typing in it (the caret would jump to the start, and a phone would
// close its keyboard): the redraw waits until the field is left.
let renderDue = false;
const typing = () => { const el = document.activeElement; return !!(el && /^(TEXTAREA|INPUT)$/.test(el.tagName) && $('view').contains(el)); };
function renderSoon() {
  if (!typing()) { render(); return; }
  if (renderDue) return;
  renderDue = true;
  $('view').addEventListener('focusout', () => setTimeout(() => { renderDue = false; renderSoon(); }, 350), { once: true });
}
// The line under the tabs while tracking is on. Only its text changes with a new position; the button stays,
// so a tap on it is never lost, and it opens the stage the rider is on at that moment.
function gpsBar() {
  let bar = $('gpsbar');
  const g = A.gps, on = tracking() && !Mz.on;        // while measuring, the measuring bar has the place
  $('app').classList.toggle('riding', !!(g && on));
  if (!g || !on) { if (bar) bar.remove(); return; }
  if (!bar) {
    // the whole bar is one large button: it opens the stage the rider is on
    bar = document.createElement('button'); bar.type = 'button'; bar.id = 'gpsbar'; bar.className = 'gpsbar';
    bar.innerHTML = '<span class="l1"></span><span class="l2"></span>';
    bar.onclick = () => { if (A.gps && A.gps.i != null) select(A.gps.i, { open: true }); else setView('tools'); };
    $('tabs').after(bar);
  }
  const l1 = bar.firstChild, l2 = bar.lastChild, lost = stale();
  bar.classList.toggle('lost', lost);
  // with the panel open on a view that shows the same numbers (the Tools tab, the rider's own stage) the bar would only repeat them
  bar.classList.toggle('covered', A.view === 'tools' || (A.view === 'stage' && g.i != null && g.i === A.sel));
  if (g.i == null || !A.seq[g.i]) { bar.classList.remove('off'); l1.textContent = g.alt ? (g.alt.back ? 'On a stretch that is switched off' : 'On an alternative that is switched off') : 'More than 30 km from the route';
    l2.textContent = lost ? `No GPS signal since ${hm(new Date(g.seen))}` : g.alt ? (g.alt.back ? `${g.alt.title[0].toUpperCase() + g.alt.title.slice(1)}, replaced by ${g.alt.by}` : g.alt.title) : ''; return; }
  const it = A.seq[g.i], left = it.st.km - g.km, off = offRoute(g);
  bar.classList.toggle('off', !!off && !lost);          // off the route: the bar itself changes colour, the one thing a rider must notice without looking for it
  if (g.ferry) { l1.innerHTML = `<b>On the boat</b> to ${esc(g.ferry.n.split(' – ').pop())}`; l2.textContent = left > 0.5 ? `Then ${Math.round(left)} km to ${it.st.to}` : `${it.st.to} is on the other side`; return; }
  if (g.arrived) { l1.innerHTML = `<b>In ${esc(it.st.to)}</b>`; l2.textContent = S.done[it.st.name] ? `Stage ${it.n} is ridden` : `Stage ${it.n} ridden? Open to mark it`; return; }
  // the name of the town gives way when the line is too narrow: the distance and the time left are what the bar is for
  l1.innerHTML = `<b>${left.toFixed(1)} km</b><span class="to">to ${esc(it.st.to)}</span><span class="r"><span class="up">${num(Math.round(g.up / 10) * 10)} m up · </span>${g.late ? 'no boat' : dur(g.left || 0)}</span>`;
  // (the name of an alternative comes early in the line: at large text the end of the line is cut)
  l2.textContent = lost ? `No GPS signal since ${hm(new Date(g.seen))}` : g.alt ? (g.alt.back ? `Switched off here: ${g.alt.title}` : `Switched-off alternative: ${g.alt.title}`) : off ? `You are ${off}` : roughText(g) || (g.items && g.items[0] ? nextLine(g.items[0]) : `Stage ${it.n}, ${it.st.name}`);
}
// The second line of the bar. At a quay the boat times come first: on a narrow line the end is cut, and the times are
// what the glance is for.
function nextLine(o) {
  const boats = o.ferry && !o.bus ? boatsText(A.deps && A.deps[o.t], hm) : '';
  if (o.k === 'quay') return boats ? `${boats} · ${o.t}` : `At the quay: ${o.t}`;
  if (o.k === 'ferry' && boats) return `Ferry in ${kmText(o.d)}. ${boats} · ${o.t}`;
  return 'Next: ' + aheadText(o);
}
// Measuring is a mode: taps on the map mean something else while it is on. A bar under the tabs says so on every tab,
// says what the next tap does, shows the result, and stops it.
function modeBar() {
  let bar = $('modebar');
  if (!Mz.on) { if (bar) bar.remove(); gpsBar(); return; }
  if (!bar) {
    bar = document.createElement('div'); bar.id = 'modebar'; bar.className = 'modebar';
    bar.innerHTML = '<span role="status"></span><button type="button">Stop</button>';
    bar.querySelector('button').onclick = () => bus.emit('measure-toggle');
    $('tabs').after(bar);
  }
  bar.firstChild.textContent = (Mz.result ? 'Measured: ' : 'Measuring: ') + measureLine();
  gpsBar();
}
function initTabs() {
  const tabs = $('tabs');
  tabs.addEventListener('click', e => { const b = e.target.closest('button'); if (b) setView(b.dataset.view); });
  // as in any tab list: the arrow keys move between the tabs, Home and End go to the ends
  tabs.addEventListener('keydown', e => {
    const all = [...tabs.querySelectorAll('button')], k = all.indexOf(document.activeElement);
    const to = e.key === 'ArrowRight' ? (k + 1) % all.length : e.key === 'ArrowLeft' ? (k + all.length - 1) % all.length : e.key === 'Home' ? 0 : e.key === 'End' ? all.length - 1 : -1;
    if (k < 0 || to < 0) return;
    e.preventDefault(); setView(all[to].dataset.view); all[to].focus();
  });
}
function initSheet() {
  const panel = $('panel');
  const cycle = () => setSheet(sheet() === 'peek' ? 'half' : sheet() === 'half' ? 'full' : 'peek');
  let start = null, moved = false, base = 0, swallow = false;
  const pos = () => { const h = panel.offsetHeight; return { peek: h - M.peekPx(), half: h * 0.46, full: 0 }; };
  const move = e => {
    const dy = e.clientY - start;
    if (!moved && Math.abs(dy) > 8) { moved = true; panel.classList.add('drag'); if (sheet() === 'peek') restoreScroll(false); }   // the list comes up at the place it was left
    if (moved) panel.style.transform = `translateY(${Math.max(0, Math.min(pos().peek, base + dy))}px)`;
  };
  const end = e => {
    window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', end); window.removeEventListener('pointercancel', end);
    panel.classList.remove('drag'); panel.style.transform = '';
    const dy = e.clientY - start; start = null;
    // A tap is left to the click event. A drag that the system takes over (pointercancel) changes nothing:
    // its last coordinates cannot be trusted.
    if (!moved || e.type === 'pointercancel') return;
    const P = pos(), y = base + dy, order = ['full', 'half', 'peek'];
    let best = order.reduce((a, k) => (Math.abs(P[k] - y) < Math.abs(P[a] - y) ? k : a), 'half');
    // A finger that lands on a tab and slides a little (a glove, a bump in the road) still means that tab.
    // On the handle a short flick is enough to move the panel one step.
    const tab = from && from.closest ? from.closest('#tabs button') : null;
    const tapped = tab && best === sheet() && Math.abs(dy) < 24;
    if (!tapped && best === sheet() && Math.abs(dy) > (tab ? 36 : 12)) best = order[Math.max(0, Math.min(2, order.indexOf(best) + (dy > 0 ? 1 : -1)))];
    if (best === 'peek' && sheet() === 'peek') $('view').scrollTop = 0;       // dragged a little and let go: back to the top of the view
    setSheet(best);
    swallow = true; setTimeout(() => { swallow = false; }, 80);      // the click that follows a drag is not a tap
    if (tapped) setView(tab.dataset.view);
  };
  let from = null;
  const down = e => {
    if (!isPhone() || (e.pointerType === 'mouse' && e.button !== 0)) return;
    start = e.clientY; moved = false; base = pos()[sheet()]; from = e.target;
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
  };
  // The handle, the tabs and the tracking bar drag the panel. In the lowest position so does the strip of the view
  // that shows under the tabs: that is where a thumb lands, and a plain tap on it opens the panel.
  panel.addEventListener('pointerdown', e => { if (e.target.closest('#grab,#tabs,#gpsbar') || (sheet() === 'peek' && e.target.closest('#view'))) down(e); });
  panel.addEventListener('click', e => {
    if (swallow) { e.stopPropagation(); e.preventDefault(); }
    else if (isPhone() && sheet() === 'peek' && e.target.closest('#view') && !e.target.closest('button,a,input,select,textarea,label,summary')) setSheet('half');
  }, true);
  // the handle is a button: a tap, the keyboard and a screen reader all reach it as a click
  $('grab').addEventListener('click', () => { if (!swallow && isPhone()) cycle(); });
  // Only the top of the panel shows in its lowest position. When the keyboard moves on to a control below the edge
  // of the screen, open the panel so that the control can be seen.
  $('view').addEventListener('focusin', e => {
    if (!isPhone() || sheet() !== 'peek' || e.target === $('view') || e.target.getBoundingClientRect().top < innerHeight - 24) return;
    setSheet('half');
    requestAnimationFrame(() => e.target.scrollIntoView({ block: 'nearest' }));
  });
  // Typing: the keyboard covers the lower half of the screen. The panel goes all the way up, and the field is
  // brought clear of the keyboard once that has come up. (The search field sits at the top already.)
  $('view').addEventListener('focusin', e => {
    const el = e.target;
    if (!isPhone() || !el.matches || !el.matches('textarea, input[type=search], input[type=text], input[type=date]')) return;
    if (sheet() !== 'full') setSheet('full');
    lift = el.id !== 'find' ? el : null;
    if (el.id !== 'find') setTimeout(() => { if (document.activeElement === el) el.scrollIntoView({ block: 'center' }); }, 380);
  });
  // How much of the screen the keyboard takes, as --kb: the view leaves that much room at its end, so its last field can be scrolled above the keyboard.
  // The room is only there once the keyboard is up, which can be after the field was first brought into view: it is brought up once more then.
  let lift = null;
  const vv = window.visualViewport;
  if (vv) {
    const kb = () => { const h = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)); document.documentElement.style.setProperty('--kb', h + 'px'); return h; };
    vv.addEventListener('scroll', kb);
    vv.addEventListener('resize', () => { if (kb() > 120 && lift && document.activeElement === lift) { const el = lift; lift = null; requestAnimationFrame(() => el.scrollIntoView({ block: 'center' })); } });
  }
}
function initLayers() {
  const box = $('layers'), btnEl = () => $('btn-layers') || document.createElement('button');
  const check = c => `<label><input type="checkbox" data-cat="${c}"${S.cats[c] ? ' checked' : ''}><img src="${iconUrl(c)}" alt="">${LABELS[c]}</label>`;
  const draw = () => {
    const ln = (cls, text) => `<li><i class="ln ${cls}"></i>${text}</li>`;
    box.innerHTML = `<div class="lyr">
      <div class="lyrhead"><h2>Map and markers</h2><button type="button" class="iconbtn" data-close aria-label="Close"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button></div>
      <h3>Map</h3><div class="opts">${M.BASES.map(b => `<button type="button" data-base="${b.id}" aria-pressed="${S.base === b.id}">${b.name}</button>`).join('')}</div>
      <label><input type="checkbox" data-opt="cycle"${S.cycle ? ' checked' : ''}>Signed cycle routes</label>
      <label><input type="checkbox" data-opt="terrain"${S.terrain ? ' checked' : ''}>3D terrain</label>
      <label><input type="checkbox" data-opt="dim"${S.dim ? ' checked' : ''}>Dim the map, for the tent at night</label>
      <h3>On the route</h3><div class="cats">${['sight', 'detour', 'hut', 'ferry', 'tunnel', 'home'].map(check).join('')}</div>
      <label><input type="checkbox" data-cat="ghost"${S.cats.ghost !== false ? ' checked' : ''}><i class="ln ghost" style="flex:none;width:22px;margin:0 9px 0 2px"></i>Alternatives that are switched off</label>
      <h3>Places nearby</h3><div class="cats">${['food', 'fuel', 'eat', 'camp', 'water', 'bike', 'wc', 'shelter', 'fix', 'train', 'pharm', 'hosp'].filter(c => !P.cats || P.cats.includes(c)).map(check).join('')}</div>
      <p class="small muted" style="margin:6px 14px 0">Places appear when you zoom in. They come from OpenStreetMap and are not checked.</p>
      <h3>Lines</h3><ul class="lines">${ln('paved', 'The route. Neighbouring stages take turns between two colours')}${ln('gravel', 'Gravel')}${ln('ferry', 'Ferry')}${
        ln('ghost', 'An alternative that is switched off. Tap it to switch it on')}${ln('homeline', 'The bus home from Nordkapp')}</ul></div>`;
  };
  // Behind the open dialog lies a sheet that takes the tap that closes it. Without it that tap would also press whatever is underneath.
  const scrim = $('scrim');
  const close = () => { if (box.hidden) return; const had = box.contains(document.activeElement); box.hidden = true; scrim.hidden = true; btnEl().setAttribute('aria-expanded', 'false'); if (had) btnEl().focus({ preventScroll: true }); };
  scrim.addEventListener('click', close);
  bus.on('ui-layers', () => { if (box.hidden) { draw(); box.hidden = false; scrim.hidden = false; btnEl().setAttribute('aria-expanded', 'true'); box.querySelector('[data-close]').focus({ preventScroll: true }); } else close(); });
  box.addEventListener('click', async e => {
    if (e.target.closest('[data-close]')) { close(); return; }
    const b = e.target.closest('[data-base]');
    if (b && mapReady) {
      if (!(await M.setBase(b.dataset.base))) return;
      if (isPhone()) { close(); return; }                 // on a phone the dialog covers the map it has just changed
      draw();
      const now = box.querySelector(`[data-base="${b.dataset.base}"]`);
      if (now) now.focus({ preventScroll: true });
    }
  });
  box.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.cat) { S.cats[t.dataset.cat] = t.checked; save(); if (mapReady) M.refreshCats(); }
    if (t.dataset.opt === 'cycle' && mapReady) M.setCycle(t.checked);
    if (t.dataset.opt === 'terrain' && mapReady) M.setTerrain(t.checked);
    if (t.dataset.opt === 'dim') { S.dim = t.checked; save(); if (mapReady) M.setDim(); }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
}

// ---------- events ----------
bus.on('select', d => select(d.i, d));
bus.on('view', setView);
bus.on('render', render);
bus.on('rendered', () => { gpsBar(); if (mapReady) M.refreshDone(); });
// after a backup has been put in: the map follows the settings that came with it
bus.on('restored', () => { if (!mapReady) return; M.refreshCats(); M.setDim(); if (M.BASES.some(b => b.id === S.base)) M.setBase(S.base); });
bus.on('pois-retry', () => { P.ready = false; P.failed = false; loadPois().then(() => { if (mapReady) M.setPois(); bus.emit('pois'); }); });
let storageSaid = false;
bus.on('save-failed', () => { if (storageSaid) return; storageSaid = true; toast('This device does not let the app save: notes, dates and ridden stages will be gone when it is closed. Private browsing does that. Use Save a backup in Tools.'); });
// The map could not fetch its pictures and has none saved for this place.
bus.on('map-miss', miss => { const el = $('mapnote'); if (!el) return; el.hidden = !miss;
  if (miss) el.textContent = navigator.onLine === false ? 'No connection, and no map is saved for this area. The route, the lists and the profiles still work.' : 'The map pictures do not load here. The route, the lists and the profiles still work.'; });
bus.on('toast', t => (Array.isArray(t) ? toast(t[0], t[1]) : toast(t)));
bus.on('sheet', setSheet);
bus.on('config', () => { cleanVariants(); recompute(); noteAt(); render(); });
// soft: the Plan tab is being typed in, so only its table is redrawn
bus.on('dates', o => { A.cal = calendar(A.seq); if (!(o && o.soft && refreshPlan())) render(); });
bus.on('gravel', on => { S.gravel = on; save(); recompute(); noteAt(); render(); });
bus.on('variant', ({ id, on, say }) => {
  const find = x => D.variants.find(q => q.id === x), v = find(id);
  if (!v) return;
  untoast('route-undo');          // an Undo of an earlier switch would take this one back too
  const before = S.variants.slice(), said = [];
  let what = '';
  if (on) {
    // an option switches on the alternative it belongs to; whatever replaces the same stages is switched off, with its options
    what = switchText(id);          // what the switch does to the trip as it is: worked out before it is made
    const sw = switchOn(id);
    S.variants = sw.list;
    if (sw.parent) said.push(`“${sw.parent.title}” was switched on too: this is an option of it.`);
    const names = sw.off.map(o => find(o).title);
    if (names.length) said.push(names.length === 1 ? `“${names[0]}” was switched off: it replaces the same stages.` : `Switched off ${names.length} that replace the same stages: ${names.join('; ')}.`);
  } else S.variants = tidyVariants(S.variants.filter(o => o !== id && find(o).of !== id));          // an alternative that goes off takes its options with it
  if (said.length && !say) toast(said.join(' '));
  save(); recompute(); noteAt(); render();
  // switched from the map: say what it did, with a way back
  if (say) toast(on ? `${v.title} is on: ${what}.${said.length ? ' ' + said.join(' ') : ''}` : `Back on ${v.of ? find(v.of).title : 'the default route'} there.`,
    { label: 'Undo', run: () => { S.variants = before; save(); recompute(); noteAt(); render(); } }, 'route-undo');
});
bus.on('mapclick-route', ({ i, lat, lon }) => {
  if (Mz.on) { measureClick(lat, lon, i); return; }
  const it = A.seq[i]; if (!it) return;
  const r = nearest(it.st, lat, lon), p = posAt(it.st, r.km);
  if (A.sel !== i) select(i, { open: A.view === 'stage' });
  M.setCursor(r.lat, r.lon);
  setProfileCursor(r.km, true);
  if (A.view !== 'stage' || isPhone()) M.showPopupAt(r.lat, r.lon, `<h4>Stage ${it.n}, ${esc(legName(it.st))}</h4>
    <span class="x">km ${r.km.toFixed(1)} of ${Math.round(it.st.km)}, ${num(p.ele)} m above sea level${p.gravel ? ', gravel' : ''}</span><button class="go" data-go="${i}">Open this stage</button>`);
});
bus.on('mapclick', ({ lat, lon }) => { if (Mz.on) measureClick(lat, lon); });
bus.on('measure-toggle', () => { toggleMeasure(); if (Mz.on && isPhone()) setSheet('peek'); });
bus.on('measure', () => { refreshTools(); modeBar(); });
bus.on('measure-here', () => { if (A.gps && A.gps.i != null) { measureClick(A.gps.lat, A.gps.lon, A.gps.i); if (isPhone()) setSheet('peek'); } });
// Another window of the app saved notes, dates or settings: show them here too.
bus.on('synced', ch => { A.cal = calendar(A.seq); if (ch && ch.includes('text')) applyText(); renderSoon(); if (mapReady) { M.refreshCats(); if (ch && ch.includes('dim')) M.setDim(); } });
// Escape closes what is open, innermost first: the layers dialog (its own handler), a popup, then measuring.
// The arrow keys leaf through the stages when the Stage tab is showing and the keyboard is not in a field, the tab bar or the map.
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (!$('layers').hidden) return;
    if (M.popupOpen()) M.closePopup(); else if (Mz.on) bus.emit('measure-toggle');
    return;
  }
  if ((e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || A.view !== 'stage' || A.sel == null || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return;
  const t = e.target;
  if (t && t.closest && (t.closest('#tabs, #map, #layers') || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
  const k = A.sel + (e.key === 'ArrowRight' ? 1 : -1);
  if (k >= 0 && k < A.seq.length) { e.preventDefault(); select(k, { fly: true }); }
});
// The panel makes room for the map once there is a position to show, not before (a refusal would leave the rider looking at nothing).
let wantPeek = false;
bus.on('locate', () => {
  if (!mapReady) { toast('There is no map on this device to show your position on.'); return; }
  if (isPhone()) { if (A.gps) setSheet('peek'); else wantPeek = true; }
  M.startLocate();
});
// A line of the "what comes next" list was tapped: show that place on the map.
bus.on('ahead-show', o => {
  if (o.ferry) { bus.emit('ferry', { i: o.i != null ? o.i : A.gps.i, f: o.ferry }); return; }          // the quay and on-board lines carry no stage: they are on the rider's own
  if (!mapReady || !o.ll) return;
  if (isPhone()) setSheet('peek');
  M.setCursor(o.ll[0], o.ll[1]); M.flyTo(o.ll[0], o.ll[1], 13);
  M.showPopupAt(o.ll[0], o.ll[1], o.poi ? M.poiHtml(o.poi.p, o.poi.cat) : `<h4>${esc(o.t)}</h4><span class="x">${esc(aheadText(o))}</span>`);
});
bus.on('locate-stop', () => M.stopLocate());
bus.on('gps', pos => { A.denied = false; onPosition(pos); rainWatch(pos); if (wantPeek) { wantPeek = false; setSheet('peek'); } });
// Rain in the next hour and a half, from the rain radar, asked every few minutes while tracking is on and there is a connection.
let rainAt = 0;
function rainWatch(pos) {
  if (Date.now() - rainAt < 5 * 60000 || navigator.onLine === false || pos.acc > 5000) return;
  rainAt = Date.now();
  rainSoon(pos.lat, pos.lon).then(text => { A.rain = text ? { t: Date.now(), text } : null; refreshTools(); bus.emit('ride'); }, () => { /* no answer: the old line stays until it is too old to show */ });
}
// off | waiting | lock (the map follows) | background (tracking, map moved away) | error
let trackStart = 0, trackSaved = 0;            // when tracking was switched on; when that was last written down
// Tracking that was on when the app was closed starts again by itself when the app comes back (see resumeTracking).
function rememberTracking(on) {
  try { if (on) localStorage.setItem('olnk.track', String(Date.now())); else localStorage.removeItem('olnk.track'); } catch (e) { /* no storage */ }
  trackSaved = Date.now();
}
bus.on('gps-state', s => {
  const was = A.track;
  A.track = s; A.follow = s === 'lock';
  if (s === 'off') { resetLocate(); setProfileRider(null); }          // (what was seen of today's ride is kept: tracking may be switched on again at the quay)
  if (was === 'off' && s !== 'off') trackStart = Date.now();
  if ((was === 'off') !== (s === 'off')) rememberTracking(s !== 'off');
  gpsBar(); refreshTools(); bus.emit('ride');
  // tracking, but the map has been moved away from the rider: one large button brings it back
  $('recentre').hidden = s !== 'background';
});
bus.on('gps-update', () => {
  refreshTools(); gpsBar(); bus.emit('ride');
  setProfileRider(A.gps && A.gps.i != null && A.gps.i === A.sel ? A.gps.km : null);
  if (Date.now() - trackSaved > 300000) rememberTracking(true);
  boatsAhead();
});
// A signal that is lost on the way (a tunnel, a pocket, a ferry's car deck) is shown quietly in the bar under the tabs.
// Only a refusal, or a first position that does not come, is worth a message.
// Near a quay the list of what comes next carries the next boats. Looked up when a crossing is within 5 km, at most every ten minutes.
A.deps = {};
const asked = {}, fitAsked = {};
function boatsAhead() {
  const g = A.gps;
  if (!g || !g.items) return;
  // without a connection the answer comes from what the phone has kept, and says how old it is
  const o = g.items.find(q => (q.k === 'ferry' && !q.bus && q.d < 5) || q.k === 'quay');
  if (o && o.ferry && Date.now() - (asked[o.t] || 0) >= 600000) {
    asked[o.t] = Date.now();
    nextBoats(o.ferry).then(q => { if (q) { A.deps[o.t] = q; gpsBar(); refreshTools(); bus.emit('ride'); } }, () => { /* no answer and nothing kept: the line stays without boats */ });
  }
  // The boats of the stage the rider is on are fitted into what is left of the day every ten minutes, so that the time
  // they are in counts the real departures on every tab, not only where the Stage tab has looked them up.
  const it = g.i != null ? A.seq[g.i] : null, km = g.fromKm != null ? g.fromKm : g.km;
  if (!it || g.arrived || !it.st.ferries.some(f => !f.bus && f.ea && f.km >= km - 0.05)) return;
  if (Date.now() - Math.max(fitAsked[it.st.name] || 0, fittedAt(it.st)) < 600000) return;
  fitAsked[it.st.name] = Date.now();
  boatDay(it.st, todayYmd(), { from: { km, time: Math.max(Date.now(), g.landAt || 0) } }).then(() => { if (A.gps && A.gps.i === g.i) onPosition(A.gps); }, () => { /* no answer: the usual allowance stays */ });
}
bus.on('gps-error', e => {
  wantPeek = false;
  if (e && e.code === 1) { A.denied = true; refreshTools(); toast('Location access was refused. The Tools tab says how to allow it.'); }
  else if (!A.gps || A.gps.seen < trackStart) toast('No position yet. GPS needs open sky. The app keeps trying.');
});
setInterval(() => { newDay(); if (A.gps) { if (tracking()) { gpsBar(); bus.emit('ride'); } refreshTools(!tracking()); } }, 10000);     // notices a new day, and a position that has gone stale
async function resumeTracking() {
  let t = 0;
  try { t = +localStorage.getItem('olnk.track') || 0; } catch (e) { /* no storage */ }
  if (!t || Date.now() - t > 6 * 3600000 || !navigator.permissions || !mapReady) return;
  // only when the phone will not ask: a question about location at start-up, out of the blue, would be rude
  try { if ((await navigator.permissions.query({ name: 'geolocation' })).state === 'granted') M.startLocate(); } catch (e) { /* not supported */ }
  // the screen was being kept on for the ride: take that up again as well
  let awake = false;
  try { awake = localStorage.getItem('olnk.awake') === '1'; } catch (e) { /* no storage */ }
  if (awake && 'wakeLock' in navigator) { A.awake = true; holdScreen(false); }
}
bus.on('ferry', ({ i, f }) => { select(i, { open: true }); openFerryRow(f.n); });
// the panel moves out of the way first, so that the map centres on the part it leaves free
bus.on('goto', ({ i, lat, lon }) => { if (A.sel !== i) select(i, {}); if (isPhone()) setSheet('peek'); M.flyTo(lat, lon, 13); });
// A place chosen in the search list: show it on the map, with a way on to its stage.
bus.on('found', e => {
  if (!mapReady) { if (e.i != null) select(e.i, { open: true }); return; }
  if (isPhone()) setSheet('peek');
  if (e.variant) {                       // it lies on an alternative that is switched off
    if (e.ll) { M.flyTo(e.ll[0], e.ll[1], 9); M.showPopupAt(e.ll[0], e.ll[1], `<h4>${esc(e.t)}</h4><span class="x">${esc(e.sub)}</span><button class="go" data-variant="${esc(e.variant)}"${e.off ? ' data-off="1"' : ''}>${e.off ? 'Switch back to it' : 'Switch it on'}</button>`); }
    return;
  }
  if (A.sel !== e.i) select(e.i, {});
  if (e.fit || !e.ll) { M.fitStage(A.seq[e.i].st); return; }
  M.flyTo(e.ll[0], e.ll[1], e.k === 'town' ? 11 : 13);
  M.showPopupAt(e.ll[0], e.ll[1], e.poi ? M.poiHtml(e.poi.p, e.cat, A.seq[e.i].date)
    : `<h4>${esc(e.t)}</h4><span class="x">${esc(e.sub)}</span><button class="go" data-go="${e.i}">Open this stage</button>`);
});
// "Send where I am": the position as words and a map link, to the phone's share sheet (a message, a mail), or else copied.
bus.on('share-where', async () => {
  const g = A.gps;
  if (!g) return;
  const text = `I am at ${whereText()}. https://www.google.com/maps?q=${g.lat.toFixed(5)},${g.lon.toFixed(5)}`;
  try {
    if (navigator.share) { await navigator.share({ text }); return; }
    await navigator.clipboard.writeText(text); toast('Copied. Paste it into a message.');
  } catch (e) { if (!e || e.name !== 'AbortError') toast('Could not share from here. Read the position out instead.'); }
});
// A link from another rider can carry a start date and rest days. They are only taken over when the user says so:
// asked in a message, and kept as a box at the top of the Plan tab until it is answered. -> true when there was something to offer
function offerPlan(h) {
  // (a town that ends no stage on any choice of route is a slip of the link, and is left out)
  const towns = new Set([...D.main, ...D.gblock.stages, ...D.variants.flatMap(v => v.stages)].map(s => s.to));
  const rest = h.rest ? h.rest.filter(t => towns.has(t)) : null, sameStart = !h.start || h.start === startDate();
  const sameRest = !rest || rest.slice().sort().join('|') === restList().sort().join('|');
  if (sameStart && sameRest) return false;
  A.planOffer = { start: sameStart ? null : h.start, rest: sameRest ? null : rest };
  untoast('plan-offer');
  toast(`This link has its own dates: start ${dShort(h.start || startDate())}${rest && !sameRest ? ', and other rest days' : ''}. The Plan tab keeps the offer.`, { label: 'Use them', run: () => bus.emit('plan-use') }, 'plan-offer');
  if (A.view === 'plan') { renderSoon(); $('view').scrollTop = 0; }
  return true;
}
bus.on('plan-use', () => {
  const o = A.planOffer;
  if (!o) return;
  untoast('plan-offer');
  const before = { start: S.start, rest: S.rest }, put = () => { save(); A.cal = calendar(A.seq); render(); };
  if (o.start) S.start = o.start;
  if (o.rest) S.rest = o.rest;
  A.planOffer = null; put();
  // an iPhone opens a link in the browser, and the app on the Home Screen keeps its own plan
  const inApp = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  toast(IOS && !inApp ? 'The plan follows the link, here in the browser. For the app on your Home Screen: copy the link and paste it in its Tools tab.' : 'The plan now follows the link.',
    { label: 'Undo', run: () => { S.start = before.start; S.rest = before.rest; put(); } });
});
bus.on('plan-keep', () => { A.planOffer = null; untoast('plan-offer'); render(); });
// A link pasted into the Tools tab: the same as opening it, for the app on a Home Screen, where a tapped link never arrives.
bus.on('plan-link', h => {
  const before = { variants: S.variants.slice(), gravel: S.gravel };
  let changed = false;
  const want = h.variants ? tidyVariants(h.variants) : null;          // (an old link names the choices as they were then)
  if (want && want.slice().sort().join() !== tidyVariants(S.variants).slice().sort().join()) { S.variants = want; changed = true; }
  if ('gravel' in h && h.gravel !== S.gravel) { S.gravel = h.gravel; changed = true; }
  if (changed) {
    cleanVariants(); save(); recompute(); noteAt(); render();
    toast('The route now follows the link.', { label: 'Undo', run: () => { S.variants = before.variants; S.gravel = before.gravel; save(); recompute(); noteAt(); render(); } });
  }
  // the dates are asked about on top of that message, which comes back when they are answered
  const offered = (h.start || h.rest) ? offerPlan(h) : false;
  if (!changed && !offered) toast('That link holds the route and the dates you already have.');
});
// typing needs room: the list of hits sits above the keyboard only when the panel is fully open
bus.on('find-focus', () => { if (isPhone() && sheet() !== 'full') setSheet('full'); });
bus.on('show-home', () => { S.cats.home = true; save(); if (isPhone()) setSheet('peek'); M.refreshCats(); M.fitBox(22.9, 69.6, 26.4, 71.25); });
// keep the screen on (for the handlebars); the lock is lost when the app goes to the background, so take it again on return
// byTap: asked for by the rider just now. Then a refusal is said and the switch goes back. A refusal later on (the
// phone was just coming back from the lock screen, say) is tried again at the next touch, without a word.
let wake = null, wakeRetry = false;
async function holdScreen(byTap) {
  if (document.visibilityState !== 'visible' || wake) return;
  try {
    wake = await navigator.wakeLock.request('screen');
    wake.addEventListener('release', () => { wake = null; if (A.awake && document.visibilityState === 'visible') setTimeout(() => holdScreen(false), 1000); });
  } catch (e) {
    if (byTap) { A.awake = false; remember('olnk.awake', false); if (A.view === 'tools') render(); toast('The screen could not be kept on.'); }
    else if (!wakeRetry) { wakeRetry = true; document.addEventListener('pointerdown', () => { wakeRetry = false; if (A.awake && !wake) holdScreen(false); }, { once: true }); }
  }
}
const remember = (key, on) => { try { if (on) localStorage.setItem(key, '1'); else localStorage.removeItem(key); } catch (e) { /* no storage */ } };
bus.on('awake', on => { A.awake = on; remember('olnk.awake', on); if (on) holdScreen(true); else if (wake) { const w = wake; wake = null; w.release().catch(() => {}); } if (A.view === 'tools') render(); });
document.addEventListener('visibilitychange', () => { if (A.awake && document.visibilityState === 'visible') holdScreen(false); });
bus.on('install', async () => { if (A.installEvt) { A.installEvt.prompt(); A.installEvt = null; render(); } });
// Which stages have their map on the phone is written down, so that the stage itself can say so later.
function markSaved(it, base, r) { S.maps[it.st.name] = { b: base, d: todayYmd(), n: r.done - r.failed, f: r.failed }; save(); }
bus.on('today', () => { if (!openToday({ fly: true })) render(); });
// An unplanned day off, where the riders are now: a rest day goes in before today's stage, and every later date moves.
bus.on('stay', k => {
  const it = A.seq[k];
  if (!it) return;
  const rest = S.rest, start = S.start, apply = () => { save(); A.cal = calendar(A.seq); if (!openToday({ fly: false })) render(); };
  if (k > 0) S.rest = [...restList(), A.seq[k - 1].st.to]; else S.start = addDays(startDate(), 1);          // one more day in the town where the riders are
  apply();
  // the town where the riders are: this stage may begin on the far side of a boat
  toast(`A day off in ${k > 0 ? A.seq[k - 1].st.to : it.st.from}. Nordkapp on ${dShort(A.cal[A.cal.length - 1].date)}.`, { label: 'Undo', run: () => { S.rest = rest; S.start = start; apply(); } });
});
// The evening before, or in the morning, with a connection: everything the day needs is fetched and kept on the phone,
// so that it can be read where there is no coverage. The map of the stage, the forecast, the warnings, the boats.
bus.on('ready', async ({ it, day, clock, msg, done }) => {
  const st = it.st, ymd = day || it.date, ck = clock || dayClock(st, ymd), parts = [];
  const say = s => { if (msg && document.body.contains(msg)) msg.textContent = s; };
  const step = async (label, job) => { say(`${[...parts, label + '…'].join('. ')}`); try { parts.push(await job()); } catch (e) { parts.push(`${label}: no answer`); } };
  await awakeWhile(async () => {
    await step('Forecast', async () => { const rows = await stageWeather(st, ck); keepWeather(`${st.name}|${ymd}`, rows); return 'Forecast kept'; });
    await step('Warnings', async () => { const list = await stageAlerts(st, ymd); keepAlerts(`${st.name}|${ymd}`, list); return list.length ? `${list.length} weather warning${list.length > 1 ? 's' : ''}` : 'No weather warnings'; });
    const boats = st.ferries.filter(f => !f.bus && f.ea);
    if (boats.length) await step('Boats', async () => {
      let n = 0;
      // From three hours before you are at each quay (an earlier start, a faster day) to the last boat of the day. The
      // service gives ten trips at a time, so a busy crossing is asked again from the last boat it gave.
      for (const f of boats) {
        const quay = ck.at(f.km).getTime();
        let when = quay - 3 * 3600000;
        for (let k = 0; k < 6 && when < quay + 18 * 3600000; k++) {
          const list = await departures(f, new Date(when));
          if (list.kept) break;
          n += list.length;
          if (!list.full) break;
          when = list.last + 60000;
        }
      }
      return n ? `Boat times kept for ${boats.length === 1 ? 'the crossing' : boats.length + ' crossings'}` : 'Boats: no timetable for that day yet';
    });
    await step('Map', async () => {
      const base = offlineBase(), urls = stageSet(st, base);
      const r = await saveTiles(urls, (d, n) => say(`${[...parts, `Map: ${d} of ${n} tiles`].join('. ')}`));
      markSaved(it, base, r);
      return r.failed ? `Map: ${r.failed} of ${urls.length} tiles missing, try again` : 'Map saved';
    });
  });
  say(parts.join('. ') + '.');
  if (done) done();
});
// The maps of several stages in one go, for an evening with Wi-Fi.
bus.on('offline-next', async ({ from, n, msg }) => {
  const its = A.seq.slice(from, from + n), base = offlineBase(), say = s => { if (msg && document.body.contains(msg)) msg.textContent = s; };
  if (!its.length) return;
  let done = 0, failed = 0;
  for (const [j, it] of its.entries()) {
    const urls = stageSet(it.st, base);
    say(`Stage ${it.n} (${j + 1} of ${its.length}): ${urls.length} map tiles…`);
    try { const r = await awakeWhile(() => saveTiles(urls, (d, t) => say(`Stage ${it.n} (${j + 1} of ${its.length}): ${d} of ${t} tiles. Keep the app open.`))); done += r.done - r.failed; failed += r.failed; markSaved(it, base, r); }
    catch (e) { say(e.message); return; }
  }
  say(`Saved the maps of ${its.length === 1 ? 'stage ' + its[0].n : `stages ${its[0].n} to ${its[its.length - 1].n}`} (${num(done)} tiles).${failed ? ` ${failed} tiles did not come through: try again on a better connection.` : ''}`);
  const count = $('mapcount'); if (count) count.textContent = mapsLine();          // the line above the message follows, without a redraw that would wipe the message
});
// A phone stops a web app within seconds of the screen locking, so a long download holds the screen on while it runs.
async function awakeWhile(job) {
  let lock = null;
  try { if ('wakeLock' in navigator && !wake) lock = await navigator.wakeLock.request('screen'); } catch (e) { /* not allowed: the download still runs while the screen is on */ }
  try { return await job(); } finally { if (lock) lock.release().catch(() => {}); }
}
bus.on('offline-stage', async ({ it, msg }) => {
  const base = offlineBase(), name = M.BASES.find(b => b.id === base).name, detail = false;
  const urls = stageSet(it.st, base);
  msg.textContent = `${S.base !== base ? `The ${M.BASES.find(b => b.id === S.base).name} map cannot be saved, so this saves the ${name} map. ` : ''}Saving ${urls.length} map tiles. Keep the app open until it says Saved.`;
  try {
    const r = await awakeWhile(() => saveTiles(urls, (d, n) => { msg.textContent = `Saving map tiles: ${d} of ${n}. Keep the app open.`; }));
    markSaved(it, base, r);
    // the stage shows that its map is saved, and keeps saying what was saved while it is open (not under a note that is being typed)
    A.offNote = { name: it.st.name, html: `${r.failed ? `<b class="warn">Not complete: ${r.failed} of ${urls.length} tiles did not come through. Tap Save again on a better connection: the tiles already saved are skipped.</b> ` : ''}Saved the ${esc(name)} map for this stage, down to the detail the map shows while it follows you (${num(r.done - r.failed)} tiles).${S.base !== base ? ` Switch to ${esc(name)} when you are without a connection.` : ''}` };
    if (document.body.contains(msg)) msg.innerHTML = A.offNote.html;
    renderSoon();
  } catch (e) { msg.textContent = e.message; }
});
bus.on('offline-overview', async el => {
  const base = offlineBase();
  const urls = [...new Set(A.seq.flatMap(it => stageTiles(it.st, 4, 9, base, 6)))];
  el.textContent = `Saving ${urls.length} map tiles…`;
  try { const r = await saveTiles(urls, (d, n) => { el.textContent = `Saving map tiles: ${d} of ${n}`; }); el.textContent = `Saved the overview map of the whole route (${num(r.done - r.failed)} tiles). ` + await usage(); }
  catch (e) { el.textContent = e.message; }
});
bus.on('offline-clear', async () => { await clearSaved(); S.maps = {}; save(); A.offNote = null; A.toolsMsg = { text: 'Saved maps removed.', t: Date.now() }; renderSoon(); });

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
// A link to another route choice or stage, opened while the app is already open, only changes the part after the #.
// (The app's own updates of the address do not come through here.)
window.addEventListener('hashchange', () => {
  if (!A.seq.length) return;
  const h = readHash();
  let changed = false;
  if (h.variants && h.variants.join() !== S.variants.join()) { S.variants = h.variants; changed = true; }
  if ('gravel' in h && h.gravel !== S.gravel) { S.gravel = h.gravel; changed = true; }
  if (changed) { cleanVariants(); save(); recompute(); }
  if (h.stage && A.seq[h.stage - 1] && h.stage - 1 !== A.sel) select(h.stage - 1, { open: true, fly: true });
  else if (changed) render();
  if (h.start || h.rest) { offerPlan(h); writeHash(A.sel != null ? A.seq[A.sel].n : null); }
  noteAt();
});
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); A.installEvt = e; if (A.view === 'tools') render(); });

async function boot() {
  applyText();
  initViews(); initTabs(); initSheet();
  $('recentre').addEventListener('click', () => M.startLocate());
  // what a tap on "Switch it on" would do to the trip as it is now, with whatever comes on or goes off with it
  M.setGhostInfo(id => {
    const title = o => D.variants.find(x => x.id === o).title;
    if (!D.variants.some(x => x.id === id)) return '';
    const sw = switchOn(id);
    return `${switchText(id)}${sw.parent ? `, together with “${sw.parent.title}”, which comes on with it` : ''}${sw.off.length ? `. It takes the place of “${sw.off.map(title).join('” and “')}”` : ''}`;
  });
  try { await loadRoute(); }
  catch (e) {
    if (isPhone()) $('app').dataset.sheet = 'half';          // so that the button below is on the screen
    $('view').innerHTML = `<div class="empty"><h2>The route did not load</h2><p>${esc(e.message || 'Check your connection.')}</p><div class="btns"><button class="btn primary" id="retry">Try again</button></div></div>`;
    $('retry').onclick = () => location.reload();
    return;
  }
  const h = readHash();
  const mine = { variants: tidyVariants(S.variants), gravel: S.gravel };          // (a choice saved before the coast became the default is read as what it means now)
  if (h.variants) S.variants = h.variants;
  if ('gravel' in h) S.gravel = h.gravel;
  cleanVariants();
  recompute();
  // The address carries a choice of route. When it is not the one saved on this device, say so and offer the way back:
  // without that, the next thing saved would quietly replace the rider's own choice.
  const differs = (mine.gravel !== S.gravel || mine.variants.slice().sort().join() !== S.variants.slice().sort().join()) && (h.variants || 'gravel' in h);
  const backToMine = () => toast('This link shows another choice of route than the one saved here.', { label: 'Back to mine', run: () => {
    S.variants = mine.variants; S.gravel = mine.gravel; save(); cleanVariants(); recompute(); A.sel = null; writeHash(null); render(); } });
  // (a link that also carries dates asks about those too, at the end of start-up)
  if (differs && !(h.start || h.rest)) setTimeout(backToMine, 900);
  // During the tour the app opens on the stage of the day, or on the rest day. An address that names a stage wins,
  // unless it is the one this phone itself wrote on an earlier day: that is yesterday's stage, not a link someone sent.
  dayShown = todayYmd();
  const kToday = todayIndex(), rest = restToday();
  let at = null;
  try { at = JSON.parse(localStorage.getItem('olnk.at') || 'null'); } catch (e) { /* no storage */ }
  const own = !!(at && h.stage && at.s === h.stage);                   // the address is one this phone wrote itself, not a link someone sent
  const leftover = own && at.d !== dayShown && (kToday >= 0 || !!rest);
  if (h.stage && A.seq[h.stage - 1] && !leftover) { A.sel = h.stage - 1; A.view = 'stage'; }
  else if (kToday >= 0) { A.sel = kToday; A.view = 'stage'; }
  else if (rest) { A.sel = null; A.view = 'stage'; }
  else if (A.cal.length && addDays(dayShown, 1) === A.cal[0].date) { A.sel = 0; A.view = 'stage'; }        // the evening before: tomorrow's stage
  else if (A.cal.length && dayShown > A.cal[A.cal.length - 1].date && dayShown <= addDays(A.cal[A.cal.length - 1].date, 3)) A.view = 'info';     // at Nordkapp: the way home
  // The tab and the panel come back as they were left. Not for a link that names a stage or carries a plan: a link shows what it points at.
  const ses = h.start || h.rest || (h.stage && !own) ? null : lastSession();
  if (ses) { if (ses.view !== 'stage' || A.sel != null || rest) A.view = ses.view; if (isPhone()) $('app').dataset.sheet = ses.sheet; }
  writeHash(A.sel != null ? A.seq[A.sel].n : null);
  noteAt();
  // no view may stop the map from starting: one that cannot be drawn gives way to the Stage tab
  try { render(); } catch (e) { console.error(e); A.view = 'stage'; try { render(); } catch (e2) { console.error(e2); } }
  try { await M.initMap($('map')); mapReady = true; }
  catch (e) { console.error(e); $('map').innerHTML = '<p class="pad">The map could not start on this device. The lists and profiles still work.</p>'; }
  initLayers();
  if (mapReady) {
    M.setHome(); M.setRoute(A.seq, ghosts()); M.setSelected(A.sel);
    if (A.sel != null) M.fitStage(A.seq[A.sel].st, { duration: 0 });
    else if (rest && A.view === 'stage') { const st = rest.after.st; M.fitAll({ duration: 0 }); M.flyTo(st.lat[st.n - 1], st.lon[st.n - 1], 12); }
    else M.fitAll({ duration: 0 });
  }
  loadPois().then(() => { if (mapReady) M.setPois(); bus.emit('pois'); if (A.view === 'info') render(); if (A.view === 'plan') refreshPlan(); if (A.gps) onPosition(A.gps); });
  registerSW();
  // Installed on the home screen: ask the phone not to clear the notes and saved maps when it runs short of space.
  if ((navigator.standalone || matchMedia('(display-mode: standalone)').matches) && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  resumeTracking();
  // a link with another route and its own dates: the dates are asked about first, the way back to the rider's own route after
  if (differs && (h.start || h.rest)) backToMine();
  if (h.start || h.rest) offerPlan(h);
}
boot();
