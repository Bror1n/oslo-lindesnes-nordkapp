// The bike as a 3D model. Sizes come from XACD's sheets (frame 16 Nov 2026, rack 18 Nov 2026) and Speeder's fork drawing;
// see gear/README.md for what is exact and what is only a likeness.
// Millimetres, bottom bracket at the origin, x forward, y up, z to the right (the drive side).
import * as THREE from 'three';
import { V, rad, mesh, tube, ball, sweep, turned, plate, extrude, rounded, gear, pitchR, place } from './geom.js';

const HTA = 70.5, STA = 74, STACK = 604.1, REACH = 390, HT = 178, BBD = 72, CS = 440, ST = 495;   // XACD sheet
const CUP = 4, AC = 395, OFF = 52;                                                                // lower cup, Speeder fork
const SPACERS = 22, STEM = 90, TYRE = 356, RIM = 311, CRANK = 170;

// ---------- the skeleton ----------
const dir = (a, s = 1) => V(Math.cos(rad(a)) * s, Math.sin(rad(a)) * s);
const at = (p, d, s) => p.clone().addScaledVector(d, s);
const down = V(Math.cos(rad(HTA)), -Math.sin(rad(HTA))), fwd = V(Math.sin(rad(HTA)), Math.cos(rad(HTA)));
const htTop = V(REACH, STACK), htBot = at(htTop, down, HT), crown = at(htBot, down, CUP);
const fAx = at(at(crown, down, AC), fwd, OFF), rAx = V(-Math.sqrt(CS * CS - BBD * BBD), BBD);
const st = V(-Math.cos(rad(STA)), Math.sin(rad(STA))), stF = V(st.y, -st.x);                      // up the seat tube, and forward from it
const stTop = st.clone().multiplyScalar(ST), stTT = st.clone().multiplyScalar(454.4);
const ttHT = at(htTop, down, 30), dtHT = at(htBot, down, -55.6);
const dt = dtHT.clone().normalize(), dtN = V(-dt.y, dt.x);                                        // along the down tube, and up from it
const tt = ttHT.clone().sub(stTT).normalize(), ttD = V(tt.y, -tt.x), ttLen = ttHT.distanceTo(stTT);   // along the top tube, and down from it
const stay = dir(49.8), stayN = V(-stay.y, stay.x);
const cs = V(0, 0).sub(rAx).normalize(), csN = V(-cs.y, cs.x);
const stem0 = at(htTop, down, -(8 + SPACERS + 20.5)), stemDir = dir(90 - HTA - 6), bar = at(stem0, stemDir, STEM);
const RAIL = 644, post = st.clone().multiplyScalar(RAIL / st.y), clamp = V(post.x - 20, RAIL);
const pitch = -Math.atan2(fAx.y - rAx.y, fAx.x - rAx.x);          // the shorter fork tips the bike forward a little
export const POINTS = { rAx, fAx, bar, stTop, clamp, pitch, ground: BBD - TYRE, htTop };

const Z = (p, z) => V(p.x, p.y, z);
const both = fn => [fn(1), fn(-1)];

// ---------- materials ----------
function canvasTex(w, h, draw, rx, ry) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t;
}
function materials() {
  const M = (color, metalness, roughness, more) => new THREE.MeshStandardMaterial({ color, metalness, roughness, ...more });
  const tread = canvasTex(64, 64, (g, w, h) => {
    g.fillStyle = '#666'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff';
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if (j >= 1 && j <= 6 && (i + j) % 2) g.fillRect(i * 8 + 1, j * 8 + 1, 6, 6);
  }, 60, 2);
  const brushed = canvasTex(256, 64, (g, w, h) => {
    for (let i = 0; i < h; i++) { const v = 205 + Math.floor(40 * Math.abs(Math.sin(i * 12.9898) * 43758.5453 % 1)); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, i, w, 1); }
  }, 1, 3);
  return {
    ti: M('#b4b0a8', 0.85, 0.42, { roughnessMap: brushed }), tiDark: M('#8f8c86', 0.85, 0.45), steel: M('#c3c6c9', 0.9, 0.28), alloy: M('#8d9094', 0.85, 0.35),
    black: M('#26282a', 0.55, 0.42), carbon: M('#1d1f21', 0.25, 0.38), plastic: M('#1f2022', 0.05, 0.6), rubber: M('#232323', 0, 0.92),
    tyre: M('#262524', 0, 0.95, { bumpMap: tread, bumpScale: 6 }), wall: M('#a9825a', 0, 0.9), tape: M('#1c1d1f', 0, 0.85), rotor: M('#a9adb0', 0.9, 0.3),
    leather: M('#6b3a1a', 0.02, 0.46, { side: THREE.DoubleSide }), copper: M('#b8703c', 0.9, 0.3), pad: M('#3a3b3d', 0, 0.8),
    orange: M('#e0862b', 0, 0.62), orange2: M('#cf7420', 0, 0.62), navy: M('#34506b', 0, 0.8), navy2: M('#26394d', 0, 0.8), green: M('#6f8f4e', 0, 0.75),
    strap: M('#222326', 0, 0.7), bottle: M('#cfe3ea', 0, 0.25, { transparent: true, opacity: 0.82 }), cap: M('#0f5e6b', 0, 0.5),
    lens: M('#eef4f5', 0.1, 0.1, { emissive: '#fff3d6', emissiveIntensity: 0.35 }), red: M('#c5221c', 0, 0.35, { emissive: '#7d0f0b', emissiveIntensity: 0.6 }), screen: M('#0e2a2f', 0.2, 0.2),
  };
}

