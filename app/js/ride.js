// What the rider sees while the GPS is on: how far is left today, the climbing left, when they are in, and what comes next.
// One piece, shown in the Tools tab, at the top of the Stage tab, and (shorter) in the bar under the tabs.
import { A } from './app.js';
import { S } from './state.js';
import { esc, num, hm, farText, todayYmd, daysBetween, addDays, dShort } from './fmt.js';
import { aheadText } from './ahead.js';

const cell = (v, unit, label) => `<div><dd>${v}${unit ? `<small>${unit}</small>` : ''}</dd><dt>${label}</dt></div>`;
export const tracking = () => A.track === 'lock' || A.track === 'background' || A.track === 'waiting' || A.track === 'error';
// A position older than this while tracking is on means the signal is gone (a tunnel, a pocket, a boat's car deck).
const STALE = 30000;
export const stale = () => !!A.gps && (A.track === 'error' || (tracking() && Date.now() - A.gps.seen > STALE));
const far = farText;
// Off the route: only said when the position is good enough to know, and never on a boat.
// (What it is comes before the name: the name of an alternative can be long, and a narrow line cuts off its end.)
export const offRoute = g => (g.alt ? (g.alt.back ? `on ${g.alt.title}, where “${g.alt.by}” is switched on` : `on an alternative that is switched off: ${g.alt.title}`) : g.off > 150 && !g.rough && !g.ferry ? `${far(g.off)} off the route` : '');
// Riding a stage on another day than the plan has it. Only said to a rider who is under way on the stage: not to one
// who has arrived, stands at a quay or by the first houses, and never on a rest day.
export function offPlan() {
  const g = A.gps;
  if (!tracking() || !g || g.i == null || !A.seq[g.i]) return false;
  const it = A.seq[g.i], today = todayYmd();
  if (it.date === today || Math.abs(daysBetween(today, it.date)) > 30 || g.arrived || g.rough || g.off >= 150 || g.km <= 1 || A.cal.some(c => c.date === today && c.type === 'rest')) return false;
  // the last kilometres of yesterday's stage ridden from the campsite, or the first ones of tomorrow's in the evening, are on plan
  const nx = A.seq[g.i + 1], pv = A.seq[g.i - 1];
  if (nx && nx.date === today && it.st.km - g.km < 10) return false;
  if (pv && pv.date === today && g.km < 10) return false;
  return true;
}
export const roughText = g => (g.rough ? `Rough position, within ${far(g.acc)}` : '');
export const dur = h => { const m = Math.round(h * 60); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`; };

// The numbers and the list. Empty string when there is no position on the route.
// The lines of the list are buttons: a tap shows the place on the map.
export function rideHtml({ list = 5 } = {}) {
  const g = A.gps;
  if (!g || g.i == null || !A.seq[g.i]) return '';
  const it = A.seq[g.i], st = it.st, left = st.km - g.km, today = todayYmd();
  // the words are made when the list is drawn, not when the position came in: the boats named are the ones still to leave
  const line = (o, k) => { const text = esc(aheadText(o)); return `<li>${o.ll || o.ferry ? `<button type="button" class="link2" data-act="ahead" data-k="${k}">${text}</button>` : text}</li>`; };
  const next = (g.items || []).slice(0, list).map(line).join('');
  const head = g.ferry ? `<p class="ridehead">On the boat, ${esc(g.ferry.n)}</p>` : g.arrived ? `<p class="ridehead">You are in ${esc(st.to)}</p>` : '';
  const warn = offRoute(g) || roughText(g);
  let done = '';
  if (g.arrived) {
    // what comes after this stage: a rest day here, or the next stage with the day it is planned for
    const nx = A.seq[g.i + 1], n = nx ? daysBetween(today, nx.date) : 0, tomorrow = A.cal.find(c => c.date === addDays(today, 1));
    const when = n === 1 ? 'Tomorrow: stage' : n > 1 ? `${dShort(nx.date)}: stage` : 'Next: stage';
    done = `${tomorrow && tomorrow.type === 'rest' && tomorrow.after === it ? `<p class="small" style="margin:0 0 8px">Tomorrow is a rest day in ${esc(st.to)}.</p>` : ''}<div class="btns" style="margin:0 0 10px">${
      S.done[st.name] ? '' : `<button class="btn primary" data-act="ride-done" data-i="${g.i}">Mark stage ${it.n} as ridden</button>`}${
      nx ? `<button class="btn" data-act="select" data-i="${g.i + 1}" data-fly="1" data-open="1">${esc(when)} ${nx.n}, ${Math.round(nx.st.km)} km</button>` : ''}</div>`;
  }
  const late = g.late && !g.arrived ? `<p class="small warn" style="margin:0 0 8px">At this pace you are at the quay in ${esc(g.late.f.n.split(' – ')[0])} about ${hm(g.late.arrive)}, after the last boat of the day.</p>` : '';
  return `${head}${g.arrived ? '' : `<dl class="facts ride">${cell(left.toFixed(1), 'km', 'to ' + esc(st.to))}${cell(num(Math.round(g.up / 10) * 10), 'm', 'climbing left')}${
    (left > 0.3 || g.quay || g.ferry) && g.eta ? cell(hm(g.eta), '', 'in at this pace') : ''}</dl>`}${late}
    ${warn ? `<p class="small warn" style="margin:0 0 8px">${esc(warn)}.</p>` : ''}
    ${A.rain && Date.now() - A.rain.t < 20 * 60000 ? `<p class="small" style="margin:0 0 8px"><span class="muted">Rain radar ${hm(new Date(A.rain.t))}:</span> ${esc(A.rain.text)}.</p>` : ''}
    ${next ? `<ul class="next">${next}</ul>` : ''}${done}`;
}
