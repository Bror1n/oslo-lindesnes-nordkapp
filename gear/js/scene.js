// The 3D view: drawing, turning, tapping, highlighting and the name tags on the bags.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildBike, POINTS } from './bike.js';
import { litres } from './geom.js';
import { bus } from './bus.js';

const K = 0.01;                                  // one unit on the screen is 100 mm
const VIEWS = { angle: [0.42, 0.2, 1], side: [0, 0.03, 1], front: [1, 0.08, 0.001], rear: [-1, 0.14, 0.001], top: [-0.001, 1, 0.02] };
let renderer, scene, camera, controls, bike, box, host, labels, ground, frameReq = 0, tween = null, drawn = false;
let cur = { sel: null, kind: null, bags: false, status: null, places: [], build: null };
let spread = null;                                 // pieces on their way in or out
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

export function initScene(el, labelBox) {
  host = el; labels = labelBox;
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  host.appendChild(renderer.domElement);
  renderer.domElement.setAttribute('aria-hidden', 'true');
  scene = new THREE.Scene();
  lightRoom(); scene.environmentIntensity = 0.75;
  // a phone may take the graphics away while the app is in the background: draw everything again when they are back
  renderer.domElement.addEventListener('webglcontextrestored', () => setTimeout(() => { lightRoom(); renderer.shadowMap.needsUpdate = true; draw(); }, 0));
  const sun = new THREE.DirectionalLight('#fff6e8', 2.1); sun.position.set(4, 14, 9); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; sun.shadow.radius = 5;
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 12, bottom: -5, near: 1, far: 34 });
  scene.add(sun, new THREE.HemisphereLight('#eaf3f5', '#5d6a63', 0.7));

  bike = buildBike();
  const wrap = new THREE.Group(), mid = (POINTS.rAx.x + POINTS.fAx.x) / 2;
  bike.root.position.x -= mid; bike.root.position.y -= POINTS.ground;
  wrap.scale.setScalar(K); wrap.add(bike.root); scene.add(wrap);
  // every part gets materials of its own, so that one can be lit up or faded without the others
  for (const map of [bike.parts, bike.bags]) for (const [id, g] of map) {
    const own = new Map();
    g.traverse(o => { if (!o.isMesh) return; if (!own.has(o.material)) { const c = o.material.clone(); c.userData = { base: { opacity: c.opacity, transparent: c.transparent, emissive: c.emissive.clone(), ei: c.emissiveIntensity, color: c.color.clone(), metalness: c.metalness } }; own.set(o.material, c); } o.material = own.get(o.material); o.userData.id = id; o.userData.kind = g.userData.kind; });
    g.userData.mats = [...own.values()];
  }
  ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.2 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  scene.updateMatrixWorld(true);
  box = new THREE.Box3().setFromObject(wrap);

  camera = new THREE.PerspectiveCamera(26, 1, 0.5, 320);
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = false; controls.minDistance = 2.5; controls.maxDistance = 150; controls.maxPolarAngle = Math.PI * 0.52; controls.zoomToCursor = true;
  controls.addEventListener('change', draw);
  controls.addEventListener('start', () => { tween = null; cur.fit = null; });              // once you turn it yourself, the view is yours
  new ResizeObserver(() => resize()).observe(host);
  resize(); picking(); setView('angle', false); apply();
}
function lightRoom() { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture; pm.dispose(); }
const need = a => Math.max(1, 1.75 / a);                 // how much further away a narrow window has to look from
function resize() {
  const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
  const old = camera.aspect; camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h);
  if (cur.fit) { if (Math.abs(old - camera.aspect) > 0.01) fit(cur.fit.box, cur.fit.dir, false, cur.fit.pad); else draw(); }
  else { camera.position.sub(controls.target).multiplyScalar(need(camera.aspect) / need(old)).add(controls.target); controls.update(); draw(); }
  if (drawn) { cancelAnimationFrame(frameReq); paint(performance.now()); }          // a new size empties the canvas, so fill it at once
}
export function draw() { if (!frameReq) frameReq = requestAnimationFrame(paint); }
function paint(t) {
  frameReq = 0;
  if (tween) {
    tween.t0 = tween.t0 ?? t; const f = Math.min(1, (t - tween.t0) / 520), e = f < 0.5 ? 4 * f * f * f : 1 - Math.pow(-2 * f + 2, 3) / 2;
    // turn around the target instead of cutting straight through the bike
    controls.target.lerpVectors(tween.a.target, tween.b.target, e);
    const sa = tween.a.s, sb = tween.b.s, s = new THREE.Spherical(sa.radius + (sb.radius - sa.radius) * e, sa.phi + (sb.phi - sa.phi) * e, sa.theta + tween.dTheta * e);
    camera.position.setFromSpherical(s).add(controls.target); camera.lookAt(controls.target);
    if (f >= 1) { tween = null; controls.update(); }
  }
  if (spread) {
    spread.t0 = spread.t0 ?? t; let busy = false;
    for (const x of spread.list) { const f = Math.max(0, Math.min(1, (t - spread.t0 - x.wait) / spread.ms)), e = 1 - Math.pow(1 - f, 3); setApart(x.g, x.a + (x.b - x.a) * e); busy = busy || f < 1; }
    renderer.shadowMap.needsUpdate = true; if (!busy) { spread = null; scene.updateMatrixWorld(true); buildLabels(); }
  }
  renderer.render(scene, camera); placeLabels(); drawn = true;
  if (tween || spread) draw();
}

