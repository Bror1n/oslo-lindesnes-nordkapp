// The Stage tab: numbers, elevation profile, what the day holds, and the road book.
import { A } from './app.js';
import { S, save } from './state.js';
import { D, posAt, stagePois, P } from './data.js';
import { bus } from './bus.js';
import { esc, num, dLong, dShort, hm, hours, todayYmd, ymdOslo } from './fmt.js';
import { rideHours, daylight, clockAt, sunText } from './plan.js';
import { makeProfile, SLOPE_LEGEND } from './profile.js';
import { buildBook, GROUPS } from './roadbook.js';
import { symbolHtml, ONE } from './icons.js';
import { stageWeather, forecastRange } from './weather.js';
import { departures } from './ferries.js';
import { downloadStageGpx } from './exporters.js';
import * as M from './map.js';

let prof = null, wxDay = null, openFerry = null;
const phone = () => matchMedia('(max-width:860px)').matches;

// The note field is stored a moment after the last keystroke, and at once when the view is redrawn or the app goes
// to the background. Waiting for the field to lose focus is not enough on a phone: the app can be closed while it has it.
let noteEl = null, noteKey = null, noteTimer = null;
export function flushNote() {
  clearTimeout(noteTimer); noteTimer = null;
  if (!noteEl || noteKey == null) return;
  const v = noteEl.value.trim(), had = S.notes[noteKey] || '';
  if (v === had) return;
  if (v) S.notes[noteKey] = v; else delete S.notes[noteKey];
  save();
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushNote(); });
window.addEventListener('pagehide', flushNote);

function facts(st) {
  const cell = (v, unit, label) => `<div><dd>${v}${unit ? `<small>${unit}</small>` : ''}</dd><dt>${label}</dt></div>`;
  return `<dl class="facts">${cell(num(st.km), 'km', 'distance')}${cell(num(st.asc), 'm', 'climbing')}${cell(num(st.desc), 'm', 'descent')}${
    st.unp >= 0.5 ? cell(num(st.unp), 'km', 'gravel') : ''}${cell(hours(rideHours(st)), '', 'riding time')}</dl>`;
}

