import './shim.js';
// Every optional route: alone, with gravel mode, and two at a time where they do not replace the same stages. The
// stages must join up end to end (by name and on the ground), be numbered and dated, and the saved list must stay one
// the app can show.
const J = '../../../app/js/';
const { loadRoute, sequence, overlaps, tidyVariants, D, startName } = await import(J + 'data.js');
const { calendar } = await import(J + 'plan.js');
const { hav } = await import(J + 'geo.js');
await loadRoute();
let fails = 0, checks = 0;
const ok = (n, c, d) => { checks++; if (!c) { fails++; print('FAIL', n, d === undefined ? '' : JSON.stringify(d)); } };
const find = id => D.variants.find(v => v.id === id);
const withParent = id => (find(id).of ? [find(id).of, id] : [id]);
function joined(ids, gravel) {
  const s = sequence(ids, gravel), bad = [];
  s.forEach((it, k) => {
    if (it.n !== k + 1) bad.push(`number ${it.n} at ${k}`);
    if (!k) return;
    const a = s[k - 1].st, b = it.st, gap = hav(a.lat[a.n - 1], a.lon[a.n - 1], b.lat[0], b.lon[0]);
    // on the ground: a stage starts where the one before ended (a boat that starts a stage is part of its line)
    if (gap > 400) bad.push(`${a.name} | ${b.name}: ${Math.round(gap)} m apart`);
    // by name: the same town, or across a boat or bus that starts the stage
    const f0 = b.ferries.find(f => f.km < 0.05);
    if (b.from !== a.to && !(f0 && f0.n.split(' – ')[0] === a.to)) bad.push(`${a.name} | ${b.name}: ends in ${a.to}, starts in ${b.from}${f0 ? ' after ' + f0.n : ''}`);
  });
  const c = calendar(s);
  if (c.filter(x => x.type === 'ride').length !== s.length) bad.push('calendar');
  return { s, bad };
}
const tops = D.variants.filter(v => !v.of);
print(D.variants.length, 'alternatives,', tops.length, 'that stand on their own');
for (const v of D.variants) for (const g of [false, true]) {
  const ids = withParent(v.id), r = joined(ids, g);
  ok(`${v.id}${g ? ' (gravel)' : ''}: joins up`, !r.bad.length, r.bad.slice(0, 3));
  ok(`${v.id}: its stages are in the route`, v.stages.every(st => r.s.some(it => it.st.name === st.name)) || g, v.stages.map(st => st.name).filter(n => !r.s.some(it => it.st.name === n)));
  ok(`${v.id}: the list is one the app can show`, tidyVariants(ids).join() === ids.join(), tidyVariants(ids));
}
let pairs = 0;
for (const a of D.variants) for (const b of D.variants) {
  if (a.id >= b.id) continue;
  const ids = tidyVariants([...withParent(a.id), ...withParent(b.id)]);
  if (!ids.includes(a.id) || !ids.includes(b.id)) continue;          // they replace the same stages: only one stays
  pairs++;
  const r = joined(ids, false);
  ok(`${a.id} + ${b.id}: joins up`, !r.bad.length, r.bad.slice(0, 3));
}
// everything that can be on at once, taking them in the order of the list
{ const ids = tidyVariants(D.variants.map(v => v.id)), r = joined(ids, false), rg = joined(ids, true);
  print('all that fit together:', ids.join(', '), '|', r.s.length, 'stages');
  ok('all that fit together: joins up', !r.bad.length && !rg.bad.length, [...r.bad, ...rg.bad].slice(0, 4)); }
// facts every alternative must have
for (const v of D.variants) {
  const base = v.of ? find(v.of).stages : D.main;
  ok(`${v.id}: ends where the stages it replaces end`, v.stages[v.stages.length - 1].to === base[v.last - 1].to, [v.stages[v.stages.length - 1].to, base[v.last - 1].to]);
  ok(`${v.id}: has a title and a blurb`, v.title && v.blurb && v.blurb.length > 30);
  ok(`${v.id}: a side trip names its town`, v.kind !== 'side' || (v.town && v.stages.some(st => st.from === v.town || st.to === v.town)), v.town);
  for (const st of v.stages) {
    ok(`${v.id}: ${st.name} has a line`, st.n > 10 && st.km >= 5, [st.n, st.km]);
    ok(`${v.id}: ${st.name}: every boat has a time on board or is a bus`, st.ferries.every(f => f.bus || f.min > 0), st.ferries.filter(f => !f.bus && !f.min).map(f => f.n));
    ok(`${v.id}: ${st.name}: where the riding starts has a name`, !!startName(st));
  }
}
// two that replace the same stages never stay on together
{ let clash = 0; for (const a of tops) for (const b of tops) if (a.id < b.id && overlaps(a, b)) { clash++; ok(`${a.id} and ${b.id} are not both kept`, tidyVariants([a.id, b.id]).length === 1); }
  print(pairs, 'pairs that go together,', clash, 'pairs of alternatives that replace the same stages'); }
print(fails ? `${fails} of ${checks} FAILED` : `all ${checks} alternative checks pass`);