// ---------- parts ----------
export function buildBike() {
  const m = materials(), parts = new Map(), bags = new Map(), inner = new THREE.Group();
  const into = (map, kind) => (id, ...objs) => {
    if (!map.has(id)) { const g = new THREE.Group(); g.userData = { id, kind }; map.set(id, g); inner.add(g); }
    objs.flat(3).forEach(o => map.get(id).add(o)); return map.get(id);
  };
  const part = into(parts, 'part'), bag = into(bags, 'bag');

  // ----- frame -----
  part('frame',
    tube(V(0, 0), at(dtHT, dt, 12), 22.25, m.ti, { seg: 32 }), tube(V(0, 0), stTop, 15.9, m.ti, { seg: 32 }), tube(stTT, ttHT, 15.9, m.ti, { seg: 32 }),
    turned([[0, 21], [0, 25], [12, 25], [16, 25], [95, 28], [150, 33], [166, 33.4], [178, 31], [178, 27]], htTop, down, m.ti, 48),
    turned([[-34, 17], [-34, 20], [34, 20], [34, 17]], V(0, 0, 0), V(0, 0, 1), m.tiDark),
    both(s => sweep([[25, 79], [105, 74], [180, 64], [260, 46], [330, 39], [390, 36], [436, 27]].map(([d, z]) => Z(at(rAx, cs, d), s * z)),
      [[11, 11], [11, 11], [11, 11], [11.5, 10], [13, 8], [12.5, 8.5], [11, 11]], m.ti, { ref: V(0, 0, 1), div: 60 })),
    both(s => sweep([[58, 80], [150, 66], [260, 46], [356, 32], [420, 23.5], [478, 15]].map(([d, z]) => Z(at(rAx, stay, d), s * z)), [9.5], m.ti, { div: 50 })),
    tube(Z(at(rAx, stay, 356), -30), Z(at(rAx, stay, 356), 30), 7, m.ti), tube(Z(at(rAx, cs, 381), -30), Z(at(rAx, cs, 381), 30), 6, m.ti),
    // dropouts, with the brake mount on the left and the hanger on the right
    both(s => plate([[-17, -10], [-8, -18], [10, -18], [34, -13], [34, 4], [30, 12], [52, 40], [44, 58], [32, 56], [14, 28], [-6, 18], [-17, 8]].map(([x, y]) => [rAx.x + x, rAx.y + y]), 12, s * 79, m.tiDark, { bevel: 2, holes: [[rAx.x, rAx.y, 7]] })),
    plate([[-11, 6], [9, 8], [12, -8], [16, -26], [6, -36], [-6, -30], [-12, -8]].map(([x, y]) => [rAx.x + x, rAx.y + y]), 7, 88, m.black, { bevel: 1.5 }),
    // rack eyelets and seatstay bosses
    both(s => [40, 60].map(d => tube(Z(at(rAx, stay, d), s * 84), Z(at(rAx, stay, d), s * 92), 5.5, m.tiDark))),
    both(s => tube(Z(at(rAx, stay, 410), s * 24), Z(at(rAx, stay, 410), s * 34), 5, m.tiDark)),
    // bosses: seat tube, down tube, top tube bag
    [170, 234].map(d => tube(at(st.clone().multiplyScalar(d), stF, 14), at(st.clone().multiplyScalar(d), stF, 18.5), 4.5, m.tiDark)),
    [130, 194, 258].map(d => tube(at(dt.clone().multiplyScalar(d), dtN, 20), at(dt.clone().multiplyScalar(d), dtN, 25), 4.5, m.tiDark)),
    fdTab(m));

  // ----- fork -----
  const shoulder = at(crown, down, 30);
  part('fork',
    turned([[0, 20], [0, 28], [10, 28.5], [30, 27], [34, 18]], crown, down, m.carbon),
    tube(at(htTop, down, HT), at(stem0, down, -24), 14.3, m.carbon),
    both(s => sweep([Z(at(crown, down, 14), s * 14), Z(at(shoulder, down, 2), s * 38), Z(at(at(shoulder, down, 40), fwd, 2), s * 52), Z(at(at(crown, down, 210), fwd, 12), s * 58), Z(at(at(crown, down, 330), fwd, 34), s * 61), Z(at(fAx, down, -8), s * 61)],
      [[20, 14], [21, 15], [20, 11.5], [17, 10], [14, 9], [12, 8]], m.carbon, { ref: V(0, 0, 1), div: 60, seg: 24 })),
    both(s => tube(Z(fAx, s * 51), Z(fAx, s * 69), 13, m.carbon)),
    both(s => [143, 207, 271].map(d => { const p = at(at(fAx, down, -d), fwd, -Math.min(OFF, 6 + d * 0.13)); return tube(Z(p, s * 64), Z(p, s * 71), 4.5, m.alloy); })),
    tube(Z(fAx, -70), Z(fAx, 73), 6, m.alloy));

  // ----- headset, stem, seat collar -----
  part('headset', turned([[0, 27], [0, 30.5], [CUP, 30.5], [CUP, 27]], htBot, down, m.black), turned([[0, 18], [0, 25], [5, 23], [8, 18]], htTop, down.clone().negate(), m.black));
  const spacer = at(htTop, down, -8);
  part('collar', turned([[0, 15], [0, 18.5], [12, 18.5], [12, 15]], at(stTop, st, -9), st, m.black), place(rounded(14, 9, 12, 3, m.black), at(stTop, stF, -21).x, at(stTop, stF, -21).y - 3, 0, rad(-16)),
    [0, 1, 2].map(i => turned([[0.4, 14], [0.4, 17.5], [6.9, 17.5], [6.9, 14]], at(spacer, down, -i * 7.33), down.clone().negate(), m.black)));
  part('stem', tube(at(stem0, down, 20.5), at(stem0, down, -20.5), 18.5, m.ti), tube(stem0, at(bar, stemDir, -14), 15.5, m.ti), tube(Z(bar, -21), Z(bar, 21), 20.5, m.ti),
    turned([[0, 0], [0, 17], [3, 16], [4.5, 0]], at(stem0, down, -20.5), down.clone().negate(), m.black),
    both(s => [9, -9].map(z => tube(Z(at(bar, stemDir, 10), z * s).add(V(0, 12 * s)), Z(at(bar, stemDir, 21), z * s).add(V(0, 11 * s)), 2.6, m.steel, { seg: 10 }))));

  // ----- handlebar, tape, levers -----
  const drop = s => [[0, 0, 60], [0, 0, 150], [0, 0, 183], [14, -1, 204], [42, -4, 210], [63, -16, 210.5], [70, -38, 211], [63, -68, 213], [41, -98, 216], [10, -116, 218], [-34, -124, 220]].map(([x, y, z]) => V(bar.x + x, bar.y + y, s * z));
  part('bar', tube(Z(bar, -48), Z(bar, 48), 15.9, m.black), both(s => tube(Z(bar, s * 48), Z(bar, s * 62), 15.9, m.black, { r2: 12 })), both(s => sweep(drop(s), [12], m.black, { div: 70 })));
  part('tape', both(s => sweep(drop(s).slice(1), [14.6], m.tape, { div: 70 })), both(s => { const e = drop(s)[10]; return tube(e, at(e, V(-1, -0.12), 5), 13, m.black); }));
  const P = (x, y, z, s) => V(bar.x + x, bar.y + y, s * z);
  part('levers', both(s => [
    sweep([P(40, -6, 210, s), P(62, 4, 211, s), P(92, 11, 212, s), P(118, 21, 212, s), P(134, 38, 211, s)], [[19, 14], [19, 15], [16, 14], [17, 13.5], [9, 9]], m.plastic, { ref: V(0, 0, 1), div: 40, seg: 22 }),
    ball(P(134, 38, 211, s), 9, m.plastic),
    sweep([P(116, 6, 214, s), P(128, -22, 217, s), P(125, -62, 220, s), P(110, -104, 225, s)], [[4, 8], [4, 9], [3.5, 8.5], [3, 6]], m.black, { ref: V(0, 0, 1), div: 36 }),
    sweep([P(110, 0, 210, s), P(116, -26, 212, s), P(112, -58, 214, s)], [[3, 6], [3, 8], [2.5, 5]], m.alloy, { ref: V(0, 0, 1), div: 20 }),
  ]));

  // ----- seatpost and saddle -----
  part('seatpost', tube(at(stTop, st, -150), at(post, st, -14), 13.6, m.ti), sweep([at(post, st, -18), at(post, st, -4).add(V(-4, 0)), clamp.clone().add(V(4, -4))], [13, 13, 14], m.ti),
    tube(Z(clamp, -26), Z(clamp, 26), 13, m.ti), both(s => tube(V(clamp.x - 4, clamp.y, s * 16), V(clamp.x - 4, clamp.y, s * 28), 9.5, m.black)));
  part('saddle', saddle(m));

  // ----- drivetrain -----
  const cogs = [11, 12, 13, 14, 15, 17, 19, 21, 24, 28, 32, 36], cogZ = i => 64 - 3.55 * i, useCog = 5;
  part('cassette', cogs.map((t, i) => { const g = gear(t, 1.8, Math.max(17, pitchR(t) - (t > 20 ? 16 : 9)), cogZ(i), i % 2 ? m.alloy : m.steel, t > 24 ? { arms: 6, armIn: 18 } : {}); g.position.set(rAx.x, rAx.y, 0); g.rotation.z = i * 0.13; return g; }),
    tube(Z(rAx, 24), Z(rAx, 66), 18, m.alloy));
  const ca = rad(-24), arm = V(Math.cos(ca), Math.sin(ca));
  part('crank', gear(46, 2.4, 78, 50.5, m.black, { arms: 4, armIn: 20 }), gear(30, 2.2, 50, 43.5, m.alloy), tube(V(0, 0, 40), V(0, 0, 62), 22, m.black),
    tube(V(0, 0, -72), V(0, 0, 72), 12, m.alloy),
    both(s => { const e = arm.clone().multiplyScalar(s * CRANK), a = arm.clone().multiplyScalar(s); return sweep([V(0, 0, s * 62), at(V(0, 0, s * 65), a, 45), at(V(0, 0, s * 69), a, 120), Z(e, s * 70)], [[17, 8], [13, 7], [12, 6.5], [13.5, 7]], m.black, { ref: V(0, 0, 1), div: 40, seg: 20 }); }),
    both(s => turned([[0, 13], [0, 14], [4, 14], [6, 9], [6, 0]], V(0, 0, s * 68), V(0, 0, s), m.alloy)));
  part('bb', both(s => turned([[0, 14], [0, 21.5], [2, 22.5], [9, 22.5], [11, 20], [11, 14]], V(0, 0, s * 34), V(0, 0, s), m.black)));
  part('pedals', both(s => {
    const e = arm.clone().multiplyScalar(s * CRANK), g = new THREE.Group();
    g.add(tube(V(0, 0, s * 4), V(0, 0, s * 78), 5, m.steel), rounded(30, 17, 52, 5, m.black), rounded(62, 6, 34, 3, m.steel));
    [1, 2].forEach(i => { g.children[i].position.z = s * 47; }); g.position.set(e.x, e.y, s * 77); return g;
  }));
  const guide = V(rAx.x + 10, rAx.y - 88), tens = V(rAx.x + 40, rAx.y - 156), pr = pitchR(13);
  const wheels = [{ c: V(0, 0), r: pitchR(46), s: 1, z: 50.5 }, { c: tens, r: pr, s: 1, z: 46.5 }, { c: guide, r: pr, s: -1, z: 46.3 }, { c: rAx, r: pitchR(cogs[useCog]), s: 1, z: cogZ(useCog) }];
  part('chain', chain(wheels, m.steel, m.tiDark));
  const cage = tens.clone().sub(guide);
  part('rd', [guide, tens].map(p => { const g = gear(13, 2.4, 7, 46.4, m.black); g.position.set(p.x, p.y, 0); g.add(tube(V(0, 0, 41), V(0, 0, 53), 7, m.steel)); return g; }),
    [[54, m.black], [38.5, m.black]].map(([z, mt]) => sweep([Z(at(guide, cage, -0.12), z), Z(at(guide, cage, 0.5).add(V(-9, 0)), z), Z(at(guide, cage, 1.1), z)], [[13, 1.6], [9, 1.6], [12, 1.6]], mt, { ref: V(0, 0, 1), div: 20 })),
    sweep([V(rAx.x + 6, rAx.y - 28, 90), V(rAx.x - 4, rAx.y - 50, 90), V(rAx.x - 12, rAx.y - 74, 78), V(rAx.x + 6, rAx.y - 90, 62)], [[14, 9], [15, 9], [15, 9], [16, 10]], m.black, { ref: V(0, 0, 1), div: 30, seg: 22 }),
    tube(V(rAx.x + 6, rAx.y - 28, 82), V(rAx.x + 6, rAx.y - 28, 98), 9, m.alloy));
  const arc = (r, a0, a1) => { const s = new THREE.Shape(); s.absarc(0, 0, r + 12, a0, a1, false); s.absarc(0, 0, r - 9, a1, a0, true); return s; };
  const R46 = pitchR(46) + 6, tab = at(st.clone().multiplyScalar(135), stF, 6);
  part('fd', extrude(arc(R46, rad(88), rad(124)), 1.6, 56, m.steel), extrude(arc(R46 - 4, rad(90), rad(126)), 1.6, 40, m.steel),
    sweep([Z(tab, 28), V(tab.x + 6, tab.y - 6, 40), V(tab.x + 12, tab.y - 18, 50)], [[13, 10], [13, 9], [10, 6]], m.black, { div: 16 }), tube(V(tab.x - 4, tab.y + 6, 34), V(tab.x - 14, tab.y + 26, 36), 4, m.black));

  // ----- wheels, tyres, rotors, calipers -----
  part('wheels', wheel(m, false, fAx), wheel(m, true, rAx));
  part('tyres', [fAx, rAx].map(c => { const o = mesh(new THREE.TorusGeometry(TYRE - 22.5, 22.5, 22, 120), m.tyre); o.position.copy(c); return o; }),
    [fAx, rAx].map(c => both(s => { const o = mesh(new THREE.TorusGeometry(TYRE - 32, 1.2, 6, 120), m.pad); o.position.set(c.x, c.y, s * 21); return o; })));
  part('rotors', [[fAx, -39.5], [rAx, -56]].map(([c, z]) => rotor(m, c, z)));
  const cal = (p, z, a) => { const g = new THREE.Group(); g.add(rounded(66, 24, 30, 7, m.black)); const h = rounded(34, 18, 38, 6, m.black); h.position.set(4, 9, 0); g.add(h, tube(V(-26, 2, -16), V(-26, 2, 16), 4, m.steel, { seg: 12 })); return place(g, p.x, p.y, z, a); };
  part('caliper-front', cal(at(at(fAx, down, -62), fwd, -30), -42, rad(HTA + 180 - 8)));
  part('caliper-rear', cal(at(at(rAx, cs, 64), csN, 24), -58, Math.atan2(cs.y, cs.x)));
  part('hoses', hoses(m));

  // ----- rack -----
  part('rack', rack(m));

  // ----- cages -----
  part('bottle-cages', bottleCage(m, 'st'), bottleCage(m, 'dt'));
  part('fork-cages', both(s => cargoCage(m, forkBag(s))));
  part('rack-cages', both(s => cargoCage(m, rackBag(s))));

  // ----- extras -----
  const fl = new THREE.Group();
  fl.add(rounded(52, 24, 26, 6, m.black), tube(V(24, 0, 0), V(30, 0, 0), 11, m.lens), turned([[-8, 15], [-8, 17.5], [8, 17.5], [8, 15]], V(-6, -27, 0), V(0, 0, 1), m.black));
  part('front-light', place(fl, bar.x + 6, bar.y + 27, 52));
  const rl = new THREE.Group(); rl.add(rounded(16, 34, 28, 5, m.black)); const lens = rounded(8, 30, 24, 4, m.red); lens.position.x = -7; rl.add(lens);
  part('rear-light', place(rl, rAx.x - 257, rAx.y + 378, 0));
  const g = new THREE.Group(); g.add(rounded(80, 14, 50, 6, m.black)); const scr = rounded(66, 3, 40, 1.5, m.screen); scr.position.set(2, 7, 0); g.add(scr, tube(V(-30, -5, 0), V(-62, -14, 0), 5, m.black));
  part('gps', place(g, bar.x + 66, bar.y + 20, 0, rad(6)));
  part('bell', turned([[0, 11], [0, 14], [4, 14], [9, 11], [12, 6], [13, 0]], V(bar.x, bar.y + 14, -58), V(0, 1), m.copper), turned([[-4, 15], [-4, 17], [4, 17], [4, 15]], Z(bar, -58), V(0, 0, 1), m.black));
  part('mudguards', guard(m, rAx, rad(62), rad(118)), guard(m, fAx, rad(98), rad(150)));

  // ---------- bags ----------
  const roll = (len, w, h) => {              // a dry bag: an oval roll with rounded ends, drawn around its own middle
    const r = Math.min(w, h) * 0.2, q = r / (h / 2), start = [[0, 0]], end = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; start.push([r - r * Math.cos(a), 1 - q + q * Math.sin(a)]); end.push([len - r + r * Math.sin(a), 1 - q + q * Math.cos(a)]); }
    const o = new THREE.LatheGeometry([...start, ...end, [len, 0]].map(([y, x]) => new THREE.Vector2(Math.max(0.001, x), y - len / 2)), 48); o.scale(h / 2, 1, w / 2); o.computeVertexNormals(); return o;
  };
  const strap = (w, h) => { const o = new THREE.LatheGeometry([[-9, 1], [-9, 1.02], [9, 1.02], [9, 1]].map(([y, q]) => new THREE.Vector2(q, y)), 44); o.scale(h / 2 + 0.8, 1, w / 2 + 0.8); return o; };
  const bagAt = (id, len, w, h, mat, pos, axis, straps) => {
    const g = new THREE.Group(), body = mesh(roll(len, w, h), mat); body.userData.body = true; g.add(body);
    straps.forEach(y => { const s = mesh(strap(w, h), m.strap); s.position.y = y; g.add(s); });
    g.position.copy(pos); g.quaternion.setFromUnitVectors(V(0, 1, 0), axis); return bag(id, g);
  };
  const tent = new THREE.Group(), tb = mesh(roll(340, 150, 150), m.green); tb.userData.body = true; tent.add(tb, ...[-70, 70].map(y => { const s = mesh(strap(150, 150), m.strap); s.position.y = y; return s; }));
  tent.rotation.x = Math.PI / 2; tent.position.set(bar.x + 68, bar.y - 92, 0); bag('bar', tent);
  bag('bar', both(s => tube(V(bar.x, bar.y + 12, s * 70), V(bar.x + 40, bar.y - 26, s * 70), 5, m.strap, { seg: 8 })));
  both(s => { const b = forkBag(s); return bagAt(s < 0 ? 'fork_l' : 'fork_r', b.len, b.w, b.h, m.orange2, b.c, b.axis, [-62, 62]); });
  both(s => { const b = rackBag(s); return bagAt(s < 0 ? 'rack_l' : 'rack_r', b.len, b.w, b.h, m.orange2, b.c, b.axis, [-78, 78]); });
  bagAt('top', 448, 220, 190, m.orange, V(rAx.x - 58, rAx.y + 396 + 95), V(1, 0), [-110, 90]);
  bag('frame', frameBag(m)); bag('toptube', topTubeBag(m));
  bag('bottles', bottle(m, 'st'), bottle(m, 'dt'));

  // the bike stands level: turn it about the rear axle by the fork's few tenths of a degree
  const root = new THREE.Group(); root.position.copy(rAx); inner.position.copy(rAx).negate(); root.rotation.z = pitch; root.add(inner);
  return { root, parts, bags };
}

