import './shim.js';
const J = '../../../app/js/';
const { D, loadRoute, loadPois, sequence, posAt } = await import(J + 'data.js');
const { S } = await import(J + 'state.js');
const { A } = await import(J + 'app.js');
const { calendar } = await import(J + 'plan.js');
const { onPosition, resetLocate } = await import(J + 'locate.js');
await loadRoute(); await loadPois();
A.seq = sequence(['mountains'], false); A.cal = calendar(A.seq);          // the inland route: the stage numbers these tests were written with
let seed = 7; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff - 0.5; };
// ride stage index si from km a to km b, a fix every `step` km, with `noise` metres of scatter; returns share of fixes on the right stage and within tolKm of the true km
function ride(si, a, b, { step = 0.05, noise = 8, t0 = 0, withHeading = false, check = true } = {}) {
  const st = A.seq[si].st; let ok = 0, n = 0, worst = 0; const wrong = [];
  for (let km = a; km <= b; km += step) {
    const p = posAt(st, km);
    const lat = p.lat + rnd() * 2 * noise / 111195, lon = p.lon + rnd() * 2 * noise / (111195 * Math.cos(p.lat * Math.PI / 180));
    onPosition({ lat, lon, acc: noise + 4, time: t0 + (km - a) / 18 * 3600000, heading: null, speed: 5 });
    n++;
    const g = A.gps, good = g.i === si && Math.abs(g.km - km) < 0.15;
    if (good) ok++; else { wrong.push(km.toFixed(2) + '→' + (g.i == null ? 'none' : (A.seq[g.i].n + '@' + g.km.toFixed(1)))); }
    if (g.i === si) worst = Math.max(worst, Math.abs(g.km - km));
  }
  return { ok, n, pct: (100 * ok / n).toFixed(1), firstWrong: wrong.slice(0, 6), wrongN: wrong.length };
}
const s5 = A.seq[4].st, s6 = A.seq[5].st, i29 = A.seq.findIndex(it => it.st.name.startsWith('Leknes')), s29 = A.seq[i29].st;
const show = (label, r) => print(label.padEnd(64), r.pct + ' % right', `(${r.ok}/${r.n})`, r.wrongN ? 'first misses: ' + r.firstWrong.join(', ') : '');
// 1. cold start, nothing known, riding the last 11 km of stage 5
resetLocate(true); A.gps = null; A.sel = null;
show('stage 5, last 11 km, cold start, no hints', ride(4, s5.km - 11, s5.km));
// 2. then turning round and riding stage 6 back along the same road (continues from the state above)
show('stage 6, first 11 km, straight after', ride(5, 0, 11, { t0: 3600000 }));
// 3. cold start on stage 6 in the morning, stage 5 marked as ridden
resetLocate(true); A.gps = null; S.done[s5.name] = '2027-07-11';
show('stage 6, first 11 km, cold start, stage 5 marked ridden', ride(5, 0.3, 11));
delete S.done[s5.name];
// 4. cold start on stage 6 with stage 6 open
resetLocate(true); A.gps = null; A.sel = 5;
show('stage 6, first 11 km, cold start, stage 6 open', ride(5, 0.3, 11));
A.sel = null;
// 5. cold start on stage 6, no hints at all: wrong at first, must correct itself once moving
resetLocate(true); A.gps = null;
show('stage 6, first 11 km, cold start, no hints', ride(5, 0.3, 11));
// 6. the Henningsvær spur inside stage 29, ridden out and back
resetLocate(true); A.gps = null;
show('stage 29, km 60 to 85 (spur out and back)', ride(i29, 60, 85));
// 7. a wrong start on the spur: begin on the way back (km 76), no hints
resetLocate(true); A.gps = null;
show('stage 29, starting on the way back at km 76', ride(i29, 76, 85));
// 8. standing still on the doubled road after riding in on stage 5: must not flip
resetLocate(true); A.gps = null;
ride(4, s5.km - 6, s5.km - 3, { check: false });
{ const st = s5, km = s5.km - 3; let flips = 0, n = 0; const p = posAt(st, km);
  for (let k = 0; k < 200; k++) { onPosition({ lat: p.lat + rnd() * 30 / 111195, lon: p.lon + rnd() * 30 / 60000, acc: 15, time: 600000 + k * 2000, heading: null, speed: 0 }); n++; if (A.gps.i !== 4) flips++; }
  print('standing still 3 km before the lighthouse, speed 0:'.padEnd(64), flips, 'of 200 on the wrong stage');
  flips = 0;
  for (let k = 0; k < 200; k++) { onPosition({ lat: p.lat + rnd() * 30 / 111195, lon: p.lon + rnd() * 30 / 60000, acc: 15, time: 1000000 + k * 2000, heading: null, speed: null }); if (A.gps.i !== 4) flips++; }
  print('the same, device gives no speed:'.padEnd(64), flips, 'of 200 on the wrong stage'); }
// 8b. device without speed, riding (speed null): direction must still come from the movement
resetLocate(true); A.gps = null;
{ const st = s6; let ok = 0, n = 0; for (let km = 0.3; km <= 11; km += 0.05) { const p = posAt(st, km); onPosition({ lat: p.lat + rnd() * 16 / 111195, lon: p.lon + rnd() * 16 / 58000, acc: 12, time: 7e6 + km * 2e5, heading: null, speed: null }); n++; if (A.gps.i === 5 && Math.abs(A.gps.km - km) < 0.15) ok++; }
  print('stage 6, first 11 km, cold start, no hints, no speed from device:'.padEnd(64), (100 * ok / n).toFixed(1) + ' % right'); }
// 9. all other stages: a ride along each must match itself (regression on ordinary roads), sampled
let tot = 0, okk = 0, low = [];
A.seq.forEach((it, i) => { resetLocate(true); A.gps = null; const r = ride(i, 0.2, it.st.km - 0.2, { step: 0.4 }); tot += r.n; okk += r.ok; if (r.ok / r.n < 0.97) low.push(`${it.n}: ${r.pct}% ${r.firstWrong.slice(0, 3).join(' ')}`); });
print('every stage ridden end to end:'.padEnd(64), (100 * okk / tot).toFixed(2) + ' % right', `(${okk}/${tot})`);
low.forEach(l => print('   below 97 %:', l));
// the same along the default route (the coast)
A.seq = sequence([], false); A.cal = calendar(A.seq); tot = 0; okk = 0; low = [];
A.seq.forEach((it, i) => { resetLocate(true); A.gps = null; const r = ride(i, 0.2, it.st.km - 0.2, { step: 0.4 }); tot += r.n; okk += r.ok; if (r.ok / r.n < 0.97) low.push(`${it.n}: ${r.pct}% ${r.firstWrong.join(', ')}`); });
print('the default route ridden end to end:'.padEnd(64), (100 * okk / tot).toFixed(2) + ' % right', `(${okk}/${tot})`);
low.forEach(l => print('   below 97 %:', l));