// ---------- together and apart ----------
// 0 is in place on the bike, 1 is all the way out. Every piece knows its own way (see bike.js).
function setApart(g, f) { g.userData.f = f; for (const o of g.children) o.position.copy(o.userData.home).addScaledVector(o.userData.away, f); }
// A bag follows the size you type in: share is that size against the planned one. The side it rests on stays put.
function resizeBag(g, share) {
  const s = Math.max(0.2, Math.min(4, share || 1)); if ((g.userData.scale || 1) === s) return; g.userData.scale = s;
  for (const o of g.children) {
    const u = o.userData; if (!u.pin) continue; u.plan ??= u.home.clone();
    const k = new THREE.Vector3(...((s > 1 && u.grow) || [1 / 3, 1 / 3, 1 / 3]).map(e => s ** e)), q = o.quaternion;          // along the bag's own axes: height, length, width
    u.home = u.plan.clone().sub(u.pin).applyQuaternion(q.clone().invert()).multiply(k).applyQuaternion(q).add(u.pin); o.scale.copy(k);
  }
  setApart(g, g.userData.f || 0); scene.updateMatrixWorld(true);
}
const groups = () => [...bike.parts.values(), ...bike.bags.values()];
const wanted = g => { const b = cur.build, u = g.userData; return b && b.all ? (u.kind === 'part' && b.fitted.has(u.id) ? 0 : 1) : 0; };
// The box around some groups as they will stand once everything has arrived.
function boxWhenDone(list) {
  const now = groups().map(g => [g, g.userData.f || 0]); now.forEach(([g]) => setApart(g, wanted(g))); scene.updateMatrixWorld(true);
  const b = new THREE.Box3(); list.forEach(g => b.expandByObject(g)); now.forEach(([g, f]) => setApart(g, f)); scene.updateMatrixWorld(true); return b;
}
function arrange(from) {                                   // from: groups that come flying in even though they are already in place
  const list = groups().map(g => ({ g, a: from && from.has(g) ? 1 : g.userData.f || 0, b: wanted(g), wait: from && from.has(g) ? 260 : 0 })).filter(x => x.a !== x.b);
  spread = null; if (!list.length) return;
  if (calm() || document.hidden) { list.forEach(x => setApart(x.g, x.b)); scene.updateMatrixWorld(true); renderer.shadowMap.needsUpdate = true; buildLabels(); draw(); return; }
  list.forEach(x => setApart(x.g, x.a)); spread = { t0: null, ms: from ? 1100 : 800, list }; draw();
}
export function replay() { if (cur.build && !cur.build.all) arrange(new Set([...cur.build.now].map(id => bike.parts.get(id)).filter(Boolean))); }