// ---------- shapes that need more room ----------
function fdTab(m) {          // the braze-on tab for the front derailleur, 135 mm up the seat tube, to the right
  const p = at(st.clone().multiplyScalar(135), stF, 3); return place(plate([[-9, -15], [9, -15], [9, 15], [-9, 15]], 4, 0, m.tiDark, { bevel: 1 }), p.x, p.y, 22, rad(-16));
}
const forkBag = s => { const ax = down.clone().negate(), c = at(at(fAx, down, -207), fwd, -30); return { c: Z(c, s * 142), axis: ax, len: 278, w: 122, h: 122, leg: Z(c, s * 71), s }; };
const rackBag = s => { const a = V(38.7, 75.8), b = V(-25, 390), d = b.clone().sub(a).normalize(), p = at(b, d, -125), z = 65 + (93.7 - 65) * (125 / 320.6); return { c: V(rAx.x + p.x, rAx.y + p.y, s * (z + 88)), axis: d, len: 316, w: 146, h: 146, leg: V(rAx.x + p.x, rAx.y + p.y, s * (z + 6)), s }; };

function cargoCage(m, b) {
  const g = new THREE.Group(), side = V(0, 0, b.s), across = b.axis.clone().cross(side).normalize(), P = (u, v, w) => b.leg.clone().addScaledVector(b.axis, u).addScaledVector(across, v).addScaledVector(side, w);
  g.add(sweep([P(-78, 0, 4), P(78, 0, 4)], [[13, 2.2]], m.black, { ref: side, straight: true }));
  for (const u of [-62, 0, 62]) g.add(sweep([P(u, -40, 26), P(u, -26, 8), P(u, 0, 4), P(u, 26, 8), P(u, 40, 26)], [3], m.black, { div: 20, seg: 8 }));
  g.add(sweep([P(-80, 0, 4), P(-96, 0, 14), P(-b.len / 2 - 4, 0, 40), P(-b.len / 2 - 4, 0, 78)], [[9, 2.6]], m.black, { ref: across, div: 24, seg: 10 }));
  return g;
}

