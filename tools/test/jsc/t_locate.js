import './shim.js';
// Where the rider is around boats: at a quay, on board, ashore, at the end of a stage that ends on a boat, and on land beside a crossing.
const J = '../../../app/js/';
const { loadRoute, loadPois, sequence, posAt, stagePois } = await import(J + 'data.js');
const { S } = await import(J + 'state.js');
const { A } = await import(J + 'app.js');
const { calendar } = await import(J + 'plan.js');
const { onPosition, resetLocate } = await import(J + 'locate.js');
const { aheadText, nightSpots, boatsBefore } = await import(J + 'ahead.js');
const { hav } = await import(J + 'geo.js');
const { todayYmd, addDays } = await import(J + 'fmt.js');
await loadRoute(); await loadPois();
A.seq = sequence([], false); A.cal = calendar(A.seq); A.deps = {};
let fails = 0; const ok = (n, c, d) => { if (!c) { fails++; print('FAIL', n, d === undefined ? '' : JSON.stringify(d)); } };
let clock = Date.UTC(2027, 6, 15, 8, 0);
const fix = (lat, lon, o = {}) => { clock += (o.dt || 10) * 1000; onPosition(Object.assign({ lat, lon, acc: 10, time: clock, seen: clock, speed: null, heading: null }, o)); return A.gps; };
const mix = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
const idx = name => A.seq.findIndex(it => it.st.name.startsWith(name));

// 1. Kragerø – Stabbestad: at the quay, then out on the water
const i3 = idx('Kragerø'), st3 = A.seq[i3].st, f = st3.ferries[0];
resetLocate(true); A.gps = null;
let g = fix(f.a[0], f.a[1]);
ok('at the quay', g.i === i3 && g.quay === f && !g.ferry && !g.arrived, [g.i, !!g.quay, !!g.ferry]);
ok('the quay line comes first, and the boat is not named twice', g.items[0].k === 'quay' && !g.items.some(o => o.k === 'ferry' && o.ferry === f), g.items.map(o => o.k));
// sailing: a fix every 10 s, 60 m apart (6 m/s), along the line between the quays
let onBoard = 0, n = 0, seen = '';
for (let u = 0.08; u < 0.95; u += 60 / hav(f.a[0], f.a[1], f.b[0], f.b[1])) { const p = mix(f.a, f.b, u); g = fix(p[0], p[1]); n++; if (g.ferry === f) onBoard++; seen += g.ferry === f ? 'B' : g.off > 150 ? 'x' : '.'; }
print('Kragerø – Stabbestad, a fix every 60 m (B on the boat, x off the route, . on the road):', seen);
// the first fixes off the road only show that the rider is moving (a phone that reports its speed needs none); after that it is a boat until the far shore
ok('on the boat from the first hundred metres to the far shore', /^[.x]{0,4}B+[.x]{0,3}$/.test(seen), seen);
ok('on board: the day goes on from the far quay, when the boat is in', g.fromKm > f.km && g.landAt > clock && g.eta > new Date(g.landAt), [g.fromKm, g.landAt - clock]);
// ashore on the far side: the boat is behind, and it is not counted again
g = fix(f.b[0], f.b[1]);
ok('ashore: not on the boat, not at the quay', !g.ferry && !g.quay && g.fromKm > f.km, [!!g.ferry, !!g.quay, g.fromKm]);
ok('ashore: the boat is not ahead any more', !g.ahead.some(o => o.k === 'ferry' && o.ferry === f));

// 2. standing on land between the quays (a shop by the water): never a boat, however long
resetLocate(true); A.gps = null;
const mid = mix(f.a, f.b, 0.3);
let boats = 0;
for (let k = 0; k < 40; k++) { g = fix(mid[0] + (k % 3) * 0.00002, mid[1], { dt: 30 }); if (g && g.ferry) boats++; }
ok('standing still between the quays is not a boat', boats === 0, boats);
// ... and with the phone reporting speed 0
resetLocate(true); A.gps = null; boats = 0;
for (let k = 0; k < 20; k++) { g = fix(mid[0], mid[1], { speed: 0, dt: 30 }); if (g && g.ferry) boats++; }
ok('nor with speed 0 from the phone', boats === 0, boats);
// every shop and campsite that lies beside a crossing: a rider who rides up to it and stops is not on a boat
let wrong = [];
A.seq.forEach((it, i) => it.st.ferries.forEach(fy => { if (fy.bus) return; for (const p of stagePois(it.st)) {
  if (!['food', 'camp'].includes(p.cat) || Math.abs(p.km - fy.km) > 3 || p.off < 150) continue;
  resetLocate(true); A.gps = null;
  for (let k = 0; k < 6; k++) g = fix(p.p[0], p.p[1], { dt: 60 });
  if (g && g.ferry) wrong.push(p.p[3] || p.cat);
} }));
ok('no mapped shop or campsite reads as on a boat', wrong.length === 0, wrong.slice(0, 8));

