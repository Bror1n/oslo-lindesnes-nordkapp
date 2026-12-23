// The panel: lists and pages. Every function returns HTML; clicks are handled in main.js through data- attributes.
import { S, STATUSES, saves } from './state.js';
import { D, BOTH, OTHER, unit, part, placeOf, item, keyOf, info, statusOf, priceOf, label, grams, litres, place, taken, estimated, holds, itemsIn, load, totals, money, entries } from './data.js';
import { num, kr, esc, kg, weight, lit, plural, day } from './fmt.js';

const size = l => lit(l).replace(/\.0$/, '');
const pick = (key, name) => { const v = statusOf(key); return `<select class="st s-${v}" data-st="${key}" aria-label="Status of ${esc(name)}">${STATUSES.map(s => `<option value="${s}"${s === v ? ' selected' : ''}>${label(s, key)}</option>`).join('')}</select>`; };
const seg = key => { const v = statusOf(key); return `<div class="seg" role="group" aria-label="Status">${STATUSES.map(s => `<button type="button" class="s-${s}" data-set="${key}" data-val="${s}" aria-pressed="${s === v}">${label(s, key)}</button>`).join('')}</div>`; };
const back = '<button type="button" class="back" data-act="back">Back</button>';
const shops = key => { const r = info(key).shops || []; return r.length ? `<h3 class="sec">Seen in shops</h3><ul class="shops">${r.map(s => `<li><span>${s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.shop)}</a>` : esc(s.shop)}</span><span class="pr">${esc(s.price)}<small>on ${day(s.read)}</small></span></li>`).join('')}</ul>` : ''; };
const notes = key => `<div class="grid2"><label class="field wide">Your notes<textarea data-note="${key}">${esc(S.note[key] || '')}</textarea></label></div>`;
const priceField = key => (D.hasPrivate || S.kr[key] != null ? `<label class="field">Price in kr, still to pay<input type="number" inputmode="numeric" min="0" step="1" data-kr="${key}" value="${priceOf(key) ?? ''}" placeholder="Not known"></label>` : '');
const ghostSwitch = () => `<button type="button" class="sw" data-act="ghost" aria-pressed="${S.ghost}"><span class="knob"></span><span><span class="t">Show what is missing</span><span class="d">Parts that are not here yet turn see-through on the model, blue when ordered and orange when still to buy.</span></span></button>`;

// ---------- Bike ----------
export function bikeView() {
  const n = { have: 0, ordered: 0, buy: 0 }; for (const u of D.units) { const s = statusOf('u:' + u.id); n[s === 'done' ? 'have' : s === 'open' ? 'buy' : s]++; }
  const m = money();
  let h = `<div class="h"><h2>The bike</h2><span class="aside">Tap a part on the model or in the list</span></div>
  <dl class="facts"><div><dt>here</dt><dd>${n.have}</dd></div><div><dt>ordered</dt><dd>${n.ordered}</dd></div><div><dt>to buy</dt><dd>${n.buy}</dd></div>
  ${m.sum ? `<div><dt>left to pay${m.blank ? `, ${m.blank} without a price` : ''}</dt><dd>${num(m.sum)}<small>kr</small></dd></div>` : ''}</dl>${!D.hasPrivate && !Object.keys(S.st).length ? '<p class="p">This copy does not know what is ordered or bought. <button type="button" class="link" data-go="more">Open a backup</button> to fill that in.</p>' : ''}${ghostSwitch()}`;
  for (const g of D.groups) {
    const us = D.units.filter(u => u.group === g.id);
    h += `<div class="part"><h3>${esc(g.name)}</h3></div><ul class="rows">${us.map(unitRow).join('')}</ul>`;
  }
  return h;
}
const firstPart = uid => D.parts.filter(p => p.unit === uid);
const unitLink = uid => { const ps = firstPart(uid); return ps.length === 1 ? 'bike/' + ps[0].id : 'buy/' + uid; };
function unitRow(u) {
  const key = 'u:' + u.id, p = priceOf(key), s = statusOf(key), due = p != null && (s === 'buy' || s === 'open');
  return `<li class="row"><button type="button" class="open" data-go="${unitLink(u.id)}"><span class="nm">${esc(u.name)}</span><span class="x">${esc(u.product)}</span></button>${due ? `<span class="nums">${kr(p)}</span>` : ''}${pick(key, u.name)}</li>`;
}
const WHEN = { buy: 'Before you order', arrive: 'When it arrives', build: 'While building' };
function checks(ids) {
  const list = D.checks.filter(c => c.parts.some(p => ids.includes(p))); if (!list.length) return '';
  return Object.keys(WHEN).map(w => { const c = list.filter(x => x.when === w); return c.length ? `<h3 class="sec">${WHEN[w]}</h3><ul class="checks">${c.map(x => `<li><label><input type="checkbox" data-chk="${x.id}"${S.chk[x.id] ? ' checked' : ''}><span>${esc(x.text)}</span></label></li>`).join('')}</ul>` : ''; }).join('');
}
function unitBody(uid, ids) {
  const key = 'u:' + uid, i = info(key);
  return `${seg(key)}${i.paid ? `<dl class="spec"><dt>Price</dt><dd>${esc(i.paid)}</dd></dl>` : `<div class="grid2">${priceField(key)}</div>`}${i.note ? `<p class="p">${esc(i.note)}</p>` : ''}${checks(ids)}${shops(key)}<h3 class="sec">Notes</h3>${notes(key)}`;
}
export function partView(id) {
  const p = part(id); if (!p) return missing();
  const u = unit(p.unit), sib = firstPart(u.id).filter(x => x.id !== id);
  return `${back}<div class="head"><h2>${esc(p.name)}</h2><p>${esc(p.product)}</p></div>
  ${sib.length ? `<p class="p small">Bought with the rest of <button type="button" class="link" data-go="buy/${u.id}">${esc(u.name)}</button>, which has one status and one price.</p>` : ''}
  ${p.facts.length ? `<dl class="spec">${p.facts.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : ''}${unitBody(u.id, [id])}`;
}
export function unitView(uid) {
  const u = unit(uid); if (!u) return missing(); const ps = firstPart(uid);
  return `${back}<div class="head"><h2>${esc(u.name)}</h2><p>${esc(u.product)}</p></div>
  ${ps.length ? `<ul class="rows" style="margin-bottom:12px">${ps.map(p => `<li class="row"><button type="button" class="open" data-go="bike/${p.id}"><span class="nm">${esc(p.name)}</span><span class="x">${esc(p.product)}</span></button></li>`).join('')}</ul>` : '<p class="p small muted">This is not drawn on the model.</p>'}${unitBody(uid, ps.map(p => p.id))}`;
}

