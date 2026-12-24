import './shim.js';
const J = '../../../app/js/';
const { D, loadRoute, sequence } = await import(J + 'data.js');
const { S } = await import(J + 'state.js');
const { A } = await import(J + 'app.js');
const { calendar, rideHours } = await import(J + 'plan.js');
const { boatDay } = await import(J + 'boats.js');
const { hm } = await import(J + 'fmt.js');
await loadRoute();
A.seq = sequence(['mountains'], false); A.cal = calendar(A.seq);          // the inland route: the stage numbers these tests were written with
let fails = 0; const ok = (n, c, d) => { if (!c) { fails++; print('FAIL', n, d === undefined ? '' : JSON.stringify(d)); } };
// a pretend timetable: every boat leaves at the listed Norwegian times and takes `min` minutes
const table = (times, min) => async (f, when) => times.map(t => { const [h, m] = t.split(':').map(Number); const dep = new Date(Date.UTC(2027, 6, 15, h - 2, m)); return { dep, arr: new Date(dep.getTime() + min * 60000), min, op: 'Test' }; }).filter(d => d.dep >= when).slice(0, 10);
const st3 = A.seq[2].st;      // Kragerø – Arendal, two boats
print('stage 3 boats:', st3.ferries.map(f => `${f.n} km ${f.km} ea=${!!f.ea}`).join(' | '), 'riding h', rideHours(st3).toFixed(2));
let r = await boatDay(st3, '2027-07-15', { get: table(['09:00', '11:20', '14:30', '15:30'], 25) });
r.legs.forEach(l => print(`   ${l.f.n}: there ${hm(l.arrive)}, boat ${l.dep ? hm(l.dep) : '-'}, wait ${l.wait} min, crossing ${l.cross}, missed ${l.missed ? hm(l.missed.dep) + ' by ' + l.missed.by : '-'}, later ${(l.later || []).map(hm).join(' ')}`));
print('   in by', hm(r.end), 'riding only', hm(r.riding));
ok('first boat: 09:00 is just missed', hm(r.legs[0].arrive) === '09:01' && hm(r.legs[0].dep) === '11:20' && r.legs[0].missed && r.legs[0].missed.by === 1, r.legs[0]);
ok('wait counted', r.legs[0].wait === 139);
ok('second boat timed after the first crossing', r.legs[1].arrive > r.legs[0].arr);
ok('the day ends later than riding alone', r.end > r.riding);
// no more boats that day
r = await boatDay(st3, '2027-07-15', { get: table(['07:00', '08:30'], 25) });
ok('no boat left is said, and the day has no end', r.legs[0].none === true && r.end === null && r.legs[0].missed.by === 31, r.legs[0]);
// a rider already past the first boat, at km 12 at 12:40
r = await boatDay(st3, '2027-07-15', { get: table(['09:00', '11:20', '14:30', '15:30'], 15), from: { time: Date.UTC(2027, 6, 15, 10, 40), km: 12 } });
ok('from the road: only the boats ahead', r.legs.length === 1 && r.legs[0].f.n === st3.ferries[1].n, r.legs.map(l => l.f.n));
print('   from km 12 at 12:40:', r.legs.map(l => `${l.f.n} there ${hm(l.arrive)} boat ${hm(l.dep)}`).join('; '), 'in by', hm(r.end));
// a stage that starts on a boat
const st28 = A.seq[27].st;
r = await boatDay(st28, '2027-07-15', { get: table(['10:15', '16:00'], 195) });
print('stage 28:', r.legs.map(l => `${l.f.n} there ${hm(l.arrive)} boat ${hm(l.dep)} wait ${l.wait}`).join('; '), 'in by', hm(r.end), 'riding only', hm(r.riding));
ok('a stage that starts on a boat', r.legs.length === 1 && r.legs[0].wait === 75 && hm(r.legs[0].arr) === '13:30');
// a stage without boats
r = await boatDay(A.seq[8].st, '2027-07-15', { get: table([], 0) });
ok('no boats: nothing to say', r.legs.length === 0 && hm(r.end) === hm(r.riding));
print(fails ? fails + ' FAILED' : 'all boat tests pass');
