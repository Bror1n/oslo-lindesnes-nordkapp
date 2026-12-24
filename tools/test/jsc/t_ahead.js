import './shim.js';
const J = '../../../app/js/';
const { D, P, loadRoute, loadPois, sequence } = await import(J + 'data.js');
const { S } = await import(J + 'state.js');
const { A } = await import(J + 'app.js');
const { calendar } = await import(J + 'plan.js');
const { ahead, glance, stretch, kmText, shopDay } = await import(J + 'ahead.js');
const { find } = await import(J + 'search.js');
await loadRoute(); await loadPois();
A.seq = sequence(['mountains'], false); A.cal = calendar(A.seq);          // the inland route: the stage numbers these tests were written with
let fails = 0; const ok = (n, c, d) => { if (!c) { fails++; print('FAIL', n, d === undefined ? '' : JSON.stringify(d)); } };
const line = o => `   ${kmText(o.d).padStart(8)}  ${o.k.padEnd(7)} ${o.t}${o.hours ? ' [' + o.hours + ']' : ''}${o.eta ? ' eta ' + o.eta.toISOString().slice(11, 16) + 'Z' : ''}  (stage ${A.seq[o.i].n} km ${o.km.toFixed(1)})`;
// stage 9 (index 8), km 19, Thursday 15 July 2027 at 10:30 Norwegian time
const at = new Date('2027-07-15T08:30:00Z');
let L = ahead(8, 19, { at, max: 80 });
print('ahead of stage 9 km 19:', L.length, 'things'); glance(L, 7).forEach(o => print(line(o)));
ok('crosses into the next stage', L.some(o => o.i === 9), L.length);
ok('sorted', L.every((o, k) => !k || o.d >= L[k - 1].d));
ok('end of stage is there', L.find(o => o.k === 'end').t === 'Røldal' && Math.abs(L.find(o => o.k === 'end').d - (A.seq[8].st.km - 19)) < 0.01);
const s = stretch(8, 19, 9, 10); ok('stretch adds up across stages', Math.abs(s.km - (A.seq[8].st.km - 19 + 10)) < 0.01 && s.h > 0, s);
// a Sunday on Rallarvegen (stage 12, index 11), leaving at 09:00
const sun = new Date('2027-07-18T07:00:00Z');
L = ahead(11, 0, { at: sun, max: 120 });
print('Sunday from Haugastøl:'); L.filter(o => o.k === 'food' || o.k === 'end').slice(0, 8).forEach(o => print(line(o)));
print('glance:'); glance(L, 6).forEach(o => print(line(o)));
for (const [n, ymd] of [[12, '2027-07-18'], [12, '2027-07-15'], [4, '2027-07-11'], [36, '2027-07-18'], [37, '2027-07-18']]) {
  const d = shopDay(A.seq[n - 1].st, ymd); print(`shops on stage ${n} on ${ymd}: ${d.n} in all, ${d.open} open, ${d.shut} shut, ${d.unknown} unknown`, d.openList.slice(0, 3).map(x => x.p.p[3] + ' ' + x.text).join('; '));
}
// every Sunday of the default plan
print('Sundays in the plan:');
for (const c of A.cal) if (c.type === 'ride' && new Date(c.date + 'T12:00:00Z').getUTCDay() === 0) { const d = shopDay(c.it.st, c.date); print(`   ${c.date} stage ${c.it.n} ${c.it.st.name}: ${d.open} of ${d.n} shops open${d.unknown ? ', ' + d.unknown + ' unknown' : ''}`); }
// timing
let t0 = Date.now(); for (let k = 0; k < 200; k++) ahead(8, 19 + k * 0.1, { at, max: 60 }); print('ahead x200:', Date.now() - t0, 'ms');
ok('search still fine', find('trollstigen').length === 1, find('trollstigen').length);
print(fails ? fails + ' FAILED' : 'all ahead tests pass');
