// Загружает ядро игры (src/js/00…45) в одну область без браузера — для проверок в Node.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const SRC = path.join(__dirname, '..', 'src', 'js');
// extra: ещё файлы позже 45-го (в них — только то, что считается без экрана), pre — чего им не хватает
function load(upto, extra, pre) {
  const files = fs.readdirSync(SRC).filter((f) => /^\d\d[a-z]?-.*\.js$/.test(f) && parseInt(f) <= (upto || 45)).sort();
  const code = files.map((f) => fs.readFileSync(path.join(SRC, f), 'utf8')).join('\n;\n') + '\n;\n' + (pre || '') + '\n;\n' + (extra || []).map((f) => fs.readFileSync(path.join(SRC, f), 'utf8')).join('\n;\n');
  const ls = new Map(); // хранилище — в памяти
  const ctx = { localStorage: { getItem: (k) => (ls.has(k) ? ls.get(k) : null), setItem: (k, v) => ls.set(k, String(v)), removeItem: (k) => ls.delete(k) }, console, performance: { now: () => Date.now() }, btoa: (s) => Buffer.from(s, 'binary').toString('base64'), atob: (s) => Buffer.from(s, 'base64').toString('binary') };
  vm.createContext(ctx);
  const names = new Set([...code.matchAll(/^(?:const|let|async function|function|class)\s+([A-Za-z_$][\w$]*)/gm)].map((m) => m[1]));
  for (const line of code.split('\n')) if (/^(const|let) /.test(line)) for (const m of line.matchAll(/,\s*([A-Za-z_$][\w$]*)\s*=[^=]/g)) names.add(m[1]);
  vm.runInContext(code, ctx, { filename: 'core.js' });
  return vm.runInContext('(() => { const o = {}; for (const n of ' + JSON.stringify([...names]) + ') { try { o[n] = eval(n); } catch (e) { /* не имя */ } } return o; })()', ctx);
}
module.exports = { load };
