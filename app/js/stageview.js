// The Stage tab: numbers, elevation profile, what the day holds, and the road book.
import { A, isSheet } from './app.js';
import { S, save } from './state.js';
import { D, posAt, stagePois, P } from './data.js';
import { bus } from './bus.js';
import { esc, num, dLong, dShort, dWk, hm, hours, todayYmd, ymdOslo, daysBetween, osloTime, addDays, farText, legName } from './fmt.js';
import { boatDay, fittedClock, takeBoat } from './boats.js';
import { rideHours, daylight, dayClock, leaveMin, sunText, seasonNotes } from './plan.js';
import { makeProfile, SLOPE_LEGEND } from './profile.js';
import { buildBook, GROUPS, hoursLine, noteText, dayNotes, foodGaps } from './roadbook.js';
import { symbolHtml, ONE } from './icons.js';
import { stageWeather, forecastRange, windWords, weatherLine, keepWeather, keptWeather, rowWarn, stageAlerts, alertText } from './weather.js';
import { departures } from './ferries.js';
import { downloadStageGpx } from './exporters.js';
import * as M from './map.js';
import { rideHtml, tracking, offPlan } from './ride.js';
import { hoursOn } from './hours.js';
import { nightSpots, boatsBefore, clockKm } from './ahead.js';
import { stillSaved, stageSet, offlineBase } from './offline.js';

let prof = null, wxDay = null, wxShown = false;
// The ferry row whose departures are open (by name, for one stage). The road book is drawn again when the places arrive
// and when the boats have been fitted into the day: the row then opens again, so that what was asked for stays on screen.
let openFerry = null, openFerryAt = null, ferryJump = false;
const phone = isSheet;

