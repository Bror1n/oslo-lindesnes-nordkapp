import './shim.js';
// The boats of a day when the last one has gone, when a crossing has no timetable, as the rider moves on, and without a connection.
const J = '../../../app/js/';
const { loadRoute, sequence } = await import(J + 'data.js');
const { A } = await import(J + 'app.js');
const { calendar, dayClock } = await import(J + 'plan.js');
const { boatDay, fittedClock, takeBoat, boatsText } = await import(J + 'boats.js');
const { departures } = await import(J + 'ferries.js');
const { hm } = await import(J + 'fmt.js');
await loadRoute();
A.seq = sequence(['mountains'], false); A.cal = calendar(A.seq);          // the inland route: the stage numbers these tests were written with
let fails = 0; const ok = (n, c, d) => { if (!c) { fails++; print('FAIL', n, d === undefined ? '' : JSON.stringify(d)); } };
// a pretend timetable in Norwegian time on 15 July 2027; "+1 06:30" is a boat the next morning
const at = t => { const next = t.startsWith('+1 '), [h, m] = t.replace('+1 ', '').split(':').map(Number); return new Date(Date.UTC(2027, 6, next ? 16 : 15, h - 2, m)); };
const table = (times, min) => async (f, when) => times.map(t => { const dep = at(t); return { dep, arr: new Date(dep.getTime() + min * 60000), min, op: 'Test' }; }).filter(d => d.dep >= when).slice(0, 10);
const st3 = A.seq[2].st, st25 = A.seq[24].st;

// 1. the last boat has gone, and the next one leaves in the morning: that is not "the next boat"
let r = await boatDay(st3, '2027-07-15', { get: table(['07:00', '08:30', '+1 06:30'], 25) });
ok('a boat the next morning is not taken', r.legs[0].none === true && r.end === null && hm(r.legs[0].next) === '06:30', r.legs[0]);
ok('the last boat of the day is named', r.legs[0].missed && hm(r.legs[0].missed.dep) === '08:30', r.legs[0].missed);
ok('the boat after it is not timed', r.legs[1] && r.legs[1].after === true, r.legs[1]);
let c = fittedClock(st3, '2027-07-15');
ok('the clock says so', c.late && c.late.f === st3.ferries[0] && hm(c.late.arrive) === '09:01', c.late && hm(c.late.arrive));
// the last boat left hours before: it is looked for further back
r = await boatDay(st3, '2027-07-15', { get: table(['05:10', '+1 06:30'], 25) });
ok('the last boat is found hours back', r.legs[0].none && r.legs[0].missed && hm(r.legs[0].missed.dep) === '05:10', r.legs[0].missed);
// a short wait over midnight is still the next boat
ok('just after midnight counts', !!takeBoat([{ dep: at('+1 00:20'), min: 10 }], at('23:50').getTime()).d);
ok('next morning does not', takeBoat([{ dep: at('+1 06:30'), min: 10 }], at('22:50').getTime()).none === true);

// 2. the day with real boats, and the same clock worked out again from the road
r = await boatDay(st3, '2027-07-15', { get: table(['09:00', '11:20', '14:30', '15:30'], 25) });
c = fittedClock(st3, '2027-07-15');
ok('the fitted clock ends where the fitting did', Math.abs(c.end - r.end) < 60000 && !c.late, [hm(c.end), hm(r.end)]);
ok('boats share of the day', Math.abs(c.boat * 60 - (139 + 25 + r.legs[1].wait + 25)) < 2, c.boat * 60);
// a rider who is faster than planned: at the second quay in time for the same boat, so the end does not move
const early = fittedClock(st3, '2027-07-15', { km: 15, time: at('12:20').getTime() });
ok('from the road, the same boat', hm(early.end) === hm(r.end), [hm(early.end), hm(r.end)]);
// one who is so late that the 14:30 is missed takes the 15:30
const late = fittedClock(st3, '2027-07-15', { km: 15, time: at('14:25').getTime() });
ok('from the road, the next boat', Math.abs(late.end - r.end - 3600000) < 60000, [hm(late.end), hm(r.end)]);
// later than every boat that was looked up: the last boat has gone
const gone = fittedClock(st3, '2027-07-15', { km: 15, time: at('15:35').getTime() });
ok('from the road, too late for the last', !!gone.late, hm(gone.end));
// a start that the lists do not cover (two hours earlier than was asked): back to the usual allowance, not a wrong boat
const before = fittedClock(st3, '2027-07-15', { km: 0, time: at('06:00').getTime() }), plain = dayClock(st3, '2027-07-15', { from: { km: 0, time: at('06:00').getTime() } });
ok('outside what was looked up: the allowance', hm(before.end) === hm(plain.end) && !before.late, [hm(before.end), hm(plain.end)]);

// 3. a crossing without a timetable is guessed, and the boat after it is still timed
const noTable = st3.ferries[0].ea; st3.ferries[0].ea = null;
r = await boatDay(st3, '2027-07-15', { get: table(['11:20', '14:30'], 25) });
ok('unknown, then timed', r.legs[0].unknown === true && r.legs[1].dep && r.rough === true && r.end instanceof Date, r.legs.map(l => [l.unknown, !!l.dep]));
st3.ferries[0].ea = noTable;

