// The panel: Route, Plan, Tools and Info tabs. (The Stage tab lives in stageview.js.)
import { A, isSheet } from './app.js';
import { S, save, exportState, importState, readBackup, snapshot, putBack, isYmd, planLink, readHash } from './state.js';
import { D, P, sequence, totals, overlaps, tidyVariants, stagePois } from './data.js';
import { weekText } from './hours.js';
import { bus } from './bus.js';
import { esc, num, signed, plural, dShort, dDay, dWk, dLong, hm, hours, addDays, download, toDate, todayYmd, daysBetween, mins, seaText, IOS, legName } from './fmt.js';
import { startDate, restSet, restList, restCount, rideHours, daylight, calendar, dayClock, seasonNotes, altaVisit } from './plan.js';
import { find } from './search.js';
import { iconUrl } from './icons.js';
import { sparkPath } from './profile.js';
import { renderStage, stageAction, restAction, flushNote } from './stageview.js';
import { ics, csv, downloadRouteGpx } from './exporters.js';
import { foodGaps, dayNotes } from './roadbook.js';
import { Mz, measureAlt } from './measure.js';
import { usage } from './offline.js';
import { rideHtml, tracking, stale, offPlan } from './ride.js';

// Where each view was scrolled to, so that a tab comes back the way it was left. A stage always opens at its top.
export const viewKey = () => (A.view === 'stage' ? 'stage:' + (A.sel != null && A.seq[A.sel] ? A.seq[A.sel].st.name : '') : A.view);
let lastKey = null;
const tops = {};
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
  // the control that was just used stays on screen when the list above it grew or shrank
  if (el) { const r = el.getBoundingClientRect(), v = root.getBoundingClientRect(); if (r.top < v.top || r.bottom > v.bottom) el.scrollIntoView({ block: 'nearest' }); }
}
export function render() {
  const root = document.getElementById('view');
  flushNote();                                    // a note being typed is stored before its field goes away
  // The place in the outgoing view. In the panel's lowest position the view is held at its top, and the real place is kept in A.peek
  // (or in A.left, when the panel has just been raised for another view).
  const peek = isSheet() && document.getElementById('app').dataset.sheet === 'peek';
  const held = [A.peek, A.left].find(h => h && h.key === lastKey);
  const cur = held ? held.top : root.scrollTop;
  if (lastKey) tops[lastKey] = cur;
  A.left = null;
  const key = viewKey(), mark = focusMark(root);
  ({ route: renderRoute, stage: renderStage, plan: renderPlan, tools: renderTools, info: renderInfo })[A.view](root);
  // dates from a link wait for an answer at the top of the Plan tab: opened while they wait, the tab shows them
  const offer = key === 'plan' && key !== lastKey && !!A.planOffer;
  const top = offer ? 0 : key === lastKey ? cur : key.startsWith('stage:') ? 0 : tops[key] || 0;
  if (peek) { A.peek = { key, top }; root.scrollTop = 0; } else root.scrollTop = top;
  // a list that is opened with a stage chosen shows that stage
  if (!peek && !offer && key !== lastKey && (key === 'route' || key === 'plan')) {
    const row = root.querySelector('[aria-current=true]');
    if (row) { const r = row.getBoundingClientRect(), v = root.getBoundingClientRect(); if (r.top < v.top + 40 || r.bottom > v.bottom) row.scrollIntoView({ block: 'center' }); }
  }
  lastKey = key;
  document.querySelectorAll('#tabs button').forEach(b => { const on = b.dataset.view === A.view; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
  root.setAttribute('aria-labelledby', 'tab-' + A.view);
  refocus(root, mark);
  bus.emit('rendered');
}

// The chosen text size, put on the page. Called at start-up and whenever the setting changes, by whatever way.
export function applyText() { const el = document.documentElement; el.style.setProperty('--ts', S.text || 1); el.dataset.ts = S.text || 1; }
const cell = (v, unit, label) => `<div><dd>${v}${unit ? `<small>${unit}</small>` : ''}</dd><dt>${label}</dt></div>`;
const days = n => `${signed(n)} ${Math.abs(n) === 1 ? 'day' : 'days'}`;

// ---------- Route ----------
function variantDelta(v) {
  const known = id => D.variants.find(x => x.id === id);
  // weighed against the same choice without it; an option of an alternative is weighed with that alternative on
  let others = S.variants.filter(id => id !== v.id && known(id) && !overlaps(known(id), v));
  if (v.of && !others.includes(v.of)) others = others.filter(id => !overlaps(known(id), known(v.of))).concat(v.of);
  const sa = sequence([...others, v.id], S.gravel), sb = sequence(others, S.gravel);
  const a = totals(sa), b = totals(sb);
  // days on the calendar, not stages: a rest day can come or go with the towns the alternative passes
  return { km: a.km - b.km, asc: a.asc - b.asc, days: calendar(sa).length - calendar(sb).length, unp: a.unp - b.unp, fer: a.ferries - b.ferries, bus: a.buses - b.buses, tun: a.tunnels - b.tunnels };
}
// One line under the heading: how long until the start, or what today is.
function todayLine() {
  const cal = A.cal, today = todayYmd(), first = cal[0].date, last = cal[cal.length - 1].date;
  if (today < first) { const n = daysBetween(today, first); return `<p class="today">${n === 1 ? 'Starts tomorrow.' : `Starts in ${n} days.`}</p>`; }
  if (today > last) return `<p class="today">Finished on ${esc(dShort(last))} ${last.slice(0, 4)}.</p>`;
  const k = cal.findIndex(c => c.date === today), c = cal[k];
  const go = (it, text) => `<button type="button" class="today" data-act="select" data-i="${A.seq.indexOf(it)}" data-fly="1" data-open="1">${text}</button>`;
  // how far the trip has come: the stages before today, and what is left
  const before = A.seq.filter(it => it.date < today), done = before.reduce((a, it) => a + it.st.km, 0), all = A.seq.reduce((a, it) => a + it.st.km, 0);
  const rest = cal.slice(k + 1).find(x => x.type === 'rest' && !(c.type === 'rest' && x.after === c.after)), toRest = rest ? daysBetween(today, rest.date) : 0;
  const prog = `<div class="progress" role="img" aria-label="${Math.round(100 * done / all)} per cent of the distance is behind you"><i style="width:${(100 * done / all).toFixed(1)}%"></i></div><p class="today plain">Day ${k + 1} of ${cal.length}. ${num(done)} km behind you, ${num(all - done)} km to ${esc(A.seq[A.seq.length - 1].st.to)}.${
    rest ? ` Rest day in ${esc(rest.after.st.to)} ${toRest === 1 ? 'tomorrow' : 'in ' + toRest + ' days'}.` : ''}</p>`;
  if (c.type === 'ride') return go(c.it, `<b>Today:</b> stage ${c.it.n}, ${esc(legName(c.it.st))}, ${Math.round(c.it.st.km)} km`) + prog;
  // a rest day: the line opens the rest-day screen. The next riding day is tomorrow only on the last rest day in a town.
  const nx = cal.slice(k + 1).find(x => x.type === 'ride');
  return `<button type="button" class="today" data-act="today"><b>Today:</b> rest day in ${esc(c.after.st.to)}${c.of > 1 ? ` (${c.nth} of ${c.of})` : ''}.${
    nx ? ` ${daysBetween(today, nx.date) === 1 ? 'Tomorrow' : esc(dShort(nx.date)) + ':'} stage ${nx.it.n}, ${Math.round(nx.it.st.km)} km` : ''}</button>` + prog;
}
// What a search found, as a list. The hits are kept, so that a tap can find its way back to them.
function foundHtml(q) {
  const hits = find(q, 30);
  A.hits = hits;
  if (!hits.length) return '<p class="pad muted" style="margin:0">Nothing on the route has that name. Try a town, a ferry, a shop or a sight.</p>';
  const icon = e => (e.k === 'town' || e.k === 'stage' ? `<span class="num">${A.seq[e.i].n}</span>` : e.k === 'alt' ? '<span class="num alt">alt</span>'
    : `<img src="${iconUrl(e.k === 'poi' ? e.cat : e.k)}" alt="" width="26" height="26">`);
  return hits.map((e, k) => `<button type="button" class="hit" data-act="found" data-k="${k}">${icon(e)}<span class="t">${esc(e.t)}</span><span class="x">${esc(e.sub)}</span></button>`).join('');
}
// What an alternative adds or takes away, in a line: "+329 km, +3,900 m, +4 days, +14 ferries".
const deltaText = d => `${signed(d.km, 'km')}, ${signed(d.asc, 'm')} climbing, ${days(d.days)}${Math.abs(d.unp) >= 1 ? `, ${signed(d.unp, 'km')} gravel` : ''}${
  d.fer ? `, ${signed(d.fer)} ${Math.abs(d.fer) === 1 ? 'ferry' : 'ferries'}` : ''}${d.bus ? `, ${signed(d.bus)} bus` : ''}${Math.abs(d.tun) >= 3 ? `, ${signed(d.tun)} tunnels` : ''}`;
// What an alternative adds, against the stretch it takes the place of (an option: against the alternative it belongs to).
export function variantText(v) { return deltaText(variantDelta(v)); }
// What switching an alternative on does to the list of choices: the alternative it is an option of comes on with it,
// and whatever replaces the same stages goes off, together with its own options.
// -> { list, parent (the alternative that comes on with it, or null), off: [ids that go off] }
export function switchOn(id, list = S.variants) {
  const find = x => D.variants.find(q => q.id === x), v = find(id), off = [];
  let out = list.filter(o => find(o));
  if (!v) return { list: tidyVariants(out), parent: null, off };
  const parent = v.of && !out.includes(v.of) ? find(v.of) : null;
  for (const w of parent ? [parent, v] : [v]) {
    const c = out.filter(o => o !== w.id && overlaps(find(o), w));
    out = out.filter(o => { const gone = c.includes(o) || c.includes(find(o).of); if (gone && !off.includes(o)) off.push(o); return !gone; });
    if (!out.includes(w.id)) out.push(w.id);
  }
  return { list: tidyVariants(out), parent, off };
}
// The same in figures: what a tap on "Switch it on" does to the trip as it is now.
export function switchText(id) {
  const sa = sequence(switchOn(id).list, S.gravel), a = totals(sa), b = totals(A.seq);
  return deltaText({ km: a.km - b.km, asc: a.asc - b.asc, days: calendar(sa).length - A.cal.length, unp: a.unp - b.unp, fer: a.ferries - b.ferries, bus: a.buses - b.buses, tun: a.tunnels - b.tunnels });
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
  const restAfter = new Map();              // stage -> its rest days, in order
  for (const c of cal) if (c.type === 'rest') restAfter.set(c.after, [...(restAfter.get(c.after) || []), c.date]);
  const today = todayYmd();
  let list = '', lastPart = -1;
  A.seq.forEach((it, k) => {
    const st = it.st;
    if (it.part !== lastPart) { lastPart = it.part; list += `<div class="part"><h3>${esc(D.parts[it.part].name)}</h3><span>${num(parts[it.part].km)} km, ${plural(parts[it.part].n, 'stage')}</span></div>`; }
    const nBus = st.ferries.filter(f => f.bus).length, nBoat = st.ferries.length - nBus;
    const chips = [`<span>${esc(dShort(it.date))}</span>`,
      st.unp >= 1 ? `<span class="chip gravel">${Math.round(st.unp)} km gravel</span>` : '',
      nBoat ? `<span class="chip ferry">${plural(nBoat, 'ferry', 'ferries')}</span>` : '', nBus ? `<span class="chip ferry">${plural(nBus, 'bus', 'buses')}</span>` : '',
      it.date === today ? '<span class="chip now">today</span>' : '', S.notes[st.name] ? '<span class="chip">note</span>' : '',
      it.alt ? '<span class="chip">alternative</span>' : '', it.gm ? '<span class="chip">rerouted</span>' : '',
      S.done[st.name] ? '<span class="chip done">ridden</span>' : ''].filter(Boolean).join('');
    list += `<button type="button" class="row${it.alt ? ' alt' : ''}${S.done[st.name] ? ' done' : ''}" data-act="select" data-i="${k}" data-fly="1" data-open="1"${A.sel === k ? ' aria-current="true"' : ''}>
      <span class="num">${it.n}</span><span class="nm">${esc(legName(st))}</span>
      <svg class="spark" viewBox="0 0 64 28" preserveAspectRatio="none" aria-hidden="true"><path d="${sparkPath(st)}" fill="currentColor"/></svg>
      <span class="nums"><b>${Math.round(st.km)}</b> km<br><b>${num(st.asc)}</b> m</span>
      <span class="meta">${chips}</span></button>`;
    const rd = restAfter.get(it);
    if (rd) list += `<div class="restrow">${rd.length === 1 ? `Rest day in ${esc(st.to)}, ${esc(dShort(rd[0]))}` : `${rd.length} rest days in ${esc(st.to)}, ${esc(dShort(rd[0]))} to ${esc(dShort(rd[rd.length - 1]))}`}</div>`;
  });
  // An alternative says which stretch it takes the place of, by its towns (stage numbers move when alternatives are switched).
  // The options of an alternative stand under it, a step in.
  const altRow = v => {
    const on = S.variants.includes(v.id), parent = v.of ? D.variants.find(x => x.id === v.of) : null;
    const base = parent ? parent.stages : D.main, a = base[v.first - 1], b = base[v.last - 1];
    // (a side trip leaves a town and comes back to it: it takes the place of nothing)
    const instead = v.kind === 'side' ? `A side trip from ${esc(v.town || a.from)} and back there. Nothing of the route is left out.`
      : `Instead of ${v.first === v.last ? `the stage ${esc(a.from)} – ${esc(a.to)}` : `the stages from ${esc(a.from)} to ${esc(b.to)}`}${parent ? ` on ${esc(parent.title)}` : ''}.`;
    // what else a tap on it would change: said in words, because the figures are those of the alternative alone
    const title = o => D.variants.find(x => x.id === o).title, goes = on ? [] : switchOn(v.id).off.filter(o => !D.variants.find(x => x.id === o).of).map(title);
    return `<button type="button" class="sw${parent ? ' opt' : ''}" data-act="variant" data-id="${v.id}" aria-pressed="${on}"><span class="knob"></span><span>
      <span class="t">${esc(v.title)}</span>
      <span class="delta">${variantText(v)}${parent ? ` <span class="vs">compared with ${esc(parent.title)}</span>` : ''}</span>
      <span class="d">${esc(v.blurb)} ${instead}${parent && !S.variants.includes(parent.id) ? ` Switching it on also switches on ${esc(parent.title)}.` : ''}${
        goes.length ? ` Switching it on switches off ${esc(goes.join(' and '))}, which ${goes.length === 1 ? 'replaces' : 'replace'} the same stages.` : ''}</span></span></button>`;
  };
  const altNotes = v => (S.variants.includes(v.id) && v.notes.length ? `<ul class="note info">${v.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : '');
  // an alternative with its own notes, then its options (each with its notes when it is on)
  const block = v => altRow(v) + altNotes(v) + D.variants.filter(c => c.of === v.id).map(c => altRow(c) + altNotes(c)).join('');
  // They stand in the order of the route, under the stretch of it they belong to. One that spans several stretches
  // stands first, and what to ride when a boat does not sail comes last.
  const tops = D.variants.filter(v => !v.of).slice().sort((x, y) => x.first - y.first || y.last - x.last), stretches = D.altGroups || [];
  const grp = v => (v.kind === 'fallback' ? 'fb' : stretches.findIndex(g => v.first >= g.first && v.last <= g.last));
  let alts = tops.filter(v => grp(v) === -1).map(block).join('');
  stretches.forEach((g, k) => { const its = tops.filter(v => grp(v) === k); if (its.length) alts += `<h3 class="altgrp">${esc(g.name)}</h3>${its.map(block).join('')}`; });
  const spare = tops.filter(v => grp(v) === 'fb');
  if (spare.length) alts += `<h3 class="altgrp">If a boat does not sail</h3>${spare.map(block).join('')}`;
  const q = (A.find || '').trim();
  root.innerHTML = `
    <div class="h"><h2>Oslo – Lindesnes – Nordkapp</h2><span class="aside">${esc(dDay(first))} to ${esc(dDay(last))} ${last.slice(0, 4)}</span></div>
    ${todayLine()}
    <div class="find"><input type="search" id="find" value="${esc(A.find || '')}" placeholder="Find a town, shop, ferry" aria-label="Find a place on the route"
      autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="search"><button type="button" class="clear" id="findclear" aria-label="Clear the search"${q ? '' : ' hidden'}><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button></div>
    <div id="found"${q ? '' : ' hidden'}>${q ? foundHtml(q) : ''}</div>
    <div id="routebody"${q ? ' hidden' : ''}>
    <dl class="facts">${cell(num(t.km), 'km', 'riding')}${cell(num(t.asc), 'm', 'climbing')}${cell(t.n, '', 'stages')}${cell(num(t.unp), 'km', 'gravel')}</dl>
    <p class="pad small muted" style="padding-top:0;margin:0">${cal.length} days with ${plural(rest, 'rest day')}, ${plural(t.ferries, 'ferry', 'ferries')}${t.buses ? ` and ${plural(t.buses, 'bus', 'buses')}` : ''}.
      ${doneIts.length ? `Ridden so far: ${plural(doneIts.length, 'stage')}, ${num(doneKm)} of ${num(t.km)} km.` : ''}</p>
    <button type="button" class="sw gm" data-act="gravel" aria-pressed="${S.gravel}"><span class="knob"></span><span>
      <span class="t">Gravel mode</span>
      <span class="delta">${signed(g1.unp - g0.unp, 'km')} gravel, ${signed(g1.km - g0.km, 'km')}, ${signed(g1.asc - g0.asc, 'm')}, ${days(gdays)}</span>
      <span class="d">Moves the route onto gravel roads where that makes sense, also on the alternatives you switch on.</span></span></button>
    ${S.gravel ? `<ul class="note info">${gravelNotes().map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
    <details class="alts"${A.altsOpen ? ' open' : ''}><summary><span class="sm"><span>Alternative routes</span><span class="aside">${S.variants.length ? S.variants.length + ' on' : 'none on'}</span></span>${
      // the list is long, so it opens only when asked: closed, it names what is switched on
      D.variants.filter(v => S.variants.includes(v.id)).map(v => `<span class="onlist">${esc(v.title)}</span>`).join('')}</summary>
      <p class="altintro">Optional routes, from south to north. Each takes the place of a stretch of the route, or is a side trip from it. The figures say what it adds.</p>${alts}</details>
    ${list}</div>`;
  const det = root.querySelector('.alts');
  det.addEventListener('toggle', () => { A.altsOpen = det.open; });
  // Searching swaps the list under the field without drawing the view again, so the keyboard stays up.
  const inp = root.querySelector('#find'), found = root.querySelector('#found'), body = root.querySelector('#routebody'), clear = root.querySelector('#findclear');
  inp.addEventListener('input', () => {
    A.find = inp.value;
    const now = inp.value.trim();
    found.hidden = !now; body.hidden = !!now; clear.hidden = !inp.value;
    found.innerHTML = now ? foundHtml(now) : '';
  });
  clear.addEventListener('click', () => { inp.value = ''; inp.dispatchEvent(new Event('input')); inp.focus(); });
  inp.addEventListener('focus', () => bus.emit('find-focus'));
  inp.addEventListener('keydown', e => {
    if (e.key === 'Enter') { const first = found.querySelector('.hit'); if (first) { inp.blur(); first.click(); } }
    if (e.key === 'Escape' && inp.value) { e.stopPropagation(); inp.value = ''; inp.dispatchEvent(new Event('input')); }
  });
}

// What gravel mode says under its switch. The four Jotunheimen days are only described when they are in the route.
// A backup that has been read and waits for a decision: what it holds beside what this device holds.
function restoreHtml() {
  const r = A.restore;
  if (!r) return '';
  const c = r.state, n = o => Object.keys(o || {}).length;
  const route = s => `${s.gravel ? 1 : 0}|${tidyVariants(s.variants || []).slice().sort().join()}`;          // (a file from before the coast was the default names it differently)
  const line = (s, label, extra = '') => `${label}: ${plural(n(s.notes), 'note')}, ${plural(n(s.done), 'ridden stage')}, start ${esc(dShort(s.start || D.startDefault))}${extra}`;
  const newNotes = Object.keys(c.notes).filter(k => !S.notes[k]).length, newDone = Object.keys(c.done).filter(k => !S.done[k]).length, newTodo = Object.keys(c.todo || {}).filter(k => !S.todo[k]).length;
  return `<div class="restore" role="group" aria-label="Restore a backup">
    <p style="margin:0 0 4px"><b>${esc(r.name || 'The file')}</b>${r.saved ? `, saved ${esc(dShort(r.saved))}` : ''}</p>
    <p class="small" style="margin:0">${line(c, 'In the file', route(c) === route(S) ? ', the same route as here' : ', another route than here')}.<br>${line(S, 'On this device')}.</p>
    <div class="btns" style="margin-top:10px"><button class="btn" data-act="restore-merge">Add what is missing here</button><button class="btn" data-act="restore-all">Replace everything</button><button class="btn" data-act="restore-no">Cancel</button></div>
    <p class="small muted" style="margin:8px 0 0">Adding brings ${plural(newNotes, 'note')}, ${plural(newDone, 'ridden mark')} and ${plural(newTodo, 'ticked errand')} that this device does not have, and changes nothing else. Replacing also takes the file's dates, route and settings. Saved maps stay as they are on this device either way.</p></div>`;
}
function gravelNotes() {
  // the four gravel days belong to one list of stages (the mountain route): they are only spoken of while that list is in use
  const B = D.gblock, block = A.seq.some(it => String(it.st.id).startsWith('gb'));
  const over = !B.of || S.variants.includes(B.of) ? D.variants.filter(v => S.variants.includes(v.id) && overlaps(v, B)) : [];
  return [D.gravelNotes[0], block ? D.gravelNotes[1].replace(/ With the Nigardsbreen.*$/, '') :
    over.length ? `The four Jotunheimen gravel days are not used while ${over.map(v => v.title).join(' and ')} is switched on.` : ''].filter(Boolean);
}

// ---------- Plan ----------
const START_MIN = '2026-01-01', START_MAX = '2039-12-31';
// What the chosen dates run into: a road or a boat outside its usual season, and the days that need the shops in Alta open.
function dateChecks() {
  const out = [], seq = A.seq, name = it => `Stage ${it.n}, ${legName(it.st)}`, spare = spareDays();
  if (spare != null && spare < 0) out.push({ k: seq.length - 1, text: `${spareText()} Start earlier, drop a rest day, or move the flight.` });
  else if (spare === 0) out.push({ k: seq.length - 1, text: `${spareText()} One lost day on the road and the flight is missed.` });
  seq.forEach((it, k) => seasonNotes(it.st, it.date).forEach(t => out.push({ k, text: `${name(it)}: ${t}` })));
  const alta = seq.findIndex(it => it.st.to === 'Alta'), last = seq[seq.length - 1];
  if (alta >= 0 && alta < seq.length - 1) {
    const it = seq[alta], wk = dWk(it.date), leaveOn = seq[alta + 1].date;
    const v = altaVisit(A.seq);
    if (wk === 'Sun') out.push({ k: alta, text: `${name(it)}: you reach Alta on a Sunday, when the shops are closed. Confirm the bike boxes on ${dShort(v.date)}${v.date === v.leave ? ' before you ride on' : ''}, or by phone.` });
    else if (wk === 'Sat' && dWk(leaveOn) === 'Sun') out.push({ k: alta, text: `${name(it)}: you reach Alta on a Saturday and leave on the Sunday. Shops close early on Saturdays and are shut on Sundays, so confirm the bike boxes by phone.` });
  }
  if (last && /Nordkapp/.test(last.st.to)) {
    const bus = addDays(last.date, 1), wk = dWk(bus);
    if (wk === 'Sun') out.push({ k: seq.length - 1, text: `The bus day to Alta is ${dShort(bus)}. On a Sunday the shops that hold your bike boxes are closed, so the flight cannot be before Monday afternoon.` });
    if (wk === 'Sat') out.push({ k: seq.length - 1, text: `The bus day to Alta is ${dShort(bus)}. One source says the Honningsvåg–Alta bus does not run on Saturdays, and shops close early. Check the timetable.` });
  }
  return out;
}
// The errands of the trip, each with the day it belongs to. The days follow the plan, so moving the start moves them.
function todoList() {
  const seq = A.seq, first = A.cal[0].date, last = seq[seq.length - 1], out = [];
  const visit = altaVisit(A.seq), alta = visit && visit.it, boats = new Set(seq.flatMap(it => it.st.ferries.map(f => f.n)));
  const add = (id, when, text) => out.push({ id, when, text });
  add('dnt', `Before ${dShort(first)}`, 'Get the DNT key from a DNT office. It needs a membership and a deposit, and it opens the self-service and no-service cabins.');
  add('flight', 'When you buy the ticket', `Fly home from Alta on ${dShort(addDays(last.date, 2))} or later. Book the bike as sports equipment at once: the number of bikes on a flight is limited.`);
  if (boats.has('Andenes – Gryllefjord') || boats.has('Botnhamn – Brensholmen')) add('ferries', 'When they are published', 'Check the 2027 timetables of Andenes–Gryllefjord, which sails in summer only, and of Botnhamn–Brensholmen.');
  if (boats.has('Lauvvik – Lysebotn')) add('lyse', 'Some weeks ahead', 'Two boats sail Lauvvik–Lysebotn: the ferry in the public timetable (about 1 h 30, the one the app counts) and a tourist ferry in summer (about 2 h 30). Find out which one takes bikes on your day and book it, and a place to sleep in Lysebotn.');
  if (seq.some(it => it.st.ferries.some(f => f.bus))) add('bus-sogn', 'Before you leave', 'Check that the Lærdal–Sogndal bus takes bikes.');
  if (alta) {
    add('boxes', `${dShort(addDays(alta.date, -21))} to ${dShort(addDays(alta.date, -14))}`, 'Call the bike shops in Alta (Utover AS, XXL Alta, Sport 1 Alta) and ask them to save one bike box per bike, with your name on it.');
    add('boxes2', dShort(visit.date), visit.late ? `Go by the shop in Alta${visit.date === visit.leave && visit.next ? `, before you ride stage ${visit.next.n},` : ''} and agree the day you pick the boxes up. You reach Alta on a Sunday, when it is closed.`
      : `Stage ${alta.n}: go by the shop in Alta and agree the day you pick the boxes up.`);
  }
  add('bus', `A few days before ${dShort(addDays(last.date, 1))}`, 'With more than one bike, call Snelandia about room on the bus from Honningsvåg to Alta. Take the first departure of the day.');
  add('alta', `For the night of ${dShort(addDays(last.date, 1))}`, 'Book a place in Alta with room to pack the bikes, for example a cabin at a campsite.');
  return out;
}
function todoHtml() {
  const list = todoList(), left = list.filter(x => !S.todo[x.id]).length;
  return `<div class="h"><h2>To arrange</h2><span class="aside">${left ? left + ' left' : 'all done'}</span></div>
    <div class="todos">${list.map(x => `<button type="button" class="todo" data-act="todo" data-id="${x.id}" aria-pressed="${!!S.todo[x.id]}"><span class="box" aria-hidden="true"></span><span><b>${esc(x.when)}</b><br>${esc(x.text)}</span></button>`).join('')}</div><hr class="sep">`;
}
// The booked flight against the plan: how many days there are to spare, or by how much the plan is late.
function spareDays() { return S.flight ? daysBetween(addDays(A.cal[A.cal.length - 1].date, 2), S.flight) : null; }
function spareText() {
  const n = spareDays();
  return n == null ? '' : n < 0 ? `Your flight on ${dShort(S.flight)} is ${plural(-n, 'day')} too early for this plan.` : n === 0 ? `Your flight is on ${dShort(S.flight)}: no day to spare.` : `Your flight is on ${dShort(S.flight)}: ${plural(n, 'day')} to spare.`;
}
function dateCheckHtml() {
  const list = dateChecks(), sun = A.seq.filter(it => dWk(it.date) === 'Sun').map(it => it.n);
  const sundays = sun.length ? `Sundays on this plan: ${sun.length === 1 ? 'stage ' + sun[0] : 'stages ' + sun.slice(0, -1).join(', ') + ' and ' + sun[sun.length - 1]}. Most shops are closed then, so buy food on the Saturday.` : '';
  return `<div class="h"><h2>Check the dates</h2></div>
    ${list.length ? `<ul class="note">${list.map(c => `<li><button type="button" data-act="select" data-i="${c.k}" data-fly="1" data-open="1">${esc(c.text)}</button></li>`).join('')}</ul>`
      : '<p class="pad" style="margin:0;padding-top:2px">No date is outside the usual season of a road or a boat on this route.</p>'}
    ${sundays ? `<p class="pad small muted" style="margin:0;padding-top:${list.length ? 8 : 2}px">${esc(sundays)}</p>` : ''}
    <p class="pad small muted" style="margin:0;padding-top:2px">Seasons are the usual ones. Snow and timetables for 2027 are not known yet.</p><hr class="sep">`;
}
function planBody() {
  const cal = A.cal, rest = restSet(), nRest = restCount();
  const last = cal[cal.length - 1];
  const day = c => `<td><span class="n">${esc(dDay(c.date))}</span><br><span class="wk">${esc(dWk(c.date))}</span></td>`;
  const rows = cal.map(c => {
    if (c.type === 'rest') return `<tr class="rest">${day(c)}<td colspan="5">Rest day in ${esc(c.after.st.to)}${c.of > 1 ? ` (${c.nth} of ${c.of})` : ''}</td></tr>`;
    const it = c.it, st = it.st, dl = daylight(st, c.date), k = A.seq.indexOf(it), on = rest.has(st.to);
    // what the weekday means for shopping, in a few words (the stage itself says it in full)
    const ck = dayClock(st, c.date);
    const shop = P.ready && !P.stale ? dayNotes(st, { ymd: c.date, km: st.km, clockAt: ck.at }, D.notes[st.name] || []).map(n => n.short).join(', ') : '';
    return `<tr${A.sel === k ? ' aria-current="true"' : ''}>${day(c)}
      <td class="st"><button type="button" data-act="select" data-i="${k}" data-fly="1" data-open="1">${it.n}. ${esc(legName(st))}</button><br>
        ${shop ? `<span class="hint">${esc(shop[0].toUpperCase() + shop.slice(1))}</span><br>` : ''}${S.notes[st.name] ? `<span class="mynote">${esc(S.notes[st.name].length > 70 ? S.notes[st.name].slice(0, 70) + '…' : S.notes[st.name])}</span><br>` : ''}
        ${ck.boat ? `<span class="wk">+ ${hours(ck.boat)} for the ${st.ferries.every(x => x.bus) ? 'bus' : st.ferries.length > 1 ? 'boats' : 'boat'}</span><br>` : ''}
        ${k < A.seq.length - 1 ? `<button type="button" class="restbtn" id="rest-${k}" data-act="rest" data-name="${esc(st.to)}" aria-pressed="${on}"${on ? ` aria-label="Rest day after this stage. Remove it"` : ''}>${on ? (nRest.get(st.to) > 1 ? nRest.get(st.to) + ' rest days after ×' : 'rest day after ×') : 'add a rest day'}</button>${
          on && nRest.get(st.to) < 5 ? `<button type="button" class="restbtn more" data-act="rest" data-more="1" data-name="${esc(st.to)}" aria-label="One more rest day in ${esc(st.to)}">+1</button>` : ''}${
          on && nRest.get(st.to) > 1 ? `<button type="button" class="restbtn more" data-act="rest" data-more="-1" data-name="${esc(st.to)}" aria-label="One rest day less in ${esc(st.to)}">−1</button>` : ''}` : ''}</td>
      <td>${Math.round(st.km)}</td><td>${num(st.asc)}</td><td>${hours(rideHours(st))}</td>
      <td>${dl.polar === 'day' ? 'all<br>night' : dl.polar === 'night' ? 'no<br>sun' : `${hm(dl.rise)}<br>${hm(dl.set)}`}</td></tr>`;
  }).join('');
  return `${dateCheckHtml()}${todoHtml()}<div class="pad btns">
      <button class="btn" data-act="ics">Add to my calendar</button>
      <button class="btn" data-act="csv">Download as a table</button>
      <button class="btn" data-act="rest-reset">Reset rest days</button>
    </div>
    <table class="plan"><thead><tr><th>Date</th><th>Stage</th><th>km</th><th>Climb</th><th>Riding</th><th>Sun</th></tr></thead><tbody>${rows}</tbody></table>
    <p class="pad small muted">Then two more days to get home: the bus to Alta on ${esc(dShort(addDays(last.date, 1)))} and the flight on ${esc(dShort(addDays(last.date, 2)))} at the earliest. ${esc(spareText())} See Info.</p>`;
}
const planAside = () => `${A.cal.length} days, at Nordkapp ${esc(dShort(A.cal[A.cal.length - 1].date))}`;
function renderPlan(root) {
  const sp = S.speed;
  const opt = (vals, cur, f) => (vals.includes(cur) ? vals : [...vals, cur].sort((x, y) => x - y)).map(v => `<option value="${v}"${v === cur ? ' selected' : ''}>${f(v)}</option>`).join('');
  root.innerHTML = `
    <div class="h"><h2>Plan</h2><span class="aside" id="planaside">${planAside()}</span></div>
    ${A.planOffer ? `<div class="pad" style="padding-top:0;padding-bottom:4px"><div class="restore" role="group" aria-label="Dates from a link" style="margin-top:4px">
      <p style="margin:0"><b>The link has its own dates:</b> ${[A.planOffer.start ? `start ${esc(dShort(A.planOffer.start))}` : '', A.planOffer.rest ? (A.planOffer.rest.length ? `rest days in ${esc([...new Set(A.planOffer.rest)].join(', '))}` : 'no rest days') : ''].filter(Boolean).join(', ')}. Yours are unchanged.</p>
      <div class="btns" style="margin-top:10px"><button class="btn primary" data-act="plan-use">Use them</button><button class="btn" data-act="plan-keep">Keep mine</button></div></div></div>` : ''}
    <div class="pad grid2" style="padding-top:6px">
      <label class="field">Start in Oslo<input type="date" id="pl-start" value="${esc(startDate())}" min="${START_MIN}" max="${START_MAX}"></label>
      <label class="field">Leave each morning at<select id="pl-hour">${opt([6, 7, 8, 9, 10, 11], sp.startHour, v => String(v).padStart(2, '0') + ':00')}</select></label>
      <label class="field">Speed on flat asphalt<select id="pl-flat">${opt([14, 16, 18, 20, 22, 24, 26], sp.flat, v => v + ' km/h')}</select></label>
      <label class="field">Climbing rate<select id="pl-climb">${opt([400, 500, 600, 700, 800, 1000], sp.climb, v => v + ' m per hour')}</select></label>
      <label class="field">Flight home, when booked<input type="date" id="pl-flight" value="${esc(S.flight || '')}" min="${START_MIN}" max="${START_MAX}"></label>
      <label class="field">Breaks<select id="pl-breaks">${opt([0, 5, 10, 15, 20], sp.breaks, v => (v ? v + ' min an hour' : 'none'))}</select></label>
    </div>
    <p class="pad small muted" style="padding-top:0;margin:0">Riding time counts the distance at your flat speed, 20 % slower on gravel, plus the time it takes to climb. The time you are in adds your breaks, and for every boat the crossing and a wait of 15 minutes.</p>
    <div id="planbody">${planBody()}</div>`;
  // A date typed on a keyboard passes through years like 0002 on the way. Only a whole, sensible date is taken,
  // and the field itself is left alone while it is being edited: only the table below it is redrawn.
  const start = root.querySelector('#pl-start');
  start.onchange = () => { const v = start.value; if (isYmd(v) && v >= START_MIN && v <= START_MAX && v !== startDate()) { S.start = v; save(); bus.emit('dates', { soft: true }); } };
  start.onblur = () => { if (start.value !== startDate()) start.value = startDate(); };
  root.querySelector('#pl-flight').onchange = e => { const v = e.target.value; S.flight = isYmd(v) && v >= START_MIN && v <= START_MAX ? v : ''; save(); bus.emit('dates', { soft: true }); };
  root.querySelector('#pl-hour').onchange = e => { sp.startHour = +e.target.value; save(); bus.emit('render'); };
  root.querySelector('#pl-flat').onchange = e => { sp.flat = +e.target.value; save(); bus.emit('render'); };
  root.querySelector('#pl-climb').onchange = e => { sp.climb = +e.target.value; save(); bus.emit('render'); };
  root.querySelector('#pl-breaks').onchange = e => { sp.breaks = +e.target.value; save(); bus.emit('render'); };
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
  // refused: say how to put it right, and keep saying it until a position comes
  if (A.denied) return `<p style="margin:0 0 8px"><b>Location is switched off for this app.</b></p>
    <p class="small" style="margin:0 0 10px">On an iPhone: Settings, Privacy &amp; Security, Location Services, Safari Websites, and choose “While Using”. If you were asked and said no, the question comes back when the app is started again.</p>
    <div class="btns" style="margin:0 0 10px"><button class="btn" data-act="reload">Start the app again</button></div>`;
  if (!g) return tr === 'waiting' || tr === 'error' ? '<p style="margin:0 0 10px">Looking for your position. It can take a minute under open sky.</p>'
    : '<p class="small muted" style="margin:0 0 10px">Shows where you are on the route, how far is left today, and what comes next. Your position is kept on this device only. While tracking is on, the weather service is asked about rain for the square kilometre you are in.</p>';
  const old = !tracking() ? `<p class="small warn" style="margin:0 0 8px">Tracking is off. This is where you were at ${hm(new Date(g.seen))}.</p>`
    : stale() ? `<p class="small warn" style="margin:0 0 8px">No GPS signal since ${hm(new Date(g.seen))}. The app keeps trying.</p>` : '';
  // (back: on a stretch that an alternative, which is switched on, has taken the place of)
  const alt = !g.alt ? '' : g.alt.back ? `<p style="margin:0 0 8px">You are on <b>${esc(g.alt.title)}</b>, where “${esc(g.alt.by)}” is switched on instead.</p>
    <div class="btns" style="margin:0 0 10px"><button class="btn primary" data-act="variant" data-id="${esc(g.alt.id)}" aria-pressed="true">Switch back to it</button></div>`
    : `<p style="margin:0 0 8px">You are on <b>${esc(g.alt.title)}</b>, an alternative that is switched off.</p>
    <div class="btns" style="margin:0 0 10px"><button class="btn primary" data-act="variant" data-id="${esc(g.alt.id)}" aria-pressed="false">Switch it on</button></div>`;
  if (g.i == null) return old + (alt || '<p style="margin:0 0 10px">You are more than 30 km from the route.</p>');
  const it = A.seq[g.i], st = it.st, today = todayYmd();
  // riding a stage on another day than planned: offer to move the plan, so that dates, forecasts and departures fit again
  const off = offPlan()
    ? `<p class="small" style="margin:0 0 10px">This stage is planned for ${esc(dShort(it.date))}. <button type="button" class="link" data-act="replan" data-i="${g.i}">Move the plan so that it is today</button></p>` : '';
  return `${old}${alt}<p style="margin:0 0 8px"><b>Stage ${it.n}, ${esc(st.name)}</b><br><span class="small muted">${g.km.toFixed(1)} km of ${Math.round(st.km)} ridden</span></p>${rideHtml()}${off}`;
}
// Where the rider is, in a form that can be read out or sent: coordinates, and the place on the route in words.
export function whereText() {
  const g = A.gps;
  if (!g) return '';
  const ll = `${g.lat.toFixed(5)}, ${g.lon.toFixed(5)}`;
  if (g.i == null || !A.seq[g.i]) return ll;
  const it = A.seq[g.i], st = it.st, boat = placeByBoat(g);
  return boat ? `${ll} (${boat})` : `${ll} (stage ${it.n}, ${g.km.toFixed(0)} km after ${st.from}, ${(st.km - g.km).toFixed(0)} km before ${st.to})`;
}
// At a quay or on board, the place is said by the boat: the distance along a stage would name the far shore.
function placeByBoat(g) {
  const f = g.ferry || g.quay;
  if (!f) return '';
  const [a, b] = f.n.split(' – ');
  return g.ferry ? `on the ferry from ${a} to ${b}` : `at the ferry quay in ${a}, where the boat to ${b} leaves`;
}
function whereRow() {
  const g = A.gps;
  if (!g) return '';
  return `<p class="small" style="margin:10px 0 0"><span class="muted">Position</span> <b class="n" style="user-select:all;-webkit-user-select:all">${g.lat.toFixed(5)}, ${g.lon.toFixed(5)}</b> <span class="muted acc">${accText(g)}</span>
    <button type="button" class="link" data-act="share-where" style="margin-left:8px">Send where I am</button></p>`;
}
const accText = g => (g.acc ? `within ${g.acc >= 1000 ? (g.acc / 1000).toFixed(1) + ' km' : Math.round(g.acc) + ' m'}` : '');
function gpsBtns() {
  const g = A.gps, tr = A.track || 'off', on = tr !== 'off';
  const open = g && g.i != null ? '<button class="btn primary" data-act="gps-open">Open the stage</button>' : '';
  const sig = `${tr}|${g ? (g.i != null ? 2 : 1) : 0}`;
  const html = on ? open + (tr === 'background' ? '<button class="btn" data-act="locate">Follow me on the map</button>' : '') + '<button class="btn" data-act="locate-stop">Stop tracking</button>'
    : open + `<button class="btn${open ? '' : ' primary'}" data-act="locate">${g ? 'Find me again' : 'Find me on the route'}</button>`;
  return { sig, html };
}
// One place for the bad moment: the numbers to call, and where you are in the words a dispatcher can use.
const dm = (v, pos, neg) => { const a = Math.abs(v), d = Math.floor(a), m = (a - d) * 60; return `${d}° ${m.toFixed(3)}′ ${v >= 0 ? pos : neg}`; };
function sosWhere() {
  const g = A.gps;
  if (!g) return `<p style="margin:0 0 8px">No position yet. ${tracking() ? 'The app is looking for it.' : 'Switch on Find me on the route below, or read the position off the map.'}</p>`;
  const s = sosParts(g);
  return `<p style="margin:0 0 6px"><b class="n" style="font-size:calc(19px*var(--ts,1));user-select:all;-webkit-user-select:all">${s.ll}</b></p>
    <p class="small sosdm" style="margin:0 0 6px">${s.dm}</p>
    <p class="sossay" style="margin:0 0 8px">${s.say}</p>
    <div class="btns" style="margin:0 0 4px"><button class="btn" data-act="share-where">Send where I am</button></div>`;
}
// The three lines of the emergency box that change with the position (the button under them does not).
function sosParts(g) {
  const it = g.i != null ? A.seq[g.i] : null, age = Math.round((Date.now() - g.seen) / 60000), boat = placeByBoat(g);
  return { ll: `${g.lat.toFixed(5)}, ${g.lon.toFixed(5)}`,
    dm: `${dm(g.lat, 'N', 'S')}, ${dm(g.lon, 'E', 'W')}${g.acc ? `. Within ${g.acc >= 1000 ? (g.acc / 1000).toFixed(1) + ' km' : Math.round(g.acc) + ' m'}` : ''}${age >= 2 ? `. <b class="warn">Read ${age} min ago</b>` : ''}.`,
    say: !it ? '' : `To say on the phone: “${boat ? esc(boat[0].toUpperCase() + boat.slice(1)) + '.' : `On the cycle route between ${esc(it.st.from)} and ${esc(it.st.to)}, about ${Math.round(g.km)} km from ${esc(it.st.from)} and ${Math.round(it.st.km - g.km)} km from ${esc(it.st.to)}.`}”` };
}
function sosHtml() {
  const call = (n, t, l) => `<a class="btn sosnum" href="tel:${n}"><b>${t}</b><span>${l}</span></a>`;
  return `<div class="sos"><button type="button" class="btn sosbtn" data-act="sos" aria-expanded="${!!A.sos}">Emergency</button>
    ${A.sos ? `<div class="sosbody"><div class="sosnums">${call('113', '113', 'Ambulance')}${call('112', '112', 'Police')}${call('110', '110', 'Fire')}${call('116117', '116 117', 'Doctor (legevakt)')}</div>
      <div id="soswhere">${sosWhere()}</div>
      <p class="small muted" style="margin:6px 0 0">112 also works without coverage from your own operator, as long as any network reaches you. The free app Hjelp 113 sends your position when you call.</p></div>` : ''}</div>`;
}
function gpsCard() { const b = gpsBtns(); return `<div id="gpsnums">${gpsNums()}</div><div class="btns" id="gpsbtns" data-sig="${b.sig}">${b.html}</div><div id="gpswhere">${whereRow()}</div>`; }
function awakeRow() {
  if (!('wakeLock' in navigator)) return '';
  return `<button type="button" class="sw" data-act="awake" aria-pressed="${!!A.awake}" style="margin:12px -16px 0;width:calc(100% + 32px)"><span class="knob"></span><span>
    <span class="t">Keep the screen on</span><span class="d">While the app is open, for the handlebar. It uses more battery.${IOS ? ' In the Home Screen app this needs iOS 18.4 or later. On an older iPhone set Auto-Lock to Never while you ride.' : ''}</span></span></button>`;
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
    : `<p style="margin:0 0 10px">${Mz.a ? `From stage ${Mz.a.n}, km ${Mz.a.km.toFixed(1)}. Now tap where the stretch ends.` : 'Tap where the stretch starts, on the route line.'}</p>${twice('a', 'start')}${
      !Mz.a && tracking() && A.gps && A.gps.i != null ? '<div class="btns" style="margin:0 0 10px"><button class="btn primary" data-act="measure-here">Start from where I am</button></div>' : ''}`}
    <button class="btn" data-act="measure">Stop measuring</button>`;
}
// The stages to save maps for next: from today's on the tour, else from the first that is not ridden.
const nextUp = () => { const t0 = A.seq.findIndex(it => it.date >= todayYmd() && !S.done[it.st.name]); return t0 < 0 ? A.seq.length : t0; };
// Which stages those are, and how many stages have their map on the phone. (Written again in place when maps have been saved.)
export function mapsLine() {
  const nextIts = A.seq.slice(nextUp(), nextUp() + 3);
  const savedN = A.seq.filter(it => S.maps[it.st.name]).length, savedBad = A.seq.filter(it => S.maps[it.st.name] && S.maps[it.st.name].f).length;
  return `The next 3 stages are ${nextIts.length ? `stages ${nextIts[0].n} to ${nextIts[nextIts.length - 1].n}` : 'none: the trip is ridden'}. Maps are saved for ${savedN} of ${A.seq.length} stages${savedBad ? `, ${savedBad} of them not complete` : ''}.`;
}
function renderTools(root) {
  // notes that belong to no stage of the chosen route (an alternative that is switched off, a stage that was renamed)
  const names = new Set(A.seq.map(it => it.st.name)), towns = new Set(A.seq.map(it => 'rest:' + it.st.to));
  const stray = Object.entries(S.notes).filter(([k]) => !names.has(k) && !towns.has(k));
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const ios = IOS;
  root.innerHTML = `
    <div class="pad" style="padding-bottom:0">${sosHtml()}</div>
    <div class="h"><h2>Where am I</h2></div><div class="pad" style="padding-top:4px"><div id="gpscard">${gpsCard()}</div>${awakeRow()}</div><hr class="sep">
    <div class="h"><h2>Measure</h2></div><div class="pad" id="measurecard" style="padding-top:4px">${measureCard()}</div><hr class="sep">
    <div class="h"><h2>Offline maps</h2></div>
    <div class="pad" style="padding-top:4px">
      <p class="small muted" style="margin:0 0 10px">The route, profiles and place lists always work offline once the app has been opened. Map tiles you have looked at are kept too. Save more here, or per stage from the Stage tab.</p>
      <div class="btns"><button class="btn" data-act="offline-next" data-i="${nextUp()}">Save the maps of the next 3 stages</button><button class="btn" data-act="offline-overview">Save the overview map</button><button class="btn" data-act="offline-clear">Remove saved maps</button></div>
      <p class="small muted" id="mapcount" style="margin:10px 0 0">${esc(mapsLine())}</p>
      <p class="small muted" id="offstat" role="status" style="margin:6px 0 0"></p>
    </div><hr class="sep">
    <div class="h"><h2>Take it with you</h2></div>
    <div class="pad" style="padding-top:4px">
      <div class="btns"><button class="btn" data-act="gpx-all">GPX of the whole route</button><button class="btn" data-act="copylink">Copy a link to this plan</button><button class="btn" data-act="backup">Save a backup</button><button class="btn" data-act="restore">Restore a backup</button></div>
      ${restoreHtml()}
      <p class="small muted" style="margin:10px 0 0">The GPX and the link follow the choices you have made: ${S.gravel ? 'gravel mode on' : 'gravel mode off'}${S.variants.length ? ', with ' + D.variants.filter(v => S.variants.includes(v.id)).map(v => v.title).join(' and ') : ', no alternatives'}. The link also carries the start date and the rest days, so the other riders can take over the same plan. Notes and ridden stages stay on this device only, so back them up before you change phone. A backup does not hold the saved maps: save those again on the new phone.</p>
      <label class="field" style="margin-top:12px">A plan link from another rider<input type="text" id="planlink" inputmode="url" placeholder="Paste the link here" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go"></label>
      <p class="small muted" style="margin:6px 0 0">On an iPhone a tapped link opens in the browser, not in the app on the Home Screen. Copy the link and paste it here instead.</p>
      ${stray.length ? `<p class="small" style="margin:12px 0 4px"><b>Notes for stages that are not on this route</b></p><ul class="small" style="margin:0;padding-left:18px">${stray.map(([k, v]) =>
        `<li><b>${esc(k.replace(/^rest:/, 'Rest day in '))}:</b> ${esc(v)}</li>`).join('')}</ul>` : ''}
      <input type="file" id="restorefile" accept="application/json,.json" hidden>
    </div><hr class="sep">
    <div class="h"><h2>Text size</h2></div>
    <div class="pad" style="padding-top:4px"><div class="tsize" role="group" aria-label="Text size">${[[1, 'Normal'], [1.15, 'Large'], [1.3, 'Larger']].map(([v, n]) =>
      `<button type="button" data-act="text" data-v="${v}" aria-pressed="${(S.text || 1) === v}">${n}</button>`).join('')}</div>
      <p class="small muted" style="margin:8px 0 0">For reading at arm's length on the handlebar. The map has its own zoom.</p></div><hr class="sep">
    <div class="h"><h2>Install as an app</h2></div>
    <div class="pad" style="padding-top:4px">
      ${standalone ? '<p style="margin:0">Installed. You are using the app now.</p><p class="small muted" style="margin:8px 0 0">Notes, ridden stages and saved maps live inside this icon. Removing the icon deletes them. A backup keeps the notes, the dates and the ridden stages, not the maps.</p>'
        : A.installEvt ? '<button class="btn primary" data-act="install">Install on this device</button>'
        : `<p class="small" style="margin:0">${ios ? 'In Safari, tap the Share button and choose <b>Add to Home Screen</b>.' : 'In Chrome or Edge, open the browser menu and choose <b>Install app</b> or <b>Add to Home screen</b>.'} It then opens full screen and works without a connection.</p>
          ${ios ? '<p class="small muted" style="margin:8px 0 0">Do this before you start planning. The app on the Home Screen starts empty: it does not see notes, dates or maps saved here in Safari. To move the notes and dates, use Save a backup here and Restore a backup in the app. Maps have to be saved again there. Safari also clears what a website has stored when the site is not used for a week, and the app on the Home Screen keeps it.</p>' : ''}`}
    </div>`;
  // what was just done here (maps removed) is said in front of the figures
  usage().then(u => { const el = document.getElementById('offstat'); if (el) el.textContent = (A.toolsMsg && Date.now() - A.toolsMsg.t < 20000 ? A.toolsMsg.text + ' ' : '') + u; });
  const link = root.querySelector('#planlink');
  link.onchange = () => {
    const h = readHash(link.value);
    if (!link.value.trim()) return;
    if (!h.variants && !('gravel' in h) && !h.start && !h.rest) { bus.emit('toast', 'That is not a plan link from this app.'); return; }
    link.value = ''; link.blur();
    bus.emit('plan-link', h);
  };
  link.onpaste = () => setTimeout(() => { if (document.body.contains(link)) link.onchange(); }, 60);          // a pasted link is taken at once, without a tap elsewhere first
  const file = root.querySelector('#restorefile');
  file.onchange = async () => {
    const f = file.files[0]; if (!f) return;
    // nothing is changed yet: first say what the file holds, and ask
    try { A.restore = Object.assign(readBackup(await f.text()), { name: f.name }); bus.emit('render'); } catch (e) { bus.emit('toast', e.message || 'That file could not be read.'); }
    file.value = '';
  };
}
// sosOnly: with tracking off nothing moves but the age of the last position on the emergency card, so only that is
// written (the list of what comes next has buttons, and is left alone).
export function refreshTools(sosOnly) {
  if (A.view !== 'tools') return;
  const sos = document.getElementById('soswhere');
  if (sos) {
    const n = sos.querySelector('b.n');
    if (n && A.gps) { const s = sosParts(A.gps); n.textContent = s.ll; sos.querySelector('.sosdm').innerHTML = s.dm; sos.querySelector('.sossay').innerHTML = s.say; } else sos.innerHTML = sosWhere();
  }
  if (sosOnly) return;
  const nums = document.getElementById('gpsnums'), btns = document.getElementById('gpsbtns'), m = document.getElementById('measurecard');
  if (nums) nums.innerHTML = gpsNums();
  if (btns) { const b = gpsBtns(); if (btns.dataset.sig !== b.sig) { btns.dataset.sig = b.sig; btns.innerHTML = b.html; } }
  // The line with the coordinates has a button too. Only its figures are written again: a button that is replaced
  // while a finger is on it loses the tap (an iPhone sends the tap only to the element that was touched).
  const where = document.getElementById('gpswhere');
  if (where) {
    const n = where.querySelector('b.n'), acc = where.querySelector('.acc');
    if (n && acc && A.gps) { n.textContent = `${A.gps.lat.toFixed(5)}, ${A.gps.lon.toFixed(5)}`; acc.textContent = accText(A.gps); } else where.innerHTML = whereRow();
  }
  // the measure card has buttons: it is only drawn again when something about it has changed, never under a finger for nothing
  const sig = [Mz.on, Mz.a && Mz.a.km, Mz.b && Mz.b.km, tracking() && A.gps && A.gps.i != null].join('|');
  if (m && m.dataset.sig !== sig) { m.dataset.sig = sig; m.innerHTML = measureCard(); }
}

// ---------- Info ----------
// Bike shops stage by stage, with a number to call where the map data has one, and the longest stretch without any.
function bikeHtml() {
  if (!P.ready || P.stale) return '<p class="pad muted" style="margin:0">Loading the list…</p>';
  const rows = [], seen = new Set();
  let base = 0, lastAt = 0, lastName = 'the start', gap = { km: 0 };
  A.seq.forEach((it, k) => {
    const shops = stagePois(it.st).filter(p => p.cat === 'bike' && p.off <= 2500 && !seen.has(p.p)).sort((a, b) => a.km - b.km);
    shops.forEach(p => { seen.add(p.p); const at = base + p.km; if (at - lastAt > gap.km) gap = { km: at - lastAt, from: lastName, to: `${p.p[3] || 'a bike shop'} (stage ${it.n})` }; lastAt = at; lastName = `${p.p[3] || 'a bike shop'} (stage ${it.n})`; });
    if (shops.length > 3) rows.push(`<tr><td class="n">${it.n}</td><td class="st"><button type="button" data-act="goto" data-i="${k}" data-ll="${shops[0].p[0]},${shops[0].p[1]}">${shops.length} bike shops, ${esc(it.st.from)} – ${esc(it.st.to)}</button><br><span class="wk">${esc(shops.slice(0, 3).map(p => p.p[3]).filter(Boolean).join(', '))} and more</span></td><td>km ${Math.round(shops[0].km)}</td></tr>`);
    else shops.forEach(p => { const ex = p.p[4] || {}, ph = ex.ph ? ex.ph.split(/[;,/]/)[0].trim() : '', oh = ex.oh ? weekText(ex.oh) : '';
      rows.push(`<tr><td class="n">${it.n}</td><td class="st"><button type="button" data-act="goto" data-i="${k}" data-ll="${p.p[0]},${p.p[1]}">${esc(p.p[3] || 'Bike shop')}</button><br><span class="wk">${/sports shop/.test(ex.note || '') ? 'A sports shop: ask for the bike workshop. ' : ''}${esc(oh || 'hours not known')}${
        ph.replace(/\D/g, '').length >= 8 ? ` · <a href="tel:${esc(ph.replace(/[^+\d]/g, ''))}">${esc(ph)}</a>` : ''}</span></td><td>km ${Math.round(p.km)}</td></tr>`); });
    base += it.st.km;
  });
  const tail = base - lastAt, lastShop = lastName;
  if (tail > gap.km) gap = { km: tail, from: lastName, to: 'the finish' };
  return `${rows.length ? `<table class="plan"><tbody>${rows.join('')}</tbody></table>` : '<p class="pad muted" style="margin:0">None mapped along this route.</p>'}
    <p class="pad" style="margin:0;padding-bottom:0">${rows.length && tail >= 60 ? `The last one before the finish is ${esc(lastShop)}, ${num(tail)} km before ${esc(A.seq[A.seq.length - 1].st.to)}. ` : ''}${
      gap.km >= 100 && gap.to !== 'the finish' ? `The longest stretch without one is ${num(gap.km)} km, from ${esc(gap.from)} to ${esc(gap.to)}.` : ''}</p>
    <p class="pad small muted" style="margin:0">Shops tagged as bike shops in OpenStreetMap, within 2.5 km of the route. Where there is none within 15 km, a sports shop of a chain that has bike workshops is listed instead.</p>`;
}
function renderInfo(root) {
  const H = D.home;
  const ferries = A.seq.flatMap((it, k) => it.st.ferries.map(f => ({ f, it, k })));
  const tunnels = A.seq.flatMap((it, k) => it.st.tunnels.map(t => ({ t, it, k }))).filter(x => x.t.len >= 500).sort((a, b) => b.t.len - a.t.len);
  const gaps = P.ready ? foodGaps(A.seq).slice(0, 6) : null;
  const where = p => `stage ${A.seq[p.i].n} km ${Math.round(p.km)}`, alta = altaVisit(A.seq);
  root.innerHTML = `
    <div class="h"><h2>Getting home from Nordkapp</h2></div>
    <ol class="pad" style="margin:0;padding-left:36px;padding-top:4px">${H.steps.map(s => `<li style="margin:4px 0">${esc(s)}</li>`).join('')}</ol>
    <ul class="note info">
      <li>Bike boxes: two to three weeks ahead, call Utover AS (Markveien 37), XXL Alta (Bjørn Wirkolas vei 17) or Sport 1 Alta, and ask them to save one box per bike with your name on it. Shops throw the boxes away within days, so do not count on walking in. ${alta && alta.late ? `You reach Alta on a Sunday, when the shops are closed: go by the shop on ${esc(dShort(alta.date))}` : `Go by the shop when you ride through Alta on stage ${alta ? alta.it.n : 36}`}, and agree the day you pick them up.</li>
      <li>Book the bike as sports equipment when you buy the plane ticket. Norwegian and Widerøe allow 23 kg.</li>
      <li>If the bus cannot take the bikes, the coastal express from Honningsvåg to Tromsø does, for 250 kr per bike.</li>
    </ul>
    <div class="pad btns"><button class="btn" data-act="show-home">Show it on the map</button></div><hr class="sep">

    <div class="h"><h2>Ferries on your route</h2><span class="aside">${ferries.filter(x => !x.f.bus).length}</span></div>
    <table class="plan"><tbody>${ferries.map(x => `<tr><td class="n">${x.it.n}</td><td class="st"><button type="button" data-act="ferry" data-i="${x.k}" data-name="${esc(x.f.n)}">${esc(x.f.n)}</button>${(D.ferryNotes || {})[x.f.n] ? `<br><span class="wk">${esc(D.ferryNotes[x.f.n])}</span>` : ''}</td><td>${x.f.bus ? 'bus' : x.f.min ? mins(x.f.min) : (x.f.len >= 10 ? Math.round(x.f.len) : x.f.len) + ' km'}</td></tr>`).join('')}</tbody></table>
    <p class="pad small muted" style="margin:0">Tap a crossing for the next departures. The time is the time on board. Passengers ride free on most public road ferries, but check that a bike counts.</p><hr class="sep">

    <div class="h"><h2>Long tunnels</h2><span class="aside">${tunnels.length} of 500 m or more</span></div>
    ${tunnels.length ? `<table class="plan"><tbody>${tunnels.slice(0, 40).map(x => `<tr><td class="n">${x.it.n}</td><td class="st"><button type="button" data-act="goto" data-i="${x.k}" data-ll="${x.t.ll.join(',')}">${esc(x.t.n)}</button>${x.t.note ? `<br><span class="wk warn">${esc(x.t.note)}</span>` : x.t.sea ? `<br><span class="wk">${esc(seaText(x.t))}</span>` : ''}</td><td>${(x.t.len / 1000).toFixed(1)} km${x.t.own ? '<br><span class="wk">own bike lane</span>' : x.t.lit === false ? '<br><span class="wk">not lit</span>' : ''}</td></tr>`).join('')}</tbody></table>`
      : '<p class="pad muted" style="margin:0">None on this choice of route, or the tunnel list has not loaded.</p>'}
    <p class="pad small muted" style="margin:0">From OpenStreetMap. Lights on and a reflective vest in every tunnel. Tunnel rules change, so check vegkart.no before you go.</p><hr class="sep">

    <div class="h"><h2>Longest stretches without a shop</h2></div>
    ${gaps === null ? '<p class="pad muted" style="margin:0">Loading the shop list…</p>' : gaps.length ? `<table class="plan"><tbody>${gaps.map(g => `<tr><td class="n">${Math.round(g.km)} km</td><td class="st"><button type="button" data-act="select" data-i="${g.from.i}" data-fly="1" data-open="1">${esc(g.from.name || 'A shop')} to ${esc(g.to.name || 'a shop')}</button><br><span class="wk">${esc(where(g.from))} to ${esc(where(g.to))}</span></td></tr>`).join('')}</tbody></table>`
      : '<p class="pad muted" style="margin:0">No stretch longer than 40 km.</p>'}
    <p class="pad small muted" style="margin:0">Counts grocery shops within 1.5 km of the route in OpenStreetMap. Opening hours are not checked, and small shops close early and on Sundays.</p><hr class="sep">

    <div class="h"><h2>Bike shops on your route</h2></div>
    ${bikeHtml()}<hr class="sep">

    <div class="h"><h2>Camping and safety</h2></div>
    <ul class="pad" style="margin:0;padding-left:34px;padding-top:4px">
      <li>You may camp on uncultivated land for up to two nights in one place, at least 150 m from the nearest house or cabin.</li>
      <li>No open fires in or near forest from 15 April to 15 September.</li>
      <li>Emergency numbers: <a href="tel:113">113</a> ambulance, <a href="tel:112">112</a> police, <a href="tel:110">110</a> fire. Out-of-hours doctor (legevakt): <a href="tel:116117">116 117</a>.</li>
      <li>The free app Hjelp 113 sends your position when you call.</li>
      <li>Is a road or a mountain pass open? The road authority answers on <a href="tel:175">175</a>, day and night.</li>
      <li>Cabins: a staffed lodge has beds and meals in season, and should be booked in July. A self-service cabin has beds, gas and a food store. A no-service cabin has beds and a stove. The last two are locked with the DNT key, which needs a membership and a deposit: get it from a DNT office before you leave.</li>
    </ul><hr class="sep">

    <div class="h"><h2>About the data</h2></div>
    <div class="pad small" style="padding-top:4px">
      <p style="margin:0 0 8px">The route was made with BRouter on OpenStreetMap data and follows the bicycle bans that are mapped there. A check of every stretch in December 2026 found no road or tunnel where cycling is banned, only a few short places where the bike is walked. They are listed under Along the way on each stage. Distances leave out ferries. Climbing is the router's own figure, plus the climb out of the two tunnels under the sea, which its height model does not have. It leaves out bumps of a few metres, so a bike computer may show somewhat more. Gravel means roads tagged as unpaved.</p>
      <p style="margin:0 0 8px">Not checked on the ground: ferry timetables for 2027, opening dates of mountain roads, road surfaces, opening hours, and whether cabins are open.</p>
      <p style="margin:0 0 8px">Maps © Kartverket. Places and tunnels © OpenStreetMap contributors. Weather from MET Norway. Departures from Entur. Data built ${esc(D.built)}.</p>
      <p style="margin:0"><a href="https://github.com/Bror1n/oslo-lindesnes-nordkapp/blob/main/RUTE.md" target="_blank" rel="noopener">The full written plan</a> and <a href="../kart.html" target="_blank" rel="noopener">the earlier map</a> open outside the app and need a connection.</p>
    </div>`;
}

// ---------- clicks ----------
export function initViews() {
  const root = document.getElementById('view');
  root.addEventListener('click', e => {
    let el = e.target.closest('[data-act]');
    if (!el && !e.target.closest('a, button, input, select, textarea, label')) { const tr = e.target.closest('table.plan tr'); if (tr) el = tr.querySelector('[data-act]'); }
    if (!el || el.disabled) return;
    const act = el.dataset.act;
    if (A.view === 'stage' && (stageAction(act, el) || restAction(act, el))) return;
    switch (act) {
      case 'select': bus.emit('select', { i: +el.dataset.i, fly: !!el.dataset.fly, open: !!el.dataset.open || A.view === 'stage' }); break;
      case 'variant': bus.emit('variant', { id: el.dataset.id, on: el.getAttribute('aria-pressed') !== 'true' }); break;
      case 'gravel': bus.emit('gravel', el.getAttribute('aria-pressed') !== 'true'); break;
      case 'rest': {              // the pill puts one rest day here or takes them all away; "+1" and "−1" change the count
        const n = el.dataset.name, more = el.dataset.more;
        let list = restList();
        if (more === '1') list.push(n);
        else if (more === '-1') { const at = list.lastIndexOf(n); if (at >= 0) list.splice(at, 1); }
        else if (list.includes(n)) list = list.filter(x => x !== n);
        else list.push(n);
        S.rest = list; save(); bus.emit('dates'); break;
      }
      case 'rest-skip': {          // a rest day given up: ride on today. Every rest day still to come in this town goes with it, or today would stay a rest day.
        const name = el.dataset.name, c = A.cal.find(x => x.date === todayYmd() && x.type === 'rest'), list = restList(), mine = S.rest;
        for (let n = c && c.after.st.to === name ? c.of - c.nth + 1 : 1; n > 0; n--) { const at = list.lastIndexOf(name); if (at >= 0) list.splice(at, 1); }
        S.rest = list; save(); bus.emit('dates'); bus.emit('today');
        bus.emit('toast', [`Riding today. Nordkapp on ${dShort(A.cal[A.cal.length - 1].date)}.`, { label: 'Undo', run: () => { S.rest = mine; save(); bus.emit('dates'); bus.emit('today'); } }]);
        break;
      }
      case 'today': bus.emit('today'); break;
      case 'plan-use': bus.emit('plan-use'); break;
      case 'plan-keep': bus.emit('plan-keep'); break;
      case 'offline-next': bus.emit('offline-next', { from: +el.dataset.i, n: 3, msg: document.getElementById('offmsg') || document.getElementById('offstat') }); break;
      case 'rest-reset': {
        const mine = S.rest;
        S.rest = null; save(); bus.emit('dates');
        if (mine) bus.emit('toast', ['Rest days are back to the suggested ones.', { label: 'Undo', run: () => { S.rest = mine; save(); bus.emit('dates'); } }]);
        break;
      }
      case 'ics':
        // the iPhone share sheet has no Calendar in it for such a file: say which way round works
        Promise.resolve(download('oslo-lindesnes-nordkapp.ics', ics(), 'text/calendar')).then(() => { if (IOS) bus.emit('toast', 'To put the days in Calendar: Save to Files, open the file there and tap Add All.'); });
        break;
      case 'csv': download('oslo-lindesnes-nordkapp-plan.csv', '\ufeff' + csv(), 'text/csv'); break;
      case 'gpx-all': downloadRouteGpx(); break;
      case 'copylink': {
        // the route choices, and the dates and rest days as well, so that the other riders get the same plan
        const link = planLink(startDate(), restList());          // the list, so that two rest days in one town travel too
        // on a phone the link goes straight to the share sheet (Messages, AirDrop); elsewhere to the clipboard
        const copy = () => (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject()).then(() => bus.emit('toast', 'Link copied. It carries the route choices, the start date and the rest days.'),
          () => bus.emit('toast', 'The link could not be copied. The address bar has the route choices, but not the dates.'));
        if (IOS && navigator.share) navigator.share({ title: 'Oslo – Lindesnes – Nordkapp', url: link }).catch(e => { if (!e || e.name !== 'AbortError') copy(); });
        else copy();
        break;
      }
      case 'share-where': bus.emit('share-where'); break;
      case 'replan': {
        const it = A.seq[+el.dataset.i];
        if (it) {
          const mine = S.start;
          S.start = addDays(startDate(), daysBetween(it.date, todayYmd())); save(); bus.emit('dates');
          bus.emit('toast', [`The plan now has stage ${it.n} today. Nordkapp on ${dShort(A.cal[A.cal.length - 1].date)}.`, { label: 'Undo', run: () => { S.start = mine; save(); bus.emit('dates'); } }]);
        }
        break;
      }
      case 'backup': download('oslo-lindesnes-nordkapp-backup.json', exportState(), 'application/json'); break;
      case 'restore': root.querySelector('#restorefile').click(); break;
      case 'restore-no': A.restore = null; bus.emit('render'); break;
      case 'restore-merge': case 'restore-all': {
        const r = A.restore, before = snapshot();
        if (!r) break;
        importState(r.state, { merge: act === 'restore-merge' });
        A.restore = null;
        applyText();
        bus.emit('config'); bus.emit('restored');
        bus.emit('toast', [act === 'restore-merge' ? 'Added what was missing.' : 'Backup restored.', { label: 'Undo', run: () => { putBack(before); applyText(); bus.emit('config'); bus.emit('restored'); } }]);
        break;
      }
      case 'locate': bus.emit('locate'); break;
      case 'locate-stop': bus.emit('locate-stop'); break;
      case 'gps-open': if (A.gps && A.gps.i != null) bus.emit('select', { i: A.gps.i, open: true }); break;
      case 'measure-alt': measureAlt(el.dataset.w, +el.dataset.k); break;
      case 'measure-here': if (A.gps && A.gps.i != null) bus.emit('measure-here'); break;
      case 'ahead': { const o = A.gps && A.gps.items && A.gps.items[+el.dataset.k]; if (o) bus.emit('ahead-show', o); break; }
      case 'ride-done': { const it = A.seq[+el.dataset.i]; if (it) { S.done[it.st.name] = todayYmd(); save(); bus.emit('render'); bus.emit('rode'); } break; }
      case 'awake': bus.emit('awake', el.getAttribute('aria-pressed') !== 'true'); break;
      case 'todo': { const id = el.dataset.id; if (S.todo[id]) delete S.todo[id]; else S.todo[id] = true; save(); el.setAttribute('aria-pressed', !!S.todo[id]);
        const n = todoList().filter(x => !S.todo[x.id]).length, as = el.closest('.todos').previousElementSibling.querySelector('.aside'); if (as) as.textContent = n ? n + ' left' : 'all done'; break; }
      case 'sos': A.sos = !A.sos; bus.emit('render'); break;
      case 'text': S.text = +el.dataset.v; save(); applyText(); bus.emit('render'); break;
      case 'reload': location.reload(); break;
      case 'measure': bus.emit('measure-toggle'); break;
      case 'offline-overview': bus.emit('offline-overview', document.getElementById('offstat')); break;
      case 'offline-clear':
        // every saved map goes with one tap: ask once more, on the button itself
        if (el.dataset.sure) { delete el.dataset.sure; el.textContent = 'Remove saved maps'; bus.emit('offline-clear'); }          // the view is drawn again when the maps are gone, not before
        else { el.dataset.sure = '1'; el.textContent = 'Tap again to remove them all'; setTimeout(() => { if (el.dataset.sure) { delete el.dataset.sure; el.textContent = 'Remove saved maps'; } }, 5000); }
        break;
      case 'install': bus.emit('install'); break;
      case 'show-home': bus.emit('show-home'); break;
      case 'ferry': bus.emit('ferry', { i: +el.dataset.i, f: { n: el.dataset.name } }); break;
      case 'goto': { const [la, lo] = el.dataset.ll.split(',').map(Number); bus.emit('goto', { i: +el.dataset.i, lat: la, lon: lo }); break; }
      case 'found': { const e = A.hits && A.hits[+el.dataset.k]; if (e) bus.emit('found', e); break; }
    }
  });
}
