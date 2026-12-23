// The panel: lists and pages. Every function returns HTML; clicks and typing are handled in main.js through data- attributes.
import { S, changes, saves, sinceBackup } from './state.js';
import { D, BOTH, OTHER, unit, part, placeOf, item, step, keyOf, info, statusOf, choices, here, priceOf, label, grams, litres, place, listPlace, taken, dropped, isTask, weighed, farOff, estimated, packed, capOf, holds, itemsIn, linesOf, load, totals, fit, money, entries, stepDone, checksFor, checksIn, openIn, stillOut, torqueFor, unitsOf, neededIn } from './data.js';
import { num, kr, esc, kg, weight, lit, day, ymd, low } from './fmt.js';

const size = l => lit(l).replace(/\.0$/, ''), nice = v => String(+v.toFixed(2)), much = l => lit(Math.max(0.1, l));          // much: by how much something is too full
const cut = (n, one, many) => `${num(n)} ${n === 1 ? one : many}`;
const back = '<button type="button" class="back" data-act="back">Back</button>';
const missing = () => `${back}<p class="empty">This page does not exist.</p>`;
const pick = (key, name) => { const v = statusOf(key); return `<select class="st s-${v}" data-st="${key}" aria-label="Status of ${esc(name)}">${choices(key).map(s => `<option value="${s}"${s === v ? ' selected' : ''}>${label(s, key)}</option>`).join('')}</select>`; };
const seg = key => { const v = statusOf(key); return `<div class="seg" role="group" aria-label="Status">${choices(key).map(s => `<button type="button" class="s-${s}" data-set="${key}" data-val="${s}" aria-pressed="${s === v}">${label(s, key)}</button>`).join('')}</div>`; };
// On a row: two quick buttons while the thing is not sorted, and a menu with every status after that.
const control = (key, name) => (statusOf(key) === 'open' ? `<span class="quick" role="group" aria-label="Status of ${esc(name)}"><button type="button" class="s-have" data-set="${key}" data-val="have">Have it</button><button type="button" class="s-buy" data-set="${key}" data-val="buy">To buy</button></span>` : pick(key, name));
// A number you can type with a comma or a dot. kind: g, l, kr or cap.
const field = (kind, id, value, more = '') => `<input type="text" inputmode="decimal" autocomplete="off" data-${kind}="${id}" value="${value ?? ''}" ${more}>`;
const shops = key => { const r = info(key).shops || []; return r.length ? `<h3 class="sec">Seen in shops</h3><ul class="shops">${r.map(s => `<li><span>${s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.shop)}</a>` : esc(s.shop)}</span><span class="pr">${esc(s.price)}<small>on ${day(s.read)}</small></span></li>`).join('')}</ul>` : ''; };
const notes = key => `<div class="grid2"><label class="field wide">Your notes<textarea data-note="${key}" maxlength="20000">${esc(S.note[key] || '')}</textarea></label></div>`;
const priceField = key => `<div class="grid2"><label class="field">${here(key) ? 'What it cost, in kr' : 'Price in kr'}${field('kr', key, priceOf(key), 'placeholder="Not known"')}</label></div>`;
const wait = key => (statusOf(key) === 'ordered' && info(key).wait ? `<p class="p">${esc(info(key).wait)}</p>` : '');          // news about an order, until the thing is here
// A figure that opens what it counts.
const fact = (n, text, act) => `<button type="button" class="fact" ${act}><b>${n}</b><span>${text}</span></button>`;
const sw = (attr, on, title, text) => `<button type="button" class="sw" ${attr} aria-pressed="${on}"><span class="knob"></span><span><span class="t">${title}</span><span class="d">${text}</span></span></button>`;
const blank = () => !D.known && !Object.keys(S.st).length;          // the public copy before a backup is opened in it
const linkRow = (to, name, sub, k = to) => `<li class="row" data-k="${k}"><button type="button" class="open" data-go="${to}"><span class="nm">${esc(name)}</span>${sub ? `<span class="x">${sub}</span>` : ''}</button></li>`;
const nothingKnown = () => (blank() ? '<p class="p note">This copy does not know what is ordered or bought. Save a backup on your Mac and <button type="button" class="link" data-go="more">open it here</button>.</p>' : '');

// ---------- Bike ----------
// What there is to do now: buy what takes time, ask the makers, and the next step of the build.
const quiet = () => D.checks.filter(c => c.when === 'ask' && !S.note['c:' + c.id]), who = l => l.map(c => esc(c.said.split(' ')[0])).join(' and ');
function nextUp() {
  const s = D.steps.find(x => !stepDone(x)), ask = quiet().filter(c => !S.chk[c.id]); if (blank() || !s) return '';
  return `<div class="part"><h3>What is next</h3></div><ul class="rows">${D.units.filter(early).map(u => linkRow(unitLink(u.id), `Buy the ${low(u.name)}`, esc(u.early), 'n-' + u.id)).join('')}${ask.length ? linkRow('build/ask', `Ask ${who(ask)}`, 'They have printed no torque for some of the bolts.', 'n-ask') : ''}${linkRow('build/' + s.id, `Step ${s.no}, ${low(s.name)}`, readiness(s), 'n-step')}</ul>`;
}
export function bikeView() {
  const n = { have: 0, ordered: 0, buy: 0, open: 0 }; for (const u of D.units) { const s = statusOf('u:' + u.id); n[s === 'done' ? 'have' : s]++; }
  const m = money('bike');
  let h = `<div class="h"><h2>The bike</h2></div>
  ${blank() ? '' : `<div class="facts">${[['buy', 'to buy'], ['ordered', 'ordered'], ['have', 'here'], ['open', 'not sorted']].filter(([k]) => n[k]).map(([k, t]) => fact(n[k], t, `data-list="${k}"`)).join('')}
  ${m.sum ? `<dl><dt>left to pay${m.blank ? `, ${m.blank} without a price` : ''}</dt><dd>${num(m.sum)}<small>kr</small></dd></dl>` : ''}</div>`}${nothingKnown()}${nextUp()}${sw('data-act="ghost"', S.ghost, 'Show what is missing', 'Parts that are not here yet turn see-through on the model, blue when ordered and orange when still to buy.')}`;
  for (const g of D.groups) { const us = D.units.filter(u => u.group === g.id); if (us.length) h += `<div class="part"><h3>${esc(g.name)}</h3></div><ul class="rows">${us.map(unitRow).join('')}</ul>`; }
  return h;
}
const partsOf = uid => D.parts.filter(p => p.unit === uid);
const unitLink = uid => { const ps = partsOf(uid); return ps.length === 1 ? 'bike/' + ps[0].id : 'buy/' + uid; };
// What is waiting to be checked: before ordering while it is to buy, on arrival once it is here.
function waiting(u) {
  const s = statusOf('u:' + u.id), when = s === 'buy' ? 'buy' : s === 'have' ? 'arrive' : ''; if (!when) return '';
  const c = checksFor(partsOf(u.id).map(p => p.id)).filter(x => x.when === when && !S.chk[x.id]).length;
  return c ? `<span class="todo">${when === 'buy' ? cut(c, 'thing to check before you order', 'things to check before you order') : cut(c, 'check to do now that it is here', 'checks to do now that it is here')}</span>` : '';
}
const early = u => (u.early && !['ordered', 'have', 'done'].includes(statusOf('u:' + u.id)) ? `<span class="todo">${esc(u.early)}</span>` : '');
function unitRow(u) {
  const key = 'u:' + u.id, p = priceOf(key), due = p != null && statusOf(key) === 'buy';
  return `<li class="row" data-k="${key}"><button type="button" class="open" data-go="${unitLink(u.id)}"><span class="nm">${esc(u.name)}</span><span class="x">${esc(u.product)}</span>${early(u)}${waiting(u)}</button>${due ? `<span class="nums">${kr(p)}</span>` : ''}${control(key, u.name)}</li>`;
}
const WHEN = { ask: 'Ask before you build', buy: 'Before you order', arrive: 'When it arrives', build: 'While building' };
// What you have written down, held against the drawing. Nothing is said until the number has as many digits as it should.
function judge(x) {
  const t = (S.note['c:' + x.id] || '').replace(',', '.').match(/\d+(\.\d+)?/), v = t ? +t[0] : 0, digits = n => String(Math.floor(n)).length; if (!t || digits(v) < digits(x.want)) return '';
  return (x.min != null ? v >= x.min : Math.abs(v - x.want) < x.tol + 0.01) ? '<span class="ok">That is fine.</span>' : `<span class="warn">${esc(x.off)}</span>`;
}
const check = x => `<li data-k="${x.id}"><label><input type="checkbox" data-chk="${x.id}"${S.chk[x.id] ? ' checked' : ''}><span>${esc(x.text)}</span></label>${x.ask ? `<input type="text" class="ask" maxlength="2000" ${/ in mm$/.test(x.ask) ? 'inputmode="decimal" ' : ''}data-note="c:${x.id}" value="${esc(S.note['c:' + x.id] || '')}" placeholder="${esc(x.ask)}" aria-label="${esc(x.ask)}">${x.want ? `<p class="judge" aria-live="polite">${judge(x)}</p>` : ''}` : ''}</li>`;
function checks(ids) {
  const list = checksFor(ids);
  return Object.keys(WHEN).map(w => { const c = list.filter(x => x.when === w); return c.length ? `<h3 class="sec">${WHEN[w]}</h3><ul class="checks">${c.map(check).join('')}</ul>` : ''; }).join('');
}
// How hard to tighten, and with what. A row without a source is something the maker has not said, and then another maker's figure is only for comparing.
const out = (url, t) => `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(t)}</a>`;
const torqueRows = rows => `<dl class="spec torque">${rows.map(([w, v, src, url, , tool, other]) => `<dt>${esc(w)}${tool ? `<small>${esc(tool)}</small>` : ''}${other ? `<small>To compare: ${out(other[1], other[0])}</small>` : ''}</dt><dd${src ? '' : ' class="none"'}>${esc(v)}${src ? `<small>${out(url, src)}</small>` : ''}</dd>`).join('')}</dl>`;
const whyAsk = rows => (rows.some(t => t[1].startsWith('Ask')) ? `<p class="p small muted">Where it says “Ask”, the maker has printed no figure. Do not guess: ${out('https://www.parktool.com/en-us/blog/repair-help/torque-specifications-and-concepts', 'in Park Tool’s table')}, stem bolts go from 5 to 10 N·m between makers.</p>` : '');
const torques = rows => (rows.length ? `<h3 class="sec">Tighten to</h3>${torqueRows(rows)}${whyAsk(rows)}` : '');
const goRows = l => `<ul class="rows flat">${l.map(([to, name]) => `<li class="row"><button type="button" class="open one" data-go="${to}">${esc(name)}</button></li>`).join('')}</ul>`;
function unitBody(uid, ids) {
  const key = 'u:' + uid, i = info(key), s = D.steps.filter(x => x.parts.some(p => ids.includes(p)) || (x.units || []).includes(uid));
  const soon = early(unit(uid)); return `${seg(key)}${soon && `<p class="p">${soon}</p>`}${i.paid ? `<dl class="spec"><dt>Price</dt><dd>${esc(i.paid)}</dd></dl>` : priceField(key)}${wait(key)}${i.note ? `<p class="p">${esc(i.note)}</p>` : ''}${checks(ids)}${torques(torqueFor(ids))}
  ${s.length ? `<h3 class="sec">In the build</h3>${goRows(s.map(x => ['build/' + x.id, `Step ${x.no}, ${low(x.name)}`]))}` : ''}${shops(key)}<h3 class="sec">Notes</h3>${notes(key)}`;
}
export function partView(id) {
  const p = part(id); if (!p) return missing();
  const u = unit(p.unit), sib = partsOf(u.id).filter(x => x.id !== id);
  return `${back}<div class="head"><h2>${esc(p.name)}</h2><p>${esc(p.product)}</p></div>
  ${sib.length ? `<p class="p small">Bought with the rest of <button type="button" class="link" data-go="buy/${u.id}">${esc(u.name)}</button>, which has one status and one price.</p>` : ''}
  ${p.facts.length ? `<dl class="spec">${p.facts.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : ''}${unitBody(u.id, [id])}`;
}
export function unitView(uid) {
  const u = unit(uid); if (!u) return missing(); const ps = partsOf(uid);
  return `${back}<div class="head"><h2>${esc(u.name)}</h2><p>${esc(u.product)}</p></div>
  ${ps.length ? `<ul class="rows gap">${ps.map(p => `<li class="row"><button type="button" class="open" data-go="bike/${p.id}"><span class="nm">${esc(p.name)}</span><span class="x">${esc(p.product)}</span></button></li>`).join('')}</ul>` : '<p class="p small muted">This is not drawn on the model.</p>'}${unitBody(uid, ps.map(p => p.id))}`;
}

