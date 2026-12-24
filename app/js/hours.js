// Opening hours in the OpenStreetMap notation ("Mo-Fr 07:00-23:00; Sa 08:00-21:00"), read for one day of the trip.
// Only the forms that shops along the route really use are understood. Anything else counts as unknown, never as a guess.
const DAY = { Mo: 0, Tu: 1, We: 2, Th: 3, Fr: 4, Sa: 5, Su: 6 };
const MON = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };
const D = '(?:Mo|Tu|We|Th|Fr|Sa|Su|PH|SH)', M = '(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)', T = '\\d{1,2}[:.]\\d{2}';
const SEL = new RegExp('^\\s*((?:' + D + '(?:\\s*-\\s*' + D + ')?\\s*,?\\s*)+)');
const TIMES = new RegExp('^\\s*(' + T + '\\s*-\\s*' + T + '(?:\\s*,\\s*' + T + '\\s*-\\s*' + T + ')*)(?![+\\d])');
const OFF = /^\s*(off|closed)\b/;
const MONTHS = new RegExp('^\\s*(' + M + ')(?:\\s+(\\d{1,2})(?![:.\\d]))?(?:\\s*-\\s*(' + M + ')(?:\\s+(\\d{1,2})(?![:.\\d]))?)?\\s*:?\\s*');
const parsed = new Map();

function daySet(spec) {
  const out = new Array(7).fill(false);
  for (const part of spec.split(',')) {
    const p = part.trim();
    if (!p || p === 'PH' || p === 'SH') continue;              // public and school holidays: none fall in the weeks of the tour
    const m = /^(Mo|Tu|We|Th|Fr|Sa|Su)(?:\s*-\s*(Mo|Tu|We|Th|Fr|Sa|Su))?$/.exec(p);
    if (!m) return null;
    let a = DAY[m[1]];
    const b = m[2] ? DAY[m[2]] : a;
    for (;; a = (a + 1) % 7) { out[a] = true; if (a === b) break; }
  }
  return out;
}
function ranges(text) {
  const out = [];
  for (const part of text.split(',')) {
    const m = /(\d{1,2})[:.](\d{2})\s*-\s*(\d{1,2})[:.](\d{2})/.exec(part);
    if (!m) return null;
    const a = +m[1] * 60 + +m[2];
    let b = +m[3] * 60 + +m[4];
    if (a > 1440 || b > 1440) return null;
    if (b <= a) b += 1440;                                    // past midnight
    out.push([a, b]);
  }
  return out;
}

