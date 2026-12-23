// What the app is showing right now. main.js keeps it up to date; the views read it.
export const A = {
  seq: [],        // stages of the chosen route, see data.sequence()
  cal: [],        // the same stages with dates and rest days, see plan.calendar()
  sel: null,      // index into seq of the open stage, or null
  view: 'route',
  gps: null,      // last position { lat, lon, acc, i, km, off } once located
  track: 'off',   // GPS tracking: off | waiting | lock (the map follows) | background | error
  follow: false,
};
