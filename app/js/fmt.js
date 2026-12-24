// Formatting helpers.
const nf = new Intl.NumberFormat('en-GB');
export const num = v => nf.format(Math.round(v) || 0);                  // "|| 0" turns -0 into 0
export const km1 = v => (v >= 100 ? nf.format(Math.round(v)) : (Math.round(v * 10) / 10).toFixed(v % 1 === 0 && v >= 10 ? 0 : 1));
export const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const signed = (v, unit = '') => { const r = Math.round(v) || 0; return (r > 0 ? '+' : r < 0 ? '−' : '±') + nf.format(Math.abs(r)) + (unit ? ' ' + unit : ''); };
// A stage by its towns, "from – to". A day that ends where it began (a loop out from a town and back) is named by where it goes.
export const legName = st => (st.from === st.to && st.via ? `${st.from}: ${st.via}` : `${st.from} – ${st.to}`);
export const plural = (n, one, many) => `${nf.format(n)} ${n === 1 ? one : (many || one + 's')}`;

// Dates are plain "YYYY-MM-DD" strings; noon UTC keeps them clear of time-zone edges.
export const toDate = ymd => new Date(ymd + 'T12:00:00Z');
export function addDays(ymd, n) { const d = toDate(ymd); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
const fYmd = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Oslo', year: 'numeric', month: '2-digit', day: '2-digit' });
export const ymdOslo = date => fYmd.format(date);                           // the calendar day in Norway of a moment in time
export const todayYmd = () => ymdOslo(new Date());
export const daysBetween = (a, b) => Math.round((toDate(b) - toDate(a)) / 86400000);
const fShort = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
const fLong = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const fDay = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const fWk = new Intl.DateTimeFormat('en-GB', { weekday: 'short', timeZone: 'UTC' });
const fHm = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Oslo' });
export const dShort = ymd => fShort.format(toDate(ymd)).replace(',', '');
export const dLong = ymd => fLong.format(toDate(ymd)).replace(',', '');
export const dDay = ymd => fDay.format(toDate(ymd));
export const dWk = ymd => fWk.format(toDate(ymd));
export const hm = date => fHm.format(date);
export const mins = m => (m >= 90 ? hours(m / 60) : `${Math.round(m)} min`);            // time on a boat
export const tunLen = m => (m >= 1000 ? (m / 1000).toFixed(1) + ' km' : m + ' m');
// A tunnel under the sea: how deep it goes and how steep the way out is.
export const seaText = t => (t.sea ? `under the sea: down to ${t.sea} m below sea level and up again at ${t.grade}` : '');
// A distance to the side of the route, the same everywhere: under a kilometre in steps of 50 m, above it in kilometres.
// (975 m and up reads as "1.0 km", never as "1000 m".)
export const farText = m => (m >= 975 ? (m / 1000).toFixed(1) + ' km' : Math.max(50, Math.round(m / 50) * 50) + ' m');
export function hours(h) { const m = Math.round(h * 60); return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`; }
// An Oslo wall-clock time on a given day as a Date. Norway is on summer time (UTC+2) from late March to late October.
export function osloTime(ymd, hour) {
  const guess = new Date(`${ymd}T${String(Math.floor(hour)).padStart(2, '0')}:${String(Math.round((hour % 1) * 60)).padStart(2, '0')}:00Z`);
  const shown = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hour12: false, timeZone: 'Europe/Oslo' }).format(guess);
  let off = parseInt(shown, 10) - guess.getUTCHours();
  if (off < -12) off += 24; if (off > 12) off -= 24;
  return new Date(guess.getTime() - off * 3600000);
}
export const IOS = /iPad|iPhone|iPod/.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export async function download(name, text, type = 'text/plain') {
  // An app on the iPhone home screen cannot reliably save a file by itself, so there the file goes to the share sheet
  // (Save to Files, AirDrop, or straight into another app). Everywhere else it is an ordinary download.
  if (IOS && navigator.canShare && typeof File === 'function') {
    try {
      const file = new File([text], name, { type });
      if (navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: name }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }       // closed without choosing: nothing more to do
  }
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);               // Safari asks before it downloads, so leave it time
}