// -> { always } | { rules: [{ days: [7 booleans] | null, months: [m0, d0, m1, d1] | null, ranges: [[from, to] in minutes], off }] } | null
export function parseHours(oh) {
  if (typeof oh !== 'string') return null;
  if (parsed.has(oh)) return parsed.get(oh);
  const done = v => { parsed.set(oh, v); return v; };
  const s = oh.trim();
  if (!s || /^["']/.test(s)) return done(null);
  if (/^24\s*\/\s*7$/.test(s)) return done({ always: true });
  const sign = /^(\d{1,2})\s*-\s*(\d{1,2})\s*\(\s*(\d{1,2})\s*-\s*(\d{1,2})\s*\)$/.exec(s);       // as on a Norwegian shop door: 7-22 (8-20)
  if (sign) return done({ rules: [{ days: daySet('Mo-Fr'), months: null, ranges: [[sign[1] * 60, sign[2] * 60]] }, { days: daySet('Sa'), months: null, ranges: [[sign[3] * 60, sign[4] * 60]] }] });
  const rules = [];
  for (const chunk of s.split(';')) {
    let rest = chunk.trim();
    if (!rest || /^(SC|SH)\b/.test(rest) || /\bunknown$/.test(rest)) continue;
    let months = null;
    const mm = MONTHS.exec(rest);
    if (mm) { months = [MON[mm[1]], mm[2] ? +mm[2] : 1, MON[mm[3] || mm[1]], mm[4] ? +mm[4] : 31]; rest = rest.slice(mm[0].length); }
    let any = false;
    while (rest.trim()) {
      let days = null;
      const sel = SEL.exec(rest);
      if (sel) { days = daySet(sel[1].replace(/,\s*$/, '')); if (!days) return done(null); rest = rest.slice(sel[0].length); }
      const t = TIMES.exec(rest), o = OFF.exec(rest);
      let r;
      if (t) { const rg = ranges(t[1]); if (!rg) return done(null); r = { days, months, ranges: rg }; rest = rest.slice(t[0].length); }
      else if (o) { r = { days, months, ranges: [], off: true }; rest = rest.slice(o[0].length); }
      else if (days && !days.some(Boolean)) { rest = rest.replace(/^\s*[^\s,;]+/, '').replace(/^\s*,\s*/, ''); any = true; continue; }   // a rule for holidays only
      else if (days && !rest.trim()) r = { days, months, ranges: [[0, 1440]] };
      else return done(null);
      // hours without days mean every day; that is only safe to believe when nothing else has been said
      if (!days && !months && (rules.length || any) && !r.off) return done(null);
      if (!days || days.some(Boolean)) rules.push(r);
      any = true;
      rest = rest.replace(/^\s*,\s*/, '');
    }
    if (!any) { if (months) rules.push({ days: null, months, ranges: [[0, 1440]] }); else return done(null); }
  }
  return done(rules.length ? { rules } : null);
}

const inSeason = (q, m, d) => { const a = q[0] * 100 + q[1], b = q[2] * 100 + q[3], x = m * 100 + d; return a <= b ? x >= a && x <= b : x >= a || x <= b; };
function forDay(p, ymd) {
  if (p.always) return [[0, 1440]];
  const [y, mo, d] = ymd.split('-').map(Number);
  const w = (new Date(Date.UTC(y, mo - 1, d)).getUTCDay() + 6) % 7;
  let cur = [];                                               // a day that no rule names is a closed day
  for (const r of p.rules) {
    if (r.months && !inSeason(r.months, mo - 1, d)) continue;
    if (r.days && !r.days[w]) continue;
    cur = r.off ? [] : r.ranges;
  }
  return cur;
}
const prevDay = ymd => { const [y, m, d] = ymd.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10); };
export const clock = min => { const m = ((Math.round(min) % 1440) + 1440) % 1440; return min === 1440 ? '24:00' : String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
const short = min => { const m = min % 1440, h = min === 1440 ? 24 : Math.floor(m / 60); return m % 60 ? h + ':' + String(m % 60).padStart(2, '0') : String(h); };
const span = r => (r[0] === 0 && r[1] >= 1439 ? 'all day' : short(r[0]) + '–' + short(r[1]));

// The hours on one calendar day: null when unknown, else { closed, ranges, text } with text like "7–23".
export function hoursOn(oh, ymd) {
  const p = parseHours(oh);
  if (!p) return null;
  const rg = forDay(p, ymd);
  return { closed: !rg.length, ranges: rg, text: rg.length ? rg.map(span).join(', ') : 'closed' };
}
// Open at a time of day (minutes after midnight, Norwegian time) on a calendar day?
// null when unknown, else { open, closes (minutes, when open), opens (minutes, the next opening that day, when closed) }.
export function openAt(oh, ymd, min) {
  const p = parseHours(oh);
  if (!p) return null;
  for (const r of forDay(p, prevDay(ymd))) if (r[1] > 1440 && min < r[1] - 1440) return { open: true, closes: r[1] - 1440 };
  const today = forDay(p, ymd);
  for (const r of today) if (min >= r[0] && min < r[1]) return { open: true, closes: r[1] };
  const next = today.filter(r => r[0] > min).sort((a, b) => a[0] - b[0])[0];
  return { open: false, opens: next ? next[0] : null, closed: !today.length };
}
// The whole week in plain words: "Mon–Sat 7–23, Sun closed". null when unknown.
const NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export function weekText(oh, ymd = '2027-07-12') {          // a Monday inside the tour, so that seasonal hours read right
  const p = parseHours(oh);
  if (!p) return null;
  if (p.always) return 'Open all hours';
  const [y, m, d] = ymd.split('-').map(Number);
  const mon = Date.UTC(y, m - 1, d) - ((new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7) * 86400000;
  const per = NAMES.map((_, k) => { const rg = forDay(p, new Date(mon + k * 86400000).toISOString().slice(0, 10)); return rg.length ? rg.map(span).join(', ') : 'closed'; });
  if (per.every(t => t === per[0])) return per[0] === 'closed' ? 'Closed' : 'Every day ' + per[0];
  const out = [];
  for (let k = 0; k < 7;) {
    let j = k;
    while (j < 6 && per[j + 1] === per[k]) j++;
    out.push((j === k ? NAMES[k] : NAMES[k] + '–' + NAMES[j]) + ' ' + per[k]);
    k = j + 1;
  }
  return out.join(', ');
}
// Minutes after midnight, and the calendar day, of a moment in Norway.
const fOslo = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Oslo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
export function osloClock(date) {
  const q = {};
  for (const part of fOslo.formatToParts(date)) q[part.type] = part.value;
  return { ymd: `${q.year}-${q.month}-${q.day}`, min: (+q.hour % 24) * 60 + +q.minute };
}