function rack(m) {
  const o = [], R = (x, y, z) => V(rAx.x + x, rAx.y + y, z), Y = 390, r = 5, P = [38.7, 75.8];
  const c = []; const q = (cx, cz, a0) => { for (let i = 0; i <= 6; i++) { const a = rad(a0 + i * 15); c.push(R(cx + Math.cos(a) * 20, Y, cz + Math.sin(a) * 20)); } };
  q(105, 45, 0); q(-225, 45, 90); q(-225, -45, 180); q(105, -45, 270); c.push(c[0].clone());
  o.push(sweep(c, [r], m.ti, { straight: true, seg: 16 }));
  for (const x of [-195, -25]) o.push(tube(R(x, Y, -65), R(x, Y, 65), r, m.ti));
  for (const s of [1, -1]) {
    for (const x of [-195, -25, 105]) o.push(tube(R(P[0], P[1], s * 92), R(x, Y, s * 65), r, m.ti));
    o.push(sweep([R(25.8, 30.6, s * 94), R(38.7, 46, s * 94), R(P[0], P[1], s * 93)], [[9, 1.5]], m.ti, { ref: V(0, 0, 1), div: 14 }));
    o.push(tube(R(125, Y, s * 36.9), R(258, 316.5, s * 36.9), 4, m.ti), sweep([R(250, 321, s * 36.5), R(269, 310.5, s * 36.5)], [[6, 1.5]], m.ti, { ref: V(0, 0, 1), straight: true }));
    for (const [x, y, z] of [[25.8, 30.6, 95.5], [38.7, 46, 95.5], [264.6, 313.2, 38]]) o.push(tube(R(x, y, s * z), R(x, y, s * (z + 4)), 4.5, m.steel, { seg: 12 }));
    for (const d of [61, 125, 189]) { const f = d / 320.6; o.push(tube(R(-25 + 63.7 * f, Y - 314.2 * f, s * (65 + 27 * f)), R(-25 + 63.7 * f, Y - 314.2 * f, s * (72 + 27 * f)), 4.2, m.tiDark, { seg: 12 })); }
  }
  return o;
}

