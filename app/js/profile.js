// Elevation profile of a stage on a canvas. Slopes are coloured, gravel is hatched under the baseline,
// and moving a finger or the mouse over it reports the place back so the map can follow.
import { posAt, GRAVEL } from './data.js';
import { num } from './fmt.js';

// (downhill is lighter than flat, and "5 to 8 %" is a deeper orange than "2 to 5 %": apart also for red-green colour-blind eyes)
const SLOPE = [[-2, '#c9d5e3'], [2, '#9cc7a6'], [5, '#f0d264'], [8, '#e8842c'], [11, '#e05d44'], [99, '#a8281c']];
const slopeColor = g => { for (const [lim, col] of SLOPE) if (g < lim) return col; return SLOPE[5][1]; };
export const SLOPE_LEGEND = [['#c9d5e3', 'downhill'], ['#9cc7a6', 'flat'], ['#f0d264', '2 to 5 %'], ['#e8842c', '5 to 8 %'], ['#e05d44', '8 to 11 %'], ['#a8281c', 'steeper']];

function niceStep(span, max) {
  for (const s of [10, 20, 25, 50, 100, 200, 250, 500, 1000]) if (span / s <= max) return s;
  return 2000;
}

export function makeProfile(box, onHover) {
  const cv = box.querySelector('canvas'), read = box.querySelector('.read');
  const ctx = cv.getContext('2d');
  const buf = document.createElement('canvas');
  let st = null, W = 0, H = 0, dpr = 1, geo = null, cursorKm = null, pinned = false, riderKm = null;
  const HINT = '<span>Touch the profile to read a place</span>';
  const M = { l: 38, r: 10, t: 28, b: 30 };

  function css(name) { return getComputedStyle(box).getPropertyValue(name).trim() || '#888'; }

  function layout() {
    dpr = Math.min(3, window.devicePixelRatio || 1);
    W = Math.max(200, Math.round(cv.clientWidth)); H = Math.round(cv.clientHeight) || 168;
    cv.width = buf.width = Math.round(W * dpr); cv.height = buf.height = Math.round(H * dpr);
  }

  function drawStatic() {
    if (!st) return;
    const c = buf.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, W, H);
    const pw = W - M.l - M.r, ph = H - M.t - M.b, n = Math.max(40, Math.round(pw));
    // sample the stage once per pixel column
    const kms = new Float32Array(n + 1), els = new Float32Array(n + 1), grv = new Uint8Array(n + 1);
    for (let i = 0; i <= n; i++) { const k = st.km * i / n, p = posAt(st, k); kms[i] = k; els[i] = p.ele; grv[i] = p.gravel ? 1 : 0; }
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i <= n; i++) { if (els[i] < lo) lo = els[i]; if (els[i] > hi) hi = els[i]; }
    const span = Math.max(hi - lo, 140);
    const step = niceStep(span * 1.06, 4);
    // below sea level (a tunnel under the sea) the plot goes only as deep as the road does; the grid lines stay on round numbers
    const y0 = lo < 0 ? Math.floor(lo / (step / 4)) * (step / 4) : Math.floor(lo / step) * step, y1 = Math.max(Math.ceil((hi + span * 0.06) / step) * step, y0 + step * 2);
    const X = k => M.l + (st.km ? k / st.km : 0) * pw, Y = e => M.t + (1 - (e - y0) / (y1 - y0)) * ph;
    geo = { X, Y, pw, ph, y0, y1 };
    const ink2 = css('--ink2'), line = css('--line'), ink = css('--ink'), boat = css('--fjord-text');
    c.font = '500 11.5px "Barlow Semi Condensed", system-ui, sans-serif';
    c.textBaseline = 'middle';
    // horizontal grid with metres
    c.textAlign = 'right';
    for (let e = Math.ceil(y0 / step) * step; e <= y1 + 1; e += step) {
      const y = Math.round(Y(e)) + 0.5;
      c.strokeStyle = line; c.lineWidth = 1; c.beginPath(); c.moveTo(M.l, y); c.lineTo(W - M.r, y); c.stroke();
      c.fillStyle = ink2; c.fillText(num(e), M.l - 6, y);
    }
    // slope-coloured columns
    const win = Math.max(2, Math.round(n * Math.max(0.15, st.km / n * 2) / Math.max(st.km, 0.1)));
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - win), b = Math.min(n, i + win);
      const run = (kms[b] - kms[a]) * 1000;
      const g = run > 0 ? (els[b] - els[a]) / run * 100 : 0;
      const x = M.l + i * pw / n, yt = Y((els[i] + els[i + 1]) / 2);
      c.fillStyle = slopeColor(g);
      c.fillRect(x, yt, pw / n + 0.6, M.t + ph - yt);
    }
    // a tunnel under the sea: the water over the road
    if (y0 < 0) {
      c.fillStyle = 'rgba(38,118,160,.3)';
      for (let i = 0; i < n; i++) { const e = (els[i] + els[i + 1]) / 2; if (e < 0) c.fillRect(M.l + i * pw / n, Y(0), pw / n + 0.6, Y(e) - Y(0)); }
    }
    // the ground line
    c.beginPath();
    for (let i = 0; i <= n; i++) { const x = M.l + i * pw / n, y = Y(els[i]); if (i) c.lineTo(x, y); else c.moveTo(x, y); }
    c.strokeStyle = ink; c.lineWidth = 1.6; c.lineJoin = 'round'; c.stroke();
    // surface band under the baseline: black and yellow where the road is gravel
    const by = M.t + ph + 3;
    c.fillStyle = line; c.fillRect(M.l, by, pw, 6);
    let i = 0;
    while (i < n) {
      if (!grv[i]) { i++; continue; }
      let j = i; while (j < n && grv[j]) j++;
      const x0 = M.l + i * pw / n, x1 = M.l + j * pw / n;
      c.save(); c.beginPath(); c.rect(x0, by, Math.max(1.5, x1 - x0), 6); c.clip();
      c.fillStyle = '#f2b705'; c.fillRect(x0, by, x1 - x0 + 2, 6);
      c.strokeStyle = '#1b1b1b'; c.lineWidth = 2.2;
      for (let x = x0 - 8; x < x1 + 8; x += 6) { c.beginPath(); c.moveTo(x, by + 7); c.lineTo(x + 7, by - 1); c.stroke(); }
      c.restore();
      i = j;
    }
    // tunnels on the band, ferries as dashed verticals
    c.fillStyle = ink;
    st.tunnels.forEach(t => c.fillRect(X(t.km), by - 1, Math.max(2, X(t.km + t.len / 1000) - X(t.km)), 8));
    st.ferries.forEach(f => {
      const x = Math.round(X(f.km)) + 0.5;
      c.strokeStyle = boat; c.lineWidth = 1.4; c.setLineDash([4, 3]); c.beginPath(); c.moveTo(x, M.t - 4); c.lineTo(x, M.t + ph); c.stroke(); c.setLineDash([]);
      c.fillStyle = boat; c.textAlign = x > W - 60 ? 'right' : (x < M.l + 30 ? 'left' : 'center'); c.fillText(f.bus ? 'bus' : 'ferry', x, M.t - 11);
    });
    // climbs as brackets along the top
    st.climbs.forEach(cl => {
      const xa = X(cl[0]), xb = X(cl[1]);
      if (xb - xa < 14) return;
      c.strokeStyle = ink2; c.lineWidth = 1.2; c.beginPath(); c.moveTo(xa, M.t + 2); c.lineTo(xa, M.t - 2); c.lineTo(xb, M.t - 2); c.lineTo(xb, M.t + 2); c.stroke();
      if (xb - xa > 52 && !st.ferries.some(f => Math.abs(X(f.km) - (xa + xb) / 2) < 44)) { c.fillStyle = ink2; c.textAlign = 'center'; c.fillText(`+${num(cl[2])} m`, (xa + xb) / 2, M.t - 11); }
    });
    // kilometres along the bottom
    const kstep = niceStep(st.km, Math.max(3, Math.floor(pw / 62)));
    c.fillStyle = ink2; c.textBaseline = 'alphabetic';
    for (let k = 0; k <= st.km + 0.01; k += kstep) {
      const x = X(k);
      if (k > 0 && x > W - M.r - 30) continue;                       // keep clear of the end label
      c.textAlign = k === 0 ? 'left' : 'center';
      c.fillText(k === 0 ? '0 km' : String(k), x, H - 6);
    }
    c.textAlign = 'right'; c.fillText(String(Math.round(st.km)), W - M.r, H - 6);
  }

  function paint() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.drawImage(buf, 0, 0);
    if (!st || !geo) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // the rider, when the GPS has them on this stage: a mark of its own, which a finger on the profile does not move
    if (riderKm != null) {
      const rp = posAt(st, riderKm), rx = geo.X(riderKm), ry = geo.Y(rp.ele);
      ctx.strokeStyle = '#1da1f2'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(rx, M.t - 2); ctx.lineTo(rx, M.t + geo.ph + 9); ctx.stroke();
      ctx.beginPath(); ctx.arc(rx, ry, 6, 0, 7); ctx.fillStyle = '#1da1f2'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#fff'; ctx.stroke();
    }
    const at = cursorKm != null ? cursorKm : riderKm;
    if (at == null) { read.innerHTML = HINT; return; }
    const p = posAt(st, at);
    if (cursorKm != null) {
      const x = geo.X(cursorKm), y = geo.Y(p.ele);
      ctx.strokeStyle = css('--ink'); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x, M.t - 4); ctx.lineTo(x, M.t + geo.ph + 9); ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fillStyle = '#11261f'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke();
    }
    const a = posAt(st, Math.max(0, at - 0.15)), b = posAt(st, Math.min(st.km, at + 0.15));
    const run = (Math.min(st.km, at + 0.15) - Math.max(0, at - 0.15)) * 1000;
    const g = run > 0 ? (b.ele - a.ele) / run * 100 : 0;
    // a place touched while riding is read from where the rider is
    const rest = cursorKm != null && riderKm != null && cursorKm > riderKm + 0.1
      ? `<span>${(cursorKm - riderKm).toFixed(1)} km from you</span>` : `<span>${(st.km - at).toFixed(1)} km to go</span>`;
    read.innerHTML = `<b>km ${at.toFixed(1)}</b>&ensp;${num(p.ele)} m&ensp;${g >= 0 ? '+' : '−'}${Math.abs(g).toFixed(1)} %${p.gravel ? '&ensp;gravel' : ''}&ensp;${rest}`;
    // the line has one row above the profile: where it does not fit (large text, a narrow phone), what is left to go gives way
    if (read.scrollWidth > read.clientWidth + 1) read.lastElementChild.remove();
  }

  function kmFromEvent(e) {
    const r = cv.getBoundingClientRect();
    const x = e.clientX - r.left;
    return Math.max(0, Math.min(st.km, (x - M.l) / (W - M.l - M.r) * st.km));
  }
  function hover(e) {
    if (!st) return;
    cursorKm = kmFromEvent(e); paint();
    const p = posAt(st, cursorKm);
    onHover && onHover(cursorKm, p);
  }
  // A finger that lands on the profile may be on its way down the page. It only sets the cursor once it is clear that it
  // means the profile: a tap, a hold, or a move sideways. A scroll that starts here leaves the cursor alone.
  let touch = null;
  const take = e => { pinned = true; hover(e); };
  cv.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') { take(e); return; }
    touch = { x: e.clientX, y: e.clientY, e, ok: false };
    touch.timer = setTimeout(() => { if (touch && !touch.ok) { touch.ok = true; take(touch.e); } }, 170);
  });
  cv.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') { hover(e); return; }
    if (!touch) return;
    const dx = Math.abs(e.clientX - touch.x), dy = Math.abs(e.clientY - touch.y);
    if (!touch.ok && dy > 8 && dy >= dx) { clearTimeout(touch.timer); touch = null; return; }       // going up or down: a scroll
    if (touch.ok || dx > 8) { touch.ok = true; take(e); }
  });
  const lift = e => {
    if (!touch) return;
    clearTimeout(touch.timer);
    if (!touch.ok && e.type === 'pointerup') take(e);                 // a plain tap
    touch = null;
  };
  cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);
  cv.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !pinned) { cursorKm = null; paint(); onHover && onHover(null); } });
  const ro = new ResizeObserver(() => { if (cv.clientWidth && Math.round(cv.clientWidth) !== W) { layout(); drawStatic(); paint(); } });
  ro.observe(cv);
  // the colours come from the page, so draw again when the device switches between light and dark
  const scheme = matchMedia('(prefers-color-scheme: dark)');
  const onScheme = () => { drawStatic(); paint(); };
  if (scheme.addEventListener) scheme.addEventListener('change', onScheme); else if (scheme.addListener) scheme.addListener(onScheme);

  return {
    setStage(s) { st = s; cursorKm = null; riderKm = null; pinned = false; layout(); drawStatic(); paint(); },
    setRider(km) { if (km === riderKm) return; riderKm = km; paint(); },
    setCursor(km, pin) { cursorKm = km; if (pin !== undefined) pinned = pin; paint(); },
    redraw() { layout(); drawStatic(); paint(); },
    destroy() { ro.disconnect(); if (scheme.removeEventListener) scheme.removeEventListener('change', onScheme); else if (scheme.removeListener) scheme.removeListener(onScheme); },
  };
}
// A small silhouette of a stage for the stage list. All stages share one scale from sea level to 1,500 m,
// compressed towards the top (square root) so that coastal days still show their shape.
export function sparkPath(st, w = 64, h = 28) {
  const n = 32;
  let d = `M0 ${h}`;
  for (let i = 0; i <= n; i++) {
    const v = Math.max(0, posAt(st, st.km * i / n).ele);
    d += `L${(i / n * w).toFixed(1)} ${(h - 1.5 - Math.sqrt(Math.min(1, v / 1500)) * (h - 3)).toFixed(1)}`;
  }
  return d + `L${w} ${h}Z`;
}
export { GRAVEL };
