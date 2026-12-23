// The bike as a 3D model. Sizes come from XACD's sheets (frame 16 Nov 2026, rack 18 Nov 2026) and Speeder's fork drawing;
// see gear/README.md for what is exact and what is only a likeness.
// Millimetres, bottom bracket at the origin, x forward, y up, z to the right (the drive side).
import * as THREE from 'three';
import { V, rad, mesh, tube, ball, sweep, turned, plate, extrude, rounded, gear, pitchR, place, merged } from './geom.js';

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
  const tread = canvasTex(64, 128, (g, w, h) => {
    g.fillStyle = '#666'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff';
    for (let i = 0; i < 8; i++) for (let j = 0; j < 16; j++) if ((j < 3 || j > 12) && (i + j) % 2) g.fillRect(i * 8 + 1, j * 8 + 1, 6, 6);
  }, 60, 1);
  const brushed = canvasTex(256, 64, (g, w, h) => {
    for (let i = 0; i < h; i++) { const v = 205 + Math.floor(40 * Math.abs(Math.sin(i * 12.9898) * 43758.5453 % 1)); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, i, w, 1); }
  }, 1, 3);
  return {
    ti: M('#b4b0a8', 0.85, 0.42, { roughnessMap: brushed }), tiDark: M('#8f8c86', 0.85, 0.45), steel: M('#c3c6c9', 0.9, 0.28), alloy: M('#8d9094', 0.85, 0.35),
    black: M('#26282a', 0.55, 0.42), carbon: M('#1d1f21', 0.25, 0.38), plastic: M('#1f2022', 0.05, 0.6), rubber: M('#232323', 0, 0.92),
    tyre: M('#262524', 0, 0.95, { bumpMap: tread, bumpScale: 6 }), wall: M('#a9825a', 0, 0.9), tape: M('#1c1d1f', 0, 0.85), rotor: M('#a9adb0', 0.9, 0.3),
    leather: M('#6b3a1a', 0.02, 0.46, { side: THREE.DoubleSide }), copper: M('#b8703c', 0.9, 0.3), pad: M('#3a3b3d', 0, 0.8),
    orange: M('#e0862b', 0, 0.62), orange2: M('#cf7420', 0, 0.62), navy: M('#34506b', 0, 0.8), navy2: M('#26394d', 0, 0.8), green: M('#6f8f4e', 0, 0.75),
    glow: M('#0f8ea3', 0, 1, { transparent: true, opacity: 0.55, depthWrite: false, name: 'glow' }), glowB: M('#d0352a', 0, 1, { transparent: true, opacity: 0.6, depthWrite: false, name: 'glow' }), strap: M('#222326', 0, 0.7), bottle: M('#cfe3ea', 0, 0.25, { transparent: true, opacity: 0.82 }), cap: M('#0f5e6b', 0, 0.5),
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
    turned([[-15, 0.1], [-13, 14], [-6, 20], [3, 22.25], [dtHT.length() + 12, 22.25], [dtHT.length() + 12, 0.1]], V(0, 0), dt, m.ti, 32), tube(V(0, 0), stTop, 15.9, m.ti, { seg: 32 }), tube(stTT, ttHT, 15.9, m.ti, { seg: 32 }),
    turned([[0, 21], [0, 25], [18, 25.3], [50, 26.25], [82, 27.95], [98, 29.35], [114, 31.05], [130, 32.5], [146, 33.4], [154, 33.4], [162, 32.75], [178, 31.1], [178, 27]], htTop, down, m.ti, 48),
    turned([[-34, 17], [-34, 20], [34, 20], [34, 17]], V(0, 0, 0), V(0, 0, 1), m.tiDark),
    both(s => sweep([[14, 84.5], [60, 80.5], [90, 77], [120, 70], [172, 55.2], [225, 40.3], [255, 37], [315, 37], [345, 35], [375, 29.3], [405, 23], [438, 16]].map(([d, z]) => Z(at(rAx, cs, d), s * z)),
      [[11.1, 11.1], [11.2, 11.1], [11.3, 11], [11.5, 10.5], [11.9, 9.5], [12.3, 8.5], [12.4, 8.5], [12.7, 8.5], [13, 8.5], [13.2, 8.5], [13.3, 8.5], [13.3, 8.5]], m.ti, { ref: V(0, 0, 1), div: 60 })),
    both(s => sweep([[20, 86.7], [123, 71.5], [226, 56.2], [330, 40.9], [420, 19.4], [472, 5.7]].map(([d, z]) => Z(at(rAx, stay, d), s * z)), [9.5], m.ti, { div: 50 })),
    tube(Z(at(rAx, stay, 381), -28), Z(at(rAx, stay, 381), 28), 9.5, m.ti), tube(Z(at(rAx, cs, 381), -28), Z(at(rAx, cs, 381), 28), 9.5, m.ti), tube(at(rAx, stay, 373), at(rAx, stay, 367.5), 5, m.tiDark), tube(at(rAx, cs, 373), at(rAx, cs, 367.5), 5, m.tiDark),
    // dropouts, with the brake mount on the left and the hanger on the right
    both(s => turned([[0, 0.1], [0, 19], [2, 22], [13, 23], [18, 20.5], [21, 14], [22, 0.1]], V(rAx.x + 7, rAx.y + 3, s * 71), V(0, 0, s), m.ti)),
    both(s => turned([[0, 0.1], [0, 9.5], [3, 9.5], [4.5, 8], [4.5, 3.5], [2, 3.3], [2, 0.1]], V(rAx.x, rAx.y, s * 92), V(0, 0, s), m.black)),
    [45, 79].map(d => tube(Z(at(at(rAx, cs, d), csN, 4), -64), Z(at(at(rAx, cs, d), csN, 21), -64), 6.5, m.ti)),
    plate([[-13, 8], [-2, 14], [11, 9], [13, -4], [3, -18], [-4, -30], [-13, -37], [-22, -34], [-25, -26], [-20, -12]].map(([x, y]) => [rAx.x + x, rAx.y + y]), 7, 74.5, m.black, { bevel: 1.5 }),
    // rack eyelets and seatstay bosses
    both(s => [[40, 95.15], [60, 92.2]].map(([d, z]) => tube(Z(at(rAx, stay, d), s * 82), Z(at(rAx, stay, d), s * z), 5.5, m.tiDark))),
    both(s => tube(Z(at(rAx, stay, 410), s * 24), Z(at(rAx, stay, 410), s * 34), 5, m.tiDark)),
    // bosses: seat tube, down tube, top tube bag
    [170, 234].map(d => tube(at(st.clone().multiplyScalar(d), stF, 14), at(st.clone().multiplyScalar(d), stF, 18.5), 4.5, m.tiDark)),
    [130, 194, 258].map(d => tube(at(dt.clone().multiplyScalar(d), dtN, 20), at(dt.clone().multiplyScalar(d), dtN, 25), 4.5, m.tiDark)),
    [90, 154].map(d => tube(at(dt.clone().multiplyScalar(d), dtN, -20), at(dt.clone().multiplyScalar(d), dtN, -25), 4.5, m.tiDark)),
    [40, 104].map(d => tube(at(at(ttHT, tt, -d - 29), ttD, -14), at(at(ttHT, tt, -d - 29), ttD, -18.5), 4.5, m.tiDark)),
    [-125.7, 0, 125.7].map(d => tube(at(at(stTT, tt, ttLen / 2 + d), ttD, 14), at(at(stTT, tt, ttLen / 2 + d), ttD, 18.5), 4.5, m.tiDark)),
    place(rounded(8, 12, 12, 1.5, m.ti), at(st.clone().multiplyScalar(66), stF, -18).x, at(st.clone().multiplyScalar(66), stF, -18).y, 0, rad(16)),
    fdTab(m),
    ports().map(({ p, n }) => [turned([[-3, 4.1], [1.6, 4.1], [1.6, 3.1], [-3, 3.1]], p, n, m.tiDark, 20), turned([[0.2, 3.2], [0.2, 0.01]], p, n, m.rubber, 16)]));

  // ----- fork -----
  const shoulder = at(crown, down, 30);
  part('fork',
    turned([[0, 20], [0, 29], [8, 29], [24, 27], [30.5, 20], [30.5, 0.1]], crown, down, m.carbon),
    tube(at(htTop, down, HT), at(stem0, down, -24), 14.3, m.carbon),
    both(s => sweep([Z(at(crown, down, 14), 0), Z(at(crown, down, 20), s * 27), Z(at(crown, down, 40), s * 45), Z(at(at(crown, down, 78), fwd, 2), s * 53), Z(at(at(crown, down, 210), fwd, 12), s * 58), Z(at(at(crown, down, 330), fwd, 34), s * 61), Z(at(fAx, down, -8), s * 61)],
      [[14, 22], [16, 21], [18, 15], [19, 11.5], [17, 10], [14, 9], [12, 8]], m.carbon, { ref: V(0, 0, 1), div: 60, seg: 24 })),
    both(s => tube(Z(fAx, s * 51), Z(fAx, s * 69), 13, m.carbon)),
    both(s => [143, 207, 271].map(d => { const p = at(at(fAx, down, -d), fwd, -Math.min(OFF, 6 + d * 0.13)); return tube(Z(p, s * 64), Z(p, s * 71), 4.5, m.alloy); })),
    tube(Z(fAx, -70), Z(fAx, 73), 6, m.alloy));

  // ----- headset, stem, seat collar -----
  part('headset', turned([[0, 27], [0, 30.5], [CUP, 30.5], [CUP, 27]], htBot, down, m.black), turned([[0, 18], [0, 25], [5, 23], [8, 18]], htTop, down.clone().negate(), m.black));
  const spacer = at(htTop, down, -8);
  part('collar', turned([[0, 15], [0, 18.5], [12, 18.5], [12, 15]], at(stTop, st, -9), st, m.black), place(rounded(14, 9, 12, 3, m.black), at(stTop, stF, -21).x, at(stTop, stF, -21).y - 3, 0, rad(16)));
  part('spacers', [0, 1, 2].map(i => turned([[0.4, 14], [0.4, 17.5], [6.9, 17.5], [6.9, 14]], at(spacer, down, -i * 7.33), down.clone().negate(), m.black)));
  const stemN = V(-stemDir.y, stemDir.x);
  part('stem', tube(at(stem0, down, 20), at(stem0, down, -20), 15.9, m.ti, { seg: 32 }), tube(stem0, at(bar, stemDir, -14), 15.9, m.ti, { seg: 32 }), tube(Z(bar, -25), Z(bar, 25), 18.4, m.ti, { seg: 40 }),
    [1, -1].map(q => { const f = rounded(1.2, 5, 50.6, 0.4, m.black), c = at(bar, stemN, 17 * q); return place(f, c.x, c.y, 0, Math.atan2(stemDir.y, stemDir.x)); }),
    both(s => [1, -1].map(q => { const c = at(bar, stemN, 19.75 * q); return [tube(Z(at(c, stemDir, -9), 20 * s), Z(at(c, stemDir, 10), 20 * s), 4.6, m.ti, { seg: 16 }), tube(Z(at(c, stemDir, 10), 20 * s), Z(at(c, stemDir, 13), 20 * s), 3.4, m.steel, { seg: 12 })]; })),
    place(rounded(13, 26, 23, 5, m.ti), at(stem0, fwd, -20).x, at(stem0, fwd, -20).y, 0, rad(90 - HTA)), place(rounded(13.4, 26.4, 3, 0.8, m.black), at(stem0, fwd, -20).x, at(stem0, fwd, -20).y, 0, rad(90 - HTA)),
    [6.5, -6.5].map(q => { const c = at(at(stem0, down, q), fwd, -20.75); return tube(Z(c, 10), Z(c, 13), 4, m.steel, { seg: 14 }); }),
    turned([[0, 0], [0, 17], [3, 16], [4.5, 0]], at(stem0, down, -20), down.clone().negate(), m.black));

  // ----- handlebar, tape, levers -----
  const drop = s => [[0, 0, 60], [-1, 0, 80], [-5, 0, 146], [-5, 0, 171], [10, -1, 190.5], [42, -4, 195.5], [63, -16, 196], [70, -38, 197.5], [63, -68, 199.5], [41, -100, 202], [10, -119, 204], [-34, -128, 204.5]].map(([x, y, z]) => V(bar.x + x, bar.y + y, s * z));
  part('bar', tube(Z(bar, -45), Z(bar, 45), 15.9, m.black), both(s => tube(Z(bar, s * 45), Z(bar, s * 62), 15.9, m.black, { r2: 12 })), both(s => sweep(drop(s), [12], m.black, { div: 70 })));
  part('tape', both(s => sweep(drop(s).slice(1), [14.6], m.tape, { div: 70 })), both(s => { const e = drop(s)[11]; return tube(e, at(e, V(-1, -0.12), 5), 13, m.black); }));
  const P = (x, y, z, s) => V(bar.x + x, bar.y + y, s * z);
  part('levers', both(s => [
    sweep([P(38, -7, 195.5, s), P(70, 5, 195.5, s), P(104, 15, 195.5, s), P(130, 23, 195, s), P(146, 34, 194.5, s), P(152, 47, 194.5, s), P(154, 55, 194.5, s), P(155, 60.5, 194.5, s), P(155.3, 62.5, 194.5, s)], [[19, 14], [19, 16], [17, 16], [17.5, 17], [16.5, 16], [14, 14], [10.5, 10.5], [5.5, 5.5], [0.3, 0.3]], m.plastic, { ref: V(0, 0, 1), div: 48, seg: 26 }),
    sweep([P(136, 12, 197.5, s), P(148, -14, 200.5, s), P(145, -56, 204.5, s), P(126, -98, 209.5, s)], [[10, 9], [8, 10.5], [5.5, 9.5], [4, 6.5]], m.black, { ref: V(0, 0, 1), div: 36, seg: 20 }),
    sweep([P(126, 4, 193.5, s), P(134, -20, 194.5, s), P(130, -50, 197.5, s)], [[7, 6], [7, 8], [4.5, 6]], m.black, { ref: V(0, 0, 1), div: 20, seg: 16 }),
  ]));

  // ----- aero bars -----
  // Not chosen yet, so a common shape: extensions of 22.2 mm that rise 5 cm, with pads 36 cm behind the ends. The clamps are 17 mm wide and
  // sit on the round part of the bar, between the stem (25 mm out) and where the bar gets thinner (45 mm out).
  const EXT = [[-60, 36, 41], [-20, 39, 41], [20, 41.5, 41], [90, 46, 40.5], [150, 51, 39.5], [195, 64, 37.5], [235, 86, 35], [272, 100, 33.5], [312, 106, 32.5], [348, 109, 32]], ext = s => EXT.map(p => P(...p, s));
  const onExt = (s, x) => {                  // the point x mm in front of the bar, and which way the extension runs there
    const c = new THREE.CatmullRomCurve3(ext(s), false, 'catmullrom', 0.5); let a = 0, b = 1; for (let i = 0; i < 24; i++) { const t = (a + b) / 2; if (c.getPoint(t).x < bar.x + x) a = t; else b = t; } return { p: c.getPoint(a), d: c.getTangent(a).normalize() };
  };
  const ringOn = (s, x, half, r) => { const { p, d } = onExt(s, x); return turned([[-half, 11], [-half, r], [half, r], [half, 11]], p, d, m.black, 28); };
  const shape = (pts, z) => plate(pts.map(([x, y]) => [bar.x + x, bar.y + y]), 17, z, m.black, { bevel: 2 });
  const cap = (s, x, q, r) => { const { p, d } = onExt(s, x); return turned([[-4, r - 1], [-4, r], [1, r], [4.5, r - 1.8], [7, r - 6], [7.6, 0.1]], p, d.multiplyScalar(q), m.pad, 28); };
  const grip = s => sweep([250, 266, 282, 298, 314, 330, 344].map(x => onExt(s, x).p), [12.6], m.pad, { div: 36, seg: 24 });
  const cup = (s, h, half, thick, mat) => sweep([62, 70, 86, 114, 142, 158, 166].map(z => P(-12, h + 17 * ((z - 114) / 52) ** 2, z, s)), [[half * 0.42, thick * 0.4], [half * 0.8, thick * 0.8], [half, thick], [half, thick], [half, thick], [half * 0.8, thick * 0.8], [half * 0.42, thick * 0.4]], mat, { ref: V(0, 1), div: 40, seg: 28 });
  part('aerobars',
    merged(m.black, both(s => [sweep(ext(s), [11.1], m.black, { div: 90, seg: 20 }), ringOn(s, 0, 17, 15.8),
      shape([[-27.5, -4], [-27.5, 6], [-22, 22], [-17, 34], [17, 36], [22, 24], [27.5, 6], [27.5, -4]], s * 35.5), shape([[-27.5, -6], [27.5, -6], [27.5, -12], [19, -13.5], [12, -19.5], [0, -21.5], [-12, -19.5], [-19, -13.5], [-27.5, -12]], s * 35.5),
      place(rounded(34, 6, 92, 2, m.black), bar.x - 10, bar.y + 57.5, s * 76), cup(s, 61, 41, 2.6, m.black)])),
    merged(m.pad, both(s => [cup(s, 68, 44, 7, m.pad), grip(s), cap(s, 344, 1, 12.6), cap(s, -59, -1, 11.7)])),
    merged(m.steel, both(s => [[-22.5, 22.5].map(x => tube(P(x, -11, 35.5, s), P(x, -15.5, 35.5, s), 4.4, m.steel, { seg: 14 })), [-21, 1].map(x => tube(P(x, 60, 41, s), P(x, 62, 41, s), 3.8, m.steel, { seg: 14 }))])));

  // ----- seatpost and saddle -----
  const SP = (d, f) => at(st.clone().multiplyScalar(d), stF, f);
  part('seatpost', tube(at(stTop, st, -150), SP(580.6, 0), 13.6, m.ti, { seg: 32 }), sweep([SP(578, 0), SP(600.1, -1.25), SP(618.9, -4.98), SP(640, -10.6), SP(664, -17)], [13.6], m.ti, { div: 30, seg: 32 }),
    turned([[-17.9, 15], [-17.9, 18], [-16.9, 19.05], [16.9, 19.05], [17.9, 18], [17.9, 15]], clamp, V(0, 0, 1), m.ti), tube(Z(clamp, -28), Z(clamp, 28), 14.5, m.black, { seg: 32 }),
    both(s => tube(Z(clamp, s * 28), Z(clamp, s * 31), 5, m.steel, { seg: 14 })));
  part('saddle', saddle(m));

  // ----- drivetrain -----
  const cogs = [11, 12, 13, 14, 15, 17, 19, 21, 24, 28, 32, 36], cogZ = i => 64 - 3.55 * i, useCog = 5;
  part('cassette', cogs.map((t, i) => { const g = gear(t, 1.8, Math.max(17, pitchR(t) - (t > 20 ? 16 : 9)), cogZ(i), i % 2 ? m.alloy : m.steel, t > 24 ? { arms: 6, armIn: 18 } : {}); g.position.set(rAx.x, rAx.y, 0); g.rotation.z = i * 0.13; return g; }),
    tube(Z(rAx, 24), Z(rAx, 66), 18, m.alloy));
  const ca = rad(-24), arm = V(Math.cos(ca), Math.sin(ca));
  const spider = [52, 128, 216, 304].map(a => a - 24), ringPlate = (() => { const s = new THREE.Shape(); s.absarc(0, 0, 86, 0, 2 * Math.PI, false); const hole = new THREE.Path(); hole.absarc(0, 0, 49, 0, 2 * Math.PI, true); s.holes.push(hole);
    for (const a of spider) { const h = new THREE.Path(), c = rad(a + 43), w = rad(24); h.absarc(0, 0, 80, c - w, c + w, false); h.absarc(0, 0, 66, c + w, c - w, true); s.holes.push(h); } return s; })();
  part('crank', gear(46, 2.4, 82, 50.5, m.black), extrude(ringPlate, 3.4, 50.5, m.black, 0, 40), gear(30, 2.2, 47, 43.5, m.alloy), tube(V(0, 0, 40), V(0, 0, 62), 20, m.black),
    spider.map(a => { const g = plate([[12, -15], [40, -8.5], [55, -8], [61, 0], [55, 8], [40, 8.5], [12, 15]], 9, 56, m.black, { bevel: 2.5 }); g.rotation.z = rad(a); return g; }),
    spider.map(a => [tube(V(Math.cos(rad(a)) * 54, Math.sin(rad(a)) * 54, 41.5), V(Math.cos(rad(a)) * 54, Math.sin(rad(a)) * 54, 61.5), 5, m.steel, { seg: 14 })]),
    tube(V(0, 0, -72), V(0, 0, 72), 12, m.alloy),
    both(s => { const e = arm.clone().multiplyScalar(s * CRANK), a = arm.clone().multiplyScalar(s); return [sweep([V(0, 0, s * 62), at(V(0, 0, s * 64), a, 45), at(V(0, 0, s * 67.5), a, 120), Z(e, s * 69)], [[19, 8], [14, 7], [12.5, 6.5], [14, 6.5]], m.black, { ref: V(0, 0, 1), div: 40, seg: 24 }), turned([[-6.5, 0.1], [-6.5, 13], [-4.5, 15], [4.5, 15], [6.5, 13], [6.5, 0.1]], Z(e, s * 69), V(0, 0, 1), m.black)]; }),
    both(s => turned([[0, 13], [0, 14], [4, 14], [6, 9], [6, 0]], V(0, 0, s * 68), V(0, 0, s), m.alloy)));
  part('bb', both(s => turned([[0, 14], [0, 21.5], [2, 22.5], [9, 22.5], [11, 20], [11, 14]], V(0, 0, s * 34), V(0, 0, s), m.black)));
  part('pedals', both(s => {
    const e = arm.clone().multiplyScalar(s * CRANK), g = new THREE.Group();
    g.add(tube(V(0, 0, 0), V(0, 0, s * 84), 7, m.steel, { r2: 5 }), rounded(34, 17, 50, 6, m.black), rounded(66, 5, 36, 2.4, m.steel), rounded(20, 9, 44, 3, m.steel));
    [1, 2, 3].forEach(i => { g.children[i].position.z = s * 55; }); g.position.set(e.x, e.y, s * 75.5); return g;
  }));
  const guide = V(rAx.x + 10, rAx.y - 88), tens = V(rAx.x + 40, rAx.y - 156), pr = pitchR(13);
  const wheels = [{ c: V(0, 0), r: pitchR(46), s: 1, z: 50.5 }, { c: tens, r: pr, s: 1, z: 46.5 }, { c: guide, r: pr, s: -1, z: 46.3 }, { c: rAx, r: pitchR(cogs[useCog]), s: 1, z: cogZ(useCog) }];
  part('chain', chain(wheels, m.alloy, m.steel));
  const cage = tens.clone().sub(guide);
  part('rd', [guide, tens].map(p => { const g = gear(13, 2.4, 7, 46.4, m.black); g.position.set(p.x, p.y, 0); g.add(tube(V(0, 0, 41), V(0, 0, 53), 7, m.steel)); return g; }),
    [[54, m.black], [38.5, m.black]].map(([z, mt]) => sweep([Z(at(guide, cage, -0.12), z), Z(at(guide, cage, 0.5).add(V(-9, 0)), z), Z(at(guide, cage, 1.1), z)], [[15, 1.6], [11, 1.6], [13, 1.6]], mt, { ref: V(0, 0, 1), div: 20 })),
    tube(V(rAx.x - 14.7, rAx.y - 26.4, 78), V(rAx.x - 14.7, rAx.y - 26.4, 93), 11, m.black), tube(V(rAx.x - 14.7, rAx.y - 26.4, 93), V(rAx.x - 14.7, rAx.y - 26.4, 95), 7, m.steel),
    sweep([V(rAx.x - 15, rAx.y - 26, 88), V(rAx.x - 23, rAx.y - 44, 89), V(rAx.x - 14, rAx.y - 60, 83)], [[9, 5], [12, 7], [12, 7]], m.black, { ref: V(0, 0, 1), div: 16, seg: 16 }),
    [0, 9].map(k => sweep([V(rAx.x - 20 + k, rAx.y - 48 - k, 90 - k), V(rAx.x + 4 + k / 2, rAx.y - 80 - k, 73 - k)], [[k ? 7 : 11, 3]], k ? m.black : m.alloy, { ref: V(0, 0, 1), straight: true, div: 1 })),
    turned([[-14, 0.1], [-14, 15], [-10, 17], [9, 17], [12, 14], [12, 0.1]], V(guide.x - 2, guide.y + 1, 68), V(0, 0, 1), m.black));
  const arc = (r, a0, a1) => { const s = new THREE.Shape(); s.absarc(0, 0, r + 12, a0, a1, false); s.absarc(0, 0, r - 9, a1, a0, true); return s; };
  const R46 = pitchR(46) + 6, tab = at(st.clone().multiplyScalar(135), stF, 6);
  const cageP = (z, d) => { const s = new THREE.Shape(), n = 14, a0 = rad(84), a1 = rad(133), p = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; p.push([a, R46 + 13 - 9 * (i / n) ** 2]); } for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n; p.push([a, R46 - d - 4 * Math.sin(i / n * Math.PI)]); }
    p.forEach(([a, r], i) => s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r)); return extrude(s, 1.8, z, m.alloy); };
  const fb = at(st.clone().multiplyScalar(141), stF, 9), body = place(rounded(24, 34, 20, 6, m.black), fb.x, fb.y, 38, rad(16)), cr = (deg, r, z) => V(Math.cos(rad(deg)) * r, Math.sin(rad(deg)) * r, z);
  part('fd', cageP(55.5, 6), cageP(41, 13), tube(cr(131, R46 + 1, 41), cr(131, R46 + 1, 55.5), 3, m.steel, { seg: 12 }), sweep([cr(92, R46 + 12, 41), cr(92, R46 + 12, 55.5)], [[7, 1.6]], m.steel, { ref: V(0, 1), straight: true }),
    body, both(s => sweep([Z(at(fb, st, 4 + 6 * s), 44), cr(100 + 3 * s, R46 + 11, 49)], [[4, 3]], m.black, { straight: true, seg: 12 })), sweep([Z(at(fb, st, 12), 40), Z(at(at(fb, st, 26), stF, -10), 36)], [[5, 4]], m.black, { straight: true, seg: 12 }),
    tube(Z(at(fb, stF, 0), 24), Z(at(fb, stF, 0), 30), 4, m.steel, { seg: 12 }));

  // ----- wheels, tyres, rotors, calipers -----
  part('wheels', wheel(m, false, fAx), wheel(m, true, rAx));
  part('tyres', [fAx, rAx].map(c => { const o = mesh(new THREE.TorusGeometry(TYRE - 22.5, 22.5, 22, 120), m.tyre); o.position.copy(c); return o; }),
    [fAx, rAx].map(c => both(s => { const o = mesh(new THREE.TorusGeometry(TYRE - 32, 1.2, 6, 120), m.pad); o.position.set(c.x, c.y, s * 21); return o; })));
  part('rotors', [[fAx, -39.5], [rAx, -56]].map(([c, z]) => rotor(m, c, z)));
  const cal = (p, z, a) => { const g = new THREE.Group(); g.add(rounded(66, 24, 30, 7, m.black)); const h = rounded(34, 18, 38, 6, m.black); h.position.set(4, 9, 0); g.add(h, tube(V(-26, 2, -16), V(-26, 2, 16), 4, m.steel, { seg: 12 })); return place(g, p.x, p.y, z, a); };
  part('caliper-front', cal(at(at(fAx, down, -62), fwd, -44), -46, rad(HTA + 180 - 8)));
  part('caliper-rear', cal(at(at(rAx, cs, 62), csN, 34), -60, Math.atan2(cs.y, cs.x)));
  part('hoses', hoses(m));

  // ----- rack -----
  part('rack', rack(m));

  // ----- cages -----
  part('bottle-cages', bottleCage(m, 'st'), bottleCage(m, 'dt'));
  part('fork-cages', both(s => cargoCage(m, forkBag(s))));
  part('rack-cages', both(s => cargoCage(m, rackBag(s))));

  // ----- extras -----
  const fl = new THREE.Group();
  // the clamps of the aero bars take the room beside the stem: a bridge between the extensions carries the GPS, the light hangs under it, and the bell sits on the left one
  const MX = 152, my = onExt(1, MX).p.y;
  fl.add(rounded(52, 24, 26, 6, m.black), tube(V(24, 0, 0), V(30, 0, 0), 11, m.lens), tube(V(-16, 11, 0), V(-16, 26, 0), 5.5, m.black));
  part('front-light', place(fl, bar.x + MX + 16, my - 26, 0));
  const rl = new THREE.Group(); rl.add(rounded(16, 34, 28, 5, m.black)); const lens = rounded(8, 30, 24, 4, m.red); lens.position.x = -7; rl.add(lens);
  part('rear-light', place(rl, rAx.x - 257, rAx.y + 374, 0));
  const g = new THREE.Group(); g.add(rounded(80, 14, 50, 6, m.black)); const scr = rounded(66, 3, 40, 1.5, m.screen); scr.position.set(2, 7, 0); g.add(scr, tube(V(-4, -6, 0), V(-7, -19, 0), 6, m.black));
  part('gps', place(g, bar.x + MX + 6, my + 18, 0, rad(9)), tube(V(bar.x + MX, my, -30), V(bar.x + MX, my, 30), 5.5, m.black), both(s => ringOn(s, MX, 7, 14.2)));
  const bl = onExt(-1, 66).p;
  part('bell', turned([[0, 11], [0, 14], [4, 14], [9, 11], [12, 6], [13, 0]], V(bl.x, bl.y + 12.5, bl.z), V(0, 1), m.copper), ringOn(-1, 66, 4, 13.6));
  part('mudguards', guard(m, rAx, rad(40), rad(118)), guard(m, fAx, rad(80), rad(150)));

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
  tent.rotation.x = Math.PI / 2; tent.position.set(bar.x + 80, bar.y - 96, 0); bag('bar', tent);
  bag('bar', both(s => tube(V(bar.x, bar.y + 12, s * 70), V(bar.x + 40, bar.y - 26, s * 70), 5, m.strap, { seg: 8 })));
  both(s => { const b = forkBag(s); return bagAt(s < 0 ? 'fork_l' : 'fork_r', b.len, b.d, b.d, m.orange2, b.c, b.axis, [-70, 40]); });
  both(s => { const b = rackBag(s); return bagAt(s < 0 ? 'rack_l' : 'rack_r', b.len, b.d, b.d, m.orange2, b.c, b.axis, [-55, 45]); });
  const TOP = V(rAx.x + 154, rAx.y + 395); bagAt('top', 440, 225, 160, m.orange, V(TOP.x - 220, TOP.y + 80), V(1, 0), [-110, 90]);          // 173 mm from the deck to the rails, and leather gives
  bag('frame', frameBag(m)); bag('toptube', topTubeBag(m));
  bag('bottles', bottle(m, 'st'), bottle(m, 'dt'));

  // A bag drawn larger or smaller than planned: pin is the point that stays put, where it rests on the cage, the rack or the tube.
  // grow says how a larger one stretches [height, length, width], as powers of its size. Real bags gain less than their label says,
  // cage bags mostly get longer, and the one under the saddle cannot get taller. The frame bag has no pin, because the frame decides its shape.
  const pin = (id, p, grow) => Object.assign(bags.get(id).children[0].userData, { pin: p, grow });
  both(s => { pin(s < 0 ? 'fork_l' : 'fork_r', forkBag(s).foot, [0.31, 0.2, 0.31]); pin(s < 0 ? 'rack_l' : 'rack_r', rackBag(s).foot, [0.31, 0.2, 0.31]); return []; });
  pin('top', TOP, [0, 0.35, 0.27]); pin('bar', V(bar.x + 80, bar.y - 21)); { const b = new THREE.Box3().setFromObject(bags.get('toptube').children[0]); pin('toptube', V((b.min.x + b.max.x) / 2, b.min.y + 8)); }

  // ---------- taken apart ----------
  // How far each piece moves when the bike comes apart, in mm. Pieces of one part can go different ways: c is the middle
  // of the piece, i its number within the part.
  const up_ = d => down.clone().multiplyScalar(-d), lr = (c, d) => V(0, 0, Math.sign(c.z) * d), plus = (...v) => v.reduce((q, w) => q.add(w), V(0, 0));
  const F = up_(-240), S = up_(150), H = plus(S, stemDir.clone().multiplyScalar(140)), R = V(-90, 230), WF = V(520, 0), WR = V(-470, 0), front = c => c.x > 100;
  const WAY = {
    fork: () => F, headset: (c, i) => (i ? up_(45) : up_(-110)), stem: () => S, collar: () => st.clone().multiplyScalar(85), spacers: (c, i) => up_(104 + 12 * i),
    bar: () => H, tape: c => plus(H, V(-70, 0), lr(c, 70)), levers: c => plus(H, V(130, 10), lr(c, 40)), aerobars: () => plus(H, V(50, 110)), gps: () => plus(H, V(90, 200)), bell: () => plus(H, V(-30, 210, -60)), 'front-light': () => plus(H, V(260, 70)),
    seatpost: () => st.clone().multiplyScalar(190), saddle: () => st.clone().multiplyScalar(330),
    crank: c => V(0, 0, c.z < -20 ? -190 : 190), bb: c => lr(c, 100), pedals: c => lr(c, 300), chain: () => V(0, -20, 105), rd: () => V(-30, -100, 120), fd: () => V(30, 60, 120),
    wheels: c => (front(c) ? WF : WR), tyres: c => plus(front(c) ? WF : WR, V(0, 0, 210)), rotors: c => plus(front(c) ? WF : WR, V(0, 0, -130)), cassette: () => plus(WR, V(0, 0, 110)),
    'caliper-front': () => plus(F, V(-40, 0, -140)), 'caliper-rear': () => V(40, 120, -140), rack: () => R, 'rack-cages': c => plus(R, lr(c, 170)), 'rear-light': () => plus(R, V(-100, 0)), 'fork-cages': c => plus(F, lr(c, 170)),
    'bottle-cages': (c, i) => plus((i < 3 ? stF : dtN).clone().multiplyScalar(30), V(0, 0, 170)), mudguards: c => (front(c) ? V(330, 150) : V(-260, 60)),
    top: () => plus(R, V(0, 170)), rack_l: () => plus(R, V(0, 0, -300)), rack_r: () => plus(R, V(0, 0, 300)), fork_l: () => plus(F, V(0, 0, -300)), fork_r: () => plus(F, V(0, 0, 300)),
    toptube: () => V(-20, 150), frame_bag: () => ttD.clone().multiplyScalar(70), bottles: (c, i) => (i < 2 ? stF : dtN).clone().multiplyScalar(110),
  };
  for (const [map, kind] of [[parts, 'part'], [bags, 'bag']]) for (const [id, g] of map) g.children.forEach((o, i) => {
    const way = kind === 'bag' && id === 'bar' ? () => plus(H, V(170, -40)) : kind === 'bag' && id === 'frame' ? WAY.frame_bag : WAY[id];
    o.userData.home = o.position.clone(); o.userData.away = way && !(kind === 'part' && id === 'frame') ? way(new THREE.Box3().setFromObject(o).getCenter(V(0, 0)), i) : V(0, 0);
  });

  // the bike stands level: turn it about the rear axle by the fork's few tenths of a degree
  const root = new THREE.Group(); root.position.copy(rAx); inner.position.copy(rAx).negate(); root.rotation.z = pitch; root.add(inner);
  return { root, inner, parts, bags, ports: ports() };
}