function saddle(m) {
  const nose = clamp.x + 145.5, L = 275, topY = 702, nu = 60, nv = 28;
  const lerp = (tab, s) => {               // a smooth curve through the measuring points, without flat spots or overshoot
    let i = 1; while (i < tab.length - 1 && s > tab[i][0]) i++;
    const sl = k => (tab[k][1] - tab[k - 1][1]) / (tab[k][0] - tab[k - 1][0]), m = k => (k === 0 ? sl(1) : k === tab.length - 1 ? sl(k) : sl(k) * sl(k + 1) <= 0 ? 0 : 2 * sl(k) * sl(k + 1) / (sl(k) + sl(k + 1)));
    const [x0, y0] = tab[i - 1], [x1, y1] = tab[i], h = x1 - x0, t = (s - x0) / h, u = 1 - t;
    return y0 * (1 + 2 * t) * u * u + m(i - 1) * h * t * u * u + y1 * t * t * (3 - 2 * t) - m(i) * h * t * t * u;
  };
  const W = [[0, 3], [0.015, 11], [0.045, 17], [0.12, 20], [0.3, 23], [0.45, 33], [0.6, 57], [0.75, 80], [0.87, 87.5], [0.95, 83], [1, 62]];
  const H = [[0, -10], [0.02, -5], [0.06, -2], [0.2, -2], [0.45, -7], [0.7, 0], [0.88, 6], [1, 1]], D = [[0, 14], [0.02, 24], [0.1, 37], [0.35, 48], [0.55, 44], [0.8, 34], [1, 24]], E = [[0, 2.2], [0.4, 2.6], [0.7, 4], [1, 4]];
  const pos = [], idx = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const s = i / nu, v = j / nv * 2 - 1, w = lerp(W, s);
    pos.push(nose - s * L, topY + lerp(H, s) - lerp(D, s) * Math.pow(Math.abs(v), lerp(E, s)), w * Math.sin(v * Math.PI / 2 * 0.98));
    if (i < nu && j < nv) { const a = i * (nv + 1) + j; idx.push(a, a + 1, a + nv + 1, a + 1, a + nv + 2, a + nv + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const o = [mesh(g, m.leather)];
  for (const [s, v] of [[0.965, 0], [0.96, 0.34], [0.96, -0.34], [0.935, 0.62], [0.935, -0.62], [0.05, 0.3], [0.05, -0.3]]) {
    const y = topY + lerp(H, s) - lerp(D, s) * Math.pow(Math.abs(v), lerp(E, s));
    o.push(turned([[-1, 6], [0.4, 6], [1.8, 4], [2.4, 0]], V(nose - s * L, y, lerp(W, s) * Math.sin(v * Math.PI / 2)), V(0, 1), m.copper, 16));
  }
  for (const s of [1, -1]) o.push(sweep([V(nose - 14, topY - 24, s * 6), V(nose - 60, RAIL + 12, s * 14), V(nose - 120, RAIL, s * 22), V(nose - 195, RAIL, s * 22), V(nose - 235, RAIL + 14, s * 30), V(nose - 258, topY - 22, s * 44)], [3.5], m.steel, { div: 50, seg: 10 }));
  o.push(sweep([V(nose - 262, topY - 18, -70), V(nose - 268, topY - 14, 0), V(nose - 262, topY - 18, 70)], [[9, 1.6]], m.steel, { ref: V(1, 0), div: 20 }));
  return o;
}

function wheel(m, rear, c) {
  const g = new THREE.Group(), n = 28, half = rear ? 71 : 50, fl = rear ? [-33, 18] : [-20, 33], rf = 24, rr = 299;
  g.add(mesh(new THREE.LatheGeometry([[-12.5, 313], [-15, 317], [-15, 309], [-11, 298], [-3, 292], [3, 292], [11, 298], [15, 309], [15, 317], [12.5, 313], [8, 306], [-8, 306], [-12.5, 313]].map(([z, r]) => new THREE.Vector2(r, z)), 120), m.black));
  g.children[0].rotation.x = Math.PI / 2;
  const hub = turned([[-half + 6, 8], [-half + 6, 13], [fl[0] - 14, 14], [fl[0] - 10, 17], [fl[0] - 3, 18], [fl[0] - 2, 29], [fl[0] + 2, 29], [fl[0] + 5, 15], [fl[1] - 5, 15], [fl[1] - 2, 29], [fl[1] + 2, 29], [fl[1] + 4, 17], [half - 8, 13], [half - 1, 11], [half - 1, 6]], V(0, 0), V(0, 0, 1), m.black, 36);
  g.add(hub);
  const inst = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 6), m.steel, n), nip = new THREE.InstancedMesh(new THREE.CylinderGeometry(2, 2, 14, 8), m.alloy, n), up = V(0, 1), mt = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < n; i++) {
    const k = i >> 1, side = i % 2, step = 2 * Math.PI / (n / 2), a = k * step + side * step / 2, h = a + (k % 2 ? 3 : -3) * step, z = fl[side] + (k % 2 ? 2 : -2);
    const A = V(Math.cos(h) * rf, Math.sin(h) * rf, z), B = V(Math.cos(a) * rr, Math.sin(a) * rr, side ? 3 : -3), d = B.clone().sub(A), len = d.length(); d.normalize();
    q.setFromUnitVectors(up, d); mt.compose(A.clone().add(B).multiplyScalar(0.5), q, V(1, len, 1)); inst.setMatrixAt(i, mt);
    mt.compose(B.clone().addScaledVector(d, -9), q, V(1, 1, 1)); nip.setMatrixAt(i, mt);
  }
  inst.castShadow = true; g.add(inst, nip, tube(V(306 * Math.cos(-1.5), 306 * Math.sin(-1.5)), V(254 * Math.cos(-1.5), 254 * Math.sin(-1.5)), 3, m.black, { seg: 8 }));
  g.position.copy(c); return g;
}