// 4. a stage that ends on a boat: the end of the day is after it
r = await boatDay(st25, '2027-07-15', { get: table(['10:00', '12:00', '14:00', '16:00', '18:00', '20:00', '22:00'], 30) });
c = fittedClock(st25, '2027-07-15');
ok('the last boat of the stage is in the day', r.legs.length === 2 && Math.abs(c.end - r.end) < 60000 && c.end > r.legs[1].dep, [hm(c.end), hm(r.end)]);

// 5. what the phone keeps: only the hours that were asked
const f = st3.ferries[0];
const trip = (dep, min) => ({ legs: [{ mode: 'water', expectedStartTime: dep.toISOString(), expectedEndTime: new Date(+dep + min * 60000).toISOString(), fromPlace: { name: 'A' }, toPlace: { name: 'B' }, line: { name: 'L' }, authority: { name: 'Op' } }] });
const T0 = Date.now(), far = n => new Date(T0 + n * 3600000);            // kept times are dropped when their day is over, so these are in the hours to come
let online = true, served = [];
const realFetch = globalThis.fetch;
globalThis.fetch = async (u, o) => {
  if (!String(u).includes('entur')) return realFetch(u, o);
  if (!online) throw new Error('offline');
  const when = new Date(JSON.parse(o.body).variables.dt);
  return { ok: true, json: async () => ({ data: { trip: { tripPatterns: served.filter(d => d >= when).slice(0, 10).map(d => trip(d, 20)) } } }) };
};
served = Array.from({ length: 14 }, (_, k) => far(2 + k * 0.5));          // every half hour from two hours on: fourteen boats
let list = await departures(f, far(4));                                   // asked from four hours on: ten boats, the last at 8.5 h
ok('ten at a time', list.length === 10 && !list.kept);
online = false;
list = await departures(f, far(5));
ok('offline, inside what was asked', list.kept > 0 && list.length === 8 && Math.abs(list.upTo - served[13]) < 1000, [list.length, list.upTo]);
let err = null; try { await departures(f, far(2.2)); } catch (e) { err = e; }
ok('offline, before what was asked: a hole, not a wrong boat', err && err.hole === true, err && err.message);
// the fitting of a day asks from 45 minutes before the rider is there: kept times that begin within that are read from where they begin
list = await departures(f, far(3.5), 45 * 60000);
ok('offline, kept times that begin half an hour after the moment asked: given from where they begin', list.kept > 0 && Math.abs(list.from - far(4)) < 1000 && +list[0].dep === +served[4], [list.length, list.from - far(4)]);
err = null; try { await departures(f, far(3), 45 * 60000); } catch (e) { err = e; }
ok('offline, kept times that begin an hour after the moment asked: still a hole', err && err.hole === true, err && err.message);
err = null; try { await departures(A.seq[23].st.ferries[0], far(3)); } catch (e) { err = e; }
ok('offline, a crossing never asked', err && !err.hole, err && err.message);
online = true;
await departures(f, far(1));                                               // an earlier question fills the hole
online = false;
list = await departures(f, far(2.2));
ok('the hole is filled by an earlier question', list.kept > 0 && +list[0].dep === +served[1], list.length);
// times that were looked up days ahead stay on the phone
online = true; served = [far(100), far(101), far(102)];
await departures(f, far(99.5));
online = false;
list = await departures(f, far(100.5));
ok('times read four days ahead are still there without a connection', list.kept > 0 && list.length === 2 && +list[0].dep === +served[1], list.length);
// an empty answer leaves nothing behind: the timetable for that day may not be out yet
online = true; served = [];
const f2 = A.seq[23].st.ferries[1] || A.seq[23].st.ferries[0];
await departures(f2, far(200));
online = false;
err = null; try { await departures(f2, far(201)); } catch (e) { err = e; }
ok('an empty answer is not kept as "no boats"', err && !err.hole, err && err.message);
globalThis.fetch = realFetch;

// 6. the boats of a crossing as words, read at a given moment
const q = { list: [at('11:05'), at('12:45'), at('14:55'), at('+1 06:30')].map(Number), t: at('10:00').getTime(), kept: false };
ok('the next three', boatsText(q, hm, at('10:05').getTime()) === 'Boats 11:05, 12:45, 14:55', boatsText(q, hm, at('10:05').getTime()));
ok('gone boats are dropped, and old times say when', boatsText(q, hm, at('13:00').getTime()) === 'Boats 14:55, Fri 06:30 (as of 10:00)', boatsText(q, hm, at('13:00').getTime()));
ok('none left today', boatsText(q, hm, at('15:00').getTime()) === 'No more boats today, the next Fri 06:30 (as of 10:00)', boatsText(q, hm, at('15:00').getTime()));
print(fails ? fails + ' FAILED' : 'all boat tests (2) pass');