// ---------- where the camera stands ----------
function fit(b, dir, animate = true, pad = 1.08) {
  cur.fit = { box: b, dir, pad };
  const d = new THREE.Vector3(...dir).normalize(), c = b.getCenter(new THREE.Vector3());
  const right = new THREE.Vector3(0, 1, 0).cross(d).normalize(), up = d.clone().cross(right);
  const tv = Math.tan(camera.fov * Math.PI / 360), th = tv * camera.aspect; let dist = 0;
  for (let i = 0; i < 8; i++) {
    const p = new THREE.Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).sub(c), z = p.dot(d);
    dist = Math.max(dist, Math.abs(p.dot(right)) * pad / th + z, Math.abs(p.dot(up)) * pad / tv + z);
  }
  dist = Math.max(dist, 4);
  const to = c.clone().addScaledVector(d, dist);
  if (!animate || calm() || document.hidden) { tween = null; controls.target.copy(c); camera.position.copy(to); controls.update(); draw(); return; }
  const a = { target: controls.target.clone(), s: new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target)) }, z = { target: c, s: new THREE.Spherical().setFromVector3(to.clone().sub(c)) };
  let dT = z.s.theta - a.s.theta; dT = Math.atan2(Math.sin(dT), Math.cos(dT));
  tween = { a, b: z, dTheta: dT, t0: null }; draw();
}
export function setView(name, animate = true) { fit(cur.build && cur.build.all ? boxWhenDone([...bike.parts.values()]) : box, VIEWS[name] || VIEWS.angle, animate); }
export function zoom(f) { tween = null; cur.fit = null; const v = camera.position.clone().sub(controls.target); v.setLength(Math.max(controls.minDistance, Math.min(controls.maxDistance, v.length() * f))); camera.position.copy(controls.target).add(v); controls.update(); draw(); }
// Small things are looked at from where their face is.
const FROM = { aerobars: [0.75, 0.6, 1], 'front-light': [1, 0.3, 0.6], 'rear-light': [-1, 0.25, 0.6], gps: [-0.55, 1, 0.5], bell: [-0.45, 0.5, -0.8], cassette: [-0.35, 0.2, 1], collar: [-0.5, 0.35, 0.8], 'fd': [-0.45, 0.35, 1] };
function focus(list, kind) {
  const b = boxWhenDone(list), s = b.getSize(new THREE.Vector3()), big = s.x > 8, more = big ? 0.06 : 0.35;
  b.expandByVector(new THREE.Vector3(Math.max(big ? 0 : 1.4, s.x * more), Math.max(big ? 0 : 1.2, s.y * more), 0.4));
  // parts on the left side are looked at from the left
  const z = b.getCenter(new THREE.Vector3()).z;
  fit(big && kind !== 'step' ? box : b, kind === 'part' && FROM[list[0].userData.id] || (kind === 'bag' ? [0.5, 0.25, z < -0.3 ? -1 : 1] : [0.35, 0.22, z < -0.25 ? -1 : 1]));
}