// 3. a stage that begins on a boat (Bodø – Moskenes): at the quay in Bodø
const i28 = idx('Moskenes'), st28 = A.seq[i28].st, f28 = st28.ferries[0], i27 = i28 - 1;
resetLocate(true); A.gps = null;
g = fix(f28.a[0], f28.a[1]);
print('at the Bodø quay, stage 27 not ridden: stage', A.seq[g.i].n, 'km', g.km.toFixed(1), g.arrived ? 'arrived' : '', g.quay ? 'quay' : '');
ok('in Bodø the evening before: arrived, and the boat of tomorrow is named', g.i === i27 && g.arrived && g.quay === f28 && g.items[0].k === 'quay', [A.seq[g.i].n, g.arrived, !!g.quay, g.items.map(o => o.k)]);
// marked as ridden the same day: still in Bodø, not thrown onto tomorrow's stage
S.done[A.seq[i27].st.name] = todayYmd();
resetLocate(true); A.gps = null;
g = fix(f28.a[0], f28.a[1]);
ok('marked as ridden today: still arrived in Bodø', g.i === i27 && g.arrived, [A.seq[g.i].n, g.arrived]);
// marked on an earlier day: now the rider at the quay is waiting for the boat of stage 28
S.done[A.seq[i27].st.name] = '2026-01-01';
resetLocate(true); A.gps = null;
g = fix(f28.a[0], f28.a[1]);
ok('once stage 27 was ridden on an earlier day, the rider at the quay waits for the boat of stage 28', g.i === i28 && g.quay === f28 && !g.arrived, [A.seq[g.i].n, !!g.quay, g.arrived]);
delete S.done[A.seq[i27].st.name];
// a boat taken although the stage before is not marked: known as a boat from the quay on, not "off the route" for kilometres
resetLocate(true); A.gps = null;
g = fix(f28.a[0], f28.a[1]);
{ let first = -1, k = 0; for (let m = 150; m <= 3000; m += 150) { const p = mix(f28.a, f28.b, m / hav(f28.a[0], f28.a[1], f28.b[0], f28.b[1])); g = fix(p[0], p[1], { speed: 8 }); if (g.ferry === f28 && first < 0) first = m; k++; }
  ok('leaving Bodø by boat: on the boat within the first 500 m', first > 0 && first <= 500, first); }
// what lies ahead from the last km of stage 27: the boat is named, and Moskenes comes after it
resetLocate(true); A.gps = null;
const p27 = posAt(A.seq[i27].st, A.seq[i27].st.km - 3);
g = fix(p27.lat, p27.lon);
const far = g.ahead.filter(o => o.i === i28);
ok('the boat of the next stage is in the list', far.some(o => o.k === 'ferry' && o.ferry === f28), far.map(o => o.k + ':' + o.t).slice(0, 6));
ok('places across it say so', far.filter(o => ['camp', 'food', 'shelter', 'hut', 'water'].includes(o.k)).every(o => o.after === 'boat' && /after the boat/.test(aheadText(o))), far.filter(o => !o.after).map(o => o.k + ':' + o.t).slice(0, 5));
const nights = nightSpots(i27);
ok('no place for the night across the Vestfjord', nights.every(o => o.i === i27 || boatsBefore(st28, o.km, o.ll[0], o.ll[1]) === 0), nights.map(o => o.t + '@' + o.i).slice(0, 6));

