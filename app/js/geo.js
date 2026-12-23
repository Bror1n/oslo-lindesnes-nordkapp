// Geometry, decoding and sun helpers.
export const RAD = Math.PI / 180;

export function hav(la1, lo1, la2, lo2) {
  const p1 = la1 * RAD, p2 = la2 * RAD, dp = p2 - p1, dl = (lo2 - lo1) * RAD;
  const h = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
  return 2 * 6371008.8 * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function bearing(la1, lo1, la2, lo2) {
  const y = Math.sin((lo2 - lo1) * RAD) * Math.cos(la2 * RAD);
  const x = Math.cos(la1 * RAD) * Math.sin(la2 * RAD) - Math.sin(la1 * RAD) * Math.cos(la2 * RAD) * Math.cos((lo2 - lo1) * RAD);
  return (Math.atan2(y, x) / RAD + 360) % 360;
}

// Integers packed the same way as Google's encoded polyline.
export function decInts(s, delta) {
  const out = [];
  let i = 0, prev = 0;
  const n = s.length;
  while (i < n) {
    let b, shift = 0, res = 0;
    do { b = s.charCodeAt(i++) - 63; res |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20);
    const v = (res & 1) ? ~(res >> 1) : (res >> 1);
    if (delta) { prev += v; out.push(prev); } else out.push(v);
  }
  return out;
}

export function decPoly(s) {
  const v = decInts(s, false), n = v.length >> 1;
  const lat = new Float64Array(n), lon = new Float64Array(n);
  let a = 0, o = 0;
  for (let i = 0; i < n; i++) { a += v[2 * i]; o += v[2 * i + 1]; lat[i] = a / 1e5; lon[i] = o / 1e5; }
  return { lat, lon };
}

// Sunrise and sunset for a calendar day (NOAA sunrise equation). ymd = "2027-07-18".
// Returns { rise, set } as Date objects, or { polar: 'day' | 'night' } when the sun stays up or down.
export function sun(ymd, lat, lon) {
  const [y, m, d] = ymd.split('-').map(Number);
  const jdNoon = Date.UTC(y, m - 1, d, 12) / 86400000 + 2440587.5;
  const n = Math.round(jdNoon - 2451545.0);
  const js = n - lon / 360;
  const M = (357.5291 + 0.98560028 * js) % 360;
  const C = 1.9148 * Math.sin(M * RAD) + 0.02 * Math.sin(2 * M * RAD) + 0.0003 * Math.sin(3 * M * RAD);
  const L = (M + C + 180 + 102.9372) % 360;
  const jt = 2451545.0 + js + 0.0053 * Math.sin(M * RAD) - 0.0069 * Math.sin(2 * L * RAD);
  const dec = Math.asin(Math.sin(L * RAD) * Math.sin(23.4397 * RAD));
  const cosw = (Math.sin(-0.833 * RAD) - Math.sin(lat * RAD) * Math.sin(dec)) / (Math.cos(lat * RAD) * Math.cos(dec));
  const toDate = j => new Date((j - 2440587.5) * 86400000);
  if (cosw < -1) return { polar: 'day', noon: toDate(jt) };
  if (cosw > 1) return { polar: 'night', noon: toDate(jt) };
  const w = Math.acos(cosw) / RAD;
  return { rise: toDate(jt - w / 360), set: toDate(jt + w / 360), noon: toDate(jt), hours: w / 7.5 };
}

// Web-Mercator tile index of a point.
export function tileOf(lat, lon, z) {
  const n = 2 ** z;
  const x = Math.floor((lon + 180) / 360 * n);
  const s = Math.sin(lat * RAD);
  const y = Math.floor((0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n);
  return [Math.max(0, Math.min(n - 1, x)), Math.max(0, Math.min(n - 1, y))];
}
