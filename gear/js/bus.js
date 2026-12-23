// Tiny event bus. Modules talk through events so that none of them needs to import the others.
const handlers = new Map();
export const bus = {
  on(type, fn) { (handlers.get(type) || handlers.set(type, []).get(type)).push(fn); },
  emit(type, detail) { (handlers.get(type) || []).forEach(fn => { try { fn(detail); } catch (e) { console.error(type, e); } }); },
};