// ---------- Build ----------
// In a step, something with several parts goes by the parts that are fitted there: “crank”, not “groupset”.
const nameIn = (s, u) => { const ps = s.parts.map(part).filter(p => p.unit === u.id); return ps.length && ps.length < partsOf(u.id).length ? ps.map((p, i) => (i ? low(p.name) : p.name)).join(', ') : u.name; };
const isTool = u => u.group === 'tools', names = (s, us) => { const n = us.map(u => esc(low(nameIn(s, u)))); return n.length > 3 ? `${n.slice(0, 2).join(', ')} and ${n.length - 2} more` : n.join(', '); };
// What a step is still waiting for: the parts first, and the tools once the parts are here.
function readiness(s) {
  const left = openIn(s).length; if (stepDone(s)) return left ? `Done, <span class="todo in">${cut(left, 'check', 'checks')} still open</span>` : '<span class="ok">Done</span>'; if (blank()) return '';
  const miss = unitsOf(s).filter(u => !here('u:' + u.id)), parts = miss.filter(u => !isTool(u)), of = st => parts.filter(u => statusOf('u:' + u.id) === st), coming = of('ordered'), buy = of('buy'), open = of('open');
  if (parts.length) return [buy.length ? `<span class="todo">To buy: ${names(s, buy)}</span>` : '', open.length ? `<span class="ln">Not sorted: ${names(s, open)}</span>` : '', coming.length ? `<span class="ln">On its way: ${names(s, coming)}</span>` : ''].join('');
  return miss.length ? `${unitsOf(s).some(u => !isTool(u)) ? 'The parts are here. ' : ''}Tools to find: ${names(s, miss)}` : '<span class="ok">Everything for this is here</span>';
}
export function buildView() {
  const done = D.steps.filter(stepDone).length, next = D.steps.find(s => !stepDone(s));
  const tools = D.units.filter(isTool), steps = u => D.steps.filter(s => (s.units || []).includes(u.id)).map(s => s.no), list = a => (a.length > 1 ? `steps ${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}` : `step ${a[0]}`);
  return `<div class="h"><h2>Building the bike</h2><span class="aside">${done} of ${D.steps.length} done</span></div>
  <p class="p">${next ? done ? 'The model shows the bike as built so far. What is not fitted yet hangs beside it.' : 'The order to build in. Each step shows its parts going on, with tools, torque and what to check.' : 'Every step is done.'}</p>
  ${next ? `<div class="btns"><button type="button" class="btn primary" data-go="build/${next.id}">${done ? 'Go on with' : 'Start with'} step ${next.no}, ${esc(low(next.name))}</button></div>` : ''}
  <ul class="rows">${linkRow('build/tight', 'How tight', 'Every torque on one page, with the tool for it')}${linkRow('build/ask', 'Ask before you build', quiet().length ? `${who(quiet())} ${quiet().length > 1 ? 'have' : 'has'} not answered yet` : 'All answered')}</ul>
  <ol class="rows steps">${D.steps.map(s => `<li class="row${stepDone(s) ? ' off' : ''}${s === next ? ' next' : ''}" data-k="${s.id}"><button type="button" class="open" data-go="build/${s.id}"><span class="no" aria-hidden="true">${stepDone(s) ? '✓' : s.no}</span><span class="nm">${esc(s.name)}</span><span class="x">${readiness(s)}</span></button></li>`).join('')}</ol>
  <div class="part"><h3>Tools and supplies</h3></div><ul class="rows">${tools.map(u => `<li class="row" data-k="t-${u.id}"><button type="button" class="open" data-go="${unitLink(u.id)}"><span class="nm">${esc(u.name)}</span><span class="x">For ${list(steps(u))}</span></button>${control('u:' + u.id, u.name)}</li>`).join('')}</ul>`;
}
const asks = () => D.checks.filter(c => c.when === 'ask');
export const askView = () => `${back}<div class="head"><h2>Ask before you build</h2><p>The makers have printed no figure for these. What you write here is shown on the page <button type="button" class="link" data-go="build/tight">How tight</button> and in the steps that need it.</p></div><ul class="checks">${asks().map(check).join('')}</ul>`;
// Every torque on one page, by where it is on the bike.
export function tightView() {
  const rows = torqueFor(null);
  return `${back}<div class="head"><h2>How tight</h2><p>Every torque in the build, and the tool for it. The links open the page in the maker’s manual.</p></div>${recall({ recall: asks().map(c => c.id) })}
  ${D.tight.map(([name, ids]) => { const l = rows.filter(t => ids.includes(t[4].split(' ')[0])); return l.length ? `<h3 class="sec">${esc(name)}</h3>${torqueRows(l)}` : ''; }).join('')}${whyAsk(rows)}`;
}
// Answers from earlier that this step needs, and who has not answered yet.
function recall(s) {
  const list = (s.recall || []).map(id => D.checks.find(x => x.id === id)), said = c => S.note['c:' + c.id], wait = quiet().filter(c => list.includes(c));
  return list.filter(said).map(c => `<p class="p note"><b>${esc(c.said)}:</b> ${esc(said(c))}</p>`).join('') + (wait.length ? `<p class="p small muted">${who(wait)} ${wait.length > 1 ? 'have' : 'has'} not answered yet. <button type="button" class="link" data-go="build/ask">What to ask</button></p>` : '');
}
export function stepView(id) {
  const s = step(id); if (!s) return missing(); const k = D.steps.indexOf(s), prev = D.steps[k - 1], next = D.steps[k + 1], done = stepDone(s), list = checksIn(s), us = unitsOf(s), more = info('s:' + id).text;
  const chip = u => { const key = 'u:' + u.id, ok = here(key); return `<li data-k="${u.id}"><button type="button" data-go="${unitLink(u.id)}" class="${ok ? 'got' : 's-' + statusOf(key)}">${ok ? '✓ ' : ''}${esc(nameIn(s, u))}${['buy', 'ordered'].includes(statusOf(key)) ? `<small>${low(label(statusOf(key), key))}</small>` : ''}</button></li>`; };
  return `${back}<div class="head"><h2>${s.no}. ${esc(s.name)}</h2></div>
  <h3 class="need-h">You need</h3><ul class="need">${[...us.filter(u => !isTool(u)), ...us.filter(isTool)].map(chip).join('')}${(s.tools || []).map(t => `<li><span>${esc(t)}</span></li>`).join('')}</ul>
  ${s.careful ? `<p class="p careful"><b>Take care.</b> ${esc(s.careful)}</p>` : ''}${s.text.map(t => `<p class="p step-text">${esc(t).replace(/^([A-Z][\w ]{1,14}):/, '<b>$1:</b>')}</p>`).join('')}${more ? `<p class="p note">${esc(more)}</p>` : ''}${recall(s)}
  ${s.marks ? `<h3 class="sec">The letters on the model</h3><dl class="spec">${D.ports.map(([l, t]) => `<dt>${esc(l)}</dt><dd>${esc(t)}</dd>`).join('')}</dl>` : ''}
  ${s.parts.length ? '<div class="btns"><button type="button" class="btn" data-act="replay">Show it on the model</button></div>' : ''}
  ${(s.manuals || []).length ? `<ul class="rows flat">${s.manuals.map(([n, url]) => `<li class="row"><a class="open one" href="${esc(url)}" target="_blank" rel="noopener">${esc(n)}</a></li>`).join('')}</ul>` : ''}
  ${torques(s.torque || [])}${list.length ? `<h3 class="sec">Check</h3><ul class="checks">${list.map(check).join('')}</ul>` : ''}
  <div class="btns end"><button type="button" class="btn${done ? '' : ' primary'}" data-act="${done ? 'undone' : 'done'}">${done ? 'Not done after all' : 'This step is done'}</button></div>
  <div class="pager">${prev ? `<button type="button" class="link" data-go="build/${prev.id}" data-swap>Back to step ${prev.no}</button>` : '<span></span>'}${next ? `<button type="button" class="link" data-go="build/${next.id}" data-swap>Step ${next.no}, ${esc(low(next.name))}</button>` : ''}</div>`;
}
// Asked when a step is marked as done with checks still open, or with parts that are not marked as here.
export function openSheet(s) {
  const l = openIn(s), m = stillOut(s), by = st => names(s, m.filter(u => statusOf('u:' + u.id) === st)), buy = by('buy'), way = by('ordered');
  return `<h2 id="ask-title">${l.length === 1 ? 'One check is still open' : l.length ? `${l.length} checks are still open` : 'Are the parts here?'}</h2>${l.length ? `<ul class="plain">${l.map(c => `<li>${esc(c.text.split('. ')[0].replace(/\.$/, ''))}.</li>`).join('')}</ul>` : ''}
  ${m.length ? `<p>${[buy && `Still marked as to buy: ${buy}.`, way && `Still marked as ordered: ${way}.`].filter(Boolean).join(' ')} ${m.length > 1 ? 'They count' : 'It counts'} as here when the step is done.</p>` : ''}<div class="btns"><button type="button" class="btn primary" data-to="">Go back${l.length ? ' to the checks' : ''}</button><button type="button" class="btn" data-to="yes">${l.length ? 'Done anyway' : 'Yes, it is done'}</button></div>`;
}