// The note field is stored a moment after the last keystroke, and at once when the view is redrawn or the app goes
// to the background. Waiting for the field to lose focus is not enough on a phone: the app can be closed while it has it.
let noteEl = null, noteKey = null, noteTimer = null;
// Only what was typed is written. A field that was merely on screen must not overwrite a note that changed behind it
// (a backup restored, another window of the app).
let noteDirty = false;
export function flushNote() {
  clearTimeout(noteTimer); noteTimer = null;
  if (!noteEl || noteKey == null || !noteDirty) return;
  noteDirty = false;
  const v = noteEl.value.trim(), had = S.notes[noteKey] || '';
  if (v === had) return;
  if (v) S.notes[noteKey] = v; else delete S.notes[noteKey];
  save();
  const sign = document.getElementById('notestate');
  if (sign && document.body.contains(noteEl)) sign.textContent = v ? 'Saved on this phone.' : 'Note removed.';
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
    const today = todayYmd(), c = A.cal.find(x => x.date === today);
    if (c && c.type === 'rest') { renderRest(root, c); return; }
    const first = A.cal[0].date, n = daysBetween(today, first);
    root.innerHTML = `<div class="empty"><h2>No stage open</h2><p>${today < first ? `The trip starts ${n === 1 ? 'tomorrow' : 'in ' + n + ' days'}. ` : ''}Pick a stage in the Route list, or tap the line on the map.</p>
      <div class="btns"><button class="btn primary" data-act="select" data-i="0" data-fly="1">Open stage 1</button></div></div>`;
    return;
  }
  const it = A.seq[A.sel], st = it.st, date = it.date, today = todayYmd();
  clk = stageClock(it); wasRiding = riding(); wxShown = false;
  // the day the stage is ridden: the planned one, or today for a rider who is on it now
  const day = dayOf(it);
  const hand = D.notes[st.name] || [], tn = tunnelNote(st, hand), notes = tn ? [...hand, tn] : hand, season = seasonNotes(st, day);
  const dl = daylight(st, day);
  const [f0, f1] = forecastRange(), inRange = day >= f0 && day <= f1;
  const own = S.leave && typeof S.leave[st.name] === 'number';
  const restNow = A.cal.find(c => c.date === today && c.type === 'rest');
  const lead = [restNow ? `<button type="button" class="link" data-act="today">Today is a rest day in ${esc(restNow.after.st.to)}. Back to it</button>` : '',
    riding() && offPlan() ? `You are riding this stage today, not on ${esc(dShort(date))} as planned. The boats, the shops and the forecast here are for today. <button type="button" class="link" data-act="replan" data-i="${A.sel}">Move the plan to today</button>` : ''].filter(Boolean);
  const stepper = clk.from ? '' : ` <span class="step"><button type="button" data-act="leave" data-d="-30" aria-label="Leave half an hour earlier">−</button><button type="button" data-act="leave" data-d="30" aria-label="Leave half an hour later">+</button>${
    own ? '<button type="button" class="link" data-act="leave" data-d="0">as planned</button>' : ''}</span>`;
  const done = S.done[st.name];
  const tags = [it.alt ? `<span class="chip" style="background:var(--route2);color:#fff">${esc(it.alt.title)}</span>` : '',
    it.gm ? '<span class="chip gravel">Gravel mode route</span>' : '',
    done ? `<span class="chip done">Ridden ${esc(dShort(done))}</span>` : '',
    S.maps[st.name] ? `<span class="chip">${S.maps[st.name].f ? 'map partly saved' : 'map saved'}</span>` : ''].filter(Boolean).join('');
  root.innerHTML = `
    <div id="ridestrip">${rideStrip()}</div>
    <div class="stagehead">
      <span class="kicker">${date === todayYmd() ? 'Today: stage' : 'Stage'} ${it.n} of ${A.seq.length}, ${esc(dLong(date))}</span>
      <div class="nav">
        <button class="iconbtn" data-act="select" data-i="${A.sel - 1}" data-fly="1" aria-label="Previous stage" ${A.sel === 0 ? 'disabled' : ''}><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        <button class="iconbtn" data-act="select" data-i="${A.sel + 1}" data-fly="1" aria-label="Next stage" ${A.sel === A.seq.length - 1 ? 'disabled' : ''}><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
      </div>
      <h2>${esc(legName(st))}</h2>
      ${st.via && st.from !== st.to ? `<span class="via">${esc(st.via)}</span>` : ''}
    </div>
    ${lead.map(t => `<p class="pad small" style="margin:0;padding-top:6px;padding-bottom:0">${t}</p>`).join('')}
    ${tags ? `<div class="tags">${tags}</div>` : ''}
    ${facts(st)}
    ${notes.length || season.length ? `<ul class="note">${season.map(n => `<li><b>${esc(n)}</b></li>`).join('')}${notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
    <ul class="note alert" id="alerts"></ul>
    <ul class="note" id="daynotes"></ul>
    <div id="todaybox"></div>
    ${S.notes[st.name] ? `<ul class="note mine"><li><button type="button" data-act="note-edit" aria-label="My note. Edit it"><span class="muted">My note:</span> ${esc(S.notes[st.name].length > 220 ? S.notes[st.name].slice(0, 220) + '…' : S.notes[st.name])}</button></li></ul>` : ''}
    <hr class="sep">
    <div class="profile"><div class="read"></div><canvas role="img" aria-label="Elevation profile: ${Math.round(st.km)} km, ${num(st.asc)} m of climbing, highest point ${num(st.hi)} m at km ${Math.round(st.hiKm)}. The climbs are listed under Along the way."></canvas></div>
    <div class="legend">${SLOPE_LEGEND.map(([c, t]) => `<span><i style="background:${c}"></i>${t}</span>`).join('')}<span><i class="hatch"></i>gravel</span><span><i style="background:var(--ink);height:6px"></i>tunnel</span><span><i class="brk"></i>climb</span></div>
    <div class="daybox">
      <div><div class="k">Sun up and down</div><div class="v">${sunText(dl, hm)}</div></div>
      <div><div class="k">${clk.from ? (riding() ? 'From where you are now' : `Leaving now, ${hm(clk.start)}`) : `Leave ${hm(clk.start)}`}${stepper}</div><div class="v" id="inby">${inbyHtml()}</div><div class="k" id="inby2">${esc(splitText())}</div></div>
      <div><div class="k">Highest point</div><div class="v">${num(st.hi)} m at km ${Math.round(st.hiKm)}</div></div>
      <div><div class="k">${inRange ? 'Forecast' : `Forecast from ${esc(dShort(addDays(day, -8)))}`}</div><div class="v"><button class="btn sm" data-act="wx">${inRange ? 'Show weather' : 'Weather there today'}</button></div><div class="k" id="wxsum"></div></div>
    </div>
    <div id="wx"></div>
    <div id="boats"></div>
    <div class="h"><h2>Along the way</h2><span class="aside">tap a row to see it on the map</span></div>
    <div class="filters" role="group" aria-label="Show along the way">${GROUPS.map(g => `<button type="button" data-act="book" data-g="${g.id}" aria-pressed="${!!S.book[g.id]}">${g.label}</button>`).join('')}</div>
    <ol class="book" id="book"></ol>
    <div id="night"></div>
    <hr class="sep">
    <div class="pad">
      <label class="field">My notes for this stage<textarea id="note" placeholder="Where to sleep, who to call, what to remember">${esc(S.notes[st.name] || '')}</textarea></label>
      <p class="small muted" id="notestate" role="status" style="margin:4px 0 0;min-height:1.3em"></p>
      <div class="btns" style="margin-top:8px">
        <button class="btn ${!done && date <= todayYmd() ? 'primary' : ''}" data-act="done">${done ? 'Mark as not ridden' : 'Mark as ridden'}</button>
        <button class="btn" data-act="gpx">GPX for this stage</button>
        <button class="btn" data-act="offline">${S.maps[st.name] ? 'Save the map again' : `Save map for offline (about ${Math.max(1, Math.round(stageSet(st, offlineBase()).length * 0.07))} MB)`}</button>
        <button class="btn" data-act="fit">Show on map</button>
      </div>
      <p class="small muted" id="offmsg" style="margin:10px 0 0">${A.offNote && A.offNote.name === st.name ? A.offNote.html : ''}</p>
      ${A.sel < A.seq.length - 1 ? `<button class="btn nextstage" data-act="select" data-i="${A.sel + 1}" data-fly="1"><span class="muted">Next:</span> stage ${A.seq[A.sel + 1].n}, ${esc(legName(A.seq[A.sel + 1].st))}</button>` : ''}
    </div>`;
  prof = makeProfile(root.querySelector('.profile'), (km, p) => { if (km == null) M.setCursor(null); else M.setCursor(p.lat, p.lon); });
  prof.setStage(st);
  renderBook(); renderDayNotes(); renderNight(); renderToday(); showAlerts(it, day);
  if (S.maps[st.name]) stillSaved(st, S.maps[st.name].b).then(ok => { if (!ok && S.maps[st.name]) { delete S.maps[st.name]; save(); if (A.sel != null && A.seq[A.sel].st === st) bus.emit('render'); } });
  noteEl = root.querySelector('#note'); noteKey = st.name;
  noteDirty = false;
  noteEl.addEventListener('input', () => { noteDirty = true; clearTimeout(noteTimer); noteTimer = setTimeout(flushNote, 700); const s = document.getElementById('notestate'); if (s) s.textContent = ''; });
  noteEl.addEventListener('change', flushNote);
  // during the trip the forecast is worth showing straight away
  if (inRange) showWeather(day);
  if (riding()) prof.setRider(A.gps.km);
  showBoats();
}

// The end of the day in words, for the day box and the Today box. When the last boat of the day at a crossing will have
// gone before the rider is there, there is no time to give: the day ends at that quay.
const quayOf = f => f.n.split(' – ')[0];
const lateText = () => `no boat from ${esc(quayOf(clk.late.f))} after ${hm(clk.late.arrive)}`;
const inbyHtml = () => (clk.late ? `<span class="warn">${lateText()}</span>` : `in by ${hm(clk.end)}`);
const inHtml = () => (clk.late ? `<span class="warn">${lateText()}</span>` : `in by <b>${hm(clk.end)}</b>`);
const splitText = () => [`riding ${hours(clk.ride)}`, clk.boat && !clk.late ? `boats ${hours(clk.boat)}` : '', clk.pause >= 0.02 ? `breaks ${hours(clk.pause)}` : ''].filter(Boolean).join(', ');
function paintClock() {
  const el = document.getElementById('inby'), el2 = document.getElementById('inby2'), ti = document.getElementById('tl-in');
  if (el) el.innerHTML = inbyHtml();
  if (el2) el2.textContent = splitText();
  if (ti) ti.innerHTML = inHtml();
}
// The boats of the day fitted into the plan: which departure the planned pace gives at each quay, the wait, and when the day then ends.
// Only for stages in the next two weeks, where the timetable is the real one.
const span = min => (min >= 60 ? `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')}` : `${min} min`);
let fitAt = 0;
async function showBoats() {
  const box = document.getElementById('boats');
  if (!box || A.sel == null) return;
  const sel = A.sel, it = A.seq[sel], st = it.st, today = todayYmd(), day = dayOf(it);
  const from = clk && clk.from;                          // on the day itself: from where the rider is, or from now when the planned morning has passed
  if (!st.ferries.some(f => !from || f.km >= from.km - 0.05) || day < today || daysBetween(today, day) > 14) {
    box.innerHTML = '';
    // every boat is behind the rider: the line in the Today box goes too
    if (from && tl.boats) { tlFor(st.name + day).boats = ''; if (!readyBusy) renderToday(); }
    return;
  }
  // a fitting that is done again during the ride keeps the old lines on screen until the new ones are in
  if (!box.firstChild) box.innerHTML = '<p class="pad small muted" style="margin:0">Fitting the boats into the day…</p>';
  fitAt = Date.now();
  let r;
  try { r = await boatDay(st, day, { from }); }
  catch (e) {            // the ferry rows below still offer departures
    // lines that are on screen from an earlier fitting stay: they are the best there is
    if (document.body.contains(box) && A.sel === sel && !box.querySelector('.boats')) box.innerHTML = e && e.hole ? '<p class="pad small muted" style="margin:0">No connection, and the boat times kept on the phone do not cover these hours.</p>' : '';
    return;
  }
  if (A.sel !== sel || !document.body.contains(box)) return;
  if (!r.legs.length) { box.innerHTML = ''; return; }
  const start = from ? (riding() ? 'from where you are now' : 'if you leave now') : `leaving ${hm(osloTime(day, leaveMin(st) / 60))}`;
  const same = l => l.later.filter(d => ymdOslo(d) === ymdOslo(l.dep));         // the list may run on into the next morning
  const onDay = (d, ref) => hm(d) + (ymdOslo(d) === ymdOslo(ref) ? '' : ` on ${dWk(ymdOslo(d))}`);          // a time on another day than the one it is read against says which
  const rows = r.legs.map((l, k) => {
    const name = `<b>${esc(l.f.n)}</b>`;
    if (l.after) return `<li>${name}<br><span class="muted">Not timed: it comes after a boat that has gone for the day.</span></li>`;
    if (l.unknown) return `<li>${name}<br>${l.f.bus ? 'A bus, not a boat.' : l.empty ? 'No departures found for that day: the timetable may not be out yet, or the crossing does not sail then.'
      : l.hole ? 'No connection, and the boat times kept on the phone do not cover the hour you are there.'
      : l.noanswer ? 'No answer from the timetable, and no boat times are kept on the phone for this crossing.' : 'No timetable for this crossing here.'} ${
      !l.f.bus && (D.ferryNotes || {})[l.f.n] ? esc(D.ferryNotes[l.f.n]) + ' ' : 'Check it yourself. '}You are there about ${hm(l.arrive)}.</li>`;
    if (l.none) return `<li>${name}<br>You are at the quay about ${hm(l.arrive)}. <span class="warn">${l.missed || l.next ? `<b>No more boats that day.</b>${l.missed ? ` The last one leaves at ${hm(l.missed.dep)}.` : ''}${l.next ? ` The next one is at ${onDay(l.next, l.arrive)}.` : ''}`
      : '<b>No departure found after that.</b> The crossing may run in season only, or on request. Check before you rely on it.'}</span></li>`;
    // the boat just missed: worth saying when leaving a little earlier in the morning would catch it
    const tip = k === 0 && !from && l.missed && l.missed.by <= 40 && l.wait >= 30
      ? `<br><span class="warn">The ${hm(l.missed.dep)} leaves ${l.missed.by} min before you get there. Leave by ${hm(new Date(osloTime(day, leaveMin(st) / 60).getTime() - (l.missed.by + 10) * 60000))} to catch it.</span>` : '';
    return `<li>${name}<br>At the quay about ${hm(l.arrive)}. Next boat <b class="n">${onDay(l.dep, l.arrive)}</b>${l.wait >= 10 ? `, a wait of ${span(l.wait)}` : ''}. Crossing ${span(l.cross)}.${
      same(l).length ? ` Then ${same(l).map(hm).join(', ')}.` : l.later.length ? ' <b>It is the last boat that day.</b>' : ''}${tip}</li>`;
  }).join('');
  box.innerHTML = `<div class="h"><h2>The boats ${day === today ? 'today' : 'on ' + esc(dShort(day))}</h2><span class="aside">${start}</span></div>
    <ul class="boats">${rows}</ul>
    <p class="pad small muted" style="margin:0;padding-top:8px">${r.kept ? `<b class="warn">No connection. These are the times as they were ${agoText(r.kept)}.</b> ` : ''}${
      !r.end ? '' : r.legs.some(l => l.empty) ? `<b style="color:var(--ink)">In by about ${hm(r.end)}</b> if that boat sails, with the usual allowance for it. `
      : r.rough ? `<b style="color:var(--ink)">In by about ${hm(r.end)}</b>, with the usual allowance where ${r.legs.some(l => l.hole || l.noanswer) ? 'the times are not known' : 'there is no timetable'}. `
      : `<b style="color:var(--ink)">In by about ${hm(r.end)}</b> with the boats, against ${hm(r.riding)} on riding time alone. `}Timetables from Entur. They can change, and a full boat or bad weather can add a wait.</p>`;
  tlFor(st.name + day).boats = r.legs.map(l => `${esc(l.f.n)} ${l.dep ? `<b>${hm(l.dep)}</b>${l.wait >= 30 ? ` (${span(l.wait)} wait)` : ''}` : l.none ? '<span class="warn">no boat left</span>' : ''}`.trim()).join(', ');
  const tb = document.getElementById('tl-boats');
  if (tb) tb.innerHTML = tl.boats;
  // With the real departures the rest of the day moves: the time you are in, what is open when you pass, and the hours the forecast is read for.
  clk = stageClock(it);
  paintClock();
  follow(it);
}
// What is on screen was worked out with a clock of the day (drawnWith: when the day ends, or that it does not). When
// the clock has moved by more than ten minutes since, the hours in the road book, the day's notes, the Shops line and
// the forecast are done again.
let drawnWith = null;
const clockMark = () => (clk.late ? 'late' + clk.late.f.km : clk.end.getTime());
function follow(it) {
  const now = clockMark(), day = dayOf(it);
  if (drawnWith === now || (typeof now === 'number' && typeof drawnWith === 'number' && Math.abs(now - drawnWith) <= 10 * 60000)) return;
  renderBook(); renderDayNotes();
  const ts = document.getElementById('tl-shops'); if (ts && P.ready && !P.stale) ts.innerHTML = shopsHtml(it);
  if (wxShown && wxDay === day) showWeather(wxDay);
}

export function setProfileCursor(km, pin) { if (prof) prof.setCursor(km, pin); }
export function setProfileRider(km) { if (prof) prof.setRider(km); }

// While the GPS is on and the rider is on the open stage: the numbers for the rest of the day, above everything else.
const riding = () => !!(tracking() && A.gps && A.gps.i != null && A.gps.i === A.sel);
function rideStrip() { return riding() ? `<div class="ridebox">${rideHtml({ list: 4 })}</div>` : ''; }
// The road book follows the rider: what lies behind is greyed, and a line marks where they are.
function markPassed() {
  const el = document.getElementById('book');
  if (!el || !el._items) return;
  const here = riding() ? A.gps.km : null;
  let mark = el.querySelector('li.here');
  if (here == null) { if (mark) mark.remove(); el.querySelectorAll('li.past').forEach(li => li.classList.remove('past')); return; }
  const rows = [...el.querySelectorAll('li[data-b]')];
  let next = null, prev = null;
  for (const li of rows) {
    const b = el._items[+li.dataset.b], past = b.km < here - 0.05 && b.kind !== 'end' || (b.kind === 'end' && b.km === 0 && here > 0.3);
    li.classList.toggle('past', !!past);
    if (past) prev = li; else if (!next) next = li;
  }
  if (!mark) { mark = document.createElement('li'); mark.className = 'here'; mark.innerHTML = '<span class="km"></span><span class="rail"><span class="me"></span></span><span class="body"></span><div class="more"></div>'; }
  mark.className = 'here ' + ((prev && [...prev.classList].find(c => c.startsWith('s-'))) || 's-paved');
  mark.querySelector('.km').textContent = here.toFixed(1);
  mark.querySelector('.body').textContent = `You are here, ${(A.seq[A.sel].st.km - here).toFixed(1)} km to go`;
  if (next) { if (mark.nextElementSibling !== next) el.insertBefore(mark, next); } else if (mark.parentNode !== el || el.lastElementChild !== mark) el.appendChild(mark);
}
// What was on screen when the view was last drawn: a rider on this stage, or not.
let wasRiding = false;
bus.on('ride', () => {
  if (A.view !== 'stage') return;
  const now = riding();
  if (now !== wasRiding && A.sel != null && document.getElementById('book')) {
    // Tracking has found the rider on this stage (or lost them, or was stopped). The day is then counted from where
    // they are, and the boats and the forecast with it: draw the view again, once. Not under someone who is typing.
    const el = document.activeElement;
    if (!(el && /^(TEXTAREA|INPUT|SELECT)$/.test(el.tagName))) { wasRiding = now; bus.emit('render'); return; }
  }
  const strip = document.getElementById('ridestrip');
  if (strip) strip.innerHTML = rideStrip();
  markPassed();
  if (now && A.sel != null && document.getElementById('inby')) {
    // as the ride goes on: the time you are in, what is still ahead (every kilometre), and every ten minutes the boats again
    const it = A.seq[A.sel];
    clk = stageClock(it); paintClock();
    const km = Math.floor(A.gps.km);
    if (km !== todayKm && !readyBusy) renderToday();
    follow(it);
    if (Date.now() - fitAt > 10 * 60000 && it.st.ferries.length) showBoats();
  }
});
// The kilometre the Today box was last drawn for, and whether "Get today ready" is at work in it (its message is not to be wiped).
let todayKm = -1, readyBusy = false;

// The day the open stage is ridden: its date in the plan, or today for a rider who is on it now, whatever the plan says.
const dayOf = it => (clk && clk.from && A.sel != null && A.seq[A.sel] === it ? todayYmd() : it.date);
// The same for opening hours: the day, and when the rider passes each km. from: the clock runs from where the rider is now.
function bookDay(it) { const c = clk && A.seq[A.sel] === it ? clk : dayClock(it.st, it.date); return { ymd: dayOf(it), km: it.st.km, clockAt: c.at, from: c.from || null, lateKm: c.late ? c.late.f.km : null }; }
// The clock of the open stage, with the boats as they were last looked up. A rider on this stage is timed from where
// they are (on a boat: from the far quay, when the boat is in); on the day itself, once the planned hour has passed,
// from now; else from the planned morning.
let clk = null;
function stageClock(it) {
  const st = it.st, today = todayYmd();
  if (riding() && A.seq[A.sel] === it) { const g = A.gps; return fittedClock(st, today, { km: g.fromKm != null ? g.fromKm : g.km, time: Math.max(Date.now(), g.landAt || 0) }); }
  if (it.date === today && !S.done[st.name]) {
    const now = Date.now(), plan = osloTime(today, leaveMin(st) / 60).getTime();
    if (now > plan + 5 * 60000 && now < plan + 8 * 3600000) return fittedClock(st, it.date, { km: 0, time: now });
  }
  return fittedClock(st, it.date);
}

// The morning's questions in a few lines, on the stage of today and of tomorrow: when you are in, the weather, the boats,
// the shops, the tunnels, where to sleep. Each line jumps to the place further down that has the whole story.
// For a rider who is on the way, the lines count what is still ahead.
function renderToday() {
  const el = document.getElementById('todaybox');
  if (!el || A.sel == null) return;
  const it = A.seq[A.sel], st = it.st, today = todayYmd(), day = dayOf(it), ahead = daysBetween(today, day);
  if (ahead < 0 || ahead > 1) { el.innerHTML = ''; return; }
  const line = (to, html, id) => `<button type="button" class="tl" data-act="jump" data-to="${to}"${id ? ` id="${id}"` : ''}>${html}</button>`;
  const rows = [], km0 = clk.from ? clk.from.km : 0;
  todayKm = riding() ? Math.floor(A.gps.km) : -1;
  const prev = A.sel > 0 ? A.seq[A.sel - 1] : null;
  if (ahead === 0 && prev && !S.done[prev.st.name] && !riding())
    rows.push(`<div class="tl ask">Stage ${prev.n}, ${esc(legName(prev.st))}: ridden? <button type="button" class="btn sm" data-act="done-prev">Yes, ridden</button></div>`);
  rows.push(line('daybox', `<b>${clk.from ? (riding() ? 'From here' : 'Leaving now') : 'Leave ' + hm(clk.start)}</b>, <span id="tl-in">${inHtml()}</span>`));
  // what the forecast and the boats said when they came in is kept (tl), so that a redraw of this box does not lose it
  const kept = tlFor(st.name + day);
  rows.push(line('wx', `<b>Weather</b> <span id="tl-wx">${kept.wx ? esc(kept.wx) : 'loading…'}</span>`));
  const cross = st.ferries.filter(f => f.km >= km0 - 0.05), nBus = cross.filter(f => f.bus).length, nBoat = cross.length - nBus;
  if (cross.length) rows.push(line('boats', `<b>${[nBoat ? plural(nBoat, 'boat') : '', nBus ? plural(nBus, 'bus', 'buses') : ''].filter(Boolean).join(' and ')}</b> <span id="tl-boats">${kept.boats || cross.map(f => esc(f.n)).join(', ')}</span>`));
  if (P.ready && !P.stale) {
    rows.push(line('book', shopsHtml(it), 'tl-shops'));
    const nights = nightSpots(A.sel).filter(o => !o.boat), camps = nights.filter(o => o.k === 'camp').length, huts = nights.filter(o => o.k === 'hut').length;
    rows.push(line('night', `<b>Tonight</b> ${nights.length ? [camps ? plural(camps, 'campsite') : '', huts ? plural(huts, 'cabin') : '', nights.length - camps - huts ? plural(nights.length - camps - huts, 'shelter') : ''].filter(Boolean).join(', ') + ` around ${esc(st.to)}` : `nothing mapped near ${esc(st.to)}`}`));
  }
  const tun = st.tunnels.filter(t => t.len >= 300 && t.km + t.len / 1000 > km0), len = t => (t.len >= 1000 ? (t.len / 1000).toFixed(1) + ' km' : t.len + ' m');
  if (tun.length) { const big = tun.slice().sort((a, b) => b.len - a.len)[0]; rows.push(line('book', `<b>${plural(tun.length, 'tunnel')}</b>${tun.length === 1 ? ` of ${len(big)}` : `, the longest ${len(big)}`} at km ${Math.round(big.km)}${
    tun.filter(t => t.sea && !t.note).map(t => `. ${esc(t.n)} goes ${t.sea} m under the sea, then up at ${esc(t.grade)}`).join('')}${
    tun.filter(t => t.note).map(t => `. <span class="warn">${esc(t.n)}: ${esc(t.note)}</span>`).join('')}${tun.some(t => t.ban && !t.note) ? '. <span class="warn">One is tagged as closed to bikes</span>' : ''}`)); }
  if (!S.done[st.name]) rows.push(`<div class="tl ask"><button type="button" class="btn sm" data-act="ready">Get ${ahead === 0 ? 'today' : 'tomorrow'} ready for no coverage</button><span class="small muted" id="readymsg" role="status">${
    readyNote(st, day)}</span></div>`);
  // a day off is taken in the town where the riders are: where the stage before ended (this stage may begin across a boat)
  if (ahead === 0 && !S.done[st.name] && !riding()) rows.push(`<div class="tl ask"><span class="muted">Not riding today?</span> <button type="button" class="link" data-act="stay">Stay a day in ${esc(prev ? prev.st.to : st.from)}</button></div>`);
  el.innerHTML = `<div class="todaybox"><div class="tk">${ahead === 0 ? 'Today' : 'Tomorrow'}</div>${rows.join('')}</div>`;
}
// The Shops line of the Today box: what is open when the rider passes, on the way and where the stage ends. A shop
// whose hours are not known is counted apart, never as open, and a shop across a boat belongs to the shore it stands on.
function shopsHtml(it) {
  const st = it.st, day = bookDay(it), km0 = clk && clk.from ? clk.from.km : 0, all = st.ferries.length, nx = A.seq[A.sel + 1];
  const shop = p => p.cat === 'food' && p.off <= 1500;
  // (a shop on the far shore of a crossing is judged at the time after the boat)
  const here = stagePois(st).filter(shop).map(p => { const at = clockKm(st, p.km, p.p[0], p.p[1]); return { p, at, end: p.km >= st.km - 1.5 && boatsBefore(st, p.km, p.p[0], p.p[1]) === all, h: hoursLine(p.p, p.km, day, at) }; });
  // the town where the stage ends also has the shops on the first stretch of the next stage, as far as its first boat.
  // They are judged at the end of the day (after a last boat of this stage, too).
  const seen = new Set(here.map(q => q.p.p));
  const next = nx ? stagePois(nx.st).filter(p => shop(p) && p.km <= 1.5 && !seen.has(p.p) && boatsBefore(nx.st, p.km, p.p[0], p.p[1]) === 0).map(p => ({ p, at: st.km + 1, end: true, h: hoursLine(p.p, st.km, day, st.km + 1) })) : [];
  const late = day.lateKm, reach = q => late == null || q.at <= late + 0.05;          // with the last boat gone the day ends at that quay
  const way = here.filter(q => !q.end && q.p.km > Math.max(1.5, km0) && reach(q)), end = [...here.filter(q => q.end), ...next];
  const open = l => l.filter(q => q.h && q.h.state === 'open'), unk = l => l.filter(q => !q.h || q.h.state === 'unknown');
  const name = q => `${esc(q.p.p[3] || 'a shop')} at km ${Math.round(q.p.km)}${q.h && q.h.span ? ` (${q.h.span})` : ''}`;
  const wo = open(way), wu = unk(way), eo = open(end), eu = unk(end);
  const onWay = wo.length ? `${wo.length} open on the way, first ${name(wo[0])}${wu.length ? `, and ${wu.length} with hours not known` : ''}`
    : wu.length ? `none known to be open on the way, ${wu.length} with hours not known`
    : way.length ? '<span class="warn">none open on the way</span>' : 'none on the way';
  const atEnd = late != null ? `<span class="warn">${esc(st.to)} is not reached without that boat</span>`
    : eo.length ? `In ${esc(st.to)}: ${eo.length} open${eu.length ? `, ${eu.length} with hours not known` : ''}`
    : eu.length && eu.length === end.length ? `In ${esc(st.to)}: hours not known`
    : eu.length ? `<span class="warn">None known to be open in ${esc(st.to)} when you are in</span>, ${eu.length} with hours not known`
    : end.length ? `<span class="warn">None open in ${esc(st.to)} when you are in</span>` : `None in ${esc(st.to)}`;
  return `<b>Shops</b> ${onWay}. ${atEnd}`;
}
const plural = (n, one, many) => `${n} ${n === 1 ? one : many || one + 's'}`;
// What is already on the phone for a day: the map, the forecast.
function readyNote(st, ymd) {
  const m = S.maps[st.name], w = keptWeather(`${st.name}|${ymd}`);
  return [m ? (m.f ? 'Map partly saved' : 'Map saved') : '', w ? `forecast kept ${agoText(w.t)}` : ''].filter(Boolean).join(', ');
}
// What the forecast and the boats said for a stage and day, for the Today box.
const tl = { key: '', wx: '', boats: '' };
function tlFor(key) { if (tl.key !== key) { tl.key = key; tl.wx = ''; tl.boats = ''; } return tl; }

// A rest day: where you are, what is open in town, and what the next riding day brings.
let town = [];
function renderRest(root, c) {
  const it = c.after, st = it.st, k = A.seq.indexOf(it), nx = A.seq[k + 1], name = st.to;
  // the town is where the stage ended and where the next one begins, never the far side of a boat
  const pick = new Map();
  if (P.ready && !P.stale) for (const p of [...stagePois(st).filter(q => q.km >= st.km - 3 && boatsBefore(st, q.km, q.p[0], q.p[1]) === st.ferries.length),
    ...(nx ? stagePois(nx.st).filter(q => q.km <= 3 && boatsBefore(nx.st, q.km, q.p[0], q.p[1]) === 0) : [])])
    if (['food', 'bike', 'pharm', 'camp'].includes(p.cat) && p.off <= 2500 && !pick.has(p.p)) pick.set(p.p, p);
  // a few of each kind, the nearest first: in a large town the groceries alone would fill the list
  const some = { food: 5, bike: 3, pharm: 2, camp: 3 };
  town = Object.keys(some).flatMap(cat => [...pick.values()].filter(p => p.cat === cat).sort((a, b) => a.off - b.off).slice(0, some[cat]));
  const hrs = p => { const h = hoursOn((p.p[4] || {}).oh, c.date); return h ? (h.closed ? `closed ${dWk(c.date)}` : `${dWk(c.date)} ${h.text}`) : ''; };
  const row = (p, n) => `<button type="button" class="hit" data-act="town" data-k="${n}">${symbolHtml(p.cat).replace('class="ic"', '')}<span class="t">${esc(p.p[3] || ONE[p.cat])}</span><span class="x">${esc([p.p[3] ? ONE[p.cat] : '', hrs(p)].filter(Boolean).join(', '))}</span></button>`;
  const key = 'rest:' + name;
  const nBus = nx ? nx.st.ferries.filter(f => f.bus).length : 0, nBoat = nx ? nx.st.ferries.length - nBus : 0;
  root.innerHTML = `
    <div class="stagehead"><span class="kicker">Today, ${esc(dLong(c.date))}</span><h2 style="grid-column:1/3">Rest day in ${esc(name)}${c.of > 1 ? ` (${c.nth} of ${c.of})` : ''}</h2></div>
    <div class="pad btns" style="padding-top:8px"><button class="btn" data-act="town-map">Show ${esc(name)} on the map</button><button class="btn" data-act="rest-skip" data-name="${esc(name)}">Ride today after all</button></div>
    ${nx ? `<div class="h"><h2>${c.nth === c.of ? 'Tomorrow' : 'Next stage'}</h2><span class="aside">${esc(dShort(nx.date))}</span></div>
    <button type="button" class="row" data-act="select" data-i="${k + 1}" data-fly="1" data-open="1"><span class="num">${nx.n}</span><span class="nm">${esc(legName(nx.st))}</span>
      <span class="nums"><b>${Math.round(nx.st.km)}</b> km<br><b>${num(nx.st.asc)}</b> m</span><span class="meta"><span>about ${hours(rideHours(nx.st))} riding</span>${nBoat ? `<span class="chip ferry">${plural(nBoat, 'boat')}</span>` : ''}${nBus ? `<span class="chip ferry">${plural(nBus, 'bus', 'buses')}</span>` : ''}</span></button>
    <div class="pad btns"><button class="btn" data-act="offline-next" data-i="${k + 1}">Save the maps of the next 3 stages</button></div><p class="pad small muted" id="offmsg" style="margin:0;padding-top:0"></p>` : ''}
    <div class="h"><h2>In ${esc(name)}</h2><span class="aside">${esc(dWk(c.date))}</span></div>
    ${town.length ? town.map(row).join('') : `<p class="pad muted" style="margin:0">${P.ready ? 'No shop, bike shop, pharmacy or campsite is mapped here.' : 'Loading the places…'}</p>`}
    <hr class="sep"><div class="pad"><label class="field">My notes for the rest day<textarea id="note" placeholder="Laundry, a spare tube, who to call">${esc(S.notes[key] || '')}</textarea></label>
      <p class="small muted" id="notestate" role="status" style="margin:4px 0 0;min-height:1.3em"></p></div>`;
  noteEl = root.querySelector('#note'); noteKey = key;
  noteDirty = false;
  noteEl.addEventListener('input', () => { noteDirty = true; clearTimeout(noteTimer); noteTimer = setTimeout(flushNote, 700); });
  noteEl.addEventListener('change', flushNote);
}
export function restAction(act, el) {
  const today = todayYmd(), c = A.cal.find(x => x.date === today);
  if (!c || c.type !== 'rest') return false;
  const st = c.after.st, last = st.n - 1;
  if (act === 'town-map') { if (phone()) bus.emit('sheet', 'peek'); M.flyTo(st.lat[last], st.lon[last], 13); return true; }
  if (act === 'town') {
    const p = town[+el.dataset.k];
    if (!p || !M.getMap()) return true;
    if (phone()) bus.emit('sheet', 'peek');
    M.setCursor(p.p[0], p.p[1]); M.flyTo(p.p[0], p.p[1], 14); M.showPopupAt(p.p[0], p.p[1], M.poiHtml(p.p, p.cat, today));
    return true;
  }
  return false;
}

// Where to sleep around the end of the stage: the campsites, cabins and shelters near it, on this stage and at the start of the next.
let nights = [];
function renderNight() {
  const el = document.getElementById('night');
  if (!el || A.sel == null || !P.ready || P.stale) return;
  const it = A.seq[A.sel], st = it.st;
  nights = nightSpots(A.sel).slice(0, 8);
  const wide = !nights.length;                       // nothing close to the end: look further out, and say so
  if (wide) nights = nightSpots(A.sel, { before: 35, after: 25 }).slice(0, 4);
  const kind = o => (o.k === 'camp' ? 'Campsite' : o.k === 'hut' ? o.hut.c : 'Shelter');
  const row = (o, k) => {
    const note = o.poi ? noteText((o.poi.p[4] || {}).note) : o.hut ? [o.hut.cap ? o.hut.cap + ' beds' : '', o.hut.lock ? 'DNT key' : ''].filter(Boolean).join(', ') : '';
    const sub = [o.named ? kind(o) : '', note, o.where, o.off >= 250 ? `${farText(o.off)} off the road` : ''].filter(Boolean).join(', ');
    return `<button type="button" class="hit" data-act="night" data-k="${k}">${symbolHtml(o.k).replace('class="ic"', '')}<span class="t">${esc(o.t)}</span><span class="x">${esc(sub[0].toUpperCase() + sub.slice(1))}</span></button>`;
  };
  el.innerHTML = `<div class="h"><h2>A place for the night</h2><span class="aside">around ${esc(st.to)}</span></div>
    ${wide ? `<p class="pad muted" style="margin:0;padding-top:4px;padding-bottom:8px">No campsite, cabin or shelter is mapped within 10 km of ${esc(st.to)}.${nights.length ? ' The nearest ones:' : ''}</p>` : ''}
    ${nights.map(row).join('')}
    <p class="pad small muted" style="margin:0">Or pitch the tent: on uncultivated land, at least 150 m from the nearest house or cabin, for up to two nights.</p>`;
}
function nightRow(k) {
  const o = nights[k];
  if (!o) return;
  const html = o.poi ? M.poiHtml(o.poi.p, o.poi.cat, A.seq[o.i].date)
    : `<h4>${esc(o.t)}</h4><span class="x">${esc([o.hut.c, o.hut.e ? o.hut.e + ' m' : '', o.hut.cap ? o.hut.cap + ' beds' : '', o.hut.lock ? 'DNT key' : ''].filter(Boolean).join(', '))}</span>${
      o.hut.w ? `<p><a href="${esc(o.hut.w)}" target="_blank" rel="noopener noreferrer">Cabin page on ut.no</a></p>` : ''}`;
  if (!M.getMap()) return;
  if (phone()) bus.emit('sheet', 'peek');
  M.flyTo(o.ll[0], o.ll[1], 13);
  M.showPopupAt(o.ll[0], o.ll[1], html);
}

// What the weekday and the planned pace mean for shopping on this stage. Needs the list of places, so it is filled in when that has loaded.
function renderDayNotes() {
  const el = document.getElementById('daynotes');
  if (!el || A.sel == null || !P.ready || P.stale) return;
  const it = A.seq[A.sel];
  const said = D.notes[it.st.name] || [], own = dayNotes(it.st, bookDay(it), said), k = A.sel;
  // a stretch without any shop that crosses into the next stage or comes from the one before: the day's own note cannot see it
  const far = foodGaps(A.seq).filter(g => g.km >= 60 && g.from.i <= k && g.to.i >= k && g.from.i !== g.to.i).map(g => {
    const at = p => `${p.name || 'a shop'}${p.i === k ? ` at km ${Math.round(p.km)}` : ` (stage ${A.seq[p.i].n}, km ${Math.round(p.km)})`}`;
    return { text: `No shop for ${Math.round(g.km)} km: after ${at(g.from)} the next is ${at(g.to)}. Opening hours are not counted here.` };
  });
  el.innerHTML = [...own, ...far].map(n => `<li>${esc(n.text)}</li>`).join('');
}
// Long tunnels in a line of their own. A tunnel that the hand-written notes of the stage already speak of (by its name
// or by its length) is left out. Notes about a tunnel that is not ridden do not silence the line for the ones that are.
function tunnelNote(st, said) {
  // (by its name: the stem with the word tunnel after it, so that "Lysetunnelen" is not taken as named by "Lysebotn")
  const text = said.join(' ').toLowerCase(), stem = n => n.toLowerCase().replace(/s?tunn?el+e?n?$/, '').trim();
  const named = t => { const s = stem(t.n); return s.length >= 3 && new RegExp(s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + 's?[\\s-]*tunn?el').test(text); };
  const big = st.tunnels.filter(t => t.len >= 500 && !t.own && !(named(t) || text.includes(`${(t.len / 1000).toFixed(1)} km`)));
  if (!big.length) return '';
  const sum = big.reduce((a, t) => a + t.len, 0), top = big.slice().sort((a, b) => b.len - a.len)[0], dark = big.filter(t => t.lit === false).length;
  return `${big.length === 1 ? `A tunnel of ${(top.len / 1000).toFixed(1)} km (${top.n})` : `${big.length} tunnels of 500 m or more, ${(sum / 1000).toFixed(1)} km in all. The longest is ${top.n}, ${(top.len / 1000).toFixed(1)} km`}${
    dark ? `. ${dark === 1 ? 'One is' : dark + ' are'} tagged as not lit` : ''}. Lights on and a reflective vest.`;
}
function renderBook() {
  const el = document.getElementById('book');
  if (!el || A.sel == null) return;
  const it = A.seq[A.sel], st = it.st;
  if (clk) drawnWith = clockMark();
  const items = buildBook(st, S.book, bookDay(it));
  el.innerHTML = items.map((b, i) => {
    const sym = b.kind === 'end' || b.kind === 'top' || b.kind === 'climb' || b.kind === 'descent' || b.kind === 'walk' ? `<span class="dot"${b.kind !== 'end' ? ' style="width:12px;height:12px;left:5px;top:11px;border-width:2px"' : ''}></span>` : symbolHtml(b.kind);
    const body = `<span class="t">${esc(b.t)}${b.off ? ` <span class="off">${esc(b.off)}</span>` : ''}</span>${b.x ? `<span class="x${b.warn ? ' warn' : ''}">${esc(b.x)}</span>` : ''}${
      b.h ? `<span class="x hrs${b.h.warn ? ' warn' : ''}">${esc(b.h.text)}</span>` : ''}`;
    const folds = b.ferry || (b.members && b.members.length > 1);          // rows that open a list under themselves
    return `<li class="s-${b.surface}${b.kind === 'end' ? ' end' : ''}${b.kind === 'ferry' ? ' boat' : ''}" data-b="${i}"><span class="km">${b.km >= 99.95 ? Math.round(b.km) : b.km.toFixed(1)}</span><span class="rail">${sym}</span>` +
      `<button type="button" class="body" data-act="bookrow" data-b="${i}"${folds ? ' aria-expanded="false"' : ''}>${body}</button><div class="more"></div></li>`;
  }).join('');
  el._items = items;
  if (P.failed) el.insertAdjacentHTML('beforeend', '<li><span class="km"></span><span class="rail"></span><span class="body small"><span class="warn">Shops, water and campsites did not load.</span> <button type="button" class="link" data-act="pois-retry">Try again</button></span></li>');
  else if (P.stale) el.insertAdjacentHTML('beforeend', '<li><span class="km"></span><span class="rail"></span><span class="body muted small">The app was updated while it was open. Reload it to see shops, water and campsites.</span></li>');
  else if (!P.ready) el.insertAdjacentHTML('beforeend', '<li><span class="km"></span><span class="rail"></span><span class="body muted small">Loading shops, water and campsites…</span></li>');
  if (openFerry && openFerryAt !== A.sel) openFerry = null;          // another stage by now
  if (openFerry) {
    const k = items.findIndex(b => b.ferry && b.ferry.n === openFerry);
    if (k >= 0) {
      showDepartures(k);
      if (ferryJump) {
        // asked for from Info or from the map: the row is far down the list. Bring it into view (once the view has
        // taken its place), and show the quay on the map.
        ferryJump = false;
        const b = items[k];
        setTimeout(() => { const li = document.querySelector(`#book li[data-b="${k}"]`); if (li && A.view === 'stage') li.scrollIntoView({ block: 'center' }); }, 80);
        if (b.ll && M.getMap()) M.flyTo(b.ll[0], b.ll[1], 11);
      }
    } else openFerry = null;
  }
  markPassed();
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
  if (b.ferry) { openFerry = b.ferry.n; openFerryAt = A.sel; ferryJump = false; showDepartures(i); M.flyTo(b.ll[0], b.ll[1], 11); return; }
  openFerry = null;
  if (b.kind === 'climb' || b.kind === 'descent' || b.kind === 'top' || b.kind === 'walk') {
    const p = posAt(st, b.km);
    if (prof) prof.setCursor(b.km, true);
    if (!M.getMap()) return;
    down(); M.setCursor(p.lat, p.lon); M.flyTo(p.lat, p.lon, 12);
    M.showPopupAt(p.lat, p.lon, `<h4>${esc(b.t)}</h4><span class="x">Stage ${A.seq[A.sel].n}, km ${b.km.toFixed(1)}${b.x ? '. ' + esc(b.x) : ''}</span>`);
    return;
  }
  if (b.members && b.members.length > 1) {
    const box = moreBox(i), fresh = box && !box.querySelector('.sub');
    const day = bookDay(A.seq[A.sel]);
    // open ones first; each with the hours of the day, the shut ones in grey
    const list = b.members.map(m => ({ m, h: hoursLine(m.p, m.km, day, clockKm(st, m.km, m.p[0], m.p[1])) }));
    const rank = q => (!q.h || q.h.state === 'unknown' ? 1 : q.h.state === 'open' ? 0 : q.h.state === 'closed' ? 3 : 2);
    list.sort((x, y) => rank(x) - rank(y) || x.m.off - y.m.off);
    if (fresh) box.insertAdjacentHTML('beforeend', `<ul class="sub">${list.slice(0, 14).map(({ m, h }) => {
      const where = [Math.abs(m.km - b.km) >= 0.3 ? 'km ' + m.km.toFixed(1) : '', m.off >= 200 ? `${farText(m.off)} off` : ''].filter(Boolean).join(', ');
      const hrs = !h ? '' : h.state === 'unknown' ? h.text : h.state === 'closed' ? 'closed ' + (h.wk || dWk(day.ymd)) : h.state === 'open' || h.state === 'beyond' ? (h.span ? (h.wk || dWk(day.ymd)) + ' ' + h.span : 'closed ' + (h.wk || dWk(day.ymd))) : h.text.replace(/^Open /, '');
      return `<li${h && h.state === 'closed' ? ' class="shut"' : ''}><b>${esc(m.p[3] || ONE[m.cat])}</b>${where ? ', ' + where : ''}${hrs ? `<br><span class="hrs">${esc(hrs)}</span>` : ''}</li>`; }).join('')}${
      list.length > 14 ? `<li>and ${list.length - 14} more</li>` : ''}</ul>`);
    if (fresh && phone() && M.getMap()) return;            // on a phone the first tap opens the list, the next one shows the nearest on the map
  }
  const html = b.poi ? M.poiHtml(b.poi.p, b.poi.cat, A.seq[A.sel].date)
    : b.kind === 'sight' || b.kind === 'detour' ? `<h4>${esc(b.t)}</h4>${b.off ? `<span class="x">Detour, ${esc(b.off[0].toLowerCase() + b.off.slice(1))}</span>` : ''}<p>${esc(b.x)}</p>`
    : b.hut ? `<h4>${esc(b.t)}</h4><span class="x">${esc(b.x)}</span>${b.hut.w ? `<p><a href="${esc(b.hut.w)}" target="_blank" rel="noopener noreferrer">Cabin page on ut.no</a></p>` : ''}` : '';
  if (!M.getMap()) {                         // no map on this device: show the details in the list instead
    const box = html && moreBox(i);
    if (box && !box.querySelector('.detail')) box.insertAdjacentHTML('beforeend', `<div class="detail">${html}</div>`);
    return;
  }
  down();
  M.setCursor(b.ll[0], b.ll[1]);                  // a dot for the popup to point at, also when that kind of marker is switched off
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
  const now = new Date(), today = todayYmd(), day = dayOf(it);
  const quay = (clk || dayClock(it.st, it.date)).at(b.km);              // when the rider is at the quay at the planned pace
  const want = new Date(quay.getTime() - 20 * 60000);
  const tries = [];
  if (want > now) tries.push({ when: want, day, label: day === today ? 'today, around when you get there' : `on ${dShort(day)}, around when you get there`, later: 'next day' });
  tries.push({ when: now, day: today, label: 'from now', later: 'tomorrow' });
  let err = null;
  for (const t of tries) {
    let deps;
    try { deps = await departures(b.ferry, t.when); } catch (e) { err = e; continue; }
    if (!document.body.contains(box)) return;                        // the road book was redrawn meanwhile
    if (!deps.length) continue;
    const first = deps[0];
    // on the planned day: which boat is the first that can be made, and whether there is one at all that day
    const planned = t === tries[0] && want > now, make = planned ? takeBoat(deps, quay.getTime()).d || null : null;
    const cut = planned && !make && deps.upTo && quay.getTime() > deps.upTo;          // the times kept on the phone end before the rider is there
    const lead = planned ? `You are at the quay about ${hm(quay)}. ${make ? '' : cut ? `The boat times kept on the phone end at ${hm(new Date(deps.upTo))}. ` : `<b class="warn">No more boats that day.</b> `}` : '';
    // the day that was wanted gave nothing: timetables far ahead are not out yet, nearer days simply have no boat then
    const gap = t !== tries[0] && !deps.kept && !err ? (daysBetween(today, day) > 14 ? `The timetable for ${esc(dShort(day))} is not published yet. ` : `No boat was found for ${esc(dShort(day))} after ${hm(want)}. `) : '';
    box.innerHTML = `${lead}${deps.kept ? `<b class="warn">No connection. These are the times as they were ${agoText(deps.kept)}.</b> ` : ''}${gap}Departures ${esc(t.label)}, crossing ${first.min} min${first.op ? ', ' + esc(first.op) : ''}:
      <ul class="deps">${deps.slice(0, 8).map(d => `<li${d === make ? ' class="first"' : ''}>${hm(d.dep)}${ymdOslo(d.dep) !== t.day ? ` <small>${t.later}</small>` : ''}</li>`).join('')}</ul>
      ${make ? '<span class="small">The marked one is the first you can make. </span>' : ''}
      <span class="small">${esc(first.from)} to ${esc(first.to)}. Timetable from Entur, and it can change before you go.</span>`;
    return;
  }
  if (!document.body.contains(box)) return;
  box.textContent = !err ? 'No departures found in the next 24 hours. This crossing may be seasonal.'
    : err.hole ? 'No connection, and the boat times kept on the phone do not cover that hour. Use “Get today ready” while you have a connection.'
    : navigator.onLine === false ? 'You are offline, and no departures for this crossing are kept on the phone. Look them up the evening before, with a connection.' : 'Could not reach the timetable service. Try again in a moment.';
}

// When something kept on the phone was fetched: "at 07:42" today, "on Wed 14 Jul" otherwise.
const agoText = t => (ymdOslo(new Date(t)) === todayYmd() ? 'at ' + hm(new Date(t)) : 'on ' + dShort(ymdOslo(new Date(t))));
// The same forecast hour by hour on Yr (MET Norway's own site), for a place on the stage.
const yr = (st, km) => { const p = posAt(st, km); return `https://www.yr.no/en/forecast/hourly-table/${p.lat.toFixed(3)},${p.lon.toFixed(3)}`; };
const ARROW = deg => `<svg class="arrow" viewBox="0 0 16 16" style="transform:rotate(${Math.round(deg)}deg)" aria-hidden="true"><path d="M8 1.5 12.5 13 8 10.4 3.5 13Z" fill="currentColor"/></svg>`;
// One table at a time: a slow answer for a day that is no longer asked for does not draw its table (wxSeq). What it
// says about the day of the stage still goes into the day box and the Today box, which wait for it.
let wxSeq = 0;
async function showWeather(dayAsked) {
  const box = document.getElementById('wx');
  if (!box || A.sel == null) return;
  const mine = ++wxSeq;
  const it = A.seq[A.sel], st = it.st, own = dayOf(it);
  const [f0, f1] = forecastRange();
  const day = dayAsked || (own >= f0 && own <= f1 ? own : f0), isOwn = day === own;
  wxDay = day; wxShown = true;
  const days = [];
  for (let d = f0, k = 0; d <= f1 && k < 9; k++) { days.push(d); const nd = new Date(d + 'T12:00:00Z'); nd.setUTCDate(nd.getUTCDate() + 1); d = nd.toISOString().slice(0, 10); }
  const ck = isOwn && clk ? clk : dayClock(st, day);
  const key = `${st.name}|${day}`;
  box.className = 'wx';
  box.innerHTML = `<div class="wxhead"><b id="wxverdict">Forecast</b><label><span class="sr">Forecast for</span>
    <select id="wxday">${days.map(d => `<option value="${d}" ${d === day ? 'selected' : ''}>${esc(dShort(d))}${d === own ? (own === it.date ? ' (planned day)' : ' (today)') : d === f0 ? ' (today)' : ''}</option>`).join('')}</select></label></div>
    <div class="wxbody"><p class="pad small muted" style="margin:0">Loading the forecast…</p></div>`;
  box.querySelector('#wxday').onchange = e => showWeather(e.target.value);
  const body = box.querySelector('.wxbody'), verdictEl = box.querySelector('#wxverdict');
  // the day of the stage in a line, for the day box (short) and the Today box (with the wind)
  const brief = (short, long) => {
    if (!isOwn || A.sel == null || A.seq[A.sel] !== it) return;
    const sum = document.getElementById('wxsum'), e1 = document.getElementById('tl-wx');
    if (sum) sum.textContent = short;
    tlFor(st.name + own).wx = long;
    if (e1) e1.textContent = long;
  };
  if (isOwn) { const sum = document.getElementById('wxsum'); if (sum) sum.textContent = 'loading…'; }
  const sumUp = rows => {
    if (rows.some(r => !r.missing)) brief(weatherLine(rows), `${weatherLine(rows)}. ${windWords(rows)}`); else brief('', 'no forecast for these hours');
  };
  const draw = (rows, age) => {
    const ok = rows.filter(r => !r.missing);
    if (!ok.length) {
      body.innerHTML = `<p class="pad small muted" style="margin:0">${day === todayYmd() ? 'The hours of the ride have passed for today.' : 'No forecast for that day yet.'}</p>`;
      return;
    }
    const wind = r => { const c = r.along; return Math.abs(c) < 1.5 ? 'cross' : c > 0 ? `<span class="tail">tail ${c.toFixed(0)}</span>` : `<span class="head">head ${Math.abs(c).toFixed(0)}</span>`; };
    verdictEl.textContent = windWords(rows);
    const where = r => (r.top ? `<b>Top</b><br><span class="small muted">${num(r.ele)} m, km ${Math.round(r.km)}</span>` : `km ${Math.round(r.km)}`);
    const feels = r => (r.feels != null && r.temp - r.feels >= 2 ? `<br><span class="small muted">feels ${Math.round(r.feels)}</span>` : '');
    const gust = r => (r.gust != null && r.gust >= Math.max(8, r.ws * 1.6) ? `<span class="small muted"> (${Math.round(r.gust)})</span>` : '');
    body.innerHTML = `<table><thead><tr><th>Where</th><th>When</th><th>Weather</th><th>°C</th><th>Wind m/s</th></tr></thead><tbody>${rows.map(r => r.missing
      ? `<tr><td>${where(r)}</td><td>${hm(r.when)}</td><td colspan="3" class="muted">no forecast</td></tr>`
      : `<tr><td>${where(r)}</td><td>${hm(r.when)}</td><td>${esc(r.text)}${r.rain ? `<br><span class="small muted">${r.rain.toFixed(1)} mm in ${r.hours} h</span>` : ''}${
        rowWarn(r) ? `<br><span class="small warn">${esc(rowWarn(r))}</span>` : ''}</td><td>${Math.round(r.temp)}${feels(r)}</td><td>${ARROW(r.wd + 180)} ${r.ws.toFixed(0)}${gust(r)}<br><span class="small">${wind(r)}</span></td></tr>`).join('')}</tbody></table>
      ${rows.some(r => !r.missing && r.gust != null && r.gust >= Math.max(8, r.ws * 1.6)) ? '<p class="pad small muted" style="margin:0;padding-bottom:0">Wind: the mean, and the gusts in brackets.</p>' : ''}
      <p class="pad small muted" style="margin:0">${age ? `<b class="warn">${esc(age)}</b> ` : ''}${ck.late ? `The forecast ends at the quay in ${esc(quayOf(ck.late.f))}: there is no boat from there when you get to it. ` : ''}${ck.from ? 'Times are from now on' : `Times assume you leave at ${hm(ck.start)}`}, with your breaks and the boats counted. From MET Norway${age ? '' : ', fetched ' + hm(new Date())}.
        Hour by hour on Yr: <a href="${yr(st, 0)}" target="_blank" rel="noopener">${esc(st.from)}</a>${st.hi >= 400 && st.hiKm > 2 ? `, <a href="${yr(st, st.hiKm)}" target="_blank" rel="noopener">the top</a>` : ''}, <a href="${yr(st, st.km)}" target="_blank" rel="noopener">${esc(st.to)}</a>.</p>`;
  };
  try {
    const rows = await stageWeather(st, ck);
    if (!document.body.contains(box)) return;
    keepWeather(key, rows);
    sumUp(rows);
    if (mine === wxSeq) draw(rows, '');
  } catch (e) {
    if (!document.body.contains(box)) return;
    // no answer: the last forecast that was shown for this stage and day, when the phone has one
    const old = keptWeather(key);
    if (old) { sumUp(old.rows); if (mine === wxSeq) draw(old.rows, `No connection. This is the forecast as it was ${agoText(old.t)}.`); return; }
    brief('', 'not available without a connection');
    if (mine === wxSeq) body.innerHTML = `<p class="pad small muted" style="margin:0">${navigator.onLine === false ? 'You are offline, so there is no forecast.' : 'The forecast could not be loaded. Try again in a moment.'}</p>`;
  }
}

export function keepAlerts(k, list) {
  try {
    const all = JSON.parse(localStorage.getItem('olnk.alert') || '{}') || {};
    all[k] = { t: Date.now(), list };
    for (const q of Object.keys(all).sort((a, b) => all[b].t - all[a].t).slice(6)) delete all[q];
    localStorage.setItem('olnk.alert', JSON.stringify(all));
  } catch (e) { /* no storage */ }
}
// Warnings from MET Norway for the day of the stage. They are only out a few days ahead, so only near stages ask.
let alertSeq = 0;
async function showAlerts(it, day = it.date) {
  const mine = ++alertSeq, ahead = daysBetween(todayYmd(), day), key = 'olnk.alert';
  if (ahead < 0 || ahead > 3) return;
  const put = (list, age) => {
    const el = document.getElementById('alerts');
    if (!el || mine !== alertSeq) return;
    el.innerHTML = list.map(w => `<li class="${esc(w.level)}">${esc(alertText(w))}${age ? ` <span class="muted">(${esc(age)})</span>` : ''}</li>`).join('');
  };
  try {
    const list = await stageAlerts(it.st, day);
    keepAlerts(it.st.name + '|' + day, list);
    put(list, '');
  } catch (e) {
    // no answer: the warnings as they were when they were last read for this stage and day
    try {
      const o = (JSON.parse(localStorage.getItem(key) || '{}') || {})[it.st.name + '|' + day];
      if (o && Date.now() - o.t < 36 * 3600000) put(o.list.map(w => Object.assign(w, { from: new Date(w.from), to: new Date(w.to) })), 'as read ' + agoText(o.t));
    } catch (e2) { /* nothing kept */ }
  }
}

// actions that belong to this view; returns true when it handled the click
export function stageAction(act, el) {
  if (A.sel == null) return false;
  const it = A.seq[A.sel], st = it.st;
  if (act === 'book') { S.book[el.dataset.g] = !S.book[el.dataset.g]; save(); el.setAttribute('aria-pressed', !!S.book[el.dataset.g]); renderBook(); return true; }
  if (act === 'bookrow') { bookRow(+el.dataset.b); return true; }
  if (act === 'night') { nightRow(+el.dataset.k); return true; }
  if (act === 'wx') { showWeather(); return true; }
  if (act === 'done') {
    const was = S.done[st.name];
    // (a stage of an earlier day counts as ridden on its day, unless the rider is on it or at its end right now)
    if (was) delete S.done[st.name]; else S.done[st.name] = it.date < todayYmd() && !(riding() && Date.now() - A.gps.seen < 30 * 60000) ? it.date : todayYmd();
    save(); bus.emit('render');
    if (!was) bus.emit('toast', [`Stage ${it.n} is marked as ridden.`, { label: 'Undo', run: () => { delete S.done[st.name]; save(); bus.emit('render'); } }]);
    return true;
  }
  if (act === 'leave') {            // this stage leaves earlier or later than the others
    const d = +el.dataset.d, now = leaveMin(st), to = d ? Math.max(180, Math.min(1260, now + d)) : null;
    if (!S.leave) S.leave = {};
    if (to == null || to === S.speed.startHour * 60) delete S.leave[st.name]; else S.leave[st.name] = to;
    save(); bus.emit('dates');
    return true;
  }
  if (act === 'jump') { const to = document.getElementById(el.dataset.to) || document.querySelector('.' + el.dataset.to); if (to) to.scrollIntoView({ block: 'start', behavior: 'smooth' }); return true; }
  if (act === 'done-prev') { const prev = A.seq[A.sel - 1]; if (prev) { S.done[prev.st.name] = prev.date; save(); bus.emit('render'); } return true; }
  if (act === 'stay') { bus.emit('stay', A.sel); return true; }
  if (act === 'pois-retry') { bus.emit('pois-retry'); return true; }
  if (act === 'ready') { el.disabled = true; readyBusy = true; bus.emit('ready', { it, day: dayOf(it), clock: clk, msg: document.getElementById('readymsg'), done: () => { el.disabled = false; readyBusy = false; } }); return true; }
  // the note is added to at its end
  if (act === 'note-edit') { const f = document.getElementById('note'); if (f) { f.scrollIntoView({ block: 'center' }); f.focus({ preventScroll: true }); try { f.setSelectionRange(f.value.length, f.value.length); } catch (e) { /* not a text field */ } } return true; }
  if (act === 'gpx') { downloadStageGpx(it); return true; }
  if (act === 'fit') { if (phone()) bus.emit('sheet', 'peek'); M.fitStage(st); return true; }
  if (act === 'offline') { bus.emit('offline-stage', { it, msg: document.getElementById('offmsg') }); return true; }
  return false;
}
export function openFerryRow(name) { openFerry = name; openFerryAt = A.sel; ferryJump = true; renderBook(); }
bus.on('pois', () => { if (A.view !== 'stage') return; if (A.sel == null) { bus.emit('render'); return; } renderBook(); renderDayNotes(); renderNight(); renderToday(); });