function rotor(m, c, z) {
  const s = new THREE.Shape(); s.absarc(0, 0, 80, 0, Math.PI * 2, false);
  const inner = new THREE.Path(); inner.absarc(0, 0, 64, 0, Math.PI * 2, true); s.holes.push(inner);
  for (let i = 0; i < 24; i++) for (const [r, o] of [[69, 0], [75, 0.5]]) { const a = (i + o) / 24 * 2 * Math.PI, h = new THREE.Path(); h.absarc(Math.cos(a) * r, Math.sin(a) * r, 2.4, 0, Math.PI * 2, true); s.holes.push(h); }
  const g = new THREE.Group(); g.add(extrude(s, 1.8, z, m.rotor, 0, 40));
  for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * Math.PI; g.add(tube(V(Math.cos(a) * 16, Math.sin(a) * 16, z), V(Math.cos(a + 0.45) * 66, Math.sin(a + 0.45) * 66, z), 3.4, m.black, { seg: 8 })); }
  g.add(turned([[-3, 14], [-3, 21], [3, 21], [3, 14]], V(0, 0, z), V(0, 0, 1), m.black)); g.position.set(c.x, c.y, 0); return g;
}

// The chain runs over the sprockets as a belt: straight tangents between them, arcs around them. s = 1 turns clockwise.
function chain(W, a, b) {
  const pts = [], n = W.length, ends = W.map((w, i) => {
    const v = W[(i + 1) % n], d = v.c.clone().sub(w.c), L = d.length(), base = Math.atan2(d.y, d.x), k = w.s * w.r - v.s * v.r, off = Math.acos(Math.max(-1, Math.min(1, k / L)));
    const ang = base + off; return { out: ang + (w.s < 0 ? Math.PI : 0), into: ang + (v.s < 0 ? Math.PI : 0) };
  });
  W.forEach((w, i) => {
    const from = ends[(i + n - 1) % n].into, to = ends[i].out; let sw = (from - to) * w.s; sw = ((sw % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    const steps = Math.max(2, Math.ceil(sw * w.r / 6));
    for (let j = 0; j <= steps; j++) { const t = from - w.s * sw * j / steps; pts.push(V(w.c.x + Math.cos(t) * w.r, w.c.y + Math.sin(t) * w.r, w.z)); }
  });
  pts.push(pts[0].clone());
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const total = cum[cum.length - 1], links = Math.round(total / 25.4) * 2, pitch = total / links, at_ = s => { let i = 1; while (i < cum.length - 1 && cum[i] < s) i++; return pts[i - 1].clone().lerp(pts[i], (s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1)); };
  const shape = new THREE.Shape(); shape.absarc(-6.35, 0, 4.1, Math.PI / 2, Math.PI * 1.5, false); shape.quadraticCurveTo(0, -2.6, 6.35, -4.1); shape.absarc(6.35, 0, 4.1, -Math.PI / 2, Math.PI / 2, false); shape.quadraticCurveTo(0, 2.6, -6.35, 4.1);
  const plateG = new THREE.ExtrudeGeometry(shape, { depth: 0.9, bevelEnabled: false, curveSegments: 6 }), out = [];
  for (const [par, zs, mat] of [[0, [-2.6, 1.7], b], [1, [-1.7, 0.8], a]]) for (const dz of zs) {
    const im = new THREE.InstancedMesh(plateG, mat, links / 2), mt = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (let k = 0; k < links / 2; k++) { const p = at_((k * 2 + par) * pitch), r = at_(((k * 2 + par + 1) * pitch) % total), d = r.clone().sub(p); q.setFromAxisAngle(V(0, 0, 1), Math.atan2(d.y, d.x)); mt.compose(p.add(r).multiplyScalar(0.5).add(V(0, 0, dz)), q, V(1, 1, 1)); im.setMatrixAt(k, mt); }
    out.push(im);
  }
  chain.links = links; return out;
}

function hoses(m) {
  const port = z => Z(at(at(dtHT, dt, -40), dtN, 22), z), exit = (z, d) => Z(at(dt.clone().multiplyScalar(d), dtN, -21), z);
  const run = (s, z0, r, zp) => sweep([V(bar.x + 14, bar.y - 13, s * 120), V(bar.x + 24, bar.y - 16, s * 62), V(bar.x + 22, bar.y - 48, s * 30), Z(at(at(htTop, down, 40), fwd, 38), z0), Z(at(at(htBot, down, -50), fwd, 8), z0 * 1.25 + Math.sign(z0) * 20), Z(at(port(zp), dtN, 9), zp * 1.3), port(zp)], [r], m.pad, { div: 70, seg: 10 });
  const front = sweep([V(bar.x + 14, bar.y - 13, -124), V(bar.x + 26, bar.y - 20, -66), V(bar.x + 24, bar.y - 70, -34), Z(at(at(htBot, down, -30), fwd, 44), -30), Z(at(at(crown, down, 50), fwd, 6), -68), Z(at(at(crown, down, 230), fwd, 2), -72), Z(at(at(fAx, down, -100), fwd, -34), -52)], [2.6], m.pad, { div: 90, seg: 10 });
  const rear = sweep([exit(-8, 50), Z(at(rAx, cs, 415).add(V(0, -14)), -26), Z(at(at(rAx, cs, 330), csN, -9), -44), Z(at(at(rAx, cs, 190), csN, 10), -52), Z(at(at(rAx, cs, 100), csN, 22), -58)], [2.6], m.pad, { div: 50, seg: 10 });
  const fd = sweep([exit(6, 55), V(8, -26, 6), V(-24, -14, 8), at(st.clone().multiplyScalar(70), stF, -19).add(V(0, 0, 10)), at(st.clone().multiplyScalar(150), stF, -20).add(V(0, 0, 26)), at(st.clone().multiplyScalar(163), stF, -8).add(V(0, 0, 34))], [2.2], m.pad, { div: 50, seg: 10 });
  const rd = sweep([Z(at(rAx, cs, 90).add(V(0, -6)), 84), V(rAx.x + 40, rAx.y - 4, 98), V(rAx.x - 14, rAx.y - 14, 104), V(rAx.x - 44, rAx.y - 48, 98), V(rAx.x - 18, rAx.y - 72, 86)], [2.2], m.pad, { div: 40, seg: 10 });
  return [run(1, 24, 2.6, 12), run(1, 32, 2.2, 0), run(-1, -22, 2.2, -12), front, rear, fd, rd];
}

const bottleFrame = where => (where === 'st' ? { c: at(st.clone().multiplyScalar(215), stF, 55), ax: st, n: stF } : { c: at(dt.clone().multiplyScalar(292), dtN, 61), ax: dt, n: dtN });
function bottle(m, where) {
  const { c, ax } = bottleFrame(where), a = at(c, ax, -104), g = [turned([[0, 0], [0, 32], [4, 36.5], [96, 36.5], [104, 33.5], [116, 33.5], [124, 36.5], [162, 36.5], [174, 33], [176, 0]], a, ax, m.bottle), turned([[174, 0], [174, 33.5], [188, 33], [192, 20], [196, 9], [208, 9], [210, 0]], a, ax, m.cap)];
  g[0].userData.body = true; return g;
}
function bottleCage(m, where) {
  const { c, ax, n } = bottleFrame(where), P = (u, v, w) => at(at(c, ax, u), n, v).add(V(0, 0, w)), r = [2.4], o = { div: 40, seg: 8 };
  return [tube(P(-60, -40, 0), P(50, -40, 0), 5, m.black, { seg: 10 }),
    ...both(s => sweep([P(44, -39, s * 4), P(50, -22, s * 32), P(36, 8, s * 38), P(-10, 22, s * 32), P(-70, 12, s * 37), P(-104, -4, s * 26), P(-109, -10, 0)], r, m.black, o)),
    ...both(s => sweep([P(-58, -39, s * 4), P(-66, -24, s * 30), P(-82, -4, s * 38)], r, m.black, { div: 16, seg: 8 }))];
}

function frameBag(m) {
  const top = [], bot = [], surf = dtN.clone().multiplyScalar(22.25);
  const depth = p => { const den = ttD.x * dtN.x + ttD.y * dtN.y; return ((surf.x - p.x) * dtN.x + (surf.y - p.y) * dtN.y) / den; };
  for (let i = 0; i <= 40; i++) { const c = at(at(stTT, tt, (0.07 + 0.86 * i / 40) * ttLen), ttD, 19), d = Math.max(8, Math.min(55 + 75 * i / 40, depth(c) - 8)); top.push([c.x, c.y]); const q = at(c, ttD, d); bot.push([q.x, q.y]); }
  const body = plate(top.concat(bot.reverse()), 61, 0, m.navy, { bevel: 6 }); body.userData.body = true;
  const zip = both(s => sweep([0.12, 0.5, 0.86].map(f => Z(at(at(stTT, tt, f * ttLen), ttD, 34 + 8 * f), s * 30.8)), [[1.6, 0.8]], m.strap, { ref: V(0, 0, 1), div: 20, seg: 8 }));
  const loops = [0.16, 0.42, 0.68, 0.88].map(f => { const c = at(stTT, tt, f * ttLen); return turned([[-9, 16.2], [-9, 17.6], [9, 17.6], [9, 16.2]], c, tt, m.strap); });
  return [body, zip, loops];
}
function topTubeBag(m) {
  const q = (f, h) => { const p = at(at(stTT, tt, f * ttLen), ttD, -h); return [p.x, p.y]; };
  const body = plate([q(0.6, 17), q(0.955, 17), q(0.95, 104), q(0.9, 108), q(0.62, 72)], 73, 0, m.navy2, { bevel: 9 }); body.userData.body = true;
  const c = at(stTT, tt, 0.72 * ttLen);
  return [body, turned([[-8, 16.2], [-8, 18], [8, 18], [8, 16.2]], c, tt, m.strap)];
}
function guard(m, c, a0, a1) {
  const pos = [], idx = [], n = 30, k = 10, R = TYRE + 9;
  for (let i = 0; i <= n; i++) for (let j = 0; j <= k; j++) { const a = a0 + (a1 - a0) * i / n, v = j / k * 2 - 1, r = R - 10 * v * v; pos.push(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r, v * 23); if (i < n && j < k) { const q = i * (k + 1) + j; idx.push(q, q + 1, q + k + 1, q + 1, q + k + 2, q + k + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const mt = m.plastic.clone(); mt.side = THREE.DoubleSide; return mesh(g, mt);
}