// ---------- Packing: plan, weigh, pack ----------
const modes = () => `<div class="modes" role="group" aria-label="What you are doing">${[['plan', 'Plan'], ['weigh', 'Weigh'], ['pack', 'Pack']].map(([m, n]) => `<button type="button" data-mode="${m}" aria-pressed="${S.mode === m}">${n}</button>`).join('')}</div>`;
const bar = (f, cls = '') => `<span class="bar ${cls}"><i style="width:${Math.max(0, Math.min(100, f * 100)).toFixed(1)}%"></i></span>`;
const fillBar = t => (t.cap == null ? '' : t.over ? `<span class="bar over"><i style="width:100%"></i><u style="width:${((t.l - t.cap) / t.l * 100).toFixed(1)}%"></u></span>` : bar(t.l / t.cap));
// The short text on the bags in the model.
export const tagText = (id, t) => { if (S.mode === 'pack') { const l = itemsIn(id); return `${l.filter(packed).length} / ${l.length}`; } return S.mode === 'weigh' || t.cap == null ? weight(t.g) : `${lit(t.l)} / ${size(t.cap)} L`; };
const GROUP = { worn: 'Worn on you', bike: 'Fixed to the bike', none: 'To do before you go', hidden: 'Not shown in this copy', home: 'Staying at home' };
const groupOf = id => (id === 'home' ? D.items.filter(it => !taken(it)) : D.items.filter(it => taken(it) && place(it) === id));
const inPlace = id => (placeOf(id) ? itemsIn(id) : groupOf(id));
const FIT = 'A packing that fits', over = (m, c) => D.places.map(p => ({ p, t: load(p.id, m, c) })).filter(x => x.t.over), tooFull = () => over().length > 0;
const full = l => l.map(({ p, t }) => `${low(p.name)}, ${much(t.l - t.cap)} L`).join('; ');          // the bags that are too full, and by how much
const spots = ids => [...D.places.map(p => [p.id, p.name]), ...ids.map(id => [id, GROUP[id]])].filter(([id]) => id !== 'hidden' || groupOf(id).length);
const count = list => { const n = list.filter(packed).length; return { n, of: list.length, all: list.length > 0 && n === list.length }; };
export function packView(q, stay) {
  const head = `<div class="h"><h2>Packing</h2></div>${modes()}`;
  if (S.mode === 'weigh') return head + weighAll(q, stay);
  if (S.mode === 'pack') {
    const every = D.items.filter(taken), c = count(every);
    return `${head}<div class="facts"><dl><dt>of ${c.of} packed or done</dt><dd>${c.n}</dd></dl>${c.of - c.n ? fact(c.of - c.n, 'left, show them', 'data-go="pack/left"') : ''}</div>
    <ul class="rows">${spots(['worn', 'bike', 'none', 'hidden']).map(([id, name]) => { const x = count(inPlace(id)); return x.of ? `<li class="row" data-k="${id}"><button type="button" class="open" data-go="pack/${id}"><span class="nm">${esc(name)}</span>${bar(x.n / x.of)}</button><span class="nums"><b>${x.all ? '<span class="ok">✓ Ready</span>' : `${x.n} of ${x.of}`}</b></span></li>` : ''; }).join('')}</ul>
    <p class="p small muted">Tick things off as they go into the bags. For a test pack in spring and the real one in July, clear the ticks in between.</p>${Object.keys(S.pk).length ? '<div class="btns"><button type="button" class="btn" data-act="unpack">Clear all ticks</button></div>' : ''}`;
  }
  const t = totals(), all = weighable(), est = all.filter(estimated).length, pc = z => Math.round(t[z] / t.all * 100) || 0;
  return `${head}<dl class="facts"><div><dt>luggage, with food and water</dt><dd>${kg(t.all)}<small>kg</small></dd></div><div class="${t.over ? 'bad' : ''}"><dt>${t.over ? 'to fit' : 'packed volume'}</dt><dd>${lit(t.l)}<small>of ${size(t.cap)} L</small></dd></div></dl>
  <div class="balance" role="img" aria-label="Weight: front ${kg(t.front)}, frame ${kg(t.frame)}, rear ${kg(t.rear)} kilos">${[['front', 'Front'], ['frame', 'Frame'], ['rear', 'Rear']].map(([z, n]) => `<span style="flex:${Math.max(16, pc(z))}">${n} ${kg(t[z])} kg</span>`).join('')}</div>
  ${t.over ? `<p class="p"><span class="warn">All the bags together are ${much(t.l - t.cap)} L too small.</span> Leave something at home, or choose a larger bag and type in its size.</p>` : tooFull() ? `<p class="p">The bags have room together, but <span class="warn">too full: ${esc(full(over()))}.</span></p>` : ''}
  ${fitLine()}
  ${est ? `<p class="p small muted">${est} of ${all.length} weights are estimates. <button type="button" class="link" data-mode="weigh">Type in real ones</button></p>` : '<p class="p small muted">Every weight here is measured or from the maker.</p>'}
  <ul class="rows">${D.places.map(p => { const l = load(p.id), bad = l.over ? `${much(l.l - l.cap)} L too much` : l.heavy ? `${weight(l.g - l.max)} over the cage’s limit` : ''; return `<li class="row" data-k="${p.id}"><button type="button" class="open" data-go="pack/${p.id}"><span class="nm">${esc(p.name)}</span><span class="x">${bad ? `<span class="warn">${bad}</span>` : cut(l.n, 'thing', 'things')}</span>${fillBar(l)}</button><span class="nums"><b>${weight(l.g)}</b>${l.cap ? `${lit(l.l)} / ${size(l.cap)} L` : ''}</span></li>`; }).join('')}</ul>
  <div class="part"><h3>Not in a bag</h3></div><ul class="rows">${['worn', 'bike', 'none', 'hidden', 'home'].filter(id => id !== 'hidden' || groupOf(id).length).map(id => { const list = groupOf(id), g = list.reduce((a, it) => a + grams(it), 0); return `<li class="row" data-k="${id}"><button type="button" class="open" data-go="pack/${id}"><span class="nm">${GROUP[id]}</span><span class="x">${cut(list.length, 'thing', 'things')}</span></button><span class="nums">${g && id !== 'home' ? `<b>${weight(g)}</b>` : ''}</span></li>`; }).join('')}</ul>`;
}
const weighable = () => D.items.filter(it => taken(it) && !['none', 'hidden'].includes(place(it)));
const weighRow = it => `<li class="row" data-k="${it.id}"><button type="button" class="open" data-go="item/${it.id}"><span class="nm">${esc(it.name)}</span><span class="x">${weighed(it) ? (farOff(it) ? `<span class="todo in">The estimate was ${weight(it.g)}</span>` : it.g ? `The estimate was ${weight(it.g)}` : 'Weighed') : it.src ? `${weight(it.g)} from the maker` : it.g ? `About ${weight(it.g)}` : 'No weight yet'}${BOTH[place(it)] ? ', for both sides together' : ''}</span></button><label class="w">${field('g', it.id, S.g[it.id] != null ? nice(S.g[it.id]) : '', `placeholder="${nice(it.g)}" enterkeyhint="next" aria-label="Weight of ${esc(it.name)} in grams"`)}<span>g</span></label></li>`;
function weighAll(q, stay) {
  const all = weighable(), n = all.filter(weighed).length, words = cutUp(q), about = it => `${it.name} ${it.also || ''}`, match = words.length ? finder(words, all.map(about)) : () => true, hit = it => match(about(it)) && (!S.rest || !weighed(it) || stay.has(it.id)), seen = new Set();
  const groups = spots(['worn', 'bike']).map(([id, name]) => [name, inPlace(id).filter(it => !isTask(it) && hit(it) && !seen.has(it.id) && seen.add(it.id))]).filter(([, l]) => l.length); groups.forEach(([, l]) => l.forEach(it => stay.add(it.id)));
  return `<dl class="facts"><div><dt>of ${all.length} weighed</dt><dd>${n}</dd></div><div><dt>luggage so far</dt><dd>${kg(totals().all)}<small>kg</small></dd></div></dl>
  <div class="find"><input type="search" id="q" placeholder="Find what is on the scale" aria-label="Find what is on the scale" value="${esc(q)}" autocomplete="off"><div class="filters"><button type="button" data-rest="" aria-pressed="${!S.rest}">Everything<span>${all.length}</span></button><button type="button" data-rest="1" aria-pressed="${!!S.rest}">Not weighed yet<span>${all.length - n}</span></button></div></div>
  ${groups.map(([name, l]) => `<div class="part" data-k="h-${esc(name)}"><h3>${esc(name)}</h3></div><ul class="rows" data-k="l-${esc(name)}">${l.map(weighRow).join('')}</ul>`).join('') || `<p class="empty">Nothing here${words.length ? ` for “${esc(q)}”` : ''}.</p>`}`;
}
// Everything that is not in a bag yet, or not done. A row stays while you are on the page, so that a slip can be taken back.
export function leftView(stay) {
  const groups = spots(['worn', 'bike', 'none', 'hidden']).map(([id, name]) => [id, name, inPlace(id).filter(it => !packed(it) || stay.has(it.id))]).filter(x => x[2].length), seen = new Set(), n = D.items.filter(it => taken(it) && !packed(it)).length;
  groups.forEach(g => { g[2] = g[2].filter(it => !seen.has(it.id) && seen.add(it.id)); g[2].forEach(it => stay.add(it.id)); });
  return `${back}<div class="head"><h2>Left to pack</h2><p>${n ? cut(n, 'thing', 'things') : 'Everything is packed and done.'}</p></div>${groups.filter(x => x[2].length).map(([id, name, l]) => `<div class="part" data-k="h-${id}"><h3>${esc(name)}</h3></div><ul class="rows ticks" data-k="l-${id}">${l.map(it => tick(it)).join('')}</ul>`).join('')}`;
}
const addRow = (pl, what = 'Add a thing') => `<form class="add" data-add="${pl}"><input type="text" name="name" maxlength="120" placeholder="${what}" aria-label="${what}" autocomplete="off" enterkeyhint="done"><button type="submit" class="btn">Add</button></form>`;
const mover = it => `<button type="button" class="mv" data-move="${it.id}" aria-label="Move ${esc(it.name)}">Move</button>`;
function tick(it, more = '') {
  const key = keyOf(it), away = it.extra || isTask(it) || here(key) || statusOf(key) === 'open' ? '' : `<span class="todo">${label(statusOf(key), key)}</span>`;
  return `<li data-k="${it.id}"><label><input type="checkbox" data-pk="${it.id}"${packed(it) ? ' checked' : ''}><span><span class="nm">${esc(it.name)}</span>${more}${away}</span></label>${isTask(it) ? '' : mover(it)}</li>`;
}
const half = (it, id) => (placeOf(id) && holds(it, id) < 1 ? 'half here' : '');
// Offered while something is too full, and shown for as long as you use it.
const fitLine = () => { const f = fit(); return f.on ? '<p class="p small muted">You are using the suggested plan. <button type="button" class="link" data-go="pack/fit">Look at it again</button></p>' : tooFull() ? `<div class="btns"><button type="button" class="btn" data-go="pack/fit">${FIT}</button></div>` : ''; };
export function fitView() {
  const f = fit(), now = totals(), then = totals(f.moves, f.caps), full_ = over(f.moves, f.caps), from = it => (f.on ? listPlace(it) : place(it)), moved = f.all.filter(([it, p]) => taken(it) && from(it) !== p);
  // the names of what moves; a section that goes as a whole is named as one, such as the first aid kit
  const called = l => { const w = Object.entries(D.fit.whole || {}).map(([n, name]) => ({ sec: D.sections.indexOf(n), name })).filter(x => l.some(it => it.sec === x.sec) && D.items.every(it => it.sec !== x.sec || !taken(it) || l.includes(it) || (f.moves[it.id] || '') === place(it)));
    return esc([...l.filter(it => !w.some(x => x.sec === it.sec)).map(it => it.name.replace(/, \d+$/, '')), ...w.map(x => x.name)].map((x, i) => (i ? low(x) : x)).join(', ')); };
  const come = p => called(moved.filter(([, x]) => x === p).map(([it]) => it)), gone = p => called(moved.filter(([it]) => (BOTH[from(it)] || [from(it)]).includes(p)).map(([it]) => it)), yours = p => S.cap[p] != null && S.cap[p] !== D.fit.caps[p];
  const bags = Object.keys(f.caps).filter(p => capOf(placeOf(p)) !== f.caps[p]).length, how = [bags && cut(bags, 'larger bag', 'larger bags'), moved.length && `${cut(moved.length, 'thing', 'things')} moved`].filter(Boolean).join(' and ');
  const rows = D.places.filter(p => p.cap && (p.id !== 'bar' || full_.some(x => x.p === p))).map(p => ({ p, t: load(p.id, f.moves, f.caps), from: f.on ? p.cap : capOf(p), to: f.caps[p.id] ?? capOf(p) })), sizes = r => (yours(r.p.id) ? `<b>${size(r.to)} L is your size.</b>` : r.from !== r.to ? `<b>${size(r.from)} L becomes ${size(r.to)} L.</b> ${esc(D.fit.bags[r.p.id] || '')}` : '');
  const chosen = rows.some(r => yours(r.p.id) || (r.p.self || []).map(item).some(it => !it.unit && ['ordered', 'have'].includes(statusOf(keyOf(it))))), ln = (t, x) => (x ? `<span class="ln">${t}${x}</span>` : ''), outside = come('deck');
  return `${back}<div class="head"><h2>${FIT}</h2></div>
  <p class="p">${f.on ? `This is how it is packed now. The bags hold ${lit(now.l)} of ${size(now.cap)} L.` : `Your things fill ${lit(now.l)} L, and the bags take ${size(now.cap)} L. ${how ? `With ${how}, ` : 'Now '}${full_.length ? 'almost everything has room' : 'there is room for everything'}.`}${full_.length ? ` <span class="warn">Still too full: ${esc(full(full_))}.</span>` : ''}</p>
  <p class="p">${chosen ? '' : 'No bag is chosen yet. Wait until you can try the sizes on the finished bike. '}A roll-top bag holds about a tenth less than its label once it is rolled shut${full_.length ? '' : ', and there is room for that here'}.</p>
  <div class="btns"><button type="button" class="btn${f.on ? '' : ' primary'}" data-act="${f.on ? 'unfit' : 'fit'}">${f.on ? 'Go back to how it was' : 'Use this plan'}</button></div>
  <ul class="rows fit">${rows.map(r => `<li class="row" data-k="${r.p.id}"><button type="button" class="open" data-go="pack/${r.p.id}"><span class="nm">${esc(r.p.name)}</span>${ln('', sizes(r))}${ln('Moved here: ', come(r.p.id))}${ln('Moved out: ', gone(r.p.id))}${fillBar(r.t)}</button><span class="nums"><b>${weight(r.t.g)}</b>${lit(r.t.l)} / ${size(r.t.cap)} L</span></li>`).join('')}</ul>
  ${outside ? `<p class="p">Strapped to the outside: ${outside}.</p>` : ''}${f.leave.map(it => `<p class="p"><b>Not needed: ${esc(low(it.name))}.</b> ${esc(D.fit.leave[it.id].text)}</p>`).join('')}${full_.length ? '' : `<p class="p">${esc(D.fit.note)}</p>`}<p class="p small muted">Weight in front ${kg(then.front)} kg, in the frame ${kg(then.frame)} kg and at the rear ${kg(then.rear)} kg.</p>`;
}
export function placeView(id) {
  const p = placeOf(id); if (!p && !GROUP[id]) return missing();
  const still = S.mode !== 'plan', L = still ? it => it.l : litres, G = still ? it => it.g : grams;      // while weighing and packing the order must not change under your fingers
  const list = inPlace(id).slice().sort((a, b) => (p && p.cap ? L(b) * holds(b, id) - L(a) * holds(a, id) : 0) || G(b) - G(a)), title = p ? p.name : GROUP[id], h = it => (p ? holds(it, id) : 1), sub = (...x) => { const s = x.filter(Boolean).join(', '); return s ? `<span class="x">${s.charAt(0).toUpperCase() + s.slice(1)}</span>` : ''; };
  const head = text => `${back}<div class="head"><h2>${esc(title)}</h2>${text ? `<p>${text}</p>` : ''}</div>${id === 'home' || id === 'none' || id === 'hidden' ? '' : modes()}`;
  if (id === 'home') return `${head('Things you are not bringing.')}<ul class="rows">${list.map(it => `<li class="row" data-k="${it.id}"><button type="button" class="open" data-go="item/${it.id}"><span class="nm">${esc(it.name)}</span>${sub(weight(grams(it)), it.optional ? 'optional' : '')}</button><button type="button" class="btn small-btn" data-take="${it.id}">Bring it</button></li>`).join('')}</ul>`;
  if (S.mode === 'pack' || id === 'none') {
    const c = count(list), order = spots(['worn', 'bike', 'none', 'hidden']).map(x => x[0]), next = order.slice(order.indexOf(id) + 1).concat(order).find(x => x !== id && !count(inPlace(x)).all && inPlace(x).length);
    return `${head(id === 'none' ? 'Things to arrange, not to carry.' : p ? esc(p.about) : '')}<dl class="facts"><div><dt>of ${c.of} ${id === 'none' ? 'done' : 'packed'}</dt><dd>${c.n}</dd></div></dl>
    <ul class="rows ticks">${list.map(it => tick(it, sub(half(it, id), isTask(it) && it.text ? esc(it.text) : ''))).join('')}</ul>${id === 'hidden' ? '' : addRow(id, id === 'none' ? 'Add something to arrange' : undefined)}
    ${c.all && next ? `<div class="btns end"><button type="button" class="btn primary" data-go="pack/${next}" data-swap>Next: ${esc((placeOf(next) || { name: GROUP[next] }).name)}</button></div>` : ''}`;
  }
  if (S.mode === 'weigh') return `${head()}<ul class="rows">${list.map(weighRow).join('')}</ul>`;
  const nums = it => `<span class="nums"><b>${weight(grams(it) * h(it))}</b>${p && p.cap && litres(it) ? lit(litres(it) * h(it)) + ' L' : estimated(it) && it.g ? '<span class="est">about</span>' : ''}</span>`;
  const row = it => `<li class="row" data-k="${it.id}"><button type="button" class="open" data-go="item/${it.id}"><span class="nm">${esc(it.name)}</span>${sub((p && p.self || []).includes(it.id) ? 'the bag itself' : '', it.optional ? 'optional' : '', half(it, id))}</button>${nums(it)}${mover(it)}</li>`;
  if (!p) return `${head(cut(list.length, 'thing', 'things'))}<ul class="rows">${list.map(row).join('')}</ul>${id === 'hidden' ? '' : addRow(id)}`;
  const t = load(id);
  return `${head(esc(p.about))}<dl class="facts"><div class="${t.heavy ? 'bad' : ''}"><dt>${t.max ? `of ${size(t.max / 1000)} kg the cage takes` : 'weight'}</dt><dd>${weight(t.g).replace(/ (k?g)$/, '<small>$1</small>')}</dd></div>${t.cap ? `<div class="${t.over ? 'bad' : ''}"><dt>of ${size(t.cap)} litres</dt><dd>${lit(t.l)}<small>L</small></dd></div>` : ''}</dl><div class="wide-bar">${fillBar(t)}</div>
  ${t.over ? `<p class="p"><span class="warn">${much(t.l - t.cap)} L too much.</span> Move something to a bag with room, or leave it at home.</p>${fitLine()}` : ''}${t.heavy ? `<p class="p"><span class="warn">${weight(t.g - t.max)} more than the cage takes.</span></p>` : ''}
  ${p.cap ? `<div class="size"><label>Size of the bag ${field('cap', id, nice(capOf(p)))} L</label><p class="small muted">${S.cap[id] != null && S.cap[id] !== p.cap ? `Planned at ${size(p.cap)} L. <button type="button" class="link" data-orig-cap="${id}">Go back to that</button>` : `Type in the real one when it is chosen${id === 'frame' ? '' : ', and the model follows'}.${p.size ? ` Drawn at ${esc(p.size)}.` : ''}`}</p></div>` : ''}
  <ul class="rows">${list.map(row).join('')}</ul>${addRow(id)}`;
}
// Where can it go? One line per place, with the room there would be left.
export function moveSheet(id) {
  const it = item(id), now = place(it), line = (to, name, text, bad) => `<li><button type="button" data-to="${to}"${to === now && taken(it) ? ' aria-current="true"' : ''}><span>${esc(name)}</span><span class="${bad ? 'warn' : ''}">${text}</span></button></li>`;
  const room = to => { const ls = (BOTH[to] || [to]).map(x => load(x, { [it.id]: to })), over = Math.max(...ls.map(l => (l.cap == null ? -Infinity : l.l - l.cap))), heavy = Math.max(...ls.map(l => (l.max ? l.g - l.max : -Infinity))); if (to === now && taken(it)) return ['It is here now', false]; if (over > 0.049) return [`${much(over)} L too much`, true]; if (heavy > 0) return [`${weight(heavy)} too heavy`, true]; return over === -Infinity ? ['', false] : [over > -0.05 ? 'Just fits' : `${lit(-over)} L left`, false]; };
  return `<h2 id="ask-title">Where should it go?</h2><p>${esc(it.name)}, ${[grams(it) ? weight(grams(it)) : '', litres(it) ? lit(litres(it)) + ' L' : ''].filter(Boolean).join(' and ') || 'no weight yet'}</p>
  <ul><li><button type="button" data-to="home"${taken(it) ? '' : ' aria-current="true"'}><span>Leave it at home</span><span>${taken(it) ? '' : 'It is here now'}</span></button></li>${D.places.map(p => line(p.id, p.name, ...room(p.id))).join('')}${['fork_b', 'rack_b'].map(b => line(b, OTHER[b], ...room(b))).join('')}${['worn', 'bike', 'none'].map(b => line(b, OTHER[b], now === b && taken(it) ? 'It is here now' : '')).join('')}</ul><button type="button" class="btn" data-to="">Cancel</button>`;
}
export function itemView(id) {
  const it = item(id); if (!it) return missing();
  const key = keyOf(it), i = info(key), on = taken(it), pl = place(it), task = isTask(it), text = info('i:' + id).text || it.text, own = S.g[id] != null || S.l[id] != null, src = own ? 'You typed in your own figures.' : it.src ? `From ${esc(it.src)}.` : it.g || it.l ? 'Weight and volume are estimates.' : '';
  const where = whereText(it);
  return `${back}<div class="head"><h2>${esc(it.name)}</h2>${text ? `<p>${esc(text).replace(/(\d) (°C|km|kg|g|L|mm|cm|m)\b/g, '$1\u00a0$2').replace(/ °C/g, '\u00a0°C')}</p>` : ''}${it.onway ? '<p>Buy the first one before the trip and the rest on the way.</p>' : ''}</div>
  ${it.extra ? '' : seg(key)}
  ${it.unit ? `<p class="p small">This is also a bike part, and they share one status: <button type="button" class="link" data-go="${unitLink(it.unit)}">${esc(unit(it.unit).name)}</button>.</p>` : ''}
  ${task ? '' : sw(`data-take="${id}"`, on, 'Bring it', it.own ? 'You added this yourself.' : it.optional ? 'Optional on the checklist.' : 'Part of the core kit.')}
  ${on ? `<h3 class="sec">Where it goes</h3><div class="btns"><button type="button" class="btn wide" data-move="${id}"><span>${esc(where)}</span><span class="link">Move</span></button></div>` : ''}
  ${task ? '' : `<div class="grid2"><label class="field">Weight in grams${field('g', id, nice(grams(it)))}</label><label class="field">Packed volume in litres${field('l', id, nice(litres(it)))}</label></div>
  <p class="p small muted">${src}${own && !it.own ? ` <button type="button" class="link" data-orig="${id}">Go back to ${weight(it.g)} and ${lit(it.l)} L</button>` : ''}</p>`}
  ${wait(key)}${it.note || i.note ? `<p class="p">${esc([it.note, i.note].filter(Boolean).join(' '))}</p>` : ''}
  ${it.unit || it.extra ? '' : `${shops(key)}<h3 class="sec">${task ? 'Notes' : 'Price and notes'}</h3>${task ? '' : priceField(key)}${notes(key)}`}
  ${it.own ? `<div class="btns"><button type="button" class="btn" data-drop="${id}">Remove it from the list</button></div>` : ''}`;
}