// 4. a stage that ends on a boat (Kilboghamn – Jektvik): not arrived before the boat is taken
const i25 = idx('Sandnessjøen'), st25 = A.seq[i25].st, f25 = st25.ferries[st25.ferries.length - 1];
resetLocate(true); A.gps = null;
const p25 = posAt(st25, f25.km - 0.2);
g = fix(p25.lat, p25.lon);
ok('200 m before the quay: not arrived', g.i === i25 && !g.arrived, [A.seq[g.i].n, g.arrived]);
g = fix(f25.a[0], f25.a[1]);
ok('at the quay it leaves from: waiting, not arrived', g.i === i25 && !g.arrived && g.quay === f25, [A.seq[g.i].n, g.arrived, !!g.quay]);
ok('the boat is still in the time left', g.left * 60 > 20, g.left * 60);
resetLocate(true); A.gps = null;
g = fix(f25.b[0], f25.b[1]);
print('at the quay in Jektvik: stage', A.seq[g.i].n, 'km', g.km.toFixed(1), g.arrived ? 'arrived' : 'not arrived', '|', g.items.map(o => o.t).join(' | '));
ok('landed where the stage ends: arrived', g.i === i25 && g.arrived === true, [A.seq[g.i].n, g.km, g.arrived]);
ok('what is at hand there is in Jektvik, not across the water', g.items.length > 0 && g.items.every(o => o.poi && hav(o.poi.p[0], o.poi.p[1], f25.b[0], f25.b[1]) < hav(o.poi.p[0], o.poi.p[1], f25.a[0], f25.a[1])), g.items.map(o => o.t));
ok('the time left is nothing, the boat is not counted again', g.left * 60 < 5, g.left * 60);
// marked as ridden: the rider is still in Jektvik, not thrown onto the next stage
S.done[st25.name] = todayYmd();
resetLocate(true); A.gps = null;
g = fix(f25.b[0], f25.b[1]);
ok('after marking it ridden: still arrived', g.i === i25 && g.arrived === true, [A.seq[g.i].n, g.km, g.arrived]);
delete S.done[st25.name];
// the other stage that ends on a boat (Lyngseidet – Olderdalen)
const i34 = idx('Tromsø'), st34 = A.seq[i34].st, f34 = st34.ferries[st34.ferries.length - 1];
resetLocate(true); A.gps = null;
g = fix(f34.b[0], f34.b[1]);
ok('the same at Olderdalen', g.i === i34 && g.arrived === true, [A.seq[g.i].n, g.km, g.arrived]);

// 5. where two stages share a road at a stage end (Flåm: stage 13 leaves the way stage 12 came in). With the plan moved
// so that stage 12 is today, a turn back along the road, or a campsite a little way out, is still "in Flåm".
A.seq = sequence(['mountains'], false); A.cal = calendar(A.seq); resetLocate(true); A.gps = null;          // Flåm is on the mountain route
{ const i12 = idx('Haugastøl'), i13 = i12 + 1;
  ok('the mountain route has the Flåm stages', i12 >= 0, i12);
  if (i12 >= 0) {
    const days = A.cal.findIndex(c => c.type === 'ride' && c.it === A.seq[i12]);
    S.start = addDays(todayYmd(), -days); A.cal = calendar(A.seq);
    ok('the plan is moved: stage 12 is today', A.seq[i12].date === todayYmd(), A.seq[i12].date);
    for (const speed of [null, 4]) {
      resetLocate(true); A.gps = null;
      const st12 = A.seq[i12].st, st13 = A.seq[i13].st;
      for (let km = st12.km - 1; km <= st12.km; km += 0.1) { const p = posAt(st12, km); g = fix(p.lat, p.lon, { speed }); }
      ok('rode in: arrived in Flåm', g.i === i12 && g.arrived, [A.seq[g.i].n, g.arrived]);
      const seen = [];
      for (const km of [0.05, 0.1, 0.15, 0.2, 0.25, 0.6, 1.5, 3]) { const p = posAt(st13, km); g = fix(p.lat, p.lon, { speed }); seen.push(A.seq[g.i].n + (g.arrived ? 'a' : '')); }
      ok('a turn back along tomorrow\'s road stays in Flåm' + (speed ? ' (with speed)' : ''), seen.every(x => x === A.seq[i12].n + 'a'), seen);
      const far = posAt(st13, 8); g = fix(far.lat, far.lon, { speed, dt: 600 });
      ok('well out on tomorrow\'s stage it is that stage', g.i === i13 && !g.arrived, [A.seq[g.i].n, g.km]);
    }
    S.start = null; A.cal = calendar(A.seq);
  }
}
A.seq = sequence([], false); A.cal = calendar(A.seq); resetLocate(true); A.gps = null;
// The plan moved so that a given stage is today, and back.
const todayIs = i => { const days = A.cal.findIndex(c => c.type === 'ride' && c.it === A.seq[i]); S.start = addDays(todayYmd(), -days); A.cal = calendar(A.seq); resetLocate(true); A.gps = null; };
const planBack = () => { S.start = null; A.cal = calendar(A.seq); resetLocate(true); A.gps = null; };
const { bearing } = await import(J + 'geo.js');
const brg = (st, km) => { const a = posAt(st, Math.max(0, km - 0.02)), b = posAt(st, Math.min(st.km, km + 0.02)); return bearing(a.lat, a.lon, b.lat, b.lon); };

