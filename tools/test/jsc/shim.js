// minimal browser shims for running the app's pure logic under jsc
const BASE = 'app/';          // run from the folder that holds app/:  jsc -m tools/test/jsc/t_hours.js
globalThis.window = globalThis;
globalThis.fetch = async (u) => ({ ok: true, status: 200, json: async () => JSON.parse(read(BASE + u)) });
globalThis.location = { hash: '', pathname: '/app/', search: '', href: 'http://x/app/' };
globalThis.history = { replaceState(a, b, u) { globalThis.__url = u; } };
globalThis.navigator = { onLine: true, userAgent: 'jsc' };
globalThis.matchMedia = () => ({ matches: true, addEventListener() {}, removeEventListener() {} });
globalThis.innerHeight = 812; globalThis.innerWidth = 375;
globalThis.addEventListener = () => {};
globalThis.document = { getElementById: () => null, createElement: () => ({ getContext: () => null, style: {} }), addEventListener() {}, querySelectorAll: () => [], querySelector: () => null, body: { contains: () => true } };
globalThis.console = { log: print, warn: print, error: print };
const store = {};
globalThis.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
globalThis.__store = store;
