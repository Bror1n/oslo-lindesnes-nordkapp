// Brings a page up to date without replacing what is the same, so that a tap, the keyboard, an open menu or the scroll
// position survives a redraw. Rows carry data-k, and keep their identity when others come or go.
export function morph(el, html) { const t = document.createElement('template'); t.innerHTML = html; kids(el, t.content); }
const key = n => (n.nodeType === 1 ? n.dataset.k : undefined);
const same = (a, b) => a.nodeType === b.nodeType && a.nodeName === b.nodeName && key(a) === key(b) && (a.nodeType !== 1 || a.id === b.id);
function kids(from, to) {
  const wanted = new Set([...to.childNodes].map(key).filter(Boolean)); let x = from.firstChild;
  for (const y of [...to.childNodes]) {
    while (x && key(x) && !wanted.has(key(x))) { const gone = x; x = x.nextSibling; gone.remove(); }
    let hit = x && same(x, y) ? x : key(y) ? [...from.children].find(c => same(c, y)) : null;
    if (hit) { if (hit !== x) from.insertBefore(hit, x); else x = x.nextSibling; one(hit, y); } else if (x && !key(x) && !key(y)) { const old = x; x = x.nextSibling; old.replaceWith(y); } else from.insertBefore(y, x);
  }
  while (x) { const gone = x; x = x.nextSibling; gone.remove(); }
}
function one(a, b) {
  if (a.nodeType === 3) { if (a.data !== b.data) a.data = b.data; return; } if (a.nodeType !== 1) return;
  for (const { name } of [...a.attributes]) if (!b.hasAttribute(name) && name !== 'tabindex') a.removeAttribute(name);
  for (const { name, value } of b.attributes) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
  const busy = document.activeElement === a;
  if (a.nodeName === 'TEXTAREA') { if (!busy && a.value !== b.value) a.value = b.value; return; }
  kids(a, b);
  if (a.nodeName === 'INPUT' && !(a.form && a.type === 'text')) {          // what you are writing in an “Add a thing” field is yours until you press Add
    if (a.type === 'checkbox') a.checked = b.checked; else if (a.type !== 'file' && !busy && a.value !== b.value) a.value = b.value; }
  if (a.nodeName === 'SELECT' && a.value !== b.value) a.value = b.value;
}