// ---------- shapes that need more room ----------
function fdTab(m) {          // the braze-on tab for the front derailleur, 135 mm up the seat tube, to the right
  const c = at(st.clone().multiplyScalar(135), stF, 8); return sweep([Z(at(c, st, -15.7), 24), Z(at(c, st, 15.7), 24)], [[2.2, 9]], m.tiDark, { ref: V(0, 0, 1), straight: true, seg: 16 });
}
// A cage is bolted on at its middle hole, `leg`, and its foot is 104 below that. The bag stands on the foot with its back against the cage.
function caged(leg, axis, s, len, d) {
  const across = axis.clone().cross(V(0, 0, s)).normalize(), side = across.clone().cross(axis).normalize(), foot = at(at(leg, axis, -101), side, 10);
  return { leg, axis, across, side, len, d, foot, c: at(at(foot, axis, len / 2), side, d / 2) };
}
const forkBag = s => caged(Z(at(at(fAx, down, -207), fwd, -30), s * 71), down.clone().negate(), s, 278, 122);
const rackBag = s => { const f = 125 / 320.6; return caged(V(rAx.x - 25 + 63.7 * f, rAx.y + 390 - 314.2 * f, s * (71 + 28.7 * f)), V(-63.7, 314.2, -28.7 * s).normalize(), s, 240, 160); };       // the legs of the rack lean in towards the deck

