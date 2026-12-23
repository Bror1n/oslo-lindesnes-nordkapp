// The panel: Route, Plan, Tools and Info tabs. (The Stage tab lives in stageview.js.)
import { A } from './app.js';
import { S, save, exportState, importState, isYmd } from './state.js';
import { D, P, sequence, totals, overlaps } from './data.js';
import { bus } from './bus.js';
import { esc, num, signed, plural, dShort, dDay, dWk, dLong, hm, hours, addDays, download, toDate } from './fmt.js';
import { startDate, restSet, rideHours, daylight, calendar } from './plan.js';
import { sparkPath } from './profile.js';
import { renderStage, stageAction, flushNote } from './stageview.js';
import { ics, csv, downloadRouteGpx } from './exporters.js';
import { foodGaps } from './roadbook.js';
import { Mz, measureAlt } from './measure.js';
import { usage } from './offline.js';

let lastView = null;
// Drawing a view replaces its content, and with it the button that had the keyboard focus. Note which control that was
// and give the focus back to its successor, so that keyboard and switch users keep their place.
function focusMark(root) {
  const el = document.activeElement;
  if (!el || !root.contains(el) || el === root) return null;
  if (el.id) return { id: el.id };
  const d = el.dataset, q = v => `"${String(v).replace(/["\\]/g, '\\$&')}"`;
  if (!d.act) return {};
  const label = el.getAttribute('aria-label');
  return { sel: `[data-act=${q(d.act)}]` + (label ? `[aria-label=${q(label)}]` : ['i', 'id', 'name', 'g', 'b', 'w', 'k'].filter(k => d[k] != null).map(k => `[data-${k}=${q(d[k])}]`).join('')) };
}
function refocus(root, mark) {
  if (!mark) return;
  let el = mark.id ? document.getElementById(mark.id) : mark.sel ? root.querySelector(mark.sel) : null;
  if (el && (el.disabled || !root.contains(el))) el = null;
  (el || root).focus({ preventScroll: true });
}
export function render() {
  const root = document.getElementById('view');
  flushNote();                                    // a note being typed is stored before its field goes away
  const keep = lastView === A.view ? root.scrollTop : 0;
  const mark = focusMark(root);
  ({ route: renderRoute, stage: renderStage, plan: renderPlan, tools: renderTools, info: renderInfo })[A.view](root);
  root.scrollTop = keep;
  lastView = A.view;
  document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.view === A.view));
  refocus(root, mark);
}

const cell = (v, unit, label) => `<div><dd>${v}${unit ? `<small>${unit}</small>` : ''}</dd><dt>${label}</dt></div>`;
const days = n => `${signed(n)} ${Math.abs(n) === 1 ? 'day' : 'days'}`;

