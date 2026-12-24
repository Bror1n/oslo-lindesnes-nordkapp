// Turns a GPS position into "where am I on the route".
import { A } from './app.js';
import { S } from './state.js';
import { D, climbBetween, inBox, stagePois, nearest, FERRY } from './data.js';
import { save } from './state.js';
import { ONE } from './icons.js';
import { bus } from './bus.js';
import { hav, bearing } from './geo.js';
import { todayYmd, farText } from './fmt.js';
import { matches } from './measure.js';
import { ahead, glance, aheadText, boatsBefore } from './ahead.js';
import { boatMin } from './plan.js';
import { fittedClock } from './boats.js';

// What is remembered between fixes, to tell two passes of the same road apart:
// the last place matched, and the direction the rider was last seen moving in.
let last = null, anchor = null, heading = null;
// And to tell a boat from a walk by the water: the boat the rider is taken to be on, the last time they were seen on the
// road and at a quay, and where they were first seen off the road.
let aboard = null, onRoad = null, quayAt = null, moveFrom = null;
// And the stage the rider was seen out on today, with how far before its end at the most: who rode a good way into a
// quay town today has arrived there. Kept through a stop of tracking and a new start of the app (by stage name: the
// numbers move when the route is changed).
let seenOn = null;
try { seenOn = JSON.parse(localStorage.getItem('olnk.seen') || 'null'); } catch (e) { /* no storage */ }
function forget() { last = anchor = heading = aboard = onRoad = quayAt = moveFrom = null; }
export function resetLocate(all) { forget(); if (all) { seenOn = null; try { localStorage.removeItem('olnk.seen'); } catch (e) { /* no storage */ } } }

const turn = (a, b) => Math.abs(((a - b + 540) % 360) - 180);       // angle between two directions, 0 to 180

// Where the route passes the same road twice the nearest point is a coin toss. Pick the pass that fits how the rider moves:
// first the direction of travel, then staying on the pass matched a moment ago, then (for a first fix) today's stage,
// the open stage, and a stage not yet marked as ridden.
function pick(list, pos) {
  if (list.length === 1) return list[0];
  const base = [];
  let sum = 0;
  A.seq.forEach((it, i) => { base[i] = sum; sum += it.st.km; });
  const moved = last ? hav(last.lat, last.lon, pos.lat, pos.lon) / 1000 : 0;
  const today = todayYmd(), twoStages = list.some(p => p.i !== list[0].i);
  const cost = p => {
    let c = p.d;
    if (heading != null && turn(p.brg, heading) > 110) c += 150;
    if (last) {
      const d = base[p.i] + p.km - (base[last.i] + last.km);          // km further along the route than the last match
      if (d < -0.3 || d > moved * 2.5 + 1) c += 60;
      // where one stage ends and the next leaves along the same road, a few steps back must not jump to tomorrow's stage
      if (twoStages && A.seq[p.i].date === today) c -= 25;
    } else {
      if (A.seq[p.i].date === today) c -= 25; else if (p.i === A.sel) c -= 15;
      if (S.done[A.seq[p.i].st.name]) c += 20;
    }
    return c;
  };
  // The two passes of one road are drawn a few metres apart, so a small difference means nothing:
  // of the candidates that are as good as the best, take the one that comes first on the route.
  const scored = list.map(p => ({ p, c: cost(p) })), best = Math.min(...scored.map(s => s.c));
  return scored.find(s => s.c <= best + 6).p;
}