// ---------- Packing ----------
const fillBar = t => { if (t.cap == null) return ''; const f = t.l / t.cap; return t.over ? `<span class="bar over"><i style="width:100%"></i><u style="width:${((t.l - t.cap) / t.l * 100).toFixed(1)}%"></u></span>` : `<span class="bar"><i style="width:${Math.min(100, f * 100).toFixed(1)}%"></i></span>`; };
export const fillText = t => (t.cap == null ? weight(t.g) : `${lit(t.l)} / ${size(t.cap)} L`);
export function packView() {
  const t = totals(), all = D.items.filter(it => taken(it) && grams(it) > 0 && place(it) !== 'none'), est = all.filter(estimated).length, pc = z => Math.round(t[z] / t.all * 100) || 0;
  const rest = [['worn', 'Worn on you'], ['bike', 'Fixed to the bike'], ['none', 'Nothing to carry'], ['hidden', OTHER.hidden], ['home', 'Staying at home']].filter(([id]) => id !== 'hidden' || groupOf(id).length).map(([id, name]) => {
    const list = groupOf(id), g = list.reduce((a, it) => a + grams(it), 0);
    return `<li class="row"><button type="button" class="open" data-go="pack/${id}"><span class="nm">${name}</span><span class="x">${plural(list.length, 'item')}</span></button><span class="nums">${g && id !== 'home' ? weight(g) : ''}</span></li>`;
  }).join('');
  return `<div class="h"><h2>Packing</h2><span class="aside">Tap a bag to see what is in it</span></div>
  <dl class="facts"><div><dt>luggage, with food and water</dt><dd>${kg(t.all)}<small>kg</small></dd></div><div><dt>packed volume</dt><dd>${Math.round(t.l)}<small>of ${size(t.cap)} L</small></dd></div></dl>
  <div class="balance" role="img" aria-label="Weight: front ${kg(t.front)}, frame ${kg(t.frame)}, rear ${kg(t.rear)} kilos">${[['front', 'Front'], ['frame', 'Frame'], ['rear', 'Rear']].map(([z, n]) => `<span style="flex:${Math.max(16, pc(z))}">${n} ${kg(t[z])} kg</span>`).join('')}</div>
  <p class="p small muted">${est ? `${est} of ${all.length} weights and volumes are estimates. Open a thing to type in what it really weighs.` : 'Every weight here is measured or from the maker.'}</p>
  <ul class="rows">${D.places.map(p => { const l = load(p.id); return `<li class="row"><button type="button" class="open" data-go="pack/${p.id}"><span class="nm">${esc(p.name)}</span><span class="x">${l.over ? `<span class="warn">${lit(l.l - l.cap)} L too much</span>` : plural(l.n, 'item')}</span>${fillBar(l)}</button><span class="nums"><b>${weight(l.g)}</b>${l.cap ? fillText(l) : ''}</span></li>`; }).join('')}</ul>
  <div class="part"><h3>Not in a bag</h3></div><ul class="rows">${rest}</ul>`;
}
const groupOf = id => (id === 'home' ? D.items.filter(it => !taken(it)) : D.items.filter(it => taken(it) && place(it) === id));
const goItem = it => (it.unit ? unitLink(it.unit) : 'item/' + it.id);
export function placeView(id) {
  const p = placeOf(id), other = { worn: 'Worn on you', bike: 'Fixed to the bike', none: 'Nothing to carry', hidden: OTHER.hidden, home: 'Staying at home' }[id]; if (!p && !other) return missing();
  const list = (p ? itemsIn(id) : groupOf(id)).slice().sort((a, b) => (p && p.cap ? litres(b) * holds(b, id) - litres(a) * holds(a, id) : 0) || grams(b) - grams(a));
  const row = it => { const h = p ? holds(it, id) : 1, half = h < 1 ? ', half here' : ''; return `<li class="row"><button type="button" class="open" data-go="item/${it.id}"><span class="nm">${esc(it.name)}</span><span class="x">${it.optional ? 'Optional' : ''}${it.optional && half ? half : half.replace(', h', 'H')}</span></button>${id === 'home' ? `<button type="button" class="link" data-take="${it.id}">Bring it</button>` : `<span class="nums"><b>${weight(grams(it) * h)}</b>${litres(it) ? lit(litres(it) * h) + ' L' : ''}${estimated(it) ? ' <span class="est">est.</span>' : ''}</span>`}</li>`; };
  if (!p) return `${back}<div class="head"><h2>${other}</h2><p>${id === 'home' ? 'Optional things you have not chosen to bring.' : plural(list.length, 'item')}</p></div><ul class="rows">${list.map(row).join('')}</ul>`;
  const t = load(id);
  return `${back}<div class="head"><h2>${esc(p.name)}</h2><p>${esc(p.about)}${p.size ? ` Drawn at ${esc(p.size)}.` : ''}</p>${fillBar(t)}</div>
  <dl class="facts"><div><dt>weight</dt><dd>${weight(t.g).replace(/ (k?g)$/, '<small>$1</small>')}</dd></div>${p.cap ? `<div><dt>of ${size(p.cap)} litres</dt><dd>${lit(t.l)}<small>L</small></dd></div>` : ''}</dl>
  ${t.over ? `<p class="p"><span class="warn">${lit(t.l - t.cap)} L too much.</span> Move something to a bag with room, leave it at home, or measure it if the estimate looks wrong.</p>` : ''}
  <ul class="rows">${list.map(row).join('')}</ul>`;
}
export function itemView(id) {
  const it = item(id); if (!it) return missing();
  const key = keyOf(it), i = info(key), on = taken(it), pl = place(it), src = S.g[id] != null || S.l[id] != null ? 'You typed in your own figures.' : it.src ? `From ${esc(it.src)}` : it.g || it.l ? 'Weight and volume are estimates.' : '';
  const opts = [...D.places.map(p => [p.id, p.name]), ...Object.entries(OTHER).filter(([k]) => k !== 'hidden' || pl === k)];
  return `${back}<div class="head"><h2>${esc(it.name)}</h2>${D.priv['i:' + id]?.text || it.text ? `<p>${esc(D.priv['i:' + id]?.text || it.text).replace(/(\d) (°C|km|kg|g|L|mm|cm|m)\b/g, '$1\u00a0$2').replace(/ °C/g, '\u00a0°C')}</p>` : ''}${it.onway ? '<p>Buy the first one before the trip and the rest on the way.</p>' : ''}</div>
  ${it.extra ? '' : seg(key)}
  ${it.unit ? `<p class="p small">This is also a bike part, and they share one status: <button type="button" class="link" data-go="${unitLink(it.unit)}">${esc(unit(it.unit).name)}</button>.</p>` : ''}
  <button type="button" class="sw" data-take="${id}" aria-pressed="${on}"><span class="knob"></span><span><span class="t">Bring it</span><span class="d">${it.optional ? 'Optional on the checklist.' : 'Part of the core kit.'}</span></span></button>
  <h3 class="sec">Where it goes</h3>
  <div class="grid2"><label class="field wide">Place<select data-place="${id}">${opts.map(([v, n]) => `<option value="${v}"${v === pl ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
  <label class="field">Weight in grams<input type="number" inputmode="decimal" min="0" step="any" data-g="${id}" value="${+grams(it).toFixed(1)}"></label>
  <label class="field">Packed volume in litres<input type="number" inputmode="decimal" min="0" step="any" data-l="${id}" value="${+litres(it).toFixed(2)}"></label></div>
  <p class="p small muted">${src}${(S.g[id] != null || S.l[id] != null) ? ` <button type="button" class="link" data-orig="${id}">Go back to ${weight(it.g)} and ${lit(it.l)} L</button>` : ''}</p>
  ${it.note || i.note ? `<p class="p">${esc([it.note, i.note].filter(Boolean).join(' '))}</p>` : ''}
  ${it.unit || it.extra ? '' : `${shops(key)}<h3 class="sec">${priceField(key) ? 'Price and notes' : 'Notes'}</h3><div class="grid2">${priceField(key)}</div>${notes(key)}`}`;
}

// ---------- List ----------
export function listView(q) {
  return `<div class="find"><input type="search" id="q" placeholder="Search parts and gear" aria-label="Search parts and gear" value="${esc(q)}" autocomplete="off"><div class="filters" id="filters"></div></div><div id="results"></div>`;
}
export function listParts(q) {
  const all = entries(), n = { all: all.length }; STATUSES.forEach(s => { n[s] = 0; }); all.forEach(e => { n[statusOf(e.key)]++; });
  const names = { all: 'All', open: 'Not checked', buy: 'To buy', ordered: 'Ordered', have: 'Have it', done: 'Packed or fitted' };
  const filters = ['all', ...STATUSES].map(s => `<button type="button" data-filter="${s}" aria-pressed="${S.filter === s}">${names[s]}<span>${n[s]}</span></button>`).join('');
  const words = q.toLowerCase().split(/\s+/).filter(Boolean), hit = e => (S.filter === 'all' || statusOf(e.key) === S.filter) && words.every(w => (e.name + ' ' + (e.sub || '')).toLowerCase().includes(w));
  const shown = all.filter(hit); let h = '';
  const block = (title, list, extra = '') => { if (list.length) h += `<div class="part"><h3>${esc(title)}</h3><span>${list.length}</span></div><ul class="rows">${list.map(row).join('')}</ul>${extra}`; };
  const row = e => (e.unit ? unitRow(e.unit) : `<li class="row${taken(e.item) ? '' : ' off'}"><button type="button" class="open" data-go="item/${e.item.id}"><span class="nm">${esc(e.name)}</span><span class="x">${taken(e.item) ? esc(whereText(e.item)) : 'Optional, staying at home'}</span></button>${pick(e.key, e.name)}</li>`);
  block('Bike parts', shown.filter(e => e.unit));
  D.sections.forEach((s, k) => {
    const also = S.filter === 'all' && !words.length ? D.items.filter(it => it.unit && it.sec === k) : [];
    block(s, shown.filter(e => e.sec === k), also.length ? `<p class="also">Listed with the bike parts: ${also.map(it => esc(it.name.toLowerCase().replace(/^gps/, 'GPS'))).join(', ')}.</p>` : '');
  });
  return { filters, results: h || `<p class="empty">Nothing here${words.length ? ` for “${esc(q)}”` : ''}. ${S.filter !== 'all' ? 'Choose All to see everything.' : ''}</p>` };
}
const whereText = it => { const p = place(it); return placeOf(p) ? placeOf(p).name : BOTH[p] ? { fork_b: 'Both fork bags', rack_b: 'Both rack bags' }[p] : OTHER[p]; };

// ---------- More ----------
function installHelp(canInstall) {
  if (matchMedia('(display-mode:standalone)').matches || navigator.standalone) return '';
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const how = canInstall ? '<div class="btns"><button type="button" class="btn" data-act="install">Install the app</button></div>' : `<p class="p">${ios ? 'In Safari, tap the Share button and choose <b>Add to Home Screen</b>.' : 'In Chrome or Edge, open the browser menu and choose <b>Install app</b> or <b>Add to Home screen</b>.'}</p>`;
  return `<h3 class="sec">Install</h3><p class="p">Once installed, the app opens full screen from its own icon and works without a connection.</p>${how}${ios ? '<p class="p">Open your backup in the installed app, not in Safari. An iPhone keeps their data apart.</p>' : ''}`;
}
export function moreView(canInstall) {
  return `<div class="h"><h2>Your changes</h2></div><p class="p">Statuses, weights, places and notes are kept ${saves ? 'on this device only' : '<span class="warn">only until you close the page, because this browser is blocking storage</span>'}. A backup also holds the statuses and prices, so you can move everything to another device. Keep it to yourself.</p>
  <div class="btns"><button type="button" class="btn primary" data-act="export">Save a backup</button><button type="button" class="btn" data-act="import">Open a backup</button><button type="button" class="btn" data-act="reset">Remove my changes</button></div><input type="file" id="file" accept="application/json,.json" hidden>
  ${installHelp(canInstall)}
  <h3 class="sec">The trip</h3><p class="p"><a href="https://bror1n.github.io/oslo-lindesnes-nordkapp/" target="_blank" rel="noopener">Open the trip app</a> for the route, stages, dates and weather.</p>
  <h3 class="sec">About the model</h3>
  <p class="p">The frame and rack follow the measures on XACD’s drawings of 16 and 18 November 2026, and the fork follows Speeder’s length and offset. The curves of the stays, fork legs and dropouts are drawn by eye.</p>
  <p class="p">The groupset, wheels, saddle, handlebar and cages are likenesses at about the right size. Do not measure clearances on them.</p>
  <p class="p">Each bag is drawn at the volume it should hold. The bags are not chosen yet, so their shape will change.</p>
  <h3 class="sec">About the lists</h3>
  <p class="p">The gear comes from the packing checklist of 28 November, with later changes. Water and one day of food are added so that the weights are realistic. ${D.hasPrivate ? 'Prices were read on the dates shown and may have changed.' : 'This copy leaves out prices, shops and what has been bought.'}</p>`;
}
const missing = () => `${back}<p class="empty">This page does not exist.</p>`;
