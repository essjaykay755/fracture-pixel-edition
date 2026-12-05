// Zero-dependency Single-File HTML Production Bundler for FRACTURE — Between Two Worlds.
// Recursively collects all ES modules from src/main.js, transforms them into isolated
// closure-scoped module factories (preventing any cross-module name collisions),
// and emits a 100% self-contained production file at dist/fracture.html!

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SRC_ENTRY = path.join(ROOT, 'src', 'main.js');
const DIST_DIR = path.join(ROOT, 'dist');
const DIST_HTML = path.join(DIST_DIR, 'fracture.html');

function normId(absPath) {
  return path.relative(ROOT, absPath).replace(/\\/g, '/');
}

const visited = new Map();

function collectModule(absPath) {
  const id = normId(absPath);
  if (visited.has(id)) return;
  const raw = fs.readFileSync(absPath, 'utf8');
  const dir = path.dirname(absPath);

  const deps = [];
  // Transform ES Module imports -> __req("src/...")
  let code = raw.replace(
    /import\s*\{([\s\S]*?)\}\s*from\s*['"](.+?)['"];?/g,
    (_, names, spec) => {
      const targetAbs = path.resolve(dir, spec);
      const targetId = normId(targetAbs);
      deps.push(targetAbs);
      // Support `as` aliases cleanly: `a as b` -> `a: b`
      const destruct = names.replace(/\bas\b/g, ':');
      return `const {${destruct}} = __req(${JSON.stringify(targetId)});`;
    }
  );

  // Transform exports -> __exp.<name> = ...
  const exportedNames = [];
  code = code.replace(/export\s+function\s+([A-Za-z0-9_$]+)/g, (_, name) => {
    exportedNames.push(name);
    return `function ${name}`;
  });
  code = code.replace(/export\s+class\s+([A-Za-z0-9_$]+)/g, (_, name) => {
    exportedNames.push(name);
    return `class ${name}`;
  });
  code = code.replace(/export\s+(const|let|var)\s+([A-Za-z0-9_$]+)/g, (_, kw, name) => {
    exportedNames.push(name);
    return `${kw} ${name}`;
  });

  if (exportedNames.length > 0) {
    code += '\n' + exportedNames.map((n) => `__exp.${n} = ${n};`).join('\n');
  }

  visited.set(id, code);
  for (const dep of deps) {
    collectModule(dep);
  }
}

collectModule(SRC_ENTRY);

const moduleEntries = [];
for (const [id, code] of visited.entries()) {
  moduleEntries.push(`${JSON.stringify(id)}: function(__req, __exp) {\n${code}\n}`);
}

const bundleJs = `(function() {
  "use strict";
  const __modules = {\n${moduleEntries.join(',\n')}\n  };
  const __cache = {};
  function __req(id) {
    if (__cache[id]) return __cache[id].exports;
    const fn = __modules[id];
    if (!fn) throw new Error("Missing bundled module: " + id);
    const mod = { exports: {} };
    __cache[id] = mod;
    fn(__req, mod.exports);
    return mod.exports;
  }
  __req("src/main.js");
})();`;

// Escape closing script tags inside JS strings just in case
const safeJs = bundleJs.replace(/<\/script>/gi, '<\\/script>');

const template = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const outHtml = template.replace(
  /<script\s+type="module"\s+src="\.\/src\/main\.js"><\/script>/,
  `<script>\n${safeJs}\n</script>`
);

fs.mkdirSync(DIST_DIR, { recursive: true });
fs.writeFileSync(DIST_HTML, outHtml, 'utf8');

const sizeKb = (Buffer.byteLength(outHtml, 'utf8') / 1024).toFixed(1);
console.log(`Built self-contained production HTML: ${DIST_HTML} (${visited.size} modules, ${sizeKb} KB)`);