// ---------- on a boat ----------
// The line of a crossing: as it is drawn in the route when that has more than its two quays, else straight from quay to quay.
const lines = new WeakMap();
function ferryLine(st, f) {
  let pts = lines.get(f);
  if (pts) return pts;
  pts = [];
  for (let i = 0; i < st.n - 1 && !pts.length; i++) {
    if (st.et[i] !== FERRY || (i > 0 && st.et[i - 1] === FERRY) || Math.abs(st.cum[i] - f.km) > 0.06) continue;
    let b = i; while (b < st.n - 1 && st.et[b] === FERRY) b++;
    for (let q = i; q <= b; q++) pts.push([st.lat[q], st.lon[q]]);
  }
  // two boats one after the other (a change at a quay, no road between) are one line in the route: each has its own
  // part of it, from its quay to its quay
  if (pts.length > 2) {
    const at = ll => pts.reduce((k, p, q) => (hav(p[0], p[1], ll[0], ll[1]) < hav(pts[k][0], pts[k][1], ll[0], ll[1]) ? q : k), 0);
    const ia = at(f.a), ib = at(f.b);
    if (ib > ia && (ia > 0 || ib < pts.length - 1)) pts = pts.slice(ia, ib + 1);
  }
  if (pts.length < 2) pts = [f.a, f.b];
  lines.set(f, pts);
  return pts;
}
// A position against that line: u = how far along it (0 at the quay the boat leaves from, 1 where it lands),
// d = metres to the side of it, len = its length in metres, brg = the way the line runs where the position is nearest to it.
function across(pos, pts) {
  const k = Math.cos(pos.lat * Math.PI / 180), M = 111195;
  let best = Infinity, at = 0, sum = 0, brg = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const ax = (pts[i][1] - pos.lon) * k * M, ay = (pts[i][0] - pos.lat) * M, bx = (pts[i + 1][1] - pos.lon) * k * M, by = (pts[i + 1][0] - pos.lat) * M;
    const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy);
    if (!l) continue;
    // on the first and last piece the line is thought on beyond the quay, so that "before the quay" and "past it" can be told
    let u = -(ax * dx + ay * dy) / (l * l);
    if (i > 0) u = Math.max(0, u);
    if (i < pts.length - 2) u = Math.min(1, u);
    const d = Math.hypot(ax + u * dx, ay + u * dy);
    if (d < best) { best = d; at = sum + u * l; brg = bearing(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]); }
    sum += l;
  }
  return { u: sum ? at / sum : 0, d: best, len: sum, brg };
}
// Is the rider on a boat? A position on the water between the quays of a crossing belongs to that crossing, not to
// "off the route". But a shop, a campsite and a quay town lie between the quays too, so a boat does not start with a
// position alone: the rider has to be moving faster than on foot and, when the phone gives a course, along the crossing,
// and to have come from the quay (or, when the app is opened out on the fjord, to be well away from both shores). Once
// on board it stays a boat until the rider is back on the road, leaves the crossing, or stands still: for minutes out on
// the water, for less than a minute close to the quay that was left (a boat does not lie still there; a rider who
// went from the quay to a shop does).
// -> { i (stage), f (the crossing), u (how far across, 0 to 1) } or null
function boatNow(pos, p, t) {
  if (p && p.d <= 120) { aboard = moveFrom = null; return null; }
  const near = (lat, lon, m) => hav(pos.lat, pos.lon, lat, lon) < m;
  if (aboard) {
    const c = across(pos, ferryLine(A.seq[aboard.i].st, aboard.f));
    if (!near(aboard.still.lat, aboard.still.lon, 80)) aboard.still = { lat: pos.lat, lon: pos.lon, t };
    // (The short limit only for a boat that sails straight across, told by its speed over the whole crossing: one that
    // takes long for its distance calls at quays on the way, and lies still there. And only off the boat's own line.)
    const direct = aboard.f.min > 0 && aboard.f.len / (aboard.f.min / 60) >= 12;
    const stopped = t - aboard.still.t >= (direct && c.d > 200 && near(aboard.f.a[0], aboard.f.a[1], 2500) && !near(aboard.f.b[0], aboard.f.b[1], 600) ? 45000 : 4 * 60000);
    if (c.u > -0.03 && c.u < 1.03 && c.d < Math.max(800, c.len * 0.35) && !stopped) { aboard.u = Math.max(0, Math.min(1, c.u)); return aboard; }
    aboard = null;
    if (stopped) { moveFrom = null; return null; }
  }
  let best = null;
  A.seq.forEach((it, i) => {
    if (!inBox(it.st, pos.lat, pos.lon, 45)) return;
    for (const f of it.st.ferries) {
      if (f.bus || !f.a || !f.b) continue;
      const c = across(pos, ferryLine(it.st, f));
      // from a hundred metres off either quay, and to the side as far as boats stray (they do not sail dead straight)
      if (c.u * c.len > 100 && (1 - c.u) * c.len > 100 && c.d < Math.max(350, c.len * 0.15) && (!best || c.d < best.d)) best = { i, f, d: c.d, u: c.u, brg: c.brg };
    }
  });
  if (!best) { moveFrom = null; return null; }
  const speed = typeof pos.speed === 'number' && !isNaN(pos.speed) ? pos.speed : null;
  let moving = speed != null && speed >= 2.5;
  if (speed == null) {                 // no speed from the phone: from how far the position has come
    if (!moveFrom) moveFrom = { lat: pos.lat, lon: pos.lon, t };
    else if (!near(moveFrom.lat, moveFrom.lon, 100)) {
      const s = (t - moveFrom.t) / 1000;
      moving = s > 0 && hav(moveFrom.lat, moveFrom.lon, pos.lat, pos.lon) / s >= 2.5;
      if (!moving) moveFrom = { lat: pos.lat, lon: pos.lon, t };
    }
  }
  if (!moving) return null;
  const recent = o => o && Math.abs(t - o.t) < 20 * 60000;
  const fromQuay = (recent(quayAt) && quayAt.f === best.f) || (recent(onRoad) && onRoad.i === best.i && onRoad.km > best.f.km - 1 && onRoad.km < best.f.km + 0.3);
  // (well out: a kilometre from both quays, and either far from every road of the route or close to the boat's own
  // line. A phone that was locked while waiting at the quay starts like this out on the water, so the short crossings
  // must pass too; a shop or a campsite on land beside a crossing lies off the line and near the road.)
  const wellOut = !recent(onRoad) && (!p || p.d > 2500 || best.d < 350) && !near(best.f.a[0], best.f.a[1], 1000) && !near(best.f.b[0], best.f.b[1], 1000);
  if (!fromQuay && !wellOut) return null;
  // heading along the crossing, when the phone gives a course: a ride from the quay to a shop, or from a campsite by
  // the sound to the quay, goes another way
  const course = typeof pos.heading === 'number' && !isNaN(pos.heading) ? pos.heading : null;
  if (course != null && turn(course, best.brg) >= 70) return null;
  aboard = { i: best.i, f: best.f, u: best.u, still: { lat: pos.lat, lon: pos.lon, t } };
  return aboard;
}
// What is within reach at the end of the day's stage: the shops and campsites of the last kilometres, whether passed or
// not, and those where the next stage sets out, as far as its first boat. Always on the shore where the stage ends.
function atTheEnd(i) {
  const st = A.seq[i].st, nx = A.seq[i + 1] ? A.seq[i + 1].st : null, seen = new Set();
  const near = [...stagePois(st).filter(p => p.km >= st.km - 1.5 && boatsBefore(st, p.km, p.p[0], p.p[1]) === st.ferries.length),
    ...(nx ? stagePois(nx).filter(p => p.km <= 1.5 && boatsBefore(nx, p.km, p.p[0], p.p[1]) === 0) : [])];
  return near.filter(p => (p.cat === 'food' || p.cat === 'camp') && p.off <= 1500 && !seen.has(p.p) && seen.add(p.p)).sort((a, b) => a.off - b.off).slice(0, 5)
    .map(p => ({ k: 'here', t: `${p.p[3] || ONE[p.cat]}, ${p.off < 100 ? 'by the road' : farText(p.off) + ' off'}`, d: 0, ll: [p.p[0], p.p[1]], poi: p, named: !!p.p[3] }));
}

