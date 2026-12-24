import './shim.js';
const J = '../../../app/js/';
const { D, P, loadRoute, loadPois, sequence } = await import(J + 'data.js');
const { A } = await import(J + 'app.js');
const { calendar } = await import(J + 'plan.js');
const { nightSpots } = await import(J + 'ahead.js');
await loadRoute(); await loadPois();
A.seq = sequence(['mountains'], false); A.cal = calendar(A.seq);          // the inland route: the stage numbers these tests were written with
let none = 0;
for (let i = 0; i < A.seq.length; i++) {
  const n = nightSpots(i);
  if (!n.length) none++;
  if ([0, 8, 11, 23, 36, 38].includes(i) || !n.length) print(`${A.seq[i].n}. ${A.seq[i].st.to}: ${n.length}  ` + n.slice(0, 4).map(o => `${o.t} [${o.k}, ${o.where}]`).join(' | '));
}
print('stages with nothing near the end:', none);