export function renderStage(root) {
  flushNote(); noteEl = null; noteKey = null;
  if (prof) { prof.destroy(); prof = null; }
  if (A.sel == null || !A.seq[A.sel]) {
    root.innerHTML = `<div class="empty"><h2>No stage open</h2><p>Pick a stage in the Route list, or tap the line on the map.</p>
      <div class="btns"><button class="btn primary" data-act="select" data-i="0" data-fly="1">Open stage 1</button></div></div>`;
    return;
  }
  const it = A.seq[A.sel], st = it.st, date = it.date;
  const notes = D.notes[st.name] || [];
  const dl = daylight(st, date);
  const arrive = clockAt(st, date, st.km);
  const done = S.done[st.name];
  const tags = [it.alt ? `<span class="chip" style="background:var(--route2);color:#fff">${esc(it.alt.title)}</span>` : '',
    it.gm ? '<span class="chip gravel">Gravel mode route</span>' : '',
    done ? `<span class="chip done">Ridden ${esc(dShort(done))}</span>` : ''].filter(Boolean).join('');
  root.innerHTML = `
    <div class="stagehead">
      <span class="kicker">Stage ${it.n} of ${A.seq.length}, ${esc(dLong(date))}</span>
      <div class="nav">
        <button class="iconbtn" data-act="select" data-i="${A.sel - 1}" data-fly="1" aria-label="Previous stage" ${A.sel === 0 ? 'disabled' : ''}><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        <button class="iconbtn" data-act="select" data-i="${A.sel + 1}" data-fly="1" aria-label="Next stage" ${A.sel === A.seq.length - 1 ? 'disabled' : ''}><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
      </div>
      <h2>${esc(st.from)} – ${esc(st.to)}</h2>
      ${st.via ? `<span class="via">${esc(st.via)}</span>` : ''}
    </div>
    ${tags ? `<div class="tags">${tags}</div>` : ''}
    ${facts(st)}
    ${notes.length ? `<ul class="note">${notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
    <hr class="sep">
    <div class="profile"><div class="read"></div><canvas aria-label="Elevation profile of the stage"></canvas></div>
    <div class="legend">${SLOPE_LEGEND.map(([c, t]) => `<span><i style="background:${c}"></i>${t}</span>`).join('')}<span><i class="hatch"></i>gravel</span></div>
    <div class="daybox">
      <div><div class="k">Sun up and down</div><div class="v">${sunText(dl, hm)}</div></div>
      <div><div class="k">Leave ${String(S.speed.startHour).padStart(2, '0')}:00, riding time only</div><div class="v">in by ${hm(arrive)}</div></div>
      <div><div class="k">Highest point</div><div class="v">${num(st.hi)} m at km ${Math.round(st.hiKm)}</div></div>
      <div><div class="k">Forecast</div><div class="v"><button class="btn" data-act="wx" style="min-height:30px;padding:0 10px">Show weather</button></div></div>
    </div>
    <div id="wx"></div>
    <div class="h"><h2>Along the way</h2><span class="aside">tap a row to see it on the map</span></div>
    <div class="filters" role="group" aria-label="Show in the road book">${GROUPS.map(g => `<button type="button" data-act="book" data-g="${g.id}" aria-pressed="${!!S.book[g.id]}">${g.label}</button>`).join('')}</div>
    <ol class="book" id="book"></ol>
    <hr class="sep">
    <div class="pad">
      <label class="field">My notes for this stage<textarea id="note" placeholder="Where to sleep, who to call, what to remember">${esc(S.notes[st.name] || '')}</textarea></label>
      <div class="btns" style="margin-top:12px">
        <button class="btn ${done ? '' : 'primary'}" data-act="done">${done ? 'Mark as not ridden' : 'Mark as ridden'}</button>
        <button class="btn" data-act="gpx">GPX for this stage</button>
        <button class="btn" data-act="offline">Save map for offline</button>
        <button class="btn" data-act="fit">Show on map</button>
      </div>
      <p class="small muted" id="offmsg" style="margin:10px 0 0"></p>
    </div>`;
  prof = makeProfile(root.querySelector('.profile'), (km, p) => { if (km == null) M.setCursor(null); else M.setCursor(p.lat, p.lon); });
  prof.setStage(st);
  renderBook();
  noteEl = root.querySelector('#note'); noteKey = st.name;
  noteEl.addEventListener('input', () => { clearTimeout(noteTimer); noteTimer = setTimeout(flushNote, 700); });
  noteEl.addEventListener('change', flushNote);
  // during the trip the forecast is worth showing straight away
  const [f0, f1] = forecastRange();
  if (date >= f0 && date <= f1) showWeather(date);
  if (A.gps && A.gps.i === A.sel) prof.setCursor(A.gps.km);
}

export function setProfileCursor(km, pin) { if (prof) prof.setCursor(km, pin); }

function renderBook() {
  const el = document.getElementById('book');
  if (!el || A.sel == null) return;
  const st = A.seq[A.sel].st;
  const items = buildBook(st, S.book);
  el.innerHTML = items.map((b, i) => {
    const sym = b.kind === 'end' || b.kind === 'top' || b.kind === 'climb' || b.kind === 'walk' ? `<span class="dot"${b.kind !== 'end' ? ' style="width:12px;height:12px;left:5px;top:11px;border-width:2px"' : ''}></span>` : symbolHtml(b.kind);
    const body = `<span class="t">${esc(b.t)}${b.off ? ` <span class="off">${esc(b.off)}</span>` : ''}</span>${b.x ? `<span class="x">${esc(b.x)}</span>` : ''}`;
    const folds = b.ferry || (b.members && b.members.length > 1);          // rows that open a list under themselves
    return `<li class="s-${b.surface}${b.kind === 'end' ? ' end' : ''}${b.kind === 'ferry' ? ' boat' : ''}" data-b="${i}"><span class="km">${b.km >= 99.95 ? Math.round(b.km) : b.km.toFixed(1)}</span><span class="rail">${sym}</span>` +
      `<button type="button" class="body" data-act="bookrow" data-b="${i}"${folds ? ' aria-expanded="false"' : ''}>${body}</button><div class="more"></div></li>`;
  }).join('');
  el._items = items;
  if (P.stale) el.insertAdjacentHTML('beforeend', '<li><span class="km"></span><span class="rail"></span><span class="body muted small">The app was updated while it was open. Reload it to see shops, water and campsites.</span></li>');
  else if (!P.ready) el.insertAdjacentHTML('beforeend', '<li><span class="km"></span><span class="rail"></span><span class="body muted small">Loading shops, water and campsites…</span></li>');
  if (openFerry) { const k = items.findIndex(b => b.ferry && b.ferry.n === openFerry); openFerry = null; if (k >= 0) showDepartures(k); }
}
// The box under a road book row, for what the row opens: the places in a group, departures, or details when there is no map.
function moreBox(i) {
  const li = document.querySelector(`#book li[data-b="${i}"]`);
  if (!li) return null;
  const btn = li.querySelector('button.body');
  if (btn && btn.hasAttribute('aria-expanded')) btn.setAttribute('aria-expanded', 'true');
  return li.querySelector('.more');
}

function bookRow(i) {
  const el = document.getElementById('book'), b = el._items[i], st = A.seq[A.sel].st;
  const down = () => { if (phone()) bus.emit('sheet', 'peek'); };       // make room for the map before it moves, so it centres on what is left free
  if (b.ferry) { showDepartures(i); M.flyTo(b.ll[0], b.ll[1], 11); return; }
  if (b.kind === 'climb' || b.kind === 'top' || b.kind === 'walk') {
    const p = posAt(st, b.km); M.setCursor(p.lat, p.lon); M.flyTo(p.lat, p.lon, 12); if (prof) prof.setCursor(b.km, true); return;
  }
  if (b.members && b.members.length > 1) {
    const box = moreBox(i), fresh = box && !box.querySelector('.sub');
    if (fresh) box.insertAdjacentHTML('beforeend', `<ul class="sub">${b.members.slice(0, 12).map(m =>
      `<li>${esc(m.p[3] || ONE[m.cat])}, km ${m.km.toFixed(1)}${m.off >= 200 ? `, ${m.off >= 1000 ? (m.off / 1000).toFixed(1) + ' km' : m.off + ' m'} off` : ''}</li>`).join('')}</ul>`);
    if (fresh && phone() && M.getMap()) return;            // on a phone the first tap opens the list, the next one shows the nearest on the map
  }
  const html = b.poi ? M.poiHtml(b.poi.p, b.poi.cat)
    : b.kind === 'sight' || b.kind === 'detour' ? `<h4>${esc(b.t)}</h4>${b.off ? `<span class="x">Detour, ${esc(b.off[0].toLowerCase() + b.off.slice(1))}</span>` : ''}<p>${esc(b.x)}</p>`
    : b.hut ? `<h4>${esc(b.t)}</h4><span class="x">${esc(b.x)}</span>${b.hut.w ? `<p><a href="${esc(b.hut.w)}" target="_blank" rel="noopener noreferrer">Cabin page on ut.no</a></p>` : ''}` : '';
  if (!M.getMap()) {                         // no map on this device: show the details in the list instead
    const box = html && moreBox(i);
    if (box && !box.querySelector('.detail')) box.insertAdjacentHTML('beforeend', `<div class="detail">${html}</div>`);
    return;
  }
  down();
  M.flyTo(b.ll[0], b.ll[1], b.kind === 'end' ? 12 : 13);
  if (html) M.showPopupAt(b.ll[0], b.ll[1], html);
}

async function showDepartures(i) {
  const el = document.getElementById('book'), b = el._items[i], it = A.seq[A.sel];
  const more = moreBox(i);
  if (!more) return;
  let box = more.querySelector('.depbox');
  if (!box) { more.insertAdjacentHTML('beforeend', '<div class="depbox x"></div>'); box = more.querySelector('.depbox'); }
  if (b.ferry.bus) { box.textContent = 'This is the bus through the tunnels. Check that it takes bikes.'; return; }
  box.textContent = 'Looking up departures…';
  // Ask for the planned day first, from a little before the planned arrival, but never from a time that has passed:
  // a rider who is running late wants the boats still to come. Timetables far ahead are often not published; then show today's.
  const now = new Date(), today = todayYmd();
  const want = new Date(clockAt(it.st, it.date, b.km).getTime() - 20 * 60000);
  const tries = [];
  if (want > now) tries.push({ when: want, day: it.date, label: `on ${dShort(it.date)}, around when you get there`, later: 'next day' });
  tries.push({ when: now, day: today, label: 'from now', later: 'tomorrow' });
  try {
    for (const t of tries) {
      const deps = await departures(b.ferry, t.when);
      if (!document.body.contains(box)) return;                        // the road book was redrawn meanwhile
      if (!deps.length) continue;
      const first = deps[0];
      box.innerHTML = `${t !== tries[0] ? `The timetable for ${esc(dShort(it.date))} is not published yet. ` : ''}Departures ${esc(t.label)}, crossing ${first.min} min${first.op ? ', ' + esc(first.op) : ''}:
        <ul class="deps">${deps.slice(0, 8).map(d => `<li>${hm(d.dep)}${ymdOslo(d.dep) !== t.day ? ` <small>${t.later}</small>` : ''}</li>`).join('')}</ul>
        <span class="small">${esc(first.from)} to ${esc(first.to)}. Timetable from Entur, and it can change before you go.</span>`;
      return;
    }
    box.textContent = 'No departures found in the next 24 hours. This crossing may be seasonal.';
  } catch (e) {
    if (document.body.contains(box)) box.textContent = navigator.onLine === false ? 'You are offline, so departures cannot be looked up.' : 'Could not reach the timetable service. Try again in a moment.';
  }
}

const ARROW = deg => `<svg class="arrow" viewBox="0 0 16 16" style="transform:rotate(${Math.round(deg)}deg)" aria-hidden="true"><path d="M8 1.5 12.5 13 8 10.4 3.5 13Z" fill="currentColor"/></svg>`;
async function showWeather(day) {
  const box = document.getElementById('wx');
  if (!box || A.sel == null) return;
  const it = A.seq[A.sel], st = it.st;
  const [f0, f1] = forecastRange();
  wxDay = day || (it.date >= f0 && it.date <= f1 ? it.date : f0);
  const days = [];
  for (let d = f0, k = 0; d <= f1 && k < 9; k++) { days.push(d); const nd = new Date(d + 'T12:00:00Z'); nd.setUTCDate(nd.getUTCDate() + 1); d = nd.toISOString().slice(0, 10); }
  box.className = 'wx';
  box.innerHTML = `<div class="pad" style="padding-bottom:6px"><label class="field" style="max-width:260px">Forecast for
    <select id="wxday">${days.map(d => `<option value="${d}" ${d === wxDay ? 'selected' : ''}>${esc(dShort(d))}${d === it.date ? ' (planned day)' : d === f0 ? ' (today)' : ''}</option>`).join('')}</select></label></div>
    <p class="pad small muted" style="padding-top:0">Loading the forecast…</p>`;
  box.querySelector('#wxday').onchange = e => showWeather(e.target.value);
  try {
    const rows = await stageWeather(st, wxDay);
    if (document.getElementById('wx') !== box || wxDay !== box.querySelector('#wxday').value) return;
    const ok = rows.filter(r => !r.missing);
    if (!ok.length) { box.querySelector('p').textContent = 'No forecast for that day yet.'; return; }
    const avg = ok.reduce((a, r) => a + r.along, 0) / ok.length;
    const verdict = Math.abs(avg) < 1.5 ? 'Little wind help or hindrance' : avg > 0 ? `Mostly tailwind, about ${avg.toFixed(0)} m/s` : `Mostly headwind, about ${Math.abs(avg).toFixed(0)} m/s`;
    const wind = r => { const c = r.along; return Math.abs(c) < 1.5 ? 'cross' : c > 0 ? `<span class="tail">tail ${c.toFixed(0)}</span>` : `<span class="head">head ${Math.abs(c).toFixed(0)}</span>`; };
    box.querySelector('p').outerHTML = `<table><thead><tr><th>Where</th><th>When</th><th>Weather</th><th>°C</th><th>Wind m/s</th></tr></thead><tbody>${rows.map(r => r.missing
      ? `<tr><td>km ${Math.round(r.km)}</td><td>${hm(r.when)}</td><td colspan="3" class="muted">no forecast</td></tr>`
      : `<tr><td>km ${Math.round(r.km)}</td><td>${hm(r.when)}</td><td>${esc(r.text)}${r.rain ? `<br><span class="small muted">${r.rain.toFixed(1)} mm in ${r.hours} h</span>` : ''}</td><td>${Math.round(r.temp)}</td><td>${ARROW(r.wd + 180)} ${r.ws.toFixed(0)}<br><span class="small">${wind(r)}</span></td></tr>`).join('')}</tbody></table>
      <p class="pad small muted" style="margin:0">${verdict}. Times assume you leave at ${String(S.speed.startHour).padStart(2, '0')}:00. Forecast from MET Norway.</p>`;
  } catch (e) {
    const p = box.querySelector('p');
    if (p) p.textContent = navigator.onLine === false ? 'You are offline, so there is no forecast.' : 'The forecast could not be loaded. Try again in a moment.';
  }
}

// actions that belong to this view; returns true when it handled the click
export function stageAction(act, el) {
  if (A.sel == null) return false;
  const it = A.seq[A.sel], st = it.st;
  if (act === 'book') { S.book[el.dataset.g] = !S.book[el.dataset.g]; save(); el.setAttribute('aria-pressed', !!S.book[el.dataset.g]); renderBook(); return true; }
  if (act === 'bookrow') { bookRow(+el.dataset.b); return true; }
  if (act === 'wx') { showWeather(); return true; }
  if (act === 'done') { if (S.done[st.name]) delete S.done[st.name]; else S.done[st.name] = todayYmd(); save(); bus.emit('render'); return true; }
  if (act === 'gpx') { downloadStageGpx(it); return true; }
  if (act === 'fit') { if (phone()) bus.emit('sheet', 'peek'); M.fitStage(st); return true; }
  if (act === 'offline') { bus.emit('offline-stage', { it, msg: document.getElementById('offmsg') }); return true; }
  if (act === 'offline-detail') { bus.emit('offline-stage', { it, msg: document.getElementById('offmsg'), detail: true }); return true; }
  return false;
}
export function openFerryRow(name) { openFerry = name; renderBook(); }
bus.on('pois', () => { if (A.view === 'stage') renderBook(); });