// On a road of an alternative that is switched off? -> { id, title } of the first one within reach, or null.
// Or on a stretch that an alternative, switched on, has taken the place of? -> { id, title (of the stretch), by (the
// alternative that replaced it), back: true }
function onGhost(pos) {
  const reach = Math.max(120, Math.min(400, 2 * (pos.acc || 0)));
  const on = s => { const st = S.gravel && s.g ? s.g : s; return st.lat && inBox(st, pos.lat, pos.lon, 1) && nearest(st, pos.lat, pos.lon).d <= reach; };
  for (const v of D.variants) {
    if (!S.variants.includes(v.id)) continue;
    const parent = v.of ? D.variants.find(x => x.id === v.of) : null;
    if ((parent ? parent.stages : D.main).slice(v.first - 1, v.last).some(on)) return { id: v.id, title: parent ? parent.title : 'the default route', by: v.title, back: true };
  }
  for (const v of D.variants) {
    if (S.variants.includes(v.id)) continue;
    for (const s of v.stages) {
      const st = S.gravel && s.g ? s.g : s;
      if (st.lat && inBox(st, pos.lat, pos.lon, 1) && nearest(st, pos.lat, pos.lon).d <= reach) return { id: v.id, title: v.title };
    }
  }
  return null;
}
const ARCTIC = 66.5633;           // the Arctic Circle, degrees north
let northOf = null;
export function onPosition(pos) {
  const t = pos.time || Date.now();
  // the first time the riders pass the Arctic Circle northwards: worth one line
  if ((pos.acc || 0) < 500) {
    const north = pos.lat > ARCTIC;
    if (northOf === false && north && !S.arctic && pos.lat < ARCTIC + 0.2) { S.arctic = todayYmd(); save(); bus.emit('toast', 'You are crossing the Arctic Circle. From here the sun does not set in midsummer.'); }
    northOf = north;
  }
  // a direction remembered from before a long pause (the phone in a pocket, a stop) says nothing about now
  if (last && Math.abs(t - last.t) > 60000) heading = anchor = null;
  // after a long gap somewhere else (the app was closed, a ferry was taken) the old place says nothing about this one
  if (last && Math.abs(t - last.t) > 15 * 60000 && hav(last.lat, last.lon, pos.lat, pos.lon) > 300) forget();
  // Direction of travel: from the device while it moves, else from how far the position has moved since the anchor.
  // A rider standing still must not get a direction from the scatter of the fixes, so the move has to be clear of it.
  const speed = typeof pos.speed === 'number' && !isNaN(pos.speed) ? pos.speed : null;
  const compass = typeof pos.heading === 'number' && !isNaN(pos.heading) && speed != null && speed > 1;
  if (compass) heading = pos.heading;
  if (!anchor) anchor = { lat: pos.lat, lon: pos.lon };
  else if (speed == null || speed > 0.8) {
    const need = speed == null ? Math.max(40, 3 * (pos.acc || 0)) : Math.max(30, 2 * (pos.acc || 0));
    if (hav(anchor.lat, anchor.lon, pos.lat, pos.lon) > need) {
      if (!compass) heading = bearing(anchor.lat, anchor.lon, pos.lat, pos.lon);
      anchor = { lat: pos.lat, lon: pos.lon };
    }
  }
  const list = matches(pos.lat, pos.lon, 30000, Math.max(30, Math.min(80, pos.acc || 30)));
  // seen: when this position reached the app, by the app's own clock (the timestamp of the fix is the phone's business)
  const raw = { lat: pos.lat, lon: pos.lon, acc: pos.acc, time: t, seen: pos.seen || Date.now(), heading: pos.heading, speed: pos.speed };
  let p = list.length ? pick(list, pos) : null;
  // off the road by more than a little: perhaps on a boat
  const boat = boatNow(pos, p, t);
  if (boat) { p = { i: boat.i, km: boat.f.km, d: 0 }; raw.ferry = boat.f; }
  // far from the chosen route, and not on a boat: perhaps on an alternative that is switched off.
  // (A position too vague to say which road it is on cannot claim one.)
  raw.alt = (!p || p.d > 300) && !boat && (pos.acc || 0) <= 100 ? onGhost(pos) : null;
  if (!p) { last = null; A.gps = Object.assign(raw, { i: null }); bus.emit('gps-update'); return; }
  const dist = (ll) => hav(pos.lat, pos.lon, ll[0], ll[1]), today = todayYmd();
  // Which of two stages that meet here is the rider's. Three rules, in this order.
  // 1. The first kilometres of a stage that still lies ahead in the plan, while the stage before it is today's or
  //    earlier: the rider is where that stage ends (a turn back along the shared road, a campsite a little past the
  //    town, the far quay of a stage that ends on a boat). Not when a boat of the stage ahead is behind them already.
  if (!boat && p.i > 0 && p.km < 5 && A.seq[p.i].date > today && A.seq[p.i - 1].date <= today && boatsBefore(A.seq[p.i].st, p.km, pos.lat, pos.lon) === 0) {
    // (a quay of that stage the rider stands at is noted first, so that a boat taken from it a day early is known as one)
    const q = A.seq[p.i].st.ferries.find(f => !f.bus && f.a && f.b && Math.abs(f.km - p.km) < 0.3 && dist(f.a) < 400 && dist(f.a) < dist(f.b));
    if (q) quayAt = { f: q, t };
    p = { i: p.i - 1, km: A.seq[p.i - 1].st.km, d: p.d };
  }
  // 2. A stage that ends on a boat ends at the far quay, where its own road does not reach (the road of the next stage
  //    begins there). A rider who lands there has arrived, whatever the dates say, until the day of the next stage.
  if (!boat && p.i > 0 && p.km < 0.4) {
    const pv = A.seq[p.i - 1], fl = pv.st.ferries.find(f => !f.bus && f.a && f.b && f.km > pv.st.km - 0.35);
    if (fl && dist(fl.b) < 400 && dist(fl.b) < dist(fl.a) && A.seq[p.i].date !== today) p = { i: p.i - 1, km: pv.st.km, d: p.d };
  }
  // 3. Where a stage ends at the quay that the next stage leaves from by boat: on the day of that next stage (or when
  //    the stage that ends here was marked as ridden on an earlier day) the rider there is waiting for the boat. Before
  //    that they have arrived, and the boat is still named with its times (quayHere). So has a rider who was seen out
  //    on the stage today, whatever the plan says: they rode in, a day late perhaps, and are not waiting to leave.
  let quayHere = null;
  if (!boat && A.seq[p.i + 1] && A.seq[p.i].st.km - p.km < 0.4) {
    const nx = A.seq[p.i + 1], f0 = nx.st.ferries.find(f => !f.bus && f.a && f.b && f.km < 0.3), done = S.done[A.seq[p.i].st.name];
    // (more than 15 km of it: the last kilometres from a campsite before the town are the morning ride to the boat)
    const rodeIn = !!seenOn && seenOn.name === A.seq[p.i].st.name && seenOn.day === today && seenOn.left > 15 && !(done && done < today);
    if (f0 && dist(f0.a) < 400 && dist(f0.a) < dist(f0.b)) { if (!rodeIn && (nx.date === today || (done && done < today))) p = { i: p.i + 1, km: 0, d: p.d }; else quayHere = f0; }
    else {          // a quay a few hundred metres into the next stage (Kragerø): standing at it is noted, for the boat
      const q = nx.st.ferries.find(f => !f.bus && f.a && f.b && f.km < 1 && dist(f.a) < 200 && dist(f.a) < dist(f.b));
      if (q) quayAt = { f: q, t };
    }
  }
  last = { i: p.i, km: p.km, lat: pos.lat, lon: pos.lon, t };
  if (!boat && p.d <= 120) onRoad = { i: p.i, km: p.km, t };
  const it = A.seq[p.i], st = it.st;
  if (!boat && p.d <= 120 && st.km - p.km > 1) {
    const left = st.km - p.km, same = seenOn && seenOn.name === st.name && seenOn.day === today;
    if (!same || left > seenOn.left + 0.5) { seenOn = { name: st.name, day: today, left: same ? Math.max(left, seenOn.left) : left }; try { localStorage.setItem('olnk.seen', JSON.stringify(seenOn)); } catch (e) { /* no storage */ } }
  }
  // waiting at a quay, on the side the boat leaves from
  if (!boat) raw.quay = quayHere || st.ferries.find(f => !f.bus && f.a && f.b && Math.abs(f.km - p.km) < 0.3 && dist(f.a) < 400 && dist(f.a) < dist(f.b)) || null;
  if (raw.quay) quayAt = { f: raw.quay, t };
  // Where the rest of the day is counted from. On board: from the far quay, when the boat is in. Just ashore, where the
  // road has the same distance as the quay that was left: from past the boat, so that it is not counted once more.
  const now = new Date(raw.seen);
  let fromKm = p.km, landAt = 0;
  if (boat) { fromKm = boat.f.km + 0.06; landAt = now.getTime() + (1 - boat.u) * boatMin(boat.f) * 60000; }
  else { const fb = st.ferries.find(f => !f.bus && f.a && f.b && Math.abs(f.km - p.km) <= 0.4 && dist(f.b) < dist(f.a)); if (fb) fromKm = Math.max(p.km, fb.km + 0.06); }
  // what comes next, also beyond the end of today's stage, and when the rider is in: at the planned pace, with the
  // boats as they were last looked up
  const ck = fittedClock(st, it.date, { km: fromKm, time: landAt || now.getTime() });
  const coming = ahead(p.i, fromKm, { at: new Date(landAt || now.getTime()), clock: ck, max: 60 });
  // not arrived while the last boat of the stage is still to be taken
  const endBoat = st.ferries.find(f => !f.bus && f.a && f.b && f.km > st.km - 0.35);
  const arrived = st.km - p.km < 0.3 && !boat && !(endBoat && dist(endBoat.a) < dist(endBoat.b));
  let items = arrived ? atTheEnd(p.i) : glance(coming, 5);
  if (raw.ferry) items = [{ k: 'onboat', t: raw.ferry.n, d: 0, ferry: raw.ferry }, ...items.filter(o => o.d > 0.3)].slice(0, 5);
  else if (raw.quay) items = [{ k: 'quay', t: raw.quay.n, d: 0, ferry: raw.quay, i: raw.quay === quayHere ? p.i + 1 : p.i }, ...items.filter(o => !(o.k === 'ferry' && o.ferry === raw.quay))].slice(0, 5);
  // rough: a position this vague (a cell tower, indoors) cannot say whether the rider is on the road
  A.gps = Object.assign(raw, { i: p.i, km: p.km, fromKm, landAt, off: p.d, up: climbBetween(st, p.km, st.km).up, ahead: coming, items, next: items.map(o => aheadText(o)),
    eta: ck.late ? null : ck.end, late: ck.late, left: Math.max(0, (ck.end.getTime() - now.getTime()) / 3600000), arrived, rough: (pos.acc || 0) > 100 });
  bus.emit('gps-update');
}