// ---------- List ----------
// Words are matched from their beginning, so that “hose” does not find “chosen”. Only when that finds nothing, anywhere in a word.
const cutUp = t => t.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean), finder = (words, texts) => { const from = t => { const n = ' ' + cutUp(t).join(' '); return words.every(w => n.includes(' ' + w)); }; return texts.some(from) ? from : t => words.every(w => t.toLowerCase().includes(w)); };
const FILTERS = { all: 'All', open: 'Not sorted', buy: 'To buy', ordered: 'Ordered', have: 'Have it', task: 'To do' };
const kind = e => { const s = statusOf(e.key); return e.item && dropped(e.item) && s !== 'have' ? 'home' : e.item && isTask(e.item) ? (s === 'done' ? 'taskdone' : 'task') : s === 'done' ? 'have' : s; };
export const whereText = it => { const p = place(it); return placeOf(p) ? placeOf(p).name : BOTH[p] ? { fork_b: 'Both fork bags', rack_b: 'Left and right rack bag' }[p] : OTHER[p]; };
// stay: what was on the page when the filter was chosen. It keeps its row after its status changes, so nothing jumps while you work.
export function listView(q, stay) {
  const all = entries(), f = Object.hasOwn(FILTERS, S.filter) ? S.filter : 'all', words = cutUp(q), n = { all: all.length }; for (const k of Object.keys(FILTERS)) n[k] ??= 0; all.forEach(e => { const k = kind(e); if (k in n) n[k]++; });
  const chips = Object.entries(FILTERS).filter(([k]) => n[k] || k === f || k === 'all').map(([k, name]) => `<button type="button" data-filter="${k}" aria-pressed="${!words.length && f === k}">${name}<span>${n[k]}</span></button>`).join('');
  const inside = D.parts.filter(p => partsOf(p.unit).length > 1), text = e => [e.name, e.sub, ...(e.unit ? linesOf(e.unit.id) : [e.item]).flatMap(it => [it.name, it.also])].filter(Boolean).join(' '), ptext = p => p.name + ' ' + p.product, tight = words.length ? torqueFor(null) : [], ttext = t => `${t[0]} ${t[5] || ''} how tight torque tighten bolt`;
  const hit = words.length ? finder(words, [...all.map(text), ...inside.map(ptext), ...tight.map(ttext)]) : null, found = hit ? inside.filter(p => hit(ptext(p))) : [], bolts = tight.filter(t => hit(ttext(t)));
  let shown = all.filter(e => (hit ? hit(text(e)) : f === 'all' || kind(e) === f || stay.has(e.key))); if (hit && !shown.length && !found.length && !bolts.length) { const sec = finder(words, D.sections); shown = all.filter(e => e.item && sec(D.sections[e.sec])); }          // “first aid” is the name of a section
  if (!hit) shown.forEach(e => stay.add(e.key));
  const row = e => { if (e.unit) return unitRow(e.unit); const it = e.item, p = priceOf(e.key), s = statusOf(e.key);
    return `<li class="row${taken(it) ? '' : ' off'}" data-k="${e.key}"><button type="button" class="open" data-go="item/${it.id}"><span class="nm">${esc(e.name)}</span><span class="x">${taken(it) ? esc(isTask(it) ? 'Before you go' : whereText(it)) : dropped(it) ? 'Staying at home' : 'Optional, staying at home'}</span></button>${s === 'buy' && p != null ? `<span class="nums">${kr(p)}</span>` : ''}${isTask(it) ? pick(e.key, e.name) : control(e.key, e.name)}</li>`; };
  let h = ''; const block = (id, title, list, extra = '') => { if (list.length) h += `<div class="part" data-k="h${id}"><h3>${esc(title)}</h3><span>${list.length}</span></div><ul class="rows" data-k="l${id}">${list.map(row).join('')}</ul>${extra}`; };
  const parts = shown.filter(e => e.unit), sorted = f === 'buy' && !words.length, no = e => { const s = neededIn(e.unit.id); return e.unit.early ? 0 : s ? s.no : 99; };          // what takes time first
  if (found.length) h += `<div class="part" data-k="hp"><h3>Parts on the model</h3><span>${found.length}</span></div><ul class="rows" data-k="lp">${found.map(p => { const u = unit(p.unit); return `<li class="row" data-k="p-${p.id}"><button type="button" class="open" data-go="bike/${p.id}"><span class="nm">${esc(p.name)}</span><span class="x">${esc(p.product)}. Comes with: ${esc(low(u.name))}</span></button><span class="nums">${label(statusOf('u:' + u.id), 'u:' + u.id)}</span></li>`; }).join('')}</ul>`;
  if (bolts.length) h += `<div class="part" data-k="ht"><h3>How tight</h3></div><ul class="rows" data-k="lt">${bolts.length > 6 ? linkRow('build/tight', 'Every torque on one page', `${bolts.length} of them match`, 't-all') : bolts.map((t, i) => linkRow('build/tight', t[0], esc(t[1] + (t[5] ? `, ${t[5]}` : '')), 't-' + i)).join('')}</ul>`;
  block('b', sorted ? 'Bike parts, in the order to buy them' : 'Bike parts', sorted ? parts.sort((a, b) => no(a) - no(b)) : parts);
  D.sections.forEach((s, k) => { const also = f === 'all' && !words.length ? D.items.filter(it => it.unit && it.sec === k) : []; block(k, s, shown.filter(e => e.sec === k), also.length ? `<p class="also" data-k="a${k}">Listed with the bike parts: ${also.map(it => esc(low(it.name))).join(', ')}.</p>` : ''); });
  const m = money(), b = money('bike'), g = money('gear'), sum = !words.length && ['all', 'buy'].includes(f) && m.sum ? `<p class="p sum"><b>${kr(m.sum)}</b> left to pay${m.blank ? `, and ${cut(m.blank, 'thing has', 'things have')} no price yet` : ''}. ${cut(b.n, 'thing', 'things')} for the bike: ${kr(b.sum)}. ${cut(g.n, 'thing', 'things')} for the trip: ${kr(g.sum)}.${n.open ? ` ${cut(n.open, 'thing is', 'things are')} not sorted yet, and not counted here.` : ''}</p>` : '';
  const hint = f === 'open' && !words.length && n.open ? '<p class="p small muted">Go through these once: do you have it, or is it to buy? A row stays until you choose another filter.</p>' : '';
  return `<h2 class="vh">List</h2><div class="find"><input type="search" id="q" placeholder="Search parts and gear" aria-label="Search parts and gear" value="${esc(q)}" autocomplete="off"><div class="filters">${chips}</div></div>${nothingKnown()}${sum}${hint}${h || `<p class="empty">Nothing here${words.length ? ` for “${esc(q)}”` : ''}.</p>${words.length ? `<div class="btns"><button type="button" class="btn" data-new="${esc(q.trim())}">Add “${esc(q.trim())}” to the list</button></div>` : ''}`}${words.length && !h ? '' : addRow('')}`;
}