// ---------- Route ----------
function variantDelta(v) {
  const known = id => D.variants.find(x => x.id === id);
  const others = S.variants.filter(id => id !== v.id && known(id) && !overlaps(known(id), v));
  const sa = sequence([...others, v.id], S.gravel), sb = sequence(others, S.gravel);
  const a = totals(sa), b = totals(sb);
  // days on the calendar, not stages: a rest day can come or go with the towns the alternative passes
  return { km: a.km - b.km, asc: a.asc - b.asc, days: calendar(sa).length - calendar(sb).length, unp: a.unp - b.unp, fer: a.ferries - b.ferries };
}
function renderRoute(root) {
  const t = totals(A.seq), cal = A.cal;
  const rest = cal.filter(c => c.type === 'rest').length;
  const first = cal[0].date, last = cal[cal.length - 1].date;
  const doneIts = A.seq.filter(it => S.done[it.st.name]);
  const doneKm = doneIts.reduce((a, it) => a + it.st.km, 0);
  const sg1 = sequence(S.variants, true), sg0 = sequence(S.variants, false);
  const g1 = totals(sg1), g0 = totals(sg0), gdays = calendar(sg1).length - calendar(sg0).length;
  const parts = D.parts.map((p, k) => { const its = A.seq.filter(it => it.part === k); return { n: its.length, km: its.reduce((a, it) => a + it.st.km, 0) }; });
  const restAfter = new Set(cal.filter(c => c.type === 'rest').map(c => c.after.st.name));
  let list = '', lastPart = -1;
  A.seq.forEach((it, k) => {
    const st = it.st;
    if (it.part !== lastPart) { lastPart = it.part; list += `<div class="part"><h3>${esc(D.parts[it.part].name)}</h3><span>${num(parts[it.part].km)} km, ${plural(parts[it.part].n, 'stage')}</span></div>`; }
    const nBus = st.ferries.filter(f => f.bus).length, nBoat = st.ferries.length - nBus;
    const chips = [`<span>${esc(dShort(it.date))}</span>`,
      st.unp >= 1 ? `<span class="chip gravel">${Math.round(st.unp)} km gravel</span>` : '',
      nBoat ? `<span class="chip ferry">${plural(nBoat, 'ferry', 'ferries')}</span>` : '', nBus ? `<span class="chip ferry">${plural(nBus, 'bus', 'buses')}</span>` : '',
      it.alt ? '<span class="chip">alternative</span>' : '', it.gm && !it.alt ? '<span class="chip">rerouted</span>' : '',
      S.done[st.name] ? '<span class="chip done">ridden</span>' : ''].filter(Boolean).join('');
    list += `<button type="button" class="row${it.alt ? ' alt' : ''}${S.done[st.name] ? ' done' : ''}" data-act="select" data-i="${k}" data-fly="1" data-open="1"${A.sel === k ? ' aria-current="true"' : ''}>
      <span class="num">${it.n}</span><span class="nm">${esc(st.from)} – ${esc(st.to)}</span>
      <svg class="spark" viewBox="0 0 64 28" preserveAspectRatio="none" aria-hidden="true"><path d="${sparkPath(st)}" fill="currentColor"/></svg>
      <span class="nums"><b>${Math.round(st.km)}</b> km<br><b>${num(st.asc)}</b> m</span>
      <span class="meta">${chips}</span></button>`;
    if (restAfter.has(st.name)) list += `<div class="restrow">Rest day in ${esc(st.to)}, ${esc(dShort(addDays(it.date, 1)))}</div>`;
  });
  const alts = D.variants.map(v => {
    const on = S.variants.includes(v.id), d = variantDelta(v);
    const repl = v.first === v.last ? `stage ${v.first}` : `stages ${v.first} to ${v.last}`;
    return `<button type="button" class="sw" data-act="variant" data-id="${v.id}" aria-pressed="${on}"><span class="knob"></span><span>
      <span class="t">${esc(v.title)}</span>
      <span class="delta">${signed(d.km, 'km')}, ${signed(d.asc, 'm')}, ${days(d.days)}${S.gravel ? `, ${signed(d.unp, 'km')} gravel` : ''}</span>
      <span class="d">${esc(v.blurb)} Replaces main ${repl}.</span></span></button>
      ${on && v.notes.length ? `<ul class="note info">${v.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}`;
  }).join('');
  root.innerHTML = `
    <div class="h"><h2>Oslo – Lindesnes – Nordkapp</h2><span class="aside">${esc(dDay(first))} to ${esc(dDay(last))} ${last.slice(0, 4)}</span></div>
    <dl class="facts">${cell(num(t.km), 'km', 'riding')}${cell(num(t.asc), 'm', 'climbing')}${cell(t.n, '', 'stages')}${cell(num(t.unp), 'km', 'gravel')}${cell(t.ferries, '', 'ferries')}</dl>
    <p class="pad small muted" style="padding-top:0;margin:0">${cal.length} days with ${plural(rest, 'rest day')}.
      ${doneIts.length ? `Ridden so far: ${plural(doneIts.length, 'stage')}, ${num(doneKm)} of ${num(t.km)} km.` : ''}</p>
    <button type="button" class="sw gm" data-act="gravel" aria-pressed="${S.gravel}"><span class="knob"></span><span>
      <span class="t">Gravel mode</span>
      <span class="delta">${signed(g1.unp - g0.unp, 'km')} gravel, ${signed(g1.km - g0.km, 'km')}, ${signed(g1.asc - g0.asc, 'm')}, ${days(gdays)}</span>
      <span class="d">Moves the route onto gravel roads where that makes sense, also on the alternatives you switch on.</span></span></button>
    ${S.gravel ? `<ul class="note info">${D.gravelNotes.slice(0, 2).map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
    <details class="alts"${S.variants.length || A.altsOpen ? ' open' : ''}><summary><span class="sm"><span>Alternative routes</span><span class="aside">${S.variants.length ? S.variants.length + ' on' : 'none on'}</span></span></summary>${alts}</details>
    ${list}`;
  const det = root.querySelector('.alts');
  det.addEventListener('toggle', () => { A.altsOpen = det.open; });
}

// ---------- Plan ----------
const START_MIN = '2026-01-01', START_MAX = '2039-12-31';
function planBody() {
  const cal = A.cal, rest = restSet();
  const last = cal[cal.length - 1];
  const day = c => `<td><span class="n">${esc(dDay(c.date))}</span><br><span class="wk">${esc(dWk(c.date))}</span></td>`;
  const rows = cal.map(c => {
    if (c.type === 'rest') return `<tr class="rest">${day(c)}<td colspan="5">Rest day in ${esc(c.after.st.to)}</td></tr>`;
    const it = c.it, st = it.st, dl = daylight(st, c.date), k = A.seq.indexOf(it), on = rest.has(st.to);
    return `<tr>${day(c)}
      <td class="st"><button type="button" data-act="select" data-i="${k}" data-fly="1" data-open="1">${it.n}. ${esc(st.from)} – ${esc(st.to)}</button><br>
        ${k < A.seq.length - 1 ? `<button type="button" class="restbtn" data-act="rest" data-name="${esc(st.to)}" aria-pressed="${on}">${on ? 'rest day after' : 'add a rest day'}</button>` : ''}</td>
      <td>${Math.round(st.km)}</td><td>${num(st.asc)}</td><td>${hours(rideHours(st))}</td>
      <td>${dl.polar === 'day' ? 'all<br>night' : dl.polar === 'night' ? 'no<br>sun' : `${hm(dl.rise)}<br>${hm(dl.set)}`}</td></tr>`;
  }).join('');
  return `<div class="pad btns">
      <button class="btn" data-act="ics">Add to my calendar</button>
      <button class="btn" data-act="csv">Download as a table</button>
      <button class="btn" data-act="rest-reset">Suggested rest days</button>
    </div>
    <table class="plan"><thead><tr><th>Date</th><th>Stage</th><th>km</th><th>Climb</th><th>Riding</th><th>Sun</th></tr></thead><tbody>${rows}</tbody></table>
    <p class="pad small muted">Then two more days to get home: the bus to Alta on ${esc(dShort(addDays(last.date, 1)))} and the flight on ${esc(dShort(addDays(last.date, 2)))}. See Info.</p>`;
}
const planAside = () => `${A.cal.length} days, at Nordkapp ${esc(dShort(A.cal[A.cal.length - 1].date))}`;
function renderPlan(root) {
  const sp = S.speed;
  const opt = (vals, cur, f) => (vals.includes(cur) ? vals : [...vals, cur].sort((x, y) => x - y)).map(v => `<option value="${v}"${v === cur ? ' selected' : ''}>${f(v)}</option>`).join('');
  root.innerHTML = `
    <div class="h"><h2>Plan</h2><span class="aside" id="planaside">${planAside()}</span></div>
    <div class="pad grid2" style="padding-top:6px">
      <label class="field">Start in Oslo<input type="date" id="pl-start" value="${esc(startDate())}" min="${START_MIN}" max="${START_MAX}"></label>
      <label class="field">Leave each morning at<select id="pl-hour">${opt([6, 7, 8, 9, 10, 11], sp.startHour, v => String(v).padStart(2, '0') + ':00')}</select></label>
      <label class="field">Speed on flat asphalt<select id="pl-flat">${opt([14, 16, 18, 20, 22, 24, 26], sp.flat, v => v + ' km/h')}</select></label>
      <label class="field">Climbing rate<select id="pl-climb">${opt([400, 500, 600, 700, 800, 1000], sp.climb, v => v + ' m per hour')}</select></label>
    </div>
    <p class="pad small muted" style="padding-top:0;margin:0">Riding time counts the distance at your flat speed, 20 % slower on gravel, plus the time it takes to climb. Breaks and ferries come on top.</p>
    <div id="planbody">${planBody()}</div>`;
  // A date typed on a keyboard passes through years like 0002 on the way. Only a whole, sensible date is taken,
  // and the field itself is left alone while it is being edited: only the table below it is redrawn.
  const start = root.querySelector('#pl-start');
  start.onchange = () => { const v = start.value; if (isYmd(v) && v >= START_MIN && v <= START_MAX && v !== startDate()) { S.start = v; save(); bus.emit('dates', { soft: true }); } };
  start.onblur = () => { if (start.value !== startDate()) start.value = startDate(); };
  root.querySelector('#pl-hour').onchange = e => { sp.startHour = +e.target.value; save(); bus.emit('render'); };
  root.querySelector('#pl-flat').onchange = e => { sp.flat = +e.target.value; save(); bus.emit('render'); };
  root.querySelector('#pl-climb').onchange = e => { sp.climb = +e.target.value; save(); bus.emit('render'); };
}
// The dates changed while the Plan tab is open: redraw the table, keep the form.
export function refreshPlan() {
  const body = document.getElementById('planbody'), aside = document.getElementById('planaside');
  if (A.view !== 'plan' || !body) return false;
  body.innerHTML = planBody();
  if (aside) aside.innerHTML = planAside();
  return true;
}

// ---------- Tools ----------
// The numbers change with every position; the buttons only when tracking starts or stops. They are drawn apart,
// so that a button is not replaced under a finger that is just pressing it.
function gpsNums() {
  const g = A.gps, tr = A.track || 'off';
  if (!g) return tr === 'waiting' ? '<p style="margin:0 0 10px">Looking for your position…</p>'
    : '<p class="small muted" style="margin:0 0 10px">Shows where you are on the route, how far is left today, and what comes next. Your position stays on this device.</p>';
  const old = tr === 'off' || tr === 'error' ? `<p class="small" style="margin:0 0 8px;color:var(--warn)">${tr === 'error' ? 'Your position is not updating.' : 'Tracking is off.'} This is where you were at ${hm(new Date(g.time))}.</p>` : '';
  if (g.i == null) return old + '<p style="margin:0 0 10px">You are more than 30 km from the route.</p>';
  const it = A.seq[g.i], st = it.st;
  const next = g.next.map(n => `<li>${esc(n)}</li>`).join('');
  return `${old}<p style="margin:0 0 6px"><b>Stage ${it.n}, ${esc(st.name)}</b></p>
    <dl class="facts" style="padding:0 0 8px">${cell((st.km - g.km).toFixed(1), 'km', 'to ' + esc(st.to))}${cell(g.km.toFixed(1), 'km', 'ridden today')}${cell(num(Math.round(g.up / 10) * 10), 'm', 'climbing left')}</dl>
    ${g.off > 300 ? `<p class="small" style="margin:0 0 8px;color:var(--warn)">You are ${g.off >= 1000 ? (g.off / 1000).toFixed(1) + ' km' : Math.round(g.off / 50) * 50 + ' m'} off the route.</p>` : ''}
    ${next ? `<ul class="small" style="margin:0 0 10px;padding-left:18px">${next}</ul>` : ''}`;
}
function gpsBtns() {
  const g = A.gps, tr = A.track || 'off', on = tr !== 'off' && tr !== 'error';
  const open = g && g.i != null ? '<button class="btn primary" data-act="gps-open">Open the stage</button>' : '';
  const sig = `${tr}|${g ? (g.i != null ? 2 : 1) : 0}`;
  const html = on ? open + (tr === 'background' ? '<button class="btn" data-act="locate">Follow me on the map</button>' : '') + '<button class="btn" data-act="locate-stop">Stop tracking</button>'
    : open + `<button class="btn${open ? '' : ' primary'}" data-act="locate">${g ? 'Find me again' : 'Find me on the route'}</button>`;
  return { sig, html };
}
function gpsCard() { const b = gpsBtns(); return `<div id="gpsnums">${gpsNums()}</div><div class="btns" id="gpsbtns" data-sig="${b.sig}">${b.html}</div>`; }
function awakeRow() {
  if (!('wakeLock' in navigator)) return '';
  return `<label class="small" style="display:flex;gap:8px;align-items:center;margin-top:12px"><input type="checkbox" id="awake"${A.awake ? ' checked' : ''} style="width:18px;height:18px;accent-color:var(--fjord)">Keep the screen on while the app is open</label>`;
}
function measureCard() {
  if (!Mz.on) return `<p class="small muted" style="margin:0 0 10px">Tap two places on the route to get the distance, climbing and riding time between them. Useful for moving a night stop.</p>
    <button class="btn" data-act="measure">Measure along the route</button>`;
  const r = Mz.result;
  // where the route rides the same road twice, a tap can mean either pass: offer the other one
  const twice = (w, word) => { const p = Mz[w]; return p && p.alts && p.alts.length ? `<p class="small" style="margin:0 0 10px">The route passes the ${word} more than once. ${p.alts.map((q, k) =>
    `<button type="button" class="link" data-act="measure-alt" data-w="${w}" data-k="${k}">Use stage ${q.n}, km ${q.km.toFixed(1)}</button>`).join(' ')}</p>` : ''; };
  return `${r ? `<dl class="facts" style="padding:0 0 8px">${cell(r.km.toFixed(1), 'km', 'distance')}${cell(num(r.up), 'm', 'up')}${cell(num(r.down), 'm', 'down')}${r.gravel >= 0.5 ? cell(r.gravel.toFixed(1), 'km', 'gravel') : ''}${cell(hours(r.h), '', 'riding')}</dl>
      <p class="small muted" style="margin:0 0 10px">From stage ${r.a.n} km ${r.a.km.toFixed(1)} to stage ${r.b.n} km ${r.b.km.toFixed(1)}${r.ferries ? `, with ${plural(r.ferries, 'ferry', 'ferries')}` : ''}. Tap the route again to start over.</p>${twice('a', 'start')}${twice('b', 'end')}`
    : `<p style="margin:0 0 10px">${Mz.a ? `From stage ${Mz.a.n}, km ${Mz.a.km.toFixed(1)}. Now tap where the stretch ends.` : 'Tap where the stretch starts, on the route line.'}</p>${twice('a', 'start')}`}
    <button class="btn" data-act="measure">Stop measuring</button>`;
}
function renderTools(root) {
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  root.innerHTML = `
    <div class="h"><h2>Where am I</h2></div><div class="pad" style="padding-top:4px"><div id="gpscard">${gpsCard()}</div>${awakeRow()}</div><hr class="sep">
    <div class="h"><h2>Measure</h2></div><div class="pad" id="measurecard" style="padding-top:4px">${measureCard()}</div><hr class="sep">
    <div class="h"><h2>Offline maps</h2></div>
    <div class="pad" style="padding-top:4px">
      <p class="small muted" style="margin:0 0 10px">The route, profiles and place lists always work offline once the app has been opened. Map tiles you have looked at are kept too. Save more here, or per stage from the Stage tab.</p>
      <div class="btns"><button class="btn" data-act="offline-overview">Save the overview map</button><button class="btn" data-act="offline-clear">Remove saved maps</button></div>
      <p class="small muted" id="offstat" style="margin:10px 0 0"></p>
    </div><hr class="sep">
    <div class="h"><h2>Take it with you</h2></div>
    <div class="pad" style="padding-top:4px">
      <div class="btns"><button class="btn" data-act="gpx-all">GPX of the whole route</button><button class="btn" data-act="copylink">Copy a link to this route</button><button class="btn" data-act="backup">Back up my notes</button><button class="btn" data-act="restore">Restore a backup</button></div>
      <p class="small muted" style="margin:10px 0 0">The GPX follows the choices you have made: ${S.gravel ? 'gravel mode on' : 'gravel mode off'}${S.variants.length ? ', with ' + D.variants.filter(v => S.variants.includes(v.id)).map(v => v.title).join(' and ') : ', no alternatives'}. Notes, ridden stages and dates are stored on this device only, so back them up before you change phone.</p>
      <input type="file" id="restorefile" accept="application/json,.json" hidden>
    </div><hr class="sep">
    <div class="h"><h2>Install as an app</h2></div>
    <div class="pad" style="padding-top:4px">
      ${standalone ? '<p style="margin:0">Installed. You are using the app now.</p>'
        : A.installEvt ? '<button class="btn primary" data-act="install">Install on this device</button>'
        : `<p class="small" style="margin:0">${ios ? 'In Safari, tap the Share button and choose <b>Add to Home Screen</b>.' : 'In Chrome or Edge, open the browser menu and choose <b>Install app</b> or <b>Add to Home screen</b>.'} It then opens full screen and works without a connection.</p>
          ${ios ? '<p class="small muted" style="margin:8px 0 0">Worth doing before the trip: Safari clears what a website has stored when the site is not used for a week. The app on the Home Screen keeps its saved maps and notes.</p>' : ''}`}
    </div>`;
  usage().then(u => { const el = document.getElementById('offstat'); if (el) el.textContent = u; });
  const awake = root.querySelector('#awake');
  if (awake) awake.onchange = () => bus.emit('awake', awake.checked);
  const file = root.querySelector('#restorefile');
  file.onchange = async () => {
    const f = file.files[0]; if (!f) return;
    try { importState(await f.text()); bus.emit('toast', 'Backup restored.'); bus.emit('config'); } catch (e) { bus.emit('toast', e.message || 'That file could not be read.'); }
    file.value = '';
  };
}
export function refreshTools() {
  if (A.view !== 'tools') return;
  const nums = document.getElementById('gpsnums'), btns = document.getElementById('gpsbtns'), m = document.getElementById('measurecard');
  if (nums) nums.innerHTML = gpsNums();
  if (btns) { const b = gpsBtns(); if (btns.dataset.sig !== b.sig) { btns.dataset.sig = b.sig; btns.innerHTML = b.html; } }
  if (m) m.innerHTML = measureCard();
}

// ---------- Info ----------
function renderInfo(root) {
  const H = D.home;
  const ferries = A.seq.flatMap((it, k) => it.st.ferries.map(f => ({ f, it, k })));
  const tunnels = A.seq.flatMap((it, k) => it.st.tunnels.map(t => ({ t, it, k }))).filter(x => x.t.len >= 500).sort((a, b) => b.t.len - a.t.len);
  const gaps = P.ready ? foodGaps(A.seq).slice(0, 6) : null;
  const where = p => `stage ${A.seq[p.i].n} km ${Math.round(p.km)}`;
  root.innerHTML = `
    <div class="h"><h2>Getting home from Nordkapp</h2></div>
    <ol class="pad" style="margin:0;padding-left:36px;padding-top:4px">${H.steps.map(s => `<li style="margin:4px 0">${esc(s)}</li>`).join('')}</ol>
    <ul class="note info">
      <li>Call a bike shop in Alta two to three weeks ahead and ask them to save one carton per bike. Confirm when you ride through on the way north.</li>
      <li>If the bus cannot take the bikes, the coastal express from Honningsvåg to Tromsø does, for 250 kr per bike.</li>
    </ul>
    <div class="pad btns"><button class="btn" data-act="show-home">Show it on the map</button></div><hr class="sep">

    <div class="h"><h2>Ferries on your route</h2><span class="aside">${ferries.filter(x => !x.f.bus).length}</span></div>
    <table class="plan"><tbody>${ferries.map(x => `<tr><td class="n">${x.it.n}</td><td class="st"><button type="button" data-act="ferry" data-i="${x.k}" data-name="${esc(x.f.n)}">${esc(x.f.n)}</button></td><td>${x.f.bus ? 'bus' : (x.f.len >= 10 ? Math.round(x.f.len) : x.f.len) + ' km'}</td></tr>`).join('')}</tbody></table>
    <p class="pad small muted" style="margin:0">Tap a crossing for the next departures. Passengers ride free on most public road ferries, but check that a bike counts.</p><hr class="sep">

    <div class="h"><h2>Long tunnels</h2><span class="aside">${tunnels.length} over 500 m</span></div>
    ${tunnels.length ? `<table class="plan"><tbody>${tunnels.slice(0, 40).map(x => `<tr><td class="n">${x.it.n}</td><td class="st"><button type="button" data-act="goto" data-i="${x.k}" data-ll="${x.t.ll.join(',')}">${esc(x.t.n)}</button></td><td>${(x.t.len / 1000).toFixed(1)} km${x.t.own ? '<br><span class="wk">own bike lane</span>' : x.t.lit === false ? '<br><span class="wk">not lit</span>' : ''}</td></tr>`).join('')}</tbody></table>`
      : '<p class="pad muted" style="margin:0">None on this choice of route, or the tunnel list has not loaded.</p>'}
    <p class="pad small muted" style="margin:0">From OpenStreetMap. Lights on and a reflective vest in every tunnel. Tunnel rules change, so check vegkart.no before you go.</p><hr class="sep">

    <div class="h"><h2>Longest stretches without a shop</h2></div>
    ${gaps === null ? '<p class="pad muted" style="margin:0">Loading the shop list…</p>' : gaps.length ? `<table class="plan"><tbody>${gaps.map(g => `<tr><td class="n">${Math.round(g.km)} km</td><td class="st"><button type="button" data-act="select" data-i="${g.from.i}" data-fly="1" data-open="1">From ${esc(where(g.from))} to ${esc(where(g.to))}</button></td></tr>`).join('')}</tbody></table>`
      : '<p class="pad muted" style="margin:0">No stretch longer than 40 km.</p>'}
    <p class="pad small muted" style="margin:0">Counts grocery shops within 1.5 km of the route in OpenStreetMap. Opening hours are not checked, and small shops close early and on Sundays.</p><hr class="sep">

    <div class="h"><h2>Camping and safety</h2></div>
    <ul class="pad" style="margin:0;padding-left:34px;padding-top:4px">
      <li>You may camp on uncultivated land for up to two nights in one place, at least 150 m from the nearest house or cabin.</li>
      <li>No open fires in or near forest from 15 April to 15 September.</li>
      <li>Emergency numbers: 113 ambulance, 112 police, 110 fire. Out-of-hours doctor: 116 117.</li>
      <li>The free app Hjelp 113 sends your position when you call.</li>
    </ul><hr class="sep">

    <div class="h"><h2>About the data</h2></div>
    <div class="pad small" style="padding-top:4px">
      <p style="margin:0 0 8px">The track was routed with BRouter on OpenStreetMap data and follows the bicycle bans that are mapped there. A check of every leg in December 2026 found no road or tunnel where cycling is banned, only a few short places where the bike is walked. They are marked in the road book. Distances leave out ferries. Climbing is the router's own figure. It leaves out bumps of a few metres, so a bike computer may show somewhat more. Gravel means roads tagged as unpaved.</p>
      <p style="margin:0 0 8px">Not checked on the ground: ferry timetables for 2027, opening dates of mountain roads, road surfaces, opening hours, and whether cabins are open.</p>
      <p style="margin:0 0 8px">Maps © Kartverket. Places and tunnels © OpenStreetMap contributors. Weather from MET Norway. Departures from Entur. Data built ${esc(D.built)}.</p>
      <p style="margin:0"><a href="../RUTE.html">The full written plan</a>, <a href="../kart.html">the earlier map</a>.</p>
    </div>`;
}

// ---------- clicks ----------
export function initViews() {
  const root = document.getElementById('view');
  root.addEventListener('click', e => {
    const el = e.target.closest('[data-act]');
    if (!el || el.disabled) return;
    const act = el.dataset.act;
    if (A.view === 'stage' && stageAction(act, el)) return;
    switch (act) {
      case 'select': bus.emit('select', { i: +el.dataset.i, fly: !!el.dataset.fly, open: !!el.dataset.open || A.view === 'stage' }); break;
      case 'variant': bus.emit('variant', { id: el.dataset.id, on: el.getAttribute('aria-pressed') !== 'true' }); break;
      case 'gravel': bus.emit('gravel', el.getAttribute('aria-pressed') !== 'true'); break;
      case 'rest': {
        const set = restSet(), n = el.dataset.name;
        if (set.has(n)) set.delete(n); else set.add(n);
        S.rest = [...set]; save(); bus.emit('dates'); break;
      }
      case 'rest-reset': S.rest = null; save(); bus.emit('dates'); break;
      case 'ics': download('oslo-lindesnes-nordkapp.ics', ics(), 'text/calendar'); break;
      case 'csv': download('oslo-lindesnes-nordkapp-plan.csv', '\ufeff' + csv(), 'text/csv'); break;
      case 'gpx-all': downloadRouteGpx(); break;
      case 'copylink':
        (navigator.clipboard ? navigator.clipboard.writeText(location.href) : Promise.reject()).then(() => bus.emit('toast', 'Link copied. It opens the route with the same choices.'),
          () => bus.emit('toast', 'Copy the address from the address bar. It carries your route choices.'));
        break;
      case 'backup': download('oslo-lindesnes-nordkapp-backup.json', exportState(), 'application/json'); break;
      case 'restore': root.querySelector('#restorefile').click(); break;
      case 'locate': bus.emit('locate'); break;
      case 'locate-stop': bus.emit('locate-stop'); break;
      case 'gps-open': if (A.gps && A.gps.i != null) bus.emit('select', { i: A.gps.i, open: true }); break;
      case 'measure-alt': measureAlt(el.dataset.w, +el.dataset.k); break;
      case 'measure': bus.emit('measure-toggle'); break;
      case 'offline-overview': bus.emit('offline-overview', document.getElementById('offstat')); break;
      case 'offline-clear': bus.emit('offline-clear', document.getElementById('offstat')); break;
      case 'install': bus.emit('install'); break;
      case 'show-home': bus.emit('show-home'); break;
      case 'ferry': bus.emit('ferry', { i: +el.dataset.i, f: { n: el.dataset.name } }); break;
      case 'goto': { const [la, lo] = el.dataset.ll.split(',').map(Number); bus.emit('goto', { i: +el.dataset.i, lat: la, lon: lo }); break; }
    }
  });
}