// 6. a boat taken a day ahead of the plan. The Kragerø boat lies 300 m into stage 3; stage 2 ends in Kragerø.
{ const iK = idx('Kragerø'), stK = A.seq[iK].st, fK = stK.ferries[0], st2 = A.seq[iK - 1].st;
  todayIs(iK - 1);
  for (let km = st2.km - 0.5; km < st2.km; km += 0.05) { const p = posAt(st2, km); g = fix(p.lat, p.lon, { speed: 5, heading: brg(st2, Math.min(st2.km - 0.02, km)) }); }
  const e = posAt(st2, st2.km); g = fix(e.lat, e.lon, { speed: 0, dt: 20 });
  ok('on the day of stage 2: arrived in Kragerø', g.i === iK - 1 && g.arrived, [A.seq[g.i].n, g.arrived]);
  for (let km = 0.05; km < fK.km - 0.02; km += 0.05) { const p = posAt(stK, km); g = fix(p.lat, p.lon, { speed: 4, heading: brg(stK, km), dt: 12 }); }
  ok('on the way to the quay: still in Kragerø, not on tomorrow\'s stage', g.i === iK - 1 && g.arrived, [A.seq[g.i].n, g.arrived]);
  g = fix(fK.a[0], fK.a[1], { speed: 0, dt: 30 });
  let on = 0, all = 0; const len = hav(fK.a[0], fK.a[1], fK.b[0], fK.b[1]), hb = bearing(fK.a[0], fK.a[1], fK.b[0], fK.b[1]);
  for (let m = 150; m < len - 150; m += 75) { const p = mix(fK.a, fK.b, m / len); g = fix(p[0], p[1], { speed: 5, heading: hb, dt: 15 }); all++; if (g.ferry === fK) on++; }
  ok('the boat taken that same day is known as a boat', on >= all - 3 && on > 0, [on, all]);
  planBack(); }

// 7. a day behind the plan into a town where the next stage leaves by boat (Bodø): on the planned day of the boat
//    stage, a rider who rode in today has arrived, and is not put on the boat stage with the town's shops gone.
{ todayIs(i28);
  const st27 = A.seq[i27].st;
  for (let km = st27.km - 18; km < st27.km; km += 0.5) { const p = posAt(st27, km); g = fix(p.lat, p.lon, { speed: 5, heading: brg(st27, Math.min(st27.km - 0.02, km)), dt: 100 }); }
  g = fix(f28.a[0], f28.a[1], { speed: 0, dt: 30 });
  ok('rode 18 km into Bodø a day late: arrived, with the quay named', g.i === i27 && g.arrived && g.quay === f28, [A.seq[g.i].n, g.arrived, !!g.quay]);
  ok('the quay line opens the stage the boat belongs to', g.items[0].k === 'quay' && g.items[0].i === i28, [g.items[0].k, g.items[0].i]);
  // tracking stopped and started again at the quay (the memory of today's ride is kept): still arrived
  resetLocate(); A.gps = null;
  g = fix(f28.a[0], f28.a[1], { speed: 0 });
  ok('after Stop tracking and a new start at the quay: still arrived', g.i === i27 && g.arrived, [A.seq[g.i].n, g.arrived]);
  // a fresh start at the quay on that day (the next morning for a rider on plan): waiting for the boat
  resetLocate(true); A.gps = null;
  g = fix(f28.a[0], f28.a[1], { speed: 0 });
  ok('a fresh start at the quay on the day of the boat stage: waiting for the boat', g.i === i28 && !g.arrived && g.quay === f28, [A.seq[g.i].n, g.arrived, !!g.quay]);
  // a rider on plan who slept a few kilometres before the town and rides in to the morning boat: waiting, not "arrived"
  resetLocate(true); A.gps = null;
  for (let km = st27.km - 12; km < st27.km; km += 0.5) { const p = posAt(st27, km); g = fix(p.lat, p.lon, { speed: 5, heading: brg(st27, Math.min(st27.km - 0.02, km)), dt: 50 }); }
  g = fix(f28.a[0], f28.a[1], { speed: 0, dt: 30 });
  ok('the last 12 km to the morning boat are not "rode in today"', g.i === i28 && !g.arrived && g.quay === f28, [A.seq[g.i].n, g.arrived, !!g.quay]);
  planBack(); }

