const nf = new Intl.NumberFormat('en-GB');
export const num = v => nf.format(Math.round(v) || 0);
export const kr = v => num(v) + ' kr';
export const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const kg = g => (g / 1000).toFixed(1);
export const weight = g => (g >= 1000 ? (g / 1000).toFixed(g % 100 ? 2 : 1) + ' kg' : num(g) + ' g');
export const lit = l => (l >= 10 || l === 0 ? l.toFixed(l ? 1 : 0) : l >= 0.1 ? String(+l.toFixed(1)) : String(+l.toFixed(2)));
// A name in the middle of a sentence: small first letter, except for GPS, T-shirt and proper names.
export const low = t => (/^([A-Z][A-Z-]|Proofide|Tenacious)/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1));
const fDay = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
export const ymd = t => new Date(t - new Date(t).getTimezoneOffset() * 6e4).toISOString().slice(0, 10);          // the date here, not in Greenwich
export const day = ymd => fDay.format(new Date(ymd + 'T12:00:00Z'));
const IOS = /iPad|iPhone|iPod/.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
// Returns false when you closed the share sheet without saving.
export async function download(name, text, type) {
  if (IOS && navigator.canShare && typeof File === 'function') {          // an app on the home screen cannot save a file by itself
    try { const file = new File([text], name, { type }); if (navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: name }); return true; } }
    catch (e) { if (e && e.name === 'AbortError') return false; }
  }
  const url = URL.createObjectURL(new Blob([text], { type })), a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); return true;
}