function cargoCage(m, b) {
  const g = new THREE.Group(), { side } = b, P = (u, v, w) => b.leg.clone().addScaledVector(b.axis, u).addScaledVector(b.across, v).addScaledVector(side, w);
  g.add(sweep([P(-88, 0, 3), P(92, 0, 3)], [[12, 2]], m.black, { ref: side, straight: true, seg: 4 }));
  for (const q of [1, -1]) g.add(sweep([P(96, 0, 7), P(95, 34 * q, 9), P(80, 47 * q, 11), P(46, 34 * q, 8), P(8, 24 * q, 6), P(-34, 30 * q, 8), P(-72, 47 * q, 11), P(-97, 46 * q, 20), P(-104, 42 * q, 46), P(-104, 30 * q, 76), P(-104, 0, 83)], [3.2], m.black, { div: 80, seg: 10 }));
  g.add(sweep([P(-86, 0, 5), P(-102, 0, 14), P(-104, 0, 44), P(-104, 0, 82)], [3.2], m.black, { div: 24, seg: 10 }));
  return g;
}

function rack(m) {
  const o = [], R = (x, y, z) => V(rAx.x + x, rAx.y + y, z), Y = 390, r = 5, P = [38.7, 75.8];
  const c = []; const q = (cx, cz, a0) => { for (let i = 0; i <= 6; i++) { const a = rad(a0 + i * 15); c.push(R(cx + Math.cos(a) * 20, Y, cz + Math.sin(a) * 20)); } };
  q(105, 45, 0); q(-225, 45, 90); q(-225, -45, 180); q(105, -45, 270); c.push(c[0].clone());
  o.push(sweep(c, [r], m.ti, { straight: true, seg: 16 }));
  for (const x of [-195, -25]) o.push(tube(R(x, Y, -65), R(x, Y, 65), r, m.ti));
  for (const s of [1, -1]) {
    for (const x of [-195, -25, 105]) o.push(tube(R(P[0], P[1], s * 93.7), R(x, Y, s * 65), r, m.ti));
    o.push(sweep([R(19.7, 23.3, s * 98), R(21.6, 25.6, s * 97.6), R(25.8, 30.6, s * 96.65), R(38.7, 46, s * 93.7), R(39.4, 62, s * 93.7), R(38.7, 80, s * 93.7)], [[3.5, 1.5], [7.5, 1.5], [9.5, 1.5], [9.5, 1.5], [8, 1.5], [6, 1.5]], m.ti, { ref: V(0, 0, 1), div: 50, seg: 24 }), ball(R(P[0], P[1], s * 93.7), 6, m.ti, 16));
    o.push(tube(R(125, Y, s * 36.9), R(258, 316.5, s * 36.9), 4, m.ti), sweep([R(250, 321, s * 35.3), R(269, 310.5, s * 35.3)], [[6, 1.5]], m.ti, { ref: V(0, 0, 1), straight: true }));
    for (const [x, y, z] of [[25.8, 30.6, 98], [38.7, 46, 95], [264.6, 313.2, 36.8]]) o.push(tube(R(x, y, s * z), R(x, y, s * (z + 4)), 4.5, m.steel, { seg: 12 }));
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
  const W = [[0, 1], [0.006, 9], [0.02, 15], [0.05, 18.5], [0.12, 20.5], [0.3, 23], [0.45, 33], [0.6, 57], [0.75, 80], [0.87, 87.5], [0.95, 83], [1, 62]];
  const H = [[0, -17], [0.006, -10], [0.02, -5], [0.06, -2], [0.2, -2], [0.45, -7], [0.7, 0], [0.88, 6], [1, 1]], D = [[0, 12], [0.006, 20], [0.02, 28], [0.1, 37], [0.35, 48], [0.55, 44], [0.8, 34], [1, 24]], E = [[0, 2.2], [0.4, 2.6], [0.7, 4], [1, 4]];
  const pos = [], idx = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const s = Math.pow(i / nu, 1.6), v = j / nv * 2 - 1, w = lerp(W, s);
    pos.push(nose - s * L, topY + lerp(H, s) - lerp(D, s) * Math.pow(Math.abs(v), lerp(E, s)), w * Math.sin(v * Math.PI / 2 * 0.98));
    if (i < nu && j < nv) { const a = i * (nv + 1) + j; idx.push(a, a + 1, a + nv + 1, a + 1, a + nv + 2, a + nv + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const o = [mesh(g, m.leather)];
  for (const [s, v] of [[0.965, 0], [0.96, 0.34], [0.96, -0.34], [0.935, 0.62], [0.935, -0.62], [0.05, 0.3], [0.05, -0.3]]) {
    const y = topY + lerp(H, s) - lerp(D, s) * Math.pow(Math.abs(v), lerp(E, s));
    o.push(turned([[-1, 6], [0.4, 6], [1.8, 4], [2.4, 0]], V(nose - s * L, y, lerp(W, s) * Math.sin(v * Math.PI / 2)), V(0, 1), m.copper, 16));
  }
  for (const s of [1, -1]) o.push(sweep([V(nose - 30, topY - 33, s * 6), V(nose - 66, RAIL + 10, s * 14), V(nose - 120, RAIL, s * 22), V(nose - 195, RAIL, s * 22), V(nose - 238, RAIL + 15, s * 31), V(nose - 265, topY - 17, s * 46)], [3.5], m.steel, { div: 60, seg: 12 }));
  o.push(sweep([V(nose - 262, topY - 18, -70), V(nose - 268, topY - 14, 0), V(nose - 262, topY - 18, 70)], [[9, 1.6]], m.steel, { ref: V(1, 0), div: 20 }));
  o.push(sweep([V(nose - 13, topY - 20, 0), V(nose - 17, topY - 31, 0), V(nose - 42, topY - 35, 0)], [[1.6, 7], [1.6, 10], [1.6, 11]], m.steel, { ref: V(0, 0, 1), div: 16 }), tube(V(nose - 24, topY - 38, 0), V(nose - 74, topY - 42, 0), 4, m.steel, { seg: 12 }), tube(V(nose - 40, topY - 39.3, 0), V(nose - 47, topY - 39.9, 0), 7.5, m.steel, { seg: 6 }));
  return o;
}

function wheel(m, rear, c) {
  const g = new THREE.Group(), n = 28, half = rear ? 71 : 50, fl = rear ? [-33, 18] : [-20, 33], rf = 24, rr = 299;
  g.add(mesh(new THREE.LatheGeometry([[-12.5, 313], [-15, 317], [-15, 309], [-11, 298], [-3, 292], [3, 292], [11, 298], [15, 309], [15, 317], [12.5, 313], [8, 306], [-8, 306], [-12.5, 313]].reverse().map(([z, r]) => new THREE.Vector2(r, z)), 120), m.black));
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
  const inner = new THREE.Path(); inner.absarc(0, 0, 58, 0, Math.PI * 2, true); s.holes.push(inner);
  for (let i = 0; i < 28; i++) { const a = i / 28 * 2 * Math.PI, h = new THREE.Path(), len = i % 2 ? 5 : 6.5, u = V(Math.cos(a + 0.5), Math.sin(a + 0.5)), w = V(-u.y, u.x), c = V(Math.cos(a) * 69.5, Math.sin(a) * 69.5);
    [[-len, -1.5], [-len, 1.5], [len, 1.5], [len, -1.5]].forEach(([p, q], k) => h[k ? 'lineTo' : 'moveTo'](c.x + u.x * p + w.x * q, c.y + u.y * p + w.y * q)); h.closePath(); s.holes.push(h); }
  const g = new THREE.Group(); g.add(extrude(s, 1.8, z, m.rotor, 0, 40));
  const sp = new THREE.Shape(), arm4 = [[24, -14], [40, 12], [60, 25], [62, 34], [58, 42], [36, 48], [25, 62]], hub = new THREE.Path();
  for (let i = 0; i < 4; i++) arm4.forEach(([r, d], k) => { const a = rad(i * 90 + d); sp[i || k ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); });
  hub.absarc(0, 0, 15, 0, Math.PI * 2, true); sp.holes.push(hub); g.add(extrude(sp, 3.2, z, m.black));
  for (let i = 0; i < 4; i++) { const a = rad(i * 90 + 33); g.add(tube(V(Math.cos(a) * 59.5, Math.sin(a) * 59.5, z - 2.6), V(Math.cos(a) * 59.5, Math.sin(a) * 59.5, z + 2.6), 3.6, m.steel, { seg: 12 })); }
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

// Hose and housings all the way, also where they run inside the frame. Ports as on XACD's sheet of 16 November: three in the upper
// half of the down tube 40 mm behind the head tube, three under it by the bottom bracket, and two in each chainstay.
// Which entry leads to which exit is not on the sheet, so that much is a guess.
const slant = rad(45), port = k => Z(at(at(dtHT, dt, -40), dtN, 22.2 * Math.cos(k * slant)), 22.2 * Math.sin(k * slant)), exit = k => Z(at(dt.clone().multiplyScalar(52), dtN, -21.8 * Math.cos(k * slant)), 21.8 * Math.sin(k * slant));
const stayAt = (d, n, z) => Z(at(at(rAx, cs, d), csN, n), z);
// The ten ports with a letter each, where they sit and which way they face: A to C at the top of the down tube, D to F under it by the
// bottom bracket, G and H in the left chainstay, I and J in the right one. Left comes first.
function ports() {
  const face = (k, s) => V(s * dtN.x * Math.cos(k * slant), s * dtN.y * Math.cos(k * slant), Math.sin(k * slant)), under = csN.clone().negate();
  return [...[-1, 0, 1].map((k, i) => ({ id: 'ABC'[i], p: port(k), n: face(k, 1) })), ...[-1, 0, 1].map((k, i) => ({ id: 'DEF'[i], p: exit(k), n: face(k, -1) })),
    { id: 'G', p: stayAt(352, -12.4, -34.5), n: under }, { id: 'H', p: stayAt(178, 2, -44.6), n: V(0, 0, 1) }, { id: 'I', p: stayAt(352, -12.4, 34.5), n: under }, { id: 'J', p: stayAt(114, -10.8, 71.5), n: under }];
}
function hoses(m) {
  const line = (r, div, ...pts) => { const p = pts.flat(), halo = sweep(p, [6.5], r > 2.4 ? m.glowB : m.glow, { div, seg: 8 }); halo.userData.glow = true; halo.visible = false; return [sweep(p, [r], m.pad, { div, seg: 8 }), halo]; };      // the halo shows only when you look into the frame: red round a brake hose, blue round a housing
  // from the lever along the bar, past the head tube and down to a port; then through the down tube to an exit
  const outside = (s, off, k) => { const p = port(k), n = V(dtN.x * Math.cos(k * slant), dtN.y * Math.cos(k * slant), Math.sin(k * slant)); return [V(bar.x + 8, bar.y - 14, s * 86), V(bar.x + 8, bar.y - 22, s * (56 - off)), V(bar.x - 6, bar.y - 48, s * (40 - off / 2)), Z(at(at(htTop, down, 62), fwd, 14), s * (34 + off * 0.6)), Z(at(at(htBot, down, -62), fwd, -20), s * (37 + off * 0.5)), at(at(p, dt, 22), n, 13), at(at(p, dt, -3), n, 1)]; };
  const inside = (k, j) => [Z(at(at(dtHT, dt, -88), dtN, 7), k * 9), Z(at(dtHT, dt, -270), k * 4 + j * 4), Z(at(dt.clone().multiplyScalar(150), dtN, -8), j * 8), exit(j)];
  const brake = line(2.6, 190, outside(1, 0, 1), inside(1, -1), V(24, -16, -20), V(0, -27, -25), V(-32, -19, -32), stayAt(372, -12, -30), stayAt(330, -3, -36.4), stayAt(260, 0, -37), stayAt(205, 0, -46), stayAt(182, 3, -45), stayAt(158, 12, -45), stayAt(128, 26, -52), stayAt(98, 34, -58));
  const rear = line(2.2, 200, outside(1, 9, 0), inside(0, 1), V(24, -16, 20), V(0, -27, 25), V(-32, -19, 32), stayAt(372, -12, 30), stayAt(330, -3, 36.4), stayAt(260, 0, 37), stayAt(180, 0, 53), stayAt(128, -5, 68), stayAt(108, -11, 75), stayAt(86, -18, 84), V(rAx.x + 30, rAx.y - 34, 95), V(rAx.x - 6, rAx.y - 52, 100), V(rAx.x - 34, rAx.y - 50, 97), V(rAx.x - 30, rAx.y - 40, 91));
  const upBack = d => st.clone().multiplyScalar(d);
  const front = line(2.2, 170, outside(-1, 0, -1), inside(-1, 0), V(27, -14, 2), V(4, -27, 5), V(-23, -17, 8), at(upBack(70), stF, -19).add(V(0, 0, 10)), at(upBack(150), stF, -20).add(V(0, 0, 26)), at(upBack(163), stF, -8).add(V(0, 0, 34)));
  const fork = line(2.6, 90, V(bar.x + 8, bar.y - 14, -86), V(bar.x + 8, bar.y - 24, -52), V(bar.x - 6, bar.y - 60, -38), Z(at(at(htTop, down, 110), fwd, 34), -30), Z(at(at(crown, down, 24), fwd, 26), -44), Z(at(at(crown, down, 60), fwd, -8), -66), Z(at(at(crown, down, 230), fwd, -6), -71), Z(at(at(fAx, down, -104), fwd, -44), -56));
  return [brake, rear, front, fork];
}

const bottleFrame = where => (where === 'st' ? { c: at(st.clone().multiplyScalar(215), stF, 55), ax: st, n: stF } : { c: at(dt.clone().multiplyScalar(292), dtN, 61), ax: dt, n: dtN });
function bottle(m, where) {
  const { c, ax } = bottleFrame(where), a = at(c, ax, -104), e = where === 'st' ? -10 : 31, h = e / 2;          // 550 ml on the seat tube, 750 ml on the down tube
  const g = [turned([[0, 0], [0, 32], [4, 36.5], [96 + h, 36.5], [104 + h, 33.5], [116 + h, 33.5], [124 + h, 36.5], [162 + e, 36.5], [174 + e, 33], [176 + e, 0]], a, ax, m.bottle), turned([[174 + e, 0], [174 + e, 33.5], [188 + e, 33], [192 + e, 20], [196 + e, 9], [208 + e, 9], [210 + e, 0]], a, ax, m.cap)];
  g[0].userData.body = true; return g;
}
function bottleCage(m, where) {
  const { c, ax, n } = bottleFrame(where), P = (u, v, w) => at(at(c, ax, u), n, v).add(V(0, 0, w)), r = [2.4], o = { div: 40, seg: 8 };
  return [sweep([P(-92, -40, 0), P(52, -40, 0)], [[2.2, 8]], m.black, { ref: V(0, 0, 1), straight: true, seg: 12 }),
    ...both(s => sweep([P(46, -39, s * 5), P(52, -24, s * 30), P(40, 6, s * 38.5), P(0, 24, s * 30), P(-40, 20, s * 33), P(-72, -2, s * 39.5), P(-100, -5, s * 38), P(-110, -12, s * 24), P(-110, -30, s * 7), P(-90, -39, s * 5)], r, m.black, { div: 70, seg: 10 }))];
}

function frameBag(m) {
  const top = [], bot = [], surf = dtN.clone().multiplyScalar(22.25);
  const depth = p => { const den = ttD.x * dtN.x + ttD.y * dtN.y; return ((surf.x - p.x) * dtN.x + (surf.y - p.y) * dtN.y) / den; };
  for (let i = 0; i <= 40; i++) { const c = at(at(stTT, tt, (0.07 + 0.77 * i / 40) * ttLen), ttD, 19), d = Math.max(8, Math.min(55 + 75 * i / 40, depth(c) - 8)); top.push([c.x, c.y]); const q = at(c, ttD, d); bot.push([q.x, q.y]); }
  const body = plate(top.concat(bot.reverse()), 61, 0, m.navy, { bevel: 6 }); body.userData.body = true;
  const zip = both(s => sweep([0.12, 0.46, 0.78].map(f => Z(at(at(stTT, tt, f * ttLen), ttD, 34 + 8 * f), s * 30.8)), [[1.6, 0.8]], m.strap, { ref: V(0, 0, 1), div: 20, seg: 8 }));
  const loops = [0.15, 0.37, 0.59, 0.79].map(f => { const c = at(stTT, tt, f * ttLen); return turned([[-9, 16.2], [-9, 17.6], [9, 17.6], [9, 16.2]], c, tt, m.strap); });
  return [body, zip, loops];
}
function topTubeBag(m) {
  const q = (f, h) => { const p = at(at(stTT, tt, f * ttLen), ttD, -h); return [p.x, p.y]; };
  const body = plate([q(0.48, 17), q(0.92, 17), q(0.908, 102), q(0.86, 106), q(0.51, 68)], 56, 0, m.navy2, { bevel: 8 }); body.userData.body = true;
  const c = at(stTT, tt, 0.6 * ttLen);
  return [body, turned([[-8, 16.2], [-8, 18], [8, 18], [8, 16.2]], c, tt, m.strap)];
}
function guard(m, c, a0, a1) {
  const pos = [], idx = [], n = 30, k = 10, R = TYRE + 9;
  for (let i = 0; i <= n; i++) for (let j = 0; j <= k; j++) { const a = a0 + (a1 - a0) * i / n, v = j / k * 2 - 1, r = R - 10 * v * v; pos.push(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r, v * 23); if (i < n && j < k) { const q = i * (k + 1) + j; idx.push(q, q + 1, q + k + 1, q + 1, q + k + 2, q + k + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const mt = m.plastic.clone(); mt.side = THREE.DoubleSide; return mesh(g, mt);
}
