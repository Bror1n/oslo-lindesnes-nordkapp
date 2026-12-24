// Finding a place by name: the towns where stages start and end, sights, ferries, tunnels, cabins, and the named
// shops, campsites and other places along the chosen route. Towns and sights of alternatives that are switched off
// are found too, so that a question like "when are we in Bergen" always has an answer.
import { A } from './app.js';
import { D, P, stagePois, FERRY, startName } from './data.js';
import { S } from './state.js';
import { ONE } from './icons.js';
import { dShort, addDays, farText, legName } from './fmt.js';

// "Tromsø" is found by "tromso", "Ålesund" by "alesund"
export const fold = s => String(s == null ? '' : s).toLowerCase().replace(/ø/g, 'o').replace(/æ/g, 'ae').replace(/đ/g, 'd')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

const RANK = { town: 0, stage: 1, alt: 2, sight: 3, detour: 3, ferry: 4, hut: 5, tunnel: 6, poi: 7 };
let cache = null, cacheKey = '';

function build() {
  const out = [];
  const add = (k, t, sub, more) => { if (t) out.push(Object.assign({ k, t, sub, f: fold(t), order: out.length }, more)); };
  const where = (it, km) => `stage ${it.n}, km ${km < 10 ? km.toFixed(1) : Math.round(km)}`;
  const restAfter = new Map();              // stage -> the dates of the rest days that follow it
  for (const c of A.cal) if (c.type === 'rest') restAfter.set(c.after, [...(restAfter.get(c.after) || []), c.date]);
  const seen = new Set(), towns = new Set(), names = new Set();
  A.seq.forEach((it, i) => {
    const st = it.st, last = st.n - 1;
    if (i === 0) { add('town', st.from, `The start, ${dShort(it.date)}`, { i, km: 0, ll: [st.lat[0], st.lon[0]] }); towns.add(st.from); }
    // a stage that begins across a boat starts in a town of its own, where no stage ends
    else if (st.from !== A.seq[i - 1].st.to && !towns.has(st.from)) {
      let b = 0; while (b < st.n - 2 && st.et[b] === FERRY) b++;
      const f0 = st.ferries.find(f => f.km < 0.05);
      add('town', st.from, `Stage ${it.n} starts here on ${dShort(it.date)}${b > 0 ? `, after the ${f0 && f0.bus ? 'bus' : 'boat'} from ${A.seq[i - 1].st.to}` : ''}`, { i, km: 0, ll: [st.lat[b], st.lon[b]] }); towns.add(st.from);
    }
    // a stage named by the town it leaves by boat starts riding at the quay across the water: that place is found too
    else if (startName(st) !== st.from && !towns.has(startName(st))) {
      let b = 0; while (b < st.n - 2 && st.et[b] === FERRY) b++;
      add('town', startName(st), `The riding of stage ${it.n} starts here on ${dShort(it.date)}, after the boat from ${st.from}`, { i, km: 0, ll: [st.lat[b], st.lon[b]] }); towns.add(startName(st));
    }
    const rest = restAfter.get(it), lastRest = rest ? rest[rest.length - 1] : null;
    const end = i === A.seq.length - 1 ? `The finish, ${dShort(it.date)}`
      : `Stage ${it.n} ends here on ${dShort(it.date)}` + (rest ? (rest.length === 1 ? `, rest day ${dShort(rest[0])}` : `, ${rest.length} rest days to ${dShort(lastRest)}`) : '') + `. Stage ${it.n + 1} leaves ${dShort(addDays(lastRest || it.date, 1))}`;
    add('town', st.to, end, { i, km: st.km, ll: [st.lat[last], st.lon[last]] }); towns.add(st.to);
    if (st.via) add('stage', st.via, `Stage ${it.n}, ${legName(st)}, ${dShort(it.date)}`, { i, km: st.km / 2, fit: true });
  });
  A.seq.forEach((it, i) => {
    const st = it.st;
    st.lm.forEach(l => { names.add(l.n); add(l.k === 'd' ? 'detour' : 'sight', l.n, (l.k === 'd' ? 'Detour from ' : 'Sight on ') + where(it, l.km), { i, km: l.km, ll: l.ll, lm: l }); });
    st.ferries.forEach(f => add('ferry', f.n, (f.bus ? 'Bus on ' : 'Ferry on ') + where(it, f.km), { i, km: f.km, ll: f.a, ferry: f }));
    st.huts.forEach(h => { if (!seen.has(h.n)) { seen.add(h.n); add('hut', h.n, `${h.c}, ${where(it, h.km)}`, { i, km: h.km, ll: h.ll, hut: h }); } });
    st.tunnels.forEach(t => { if (!/^Tunnel\b/.test(t.n)) add('tunnel', t.n, `Tunnel, ${t.len >= 1000 ? (t.len / 1000).toFixed(1) + ' km' : t.len + ' m'}, ${where(it, t.km)}`, { i, km: t.km, ll: t.ll }); });
  });
  A.seq.forEach((it, i) => {
    for (const p of stagePois(it.st)) {
      if (!p.p[3] || seen.has(p.p)) continue;
      seen.add(p.p);
      add('poi', p.p[3], `${ONE[p.cat]}, ${where(it, p.km)}${p.off >= 300 ? `, ${farText(p.off)} off` : ''}`,
        { i, km: p.km, ll: [p.p[0], p.p[1]], poi: p, cat: p.cat });
    }
  });
  // what the stretch passes that an alternative, switched on, has taken the place of ("when are we in Bergen?"): it comes
  // before the alternatives that are off, because a town of the default route is first of all that
  for (const v of D.variants) {
    if (!S.variants.includes(v.id)) continue;
    const parent = v.of ? D.variants.find(x => x.id === v.of) : null;
    const sub = `On ${parent ? `“${parent.title}”` : 'the default route'}, where “${v.title}” is switched on instead`;
    for (const s0 of (parent ? parent.stages : D.main).slice(v.first - 1, v.last)) {
      const st = S.gravel && s0.g ? s0.g : s0, last = st.n - 1;
      for (const [name, ll] of [[st.from, [st.lat[0], st.lon[0]]], [st.to, [st.lat[last], st.lon[last]]], ...st.lm.map(l => [l.n, l.ll])]) {
        if (!name || towns.has(name) || names.has(name)) continue;
        names.add(name); add('alt', name, sub, { variant: v.id, off: true, ll });
      }
    }
  }
  // what only the alternatives pass, when they are switched off
  for (const v of D.variants) {
    if (S.variants.includes(v.id)) continue;
    const sub = `On the alternative “${v.title}”, which is switched off`;
    for (const s0 of v.stages) {
      const st = S.gravel && s0.g ? s0.g : s0;
      // a "via" that is a name, not a remark like "bus from Lærdal"
      const last = st.n - 1;
      for (const [name, ll] of [[st.from, [st.lat[0], st.lon[0]]], [st.to, [st.lat[last], st.lon[last]]], ...st.lm.map(l => [l.n, l.ll])]) {
        if (!name || towns.has(name) || names.has(name)) continue;
        names.add(name); add('alt', name, sub, { variant: v.id, ll });
      }
    }
  }
  return out;
}
function index() {
  const key = [S.variants.join(), S.gravel, S.start, (S.rest || []).join(), P.ready, A.seq.length].join('|');
  if (!cache || key !== cacheKey) { cache = build(); cacheKey = key; }
  return cache;
}
// -> [{ k (kind), t (name), sub (where and when), i (stage index), km, ll, ... }], best first
export function find(q, limit = 40) {
  const words = fold(q).split(' ').filter(Boolean);
  if (!words.length) return [];
  const hits = [];
  for (const e of index()) {
    let score = 0, ok = true;
    for (const w of words) {
      const at = e.f.indexOf(w);
      if (at < 0) { ok = false; break; }
      score += at === 0 ? 0 : e.f[at - 1] === ' ' ? 1 : 3;          // start of the name, start of a word, inside a word
    }
    if (ok) hits.push({ e, score: score * 10 + RANK[e.k] });
  }
  hits.sort((a, b) => a.score - b.score || a.e.order - b.e.order);
  return hits.slice(0, limit).map(h => h.e);
}
