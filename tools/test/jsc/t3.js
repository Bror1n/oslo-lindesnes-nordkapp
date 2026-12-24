import './shim.js';
const J = '../../../app/js/';
// state: damaged storage and backups
__store['olnk.v1'] = JSON.stringify({ variants: ['mountains', 7, 'x'.repeat(80), 'mountains'], gravel: 'yes', base: 'mars', cats: { food: 'no', camp: false, zzz: true }, start: 'garbage',
  rest: ['Berkåk – Trondheim', 'Haugastøl – Flåm (Rallarvegen)', 'Tromsø', 5], done: { 'Oslo – Tønsberg': '2027-07-07', 'bad': 'x' }, notes: { a: 'hello', b: 7, c: '  ' }, speed: { flat: 900, climb: 'fast', gravel: 0.8, startHour: 9.4 }, extra: 1 });
const St = await import(J + 'state.js');
const S = St.S;
print('loaded from damaged storage:', JSON.stringify({ variants: S.variants, gravel: S.gravel, base: S.base, food: S.cats.food, camp: S.cats.camp, zzz: S.cats.zzz, start: S.start, rest: S.rest, done: S.done, notes: S.notes, speed: S.speed, extra: S.extra }));
for (const bad of ['not json', '[]', '{"app":"other","state":{}}', '{"app":"oslo-lindesnes-nordkapp","state":[1,2]}', '{"app":"oslo-lindesnes-nordkapp"}']) {
  try { St.readBackup(bad); print('ACCEPTED?!', bad); } catch (e) { print('rejected:', bad.slice(0, 40), '->', e.message); }
}
St.importState(St.readBackup(JSON.stringify({ app: 'oslo-lindesnes-nordkapp', state: { variants: ['nope', 'geiranger'], start: '0002-07-07', rest: null, speed: { flat: 20 }, notes: { 'Oslo – Tønsberg': 'Sleep at the fjord' } } })).state);
try { St.importState('a string, not a backup'); print('ACCEPTED A STRING?!'); } catch (e) { print('a string is refused:', e.message); }
print('after restore:', JSON.stringify({ variants: S.variants, start: S.start, rest: S.rest, speed: S.speed, notes: S.notes, gravel: S.gravel }));
const { D, loadRoute, sequence } = await import(J + 'data.js');
const { A } = await import(J + 'app.js');
const { calendar } = await import(J + 'plan.js');
await loadRoute();
A.seq = sequence(S.variants, S.gravel);
try { A.cal = calendar(A.seq); print('calendar ok with restored state, days', A.cal.length, 'first', A.cal[0].date); } catch (e) { print('CALENDAR THROWS', e); }
// hash
St.writeHash(12); print('hash:', __url);
S.variants = []; S.gravel = false; St.writeHash(null); print('hash defaults:', __url);
location.hash = '#v=main&g=0&s=12'; print('read:', JSON.stringify(St.readHash()));
location.hash = '#v=mountains,havoysund&g=1&s=abc'; print('read:', JSON.stringify(St.readHash()));
location.hash = '#s=5'; print('read old link:', JSON.stringify(St.readHash()));
location.hash = ''; print('read empty:', JSON.stringify(St.readHash()));
// a plan link pasted as text, with words around it
{ let bad = 0; const eq = (n, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) { bad++; print('FAIL', n, JSON.stringify(got)); } };
  const L = 'https://example.org/app/#v=main&g=0&d=2027-07-06&r=Fl%C3%A5m%7CTrondheim';
  eq('a clean link', St.readHash(L), { variants: [], gravel: false, start: '2027-07-06', rest: ['Flåm', 'Trondheim'] });
  eq('a full stop after it', St.readHash(L + '.').rest, ['Flåm', 'Trondheim']);
  eq('words after it', St.readHash(L + ' see you there').rest, ['Flåm', 'Trondheim']);
  eq('a # before it', St.readHash('Plan #2: ' + L).start, '2027-07-06');
  eq('in brackets', St.readHash('(' + L + ')').rest, ['Flåm', 'Trondheim']);
  eq('no link at all', St.readHash('hello'), {});
  eq('another site with a #', St.readHash('https://example.org/page#top'), {});
  print(bad ? bad + ' FAILED (pasted links)' : 'pasted links: ok'); }
