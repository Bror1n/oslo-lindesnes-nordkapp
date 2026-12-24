import './shim.js';
const J = '../../../app/js/';
const { D, P, tidyVariants, loadRoute, loadPois, sequence, totals, posAt, nearest, passes, gravelBetween, climbBetween, upAt, stagePois, FERRY } = await import(J + 'data.js');
const { S } = await import(J + 'state.js');
const { A } = await import(J + 'app.js');
const { calendar, rideHours, daylight, sunText } = await import(J + 'plan.js');
const F = await import(J + 'fmt.js');
const { Mz, matches, snap, measureClick, measureAlt, toggleMeasure } = await import(J + 'measure.js');
const { buildBook, foodGaps } = await import(J + 'roadbook.js');
const { gpx, ics, csv } = await import(J + 'exporters.js');
const { bus } = await import(J + 'bus.js');
await loadRoute(); await loadPois();
print('pois', P.pois.length, 'stale', !!P.stale, 'pv', D.pv);
A.seq = sequence([], false); A.cal = calendar(A.seq);
const T = totals(A.seq);
print('main totals', JSON.stringify(T));
print('calendar days', A.cal.length, 'rests', A.cal.filter(c => c.type === 'rest').map(c => c.after.st.to).join(', '));
for (const act of [['mountains'], ['mountains', 'geiranger'], ['mountains', 'lysefjord'], ['mountains', 'nigardsbreen'], ['havoysund'], ['mountains', 'havoysund']]) {
  const s = sequence(act, false), c = calendar(s), s0 = A.seq;
  print(act.join('+'), 'stages', s.length, '(' + (s.length - s0.length) + ')', 'days', c.length, '(' + (c.length - A.cal.length) + ')', 'rests', c.filter(x => x.type === 'rest').map(x => x.after.st.to).join(','), 'buses', totals(s).buses, 'ferries', totals(s).ferries);
}
{ const s = sequence([], true), c = calendar(s); print('gravel stages', s.length, 'days', c.length, 'rests', c.filter(x => x.type === 'rest').map(x => x.after.st.to).join(',')); }
// climbing: whole stage equals the heading; halves add up; curve never falls
let bad = 0, worstDesc = 0, n = 0;
const all = [...D.main, ...D.main.filter(s => s.g).map(s => s.g), ...D.gblock.stages, ...D.variants.flatMap(v => v.stages.flatMap(s => (s.g ? [s, s.g] : [s])))];
for (const st of all) {
  n++;
  const c = climbBetween(st, 0, st.km), h1 = climbBetween(st, 0, st.km / 2), h2 = climbBetween(st, st.km / 2, st.km);
  if (Math.abs(c.up - st.asc) > 0.01) { bad++; print('UP mismatch', st.name, c.up, st.asc); }
  if (Math.abs(h1.up + h2.up - c.up) > 0.01) { bad++; print('halves', st.name); }
  for (let i = 1; i < st.n; i++) if (st.up[i] < st.up[i - 1]) { bad++; print('falls', st.name, i); break; }
  if (st.up.length !== st.n) { bad++; print('len', st.name); }
  worstDesc = Math.max(worstDesc, Math.abs(c.down - st.desc));
  // span checks happen below
}
print('climb checks on', n, 'stage versions, problems', bad, 'max |down - desc|', worstDesc.toFixed(1));
// spans tile the main index space
for (const [act, g] of [[[], false], [['mountains'], false], [['mountains', 'geiranger', 'lysefjord'], true], [['mountains', 'nigardsbreen'], true], [['mountains'], true], [[], true]]) {
  const s = sequence(act, g); let ok = true;
  for (let i = 0; i < s.length; i++) { const a = s[i].span[0], b = s[i].span[1]; if (!(b > a)) ok = false; if (i && Math.abs(s[i - 1].span[1] - a) > 1e-9) ok = false; }
  if (Math.abs(s[0].span[0] - 1) > 1e-9 || Math.abs(s[s.length - 1].span[1] - (D.main.length + 1)) > 1e-9) ok = false;
  print('spans', act.join('+') || 'main', g ? 'gravel' : '', ok ? 'ok' : 'BROKEN');
}
// an option of an alternative: it counts only with that alternative, and a choice is made consistent
{ let bad = 0; const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), names = ids => sequence(ids, false).map(it => it.st.name);
  const chk = (n, c, d) => { if (!c) { bad++; print('FAIL', n, d === undefined ? '' : JSON.stringify(d)); } };
  chk('the default route is the coast', names([]).includes('Våge – Bergen') && !names([]).includes('Haugastøl – Flåm (Rallarvegen)') && names([]).length === D.main.length);
  chk('the mountain route replaces the coast stages', names(['mountains']).includes('Haugastøl – Flåm (Rallarvegen)') && !names(['mountains']).includes('Våge – Bergen') && names(['mountains']).length === 39, names(['mountains']).length);
  chk('an option alone changes nothing', same(names(['geiranger']), names([])));
  chk('an option with its alternative', names(['mountains', 'geiranger']).includes('Lom – Geiranger') && !names(['mountains', 'geiranger']).includes('Lom – Dombås'));
  chk('two options that do not meet go together', names(['mountains', 'lysefjord', 'geiranger']).includes('Lysebotn – Valle (Lysevegen, Suleskarvegen)') && names(['mountains', 'lysefjord', 'geiranger']).includes('Lom – Geiranger'));
  chk('tidy: an option brings its alternative', same(tidyVariants(['geiranger']), ['mountains', 'geiranger']), tidyVariants(['geiranger']));
  chk('tidy: unknown names go, also the old "coast"', same(tidyVariants(['coast', 'nope', 'havoysund', 'havoysund']), ['havoysund']), tidyVariants(['coast', 'nope', 'havoysund', 'havoysund']));
  chk('tidy: order kept, nothing lost', same(tidyVariants(['mountains', 'nigardsbreen', 'havoysund']), ['mountains', 'nigardsbreen', 'havoysund']));
  // the gravel days belong to the mountain route
  const gb = ids => sequence(ids, true).filter(it => String(it.st.id).startsWith('gb')).length;
  chk('gravel days only on the mountain route', gb([]) === 0 && gb(['mountains']) === D.gblock.stages.length && gb(['mountains', 'geiranger']) === 0 && gb(['mountains', 'lysefjord']) === D.gblock.stages.length, [gb([]), gb(['mountains']), gb(['mountains', 'geiranger']), gb(['mountains', 'lysefjord'])]);
  // every stage knows its part of the trip and the alternative it belongs to
  const s = sequence(['mountains', 'geiranger'], false);
  chk('parts in order', s.every((it, k) => !k || it.part >= s[k - 1].part) && s[0].part === 0 && s[s.length - 1].part === 2, s.map(it => it.part).join(''));
  chk('the innermost alternative is named', s.find(it => it.st.name === 'Lom – Geiranger').alt.id === 'geiranger' && s.find(it => it.st.name === 'Evje – Valle').alt.id === 'mountains' && s[0].alt === null);
  // every alternative ends where the stages it replaces end
  for (const v of D.variants) { const base = v.of ? D.variants.find(x => x.id === v.of).stages : D.main; chk('ends meet: ' + v.id, v.stages[v.stages.length - 1].to === base[v.last - 1].to, [v.stages[v.stages.length - 1].to, base[v.last - 1].to]); }
  print(bad ? bad + ' FAILED (alternatives)' : 'alternatives and their options: ok'); }