// ---------- what is shown and how ----------
// build: { id, all, fitted, now, bags }. all = the overview, where what is not fitted yet hangs beside the bike. Otherwise a step:
// what is fitted stands, the parts in `now` come in, and what comes later is left out.
export function show({ sel, kind, bags, status, places, build, move = true }) {
  const was = cur.build, changed = (sel || null) !== cur.sel || (sel && kind !== cur.kind), turned = (build ? build.id : null) !== (was ? was.id : null), had = cur.sel || was;
  cur = { ...cur, sel: sel || null, kind: sel ? kind : null, bags, status: status || null, places: places || [], build: build || null };
  if (!bike) return;
  for (const p of cur.places) { const g = bike.bags.get(p.id); if (g) resizeBag(g, p.size); }
  apply();
  const now = build && !build.all ? [...build.now].map(id => bike.parts.get(id)).filter(Boolean) : [];
  if (turned || (build && build.all)) arrange(turned && now.length ? new Set(now) : null);
  if (!(changed || turned) || !move) return;
  const g = cur.sel && (cur.kind === 'bag' ? bike.bags : bike.parts).get(cur.sel);
  if (g) focus([g], cur.kind); else if (now.length) focus(now, 'step'); else if (had || build) setView('angle');
}
const HI = new THREE.Color('#0f8ea3'), TINT = { buy: new THREE.Color('#e08a12'), open: new THREE.Color('#87938e'), ordered: new THREE.Color('#2b8fc4') };
const CAGE_OF = { fork_l: 'fork-cages', fork_r: 'fork-cages', rack_l: 'rack-cages', rack_r: 'rack-cages', bottles: 'bottle-cages', top: 'rack', deck: 'rack' };
function apply() {
  const x = cur.kind === 'part', into = (cur.build && !cur.build.all && cur.build.now.has('hoses')) || (x && cur.sel === 'hoses');          // into: look into the tubes to follow the hose and housings
  const style = (g, id, isBag) => {
    const on = id === cur.sel && isBag === (cur.kind === 'bag');
    const bld = cur.build, step = bld && !bld.all, now = step && !isBag && bld.now.has(id);
    const hung = !!(isBag && bld && bld.bags && bld.bags.includes(id));
    g.visible = isBag ? cur.bags || on || hung : !step || now || bld.fitted.has(id) || on;
    const st = cur.status ? cur.status[isBag ? 'bag:' + id : id] : null;
    let fade = 1, tint = null;
    if (st && st !== 'have' && st !== 'done') { tint = TINT[st]; fade = 0.42; }        // not here yet: a coloured ghost
    if (x && !on) { fade = Math.min(fade, 0.13); } else if (cur.kind === 'bag' && !on && isBag) fade = 0.3;
    if (cur.kind === 'bag' && !on && !isBag && CAGE_OF[cur.sel] !== id) fade = Math.min(fade, 0.45);
    if (isBag && !hung) { const p = cur.places.find(q => q.id === id); if (p && p.part < 1) fade = Math.min(fade, 0.25 + 0.5 * p.part); }        // while packing, a bag fills in as its things are ticked off
    if (id === 'frame' && into) fade = step ? 0.3 : 0.22;
    if (on && !cur.status && !(isBag && fade < 1)) fade = 1;
    for (const m of g.userData.mats) {                                                    // what a step fits turns blue, whatever colour it has
      const b = m.userData.base;
      m.color.copy(tint || b.color); m.metalness = tint ? 0 : b.metalness;
      m.opacity = b.opacity * fade; const tr = b.transparent || fade < 1; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.depthWrite = fade > 0.5;
      if ((on || now) && m.name !== 'glow') { m.emissive.copy(HI); m.emissiveIntensity = isBag ? 0.24 : now ? 0.3 : 0.13; if (now) { m.color.lerp(HI, 0.6); m.metalness *= 0.5; } } else { m.emissive.copy(b.emissive); m.emissiveIntensity = b.ei; }
    }
    g.traverse(o => { if (o.userData.glow) o.visible = into; if (o.isMesh) o.castShadow = fade > 0.2 && !o.userData.glow; });
  };
  for (const [id, g] of bike.parts) style(g, id, false);
  for (const [id, g] of bike.bags) style(g, id, true);
  renderer.shadowMap.needsUpdate = true; buildLabels(); draw();
}

