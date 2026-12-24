import './shim.js';
const J = '../../../app/js/';
const { D, P, loadRoute, loadPois, sequence } = await import(J + 'data.js');
const { S } = await import(J + 'state.js');
const { A } = await import(J + 'app.js');
const { calendar, clockAt } = await import(J + 'plan.js');
const { dayNotes } = await import(J + 'roadbook.js');
await loadRoute(); await loadPois();
for (const [v, g] of [[[], false], [['mountains'], false]]) {
  A.seq = sequence(v, g); A.cal = calendar(A.seq);
  print('=== route', v.join('+') || 'main');
  let n = 0;
  for (const it of A.seq) {
    const day = { ymd: it.date, km: it.st.km, clockAt: km => clockAt(it.st, it.date, km) };
    const notes = dayNotes(it.st, day, D.notes[it.st.name] || []);
    if (notes.length) { n += notes.length; print(`${it.n}. ${it.st.name} (${it.date})`); notes.forEach(x => print('     - ' + x.text)); }
  }
  print(n, 'notes');
}