// ---------- More ----------
const installed = () => matchMedia('(display-mode:standalone)').matches || !!navigator.standalone, onIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
function installHelp(canInstall) {
  if (installed()) return '';
  const how = canInstall ? '<div class="btns"><button type="button" class="btn" data-act="install">Install the app</button></div>' : `<p class="p">${onIos() ? 'In Safari, tap the Share button and choose <b>Add to Home Screen</b>.' : 'In Chrome or Edge, open the browser menu and choose <b>Install app</b> or <b>Add to Home screen</b>.'}</p>`;
  return `<h3 class="sec">Install</h3><p class="p">Once installed, the app opens full screen from its own icon and works without a connection.</p>${how}`;
}
export function moreView(canInstall) {
  const n = changes(), since = sinceBackup();
  return `<div class="h"><h2>Mac and phone</h2></div><p class="p">What you change is kept ${saves ? 'on this device only' : '<span class="warn">only until you close the page, because this browser is blocking storage</span>'}. To bring two devices together, save a backup on one and open it on the other.</p>
  <ol class="how"><li>On the phone, tap <b>Save a backup</b> and send the file to the Mac, with AirDrop or by mail.</li><li>On the Mac, choose <b>Open a backup</b> here and pick the file.</li><li>Do the same the other way, and both have everything.</li></ol><p class="p">Nothing is lost: the changes are added to each other, and where both have changed the same thing the newest counts.</p>
  <div class="btns"><button type="button" class="btn primary" data-act="export">Save a backup</button><button type="button" class="btn" data-act="import">Open a backup</button></div><input type="file" id="file" accept="application/json,.json,text/plain" hidden>
  ${onIos() && !installed() ? '<p class="p note">Install the app first, and open your backup there. The installed app and Safari do not share what you save.</p>' : ''}
  ${S.saved || since ? `<p class="p">${S.saved ? `Last backup from here on ${day(ymd(S.saved))}, ${since ? cut(since, 'change', 'changes') + ' since then' : 'and nothing has changed since then'}.` : 'No backup has been saved from here yet.'}</p>` : ''}
  <p class="p small muted">The file also holds prices, shops and notes about what you have bought, so do not share it with others.</p>
  ${installHelp(canInstall)}
  <h3 class="sec">The trip</h3><p class="p"><a href="https://bror1n.github.io/oslo-lindesnes-nordkapp/" target="_blank" rel="noopener">Open the trip app</a> for the route, stages, dates and weather.</p>
  <h3 class="sec">About the model</h3>
  <p class="p">The frame and rack follow the measurements on XACD’s drawings of 16 and 18 November 2026, and the fork follows Speeder’s length and offset. The curves of the stays, fork legs and dropouts are drawn by eye.</p>
  <p class="p">The groupset, wheels, saddle, handlebar and cages are rough models at about the right size. Do not measure clearances on them.</p>
  <p class="p">Each bag is drawn at the volume it is planned to hold. The bags are not chosen yet, so their shape will change.</p>
  <h3 class="sec">About the lists</h3>
  <p class="p">The gear comes from the packing checklist of 28 November, with later changes. Water and one day of food are added so that the weights are realistic. ${D.known ? 'Prices were read on the dates shown and may have changed.' : 'This copy leaves out prices, shops and what has been bought.'}</p>
  <h3 class="sec">Start over</h3><p class="p">${n ? `You have changed ${cut(n, 'thing', 'things')} on this device.` : 'You have not changed anything on this device.'}</p>${n ? '<div class="btns"><button type="button" class="btn" data-act="reset">Remove my changes</button></div>' : ''}`;
}