// number formatting
print('fmt', JSON.stringify([F.num(-0.3), F.num(0.4), F.signed(0.3, 'km'), F.signed(-0.3, 'km'), F.signed(-12.6, 'm'), F.signed(4, 'km')]));
// measuring over a ferry at the end of a stage
const toasts = []; bus.on('toast', m => toasts.push(m));
const i25 = A.seq.findIndex(it => it.st.name.startsWith('Sandnessjøen')), s25 = A.seq[i25].st, s26 = A.seq[i25 + 1].st;
toggleMeasure();
let p = posAt(s25, 90); measureClick(p.lat, p.lon, i25); p = posAt(s26, 10); measureClick(p.lat, p.lon, i25 + 1);
print('measure 25@90 -> 26@10: km', Mz.result.km.toFixed(1), 'ferries', Mz.result.ferries, '| stage 25 ferries:', s25.ferries.map(f => f.n + '@' + f.km).join(', '));
// doubled road: last km of stage 5 / first km of stage 6
const s5 = A.seq[4].st, s6 = A.seq[5].st;
p = posAt(s5, s5.km - 4);
let m = matches(p.lat, p.lon);
print('matches 4 km before Lindesnes fyr:', m.map(q => `st${q.n}@${q.km.toFixed(1)} d${q.d.toFixed(0)} brg${q.brg.toFixed(0)}`).join(' | '));
measureClick(p.lat, p.lon, 4); print('  tap with hint stage 5 ->', Mz.a.n, Mz.a.km.toFixed(1), 'alts', Mz.a.alts.map(q => q.n + '@' + q.km.toFixed(1)).join(','));
measureAlt('a', 0); print('  after measureAlt ->', Mz.a.n, Mz.a.km.toFixed(1), 'alts', Mz.a.alts.map(q => q.n + '@' + q.km.toFixed(1)).join(','));
p = posAt(s6, 30); measureClick(p.lat, p.lon, 5); print('  to stage 6 km 30:', Mz.result.km.toFixed(1), 'km from', Mz.result.a.n + '@' + Mz.result.a.km.toFixed(1));
// spur inside a stage (Henningsvær on stage 29)
const s29 = A.seq.find(it => it.st.name.startsWith('Leknes')).st;
let spur = null;
for (let km = 1; km < s29.km - 1 && !spur; km += 0.5) { const q = posAt(s29, km); const pp = passes(s29, q.lat, q.lon, 30); if (pp.length > 1 && pp[1].km - pp[0].km > 3) spur = { km, pp }; }
print('stage 29 spur found at km', spur && spur.km, spur && spur.pp.map(q => q.km.toFixed(1)).join(' / '));
// road book order for a stage that begins on a boat, and one that ends on one
const s28 = A.seq.find(it => it.st.name.startsWith('Moskenes')).st;
for (const st of [s28, s25]) { const b = buildBook(st, { sight: false, food: false, water: false, camp: false, hut: false, service: false }); print('BOOK', st.name); b.forEach(x => print('   ', x.km.toFixed(1), x.kind.padEnd(7), x.surface.padEnd(6), x.t)); }
// polar night text and CSV
print('sun in December at Nordkapp:', sunText(daylight(A.seq[38].st, '2027-12-20'), F.hm), '| July:', sunText(daylight(A.seq[38].st, '2027-07-20'), F.hm), '| Oslo July:', sunText(daylight(A.seq[0].st, '2027-07-07'), F.hm));
const I = ics(); print('ics lines', I.split('\r\n').length, 'max bytes', Math.max(...I.split('\r\n').map(l => unescape(encodeURIComponent(l)).length)));
print(csv().split('\r\n').slice(0, 3).join('\n'));
print('toasts', JSON.stringify(toasts));
