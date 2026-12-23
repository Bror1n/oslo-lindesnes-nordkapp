// Formatting helpers.
const nf = new Intl.NumberFormat('en-GB');
export const num = v => nf.format(Math.round(v));
export const km1 = v => (v >= 100 ? nf.format(Math.round(v)) : (Math.round(v * 10) / 10).toFixed(v % 1 === 0 && v >= 10 ? 0 : 1));
export const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const signed = (v, unit = '') => (v > 0 ? '+' : v < 0 ? '−' : '±') + nf.format(Math.abs(Math.round(v))) + (unit ? ' ' + unit : '');
export const plural = (n, one, many) => `${nf.format(n)} ${n === 1 ? one : (many || one + 's')}`;

// Dates are plain "YYYY-MM-DD" strings; noon UTC keeps them clear of time-zone edges.
export const toDate = ymd => new Date(ymd + 'T12:00:00Z');
export function addDays(ymd, n) { const d = toDate(ymd); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
export function todayYmd() { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Oslo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); }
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
export function hours(h) { const m = Math.round(h * 60); return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`; }
// An Oslo wall-clock time on a given day as a Date. Norway is on summer time (UTC+2) from late March to late October.
export function osloTime(ymd, hour) {
  const guess = new Date(`${ymd}T${String(Math.floor(hour)).padStart(2, '0')}:${String(Math.round((hour % 1) * 60)).padStart(2, '0')}:00Z`);
  const shown = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hour12: false, timeZone: 'Europe/Oslo' }).format(guess);
  let off = parseInt(shown, 10) - guess.getUTCHours();
  if (off < -12) off += 24; if (off > 12) off -= 24;
  return new Date(guess.getTime() - off * 3600000);
}
export function download(name, text, type = 'text/plain') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