// ---------- name tags ----------
let tags = [];
function buildLabels() {
  labels.textContent = ''; tags = [];
  if (cur.build && cur.build.marks && !spread) for (const { id, p, n } of bike.ports) {          // the letters of the cable ports; one that faces away is faint
    const el = document.createElement('span'), line = document.createElement('i'), at = bike.inner.localToWorld(p.clone()), out = bike.inner.localToWorld(p.clone().addScaledVector(n, 60)); el.className = 'mark'; el.textContent = id; line.className = 'mark-line'; labels.append(line, el);
    tags.push({ el, line, at, out, face: out.clone().sub(at).normalize() });
  }
  if (!cur.bags || cur.kind === 'part') return;
  for (const p of cur.places) {
    const g = bike.bags.get(p.id); if (!g) continue;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'tag' + (p.over ? ' over' : '') + (cur.sel === p.id ? ' on' : '') + (p.num ? ' num' : ''); b.dataset.place = p.id; b.tabIndex = -1;
    b.innerHTML = `<b></b><span></span>`; b.firstChild.textContent = p.short; b.lastChild.textContent = p.fill || '';
    labels.appendChild(b);
    const c = new THREE.Box3().setFromObject(g).getCenter(new THREE.Vector3());
    tags.push({ el: b, at: c, id: p.id, side: p.id.endsWith('_l') ? -1 : p.id.endsWith('_r') ? 1 : 0 });
  }
}
const seen = new THREE.Raycaster(); let bodies = null;
function covered(t) {                                     // is another bag in front of this one?
  if (!bodies) { bodies = []; for (const g of bike.bags.values()) g.traverse(o => { if (o.isMesh && o.userData.body) bodies.push(o); }); }
  const d = t.at.clone().sub(camera.position); seen.set(camera.position, d.clone().normalize()); seen.far = d.length();
  const h = seen.intersectObjects(bodies, false)[0]; return !!h && h.object.userData.id !== t.id;
}
// The letters stand off from their ports, each at the end of a thin line, and push each other aside where the ports are close.
function placeMarks(list, w, h) {
  const px = p => { const v = p.clone().project(camera); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h]; };
  for (const t of list) { t.a = px(t.at); const o = px(t.out), dx = o[0] - t.a[0], dy = o[1] - t.a[1], d = Math.hypot(dx, dy) || 1; t.p = [t.a[0] + dx / d * 30, t.a[1] + dy / d * 30 + (d < 3 ? 1 : 0)]; }
  for (let k = 0; k < 60; k++) for (let i = 0; i < list.length; i++) for (let j = 0; j < i; j++) {
    const a = list[i].p, b = list[j].p; let dx = a[0] - b[0], dy = a[1] - b[1]; if (!dx && !dy) dx = 1; const d = Math.hypot(dx, dy), push = (24 - d) / 2; if (push <= 0) continue;
    a[0] += dx / d * push; a[1] += dy / d * push; b[0] -= dx / d * push; b[1] -= dy / d * push;
  }
  for (const t of list) {
    const [x, y] = t.p, dx = x - t.a[0], dy = y - t.a[1], far = camera.position.clone().sub(t.at).dot(t.face) < 0;
    t.el.style.transform = `translate(${(x - 10).toFixed(1)}px,${(y - 10).toFixed(1)}px)`; t.line.style.width = Math.hypot(dx, dy).toFixed(1) + 'px'; t.line.style.transform = `translate(${t.a[0].toFixed(1)}px,${t.a[1].toFixed(1)}px) rotate(${Math.atan2(dy, dx).toFixed(3)}rad)`;
    t.el.classList.toggle('far', far); t.line.classList.toggle('far', far);
  }
}
function placeLabels() {
  const w = host.clientWidth, h = host.clientHeight, v = new THREE.Vector3(), used = [], marks = tags.filter(t => t.face); if (marks.length) placeMarks(marks, w, h);
  for (const t of tags) {
    v.copy(t.at).project(camera);
    if (t.face) continue;
    const c = camera.position.clone().sub(controls.target), away = (t.side && Math.sign(c.z) !== t.side && Math.abs(c.z) > 0.6 * c.length()) || (!tween && covered(t));
    const vis = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05 && (1 - v.y) / 2 * h > 58 && !away;       // tags on bags hidden behind others are left out
    t.el.hidden = !vis; if (!vis) continue;
    const bw = t.el.offsetWidth, bh = t.el.offsetHeight; let x = (v.x + 1) / 2 * w - bw / 2, y = (1 - v.y) / 2 * h - bh / 2;
    x = Math.max(4, Math.min(w - bw - 4, x));
    for (let k = 0; k < 8; k++) { const o = used.find(u => x < u[2] + 3 && x + bw > u[0] - 3 && y < u[3] + 3 && y + bh > u[1] - 3); if (!o) break; y = o[3] + 4; }
    used.push([x, y, x + bw, y + bh]); t.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
  }
}

