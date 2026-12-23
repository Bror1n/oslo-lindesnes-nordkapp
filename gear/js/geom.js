// Building blocks for the model: tubes, swept shapes, turned shapes, plates. All measures are millimetres.
import * as THREE from 'three';
export const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
export const rad = d => d * Math.PI / 180;
const UP = V(0, 1, 0);

export function mesh(geo, mat) { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; return m; }

// A straight tube from a to b.
export function tube(a, b, r, mat, { r2 = r, seg = 24 } = {}) {
  const d = b.clone().sub(a), len = d.length();
  const g = new THREE.CylinderGeometry(r2, r, len, seg, 1);
  const m = mesh(g, mat);
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(UP, d.normalize());
  return m;
}
export function ball(p, r, mat, seg = 16) { const m = mesh(new THREE.SphereGeometry(r, seg, Math.ceil(seg / 2)), mat); m.position.copy(p); return m; }

// A shape swept along a smooth curve through pts. radii: one entry per point, a number (round) or [across, along ref].
// ref fixes which way "along ref" points; without it the section is carried along the curve without twisting.
export function sweep(pts, radii, mat, { seg = 18, div = 0, ref = null, tension = 0.5, straight = false } = {}) {
  const curve = straight ? null : new THREE.CatmullRomCurve3(pts, false, 'catmullrom', tension);
  const n = div || (straight ? pts.length - 1 : (pts.length - 1) * 10);
  const R = radii.map(r => (Array.isArray(r) ? r : [r, r]));
  const at = t => {
    const s = t * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(s)), f = s - i;
    const a = R[Math.min(i, R.length - 1)], b = R[Math.min(i + 1, R.length - 1)];
    return { p: straight ? pts[i].clone().lerp(pts[i + 1], f) : curve.getPoint(t), r: [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f] };
  };
  const rows = [];
  for (let k = 0; k <= n; k++) rows.push(at(k / n));
  const T = rows.map((_, k) => rows[Math.min(n, k + 1)].p.clone().sub(rows[Math.max(0, k - 1)].p).normalize());
  let N = ref ? null : (Math.abs(T[0].z) < 0.9 ? V(0, 0, 1) : V(0, 1, 0));
  const pos = [], idx = [];
  rows.forEach((row, k) => {
    const base = ref || N;
    const nn = base.clone().addScaledVector(T[k], -base.dot(T[k])).normalize();
    if (!ref) N = nn;
    const b = T[k].clone().cross(nn);
    for (let j = 0; j < seg; j++) {
      const a = j / seg * 2 * Math.PI, q = row.p.clone().addScaledVector(b, Math.cos(a) * row.r[0]).addScaledVector(nn, Math.sin(a) * row.r[1]);
      pos.push(q.x, q.y, q.z);
    }
  });
  for (let k = 0; k < n; k++) for (let j = 0; j < seg; j++) {
    const a = k * seg + j, b = k * seg + (j + 1) % seg, c = a + seg, d = b + seg;
    idx.push(a, c, b, b, c, d);
  }
  for (const [k, flip] of [[0, true], [n, false]]) {          // flat ends
    const c = pos.length / 3; pos.push(rows[k].p.x, rows[k].p.y, rows[k].p.z);
    const first = pos.length / 3;
    for (let j = 0; j < seg; j++) { const s = (k * seg + j) * 3; pos.push(pos[s], pos[s + 1], pos[s + 2]); }
    for (let j = 0; j < seg; j++) { const a = first + j, b = first + (j + 1) % seg; flip ? idx.push(c, a, b) : idx.push(c, b, a); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return mesh(g, mat);
}

// A turned shape: profile is a list of [distance along the axis, radius], from point a in direction dir.
export function turned(profile, a, dir, mat, seg = 40) {
  const m = mesh(new THREE.LatheGeometry(profile.map(([y, r]) => new THREE.Vector2(Math.max(r, 0.01), y)), seg), mat);
  m.position.copy(a); m.quaternion.setFromUnitVectors(UP, dir.clone().normalize());
  return m;
}
// A flat plate in the side plane. pts are [x, y]; holes are [x, y, radius]; z is the middle of the plate.
export function plate(pts, thick, z, mat, { holes = [], bevel = 0 } = {}) {
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
  for (const [x, y, r] of holes) { const h = new THREE.Path(); h.absarc(x, y, r, 0, Math.PI * 2, true); s.holes.push(h); }
  return extrude(s, thick, z, mat, bevel);
}
export function extrude(shape, thick, z, mat, bevel = 0, curveSegments = 24) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: thick - 2 * bevel, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 3, curveSegments });
  g.translate(0, 0, z - thick / 2 + bevel);
  return mesh(g, mat);
}
export function rounded(w, h, d, r, mat) {                    // a box with rounded edges, centred on the origin
  const s = new THREE.Shape(), x = w / 2, y = h / 2, q = Math.min(r, x, y);
  s.moveTo(-x + q, -y); s.lineTo(x - q, -y); s.quadraticCurveTo(x, -y, x, -y + q); s.lineTo(x, y - q); s.quadraticCurveTo(x, y, x - q, y);
  s.lineTo(-x + q, y); s.quadraticCurveTo(-x, y, -x, y - q); s.lineTo(-x, -y + q); s.quadraticCurveTo(-x, -y, -x + q, -y);
  return extrude(s, d, 0, mat, Math.min(q * 0.6, d / 2.2), 6);
}
// A toothed ring: teeth on a 12.7 mm chain pitch.
export const pitchR = teeth => 12.7 / 2 / Math.sin(Math.PI / teeth);
export function gear(teeth, thick, inner, z, mat, { arms = 0, armIn = 0 } = {}) {
  const r = pitchR(teeth), s = new THREE.Shape();
  for (let i = 0; i < teeth; i++) {
    const a = i / teeth * 2 * Math.PI, st = 2 * Math.PI / teeth;
    for (const [f, dr] of [[0, -3.4], [0.28, -2.2], [0.42, 3.2], [0.58, 3.2], [0.72, -2.2]]) {
      const x = Math.cos(a + f * st) * (r + dr), y = Math.sin(a + f * st) * (r + dr);
      i === 0 && f === 0 ? s.moveTo(x, y) : s.lineTo(x, y);
    }
  }
  const h = new THREE.Path(); h.absarc(0, 0, inner, 0, Math.PI * 2, true); s.holes.push(h);
  const g = new THREE.Group(); g.add(extrude(s, thick, z, mat, 0, 48));
  for (let i = 0; i < arms; i++) {
    const a = i / arms * 2 * Math.PI + 0.6;
    g.add(tube(V(Math.cos(a) * armIn, Math.sin(a) * armIn, z), V(Math.cos(a) * (inner + 4), Math.sin(a) * (inner + 4), z), 7, mat, { seg: 10 }));
  }
  return g;
}
export function place(obj, x, y, z, rz = 0) { obj.position.set(x, y, z); obj.rotation.z = rz; return obj; }
// Many pieces of one material as a single mesh, so that a phone has less to draw. For pieces that always move together.
export function merged(mat, ...objs) {
  const pos = [], nor = [], idx = [], v = V(0, 0), turn = new THREE.Matrix3();
  for (const o of objs.flat(5)) {
    o.updateMatrix(); turn.getNormalMatrix(o.matrix); const { position: p, normal: q } = o.geometry.attributes, ix = o.geometry.index, from = pos.length / 3;
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrix); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(q, i).applyMatrix3(turn).normalize(); nor.push(v.x, v.y, v.z); }
    for (let i = 0, n = ix ? ix.count : p.count; i < n; i++) idx.push(from + (ix ? ix.getX(i) : i));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return mesh(g, mat);
}

// Volume of everything under an object, in litres. Used to check that a bag on the model is as big as it says.
export function litres(obj) {
  let v = 0; obj.updateWorldMatrix(true, true);
  obj.traverse(m => {
    if (!m.isMesh || !m.geometry.index && !m.geometry.attributes.position) return;
    const p = m.geometry.attributes.position, ix = m.geometry.index, n = ix ? ix.count : p.count;
    const a = V(0, 0), b = V(0, 0), c = V(0, 0), get = (t, i) => t.fromBufferAttribute(p, ix ? ix.getX(i) : i).multiply(m.scale);
    for (let i = 0; i < n; i += 3) { get(a, i); get(b, i + 1); get(c, i + 2); v += a.dot(b.clone().cross(c)) / 6; }
  });
  return Math.abs(v) / 1e6;
}