// 8. the phone was locked at the quay and is looked at out on the water (no memory of the quay): a boat, also on the
//    short crossings, when the course follows the crossing. Not when it goes across it (a ride on land by the sound).
{ const iH = idx('Brønnøysund'), fH = A.seq[iH].st.ferries[0];
  const len = hav(fH.a[0], fH.a[1], fH.b[0], fH.b[1]), hb = bearing(fH.a[0], fH.a[1], fH.b[0], fH.b[1]);
  ok('the crossing is a short one', len > 2200 && len < 6000, Math.round(len));
  resetLocate(true); A.gps = null;
  let p = mix(fH.a, fH.b, 0.5); g = fix(p[0], p[1], { speed: 6, heading: hb });
  p = mix(fH.a, fH.b, 0.5 + 60 / len); g = fix(p[0], p[1], { speed: 6, heading: hb });
  ok('half way across ' + fH.n + ', course along it: on the boat', g.ferry === fH, [!!g.ferry, A.seq[g.i] && A.seq[g.i].n]);
  resetLocate(true); A.gps = null;
  p = mix(fH.a, fH.b, 0.5); g = fix(p[0], p[1], { speed: 6, heading: (hb + 90) % 360 });
  g = fix(p[0] + 0.0004, p[1], { speed: 6, heading: (hb + 90) % 360 });
  ok('the same place with the course across it: not taken for a boat', !g.ferry, !!g.ferry); }

// 9. from the quay to a shop near it, and a stop there: not "on the boat" a minute later
{ let wrong = [];
  A.seq.forEach((it, i) => it.st.ferries.forEach(fy => {
    if (fy.bus || !fy.a || !fy.b) return;
    for (let j = Math.max(0, i - 1); j <= Math.min(A.seq.length - 1, i + 1); j++) for (const p of stagePois(A.seq[j].st)) {
      const d = hav(p.p[0], p.p[1], fy.a[0], fy.a[1]);
      if (p.cat !== 'food' || d > 2500 || d < 130 || hav(p.p[0], p.p[1], fy.b[0], fy.b[1]) < d) continue;          // (a shop on the far shore is reached by the boat)
      resetLocate(true); A.gps = null;
      fix(fy.a[0], fy.a[1], { speed: 0, dt: 5 });
      const hb = bearing(fy.a[0], fy.a[1], p.p[0], p.p[1]);
      for (let m = 45; m < d; m += 45) { const q = mix(fy.a, [p.p[0], p.p[1]], m / d); g = fix(q[0], q[1], { speed: 4.5, heading: hb }); }
      for (let k = 0; k < 6; k++) g = fix(p.p[0], p.p[1], { speed: 0 });
      if (g.ferry) wrong.push(`${fy.n}: ${p.p[3] || 'shop'} (${Math.round(d)} m)`);
    }
  }));
  ok('a rider who went from a quay to a shop near it is not on a boat a minute after stopping', wrong.length === 0, wrong.slice(0, 6)); }
print(fails ? fails + ' FAILED' : 'all locate tests pass');