// ---------- tapping ----------
function picking() {
  const ray = new THREE.Raycaster(), p = new THREE.Vector2(), el = renderer.domElement; let start = null;
  const hit = (e, slack) => {
    const r = el.getBoundingClientRect(), tryAt = (dx, dy) => {
      p.set((e.clientX + dx - r.left) / r.width * 2 - 1, 1 - (e.clientY + dy - r.top) / r.height * 2); ray.setFromCamera(p, camera);
      const h = ray.intersectObject(bike.root, true).find(x => { let o = x.object; while (o) { if (!o.visible) return false; o = o.parent; } return true; });
      return h ? h.object.userData : null;
    };
    let u = tryAt(0, 0);
    for (let k = 0; !u && slack && k < 8; k++) u = tryAt(Math.cos(k * Math.PI / 4) * slack, Math.sin(k * Math.PI / 4) * slack);
    return u;
  };
  el.addEventListener('pointerdown', e => { start = e.isPrimary ? [e.clientX, e.clientY] : null; });
  el.addEventListener('pointerup', e => {
    if (!start || Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 7) { start = null; return; } start = null;
    const u = hit(e, e.pointerType === 'mouse' ? 4 : 14); bus.emit('pick', u ? { id: u.id, kind: u.kind } : null);
  });
  let last = 0; const tip = document.getElementById('tip');
  el.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || e.buttons || e.timeStamp - last < 45) return; last = e.timeStamp;
    const u = hit(e, 0), name = u && cur.nameOf ? cur.nameOf(u) : ''; el.style.cursor = u ? 'pointer' : 'grab';
    tip.hidden = !name; if (name) { const r = host.getBoundingClientRect(); tip.textContent = name; tip.style.transform = `translate(${Math.min(e.clientX - r.left + 14, r.width - tip.offsetWidth - 6)}px,${e.clientY - r.top + 16}px)`; }
  });
  el.addEventListener('pointerleave', () => { tip.hidden = true; });
}
export function setNames(fn) { cur.nameOf = fn; }

// For tests: the real volume of every bag on the model, and which parts exist.
export function inspect() {
  const vol = {}; for (const [id, g] of bike.bags) { let v = 0; g.traverse(o => { if (o.isMesh && o.userData.body) v += litres(o); }); vol[id] = +v.toFixed(2); }
  return { vol, parts: [...bike.parts.keys()], bags: [...bike.bags.keys()], size: box.getSize(new THREE.Vector3()).multiplyScalar(100).toArray().map(Math.round), calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, eye: camera.position.toArray().map(v => +v.toFixed(2)), target: controls.target.toArray().map(v => +v.toFixed(2)), moving: !!(tween || spread), lit: [...bike.parts].filter(([, g]) => g.userData.mats.some(m => m.name !== 'glow' && (m.emissive.getHex() !== m.userData.base.emissive.getHex() || (!cur.status && !m.color.equals(m.userData.base.color))))).map(([id]) => id), fit: cur.fit && [cur.fit.box.min.toArray(), cur.fit.box.max.toArray(), cur.fit.dir].map(a => a.map(v => +v.toFixed(2))) };
}
