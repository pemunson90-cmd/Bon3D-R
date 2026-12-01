// Offline build using installed Node only. Reads campaign source; writes this subtree only.
import { readFile, writeFile, mkdir, access } from 'node:fs/promises';
import { dirname, resolve, relative, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { stripTypeScriptTypes } from 'node:module';

const lab = dirname(fileURLToPath(import.meta.url));
const root = resolve(lab, '../..');
const sources = new Map();
const slash = path => path.split(sep).join('/');
const exists = path => access(path).then(() => true, () => false);
const hash = text => createHash('sha256').update(text).digest('hex');
const isInside = (base, path) => path === base || path.startsWith(base + sep);

async function readSource(path) {
  if (!isInside(resolve(root, 'src'), path) && !isInside(lab, path)) throw new Error('Source outside allowed roots: ' + path);
  const raw = await readFile(path, 'utf8');
  sources.set(slash(relative(root, path)), { sha256: hash(raw), bytes: Buffer.byteLength(raw) });
  return extname(path) === '.ts' ? stripTypeScriptTypes(raw, { mode: 'strip' }) : raw;
}

async function resolveImport(from, specifier) {
  if (!specifier.startsWith('.')) throw new Error('Offline bundle disallows external import: ' + specifier);
  const base = resolve(dirname(from), specifier);
  for (const path of [base, base + '.ts', base + '.mjs', base + '.js']) if (await exists(path)) return path;
  throw new Error('Missing local module: ' + specifier + ' from ' + from);
}

async function bundle(entries) {
  const modules = new Map();
  async function visit(path) {
    const id = slash(relative(root, path));
    if (modules.has(id)) return id;
    modules.set(id, '');
    let source = await readSource(path);
    const pattern = /^import\s+\{([\s\S]*?)\}\s+from\s+['"]([^'"]+)['"];?\s*$/gm;
    const imports = [...source.matchAll(pattern)];
    for (const match of imports) {
      const dependency = await visit(await resolveImport(path, match[2]));
      const names = match[1].split(',').map(name => name.trim()).filter(Boolean).map(name => name.replace(/\s+as\s+/, ': ')).join(', ');
      source = source.replace(match[0], `const { ${names} } = __require(${JSON.stringify(dependency)});`);
    }
    const exported = [];
    source = source.replace(/^export\s+(class|function|const|let|var)\s+(\w+)/gm, (_, kind, name) => {
      exported.push([name, name]);
      return `${kind} ${name}`;
    });
    source = source.replace(/^export\s*\{([^}]+)\}\s*;?\s*$/gm, (_, list) => {
      for (const pair of list.split(',')) {
        const [local, external = local] = pair.trim().split(/\s+as\s+/);
        if (local) exported.push([external, local]);
      }
      return '';
    });
    if (/^\s*(import|export)\s/m.test(source)) throw new Error('Unsupported module syntax in ' + id);
    modules.set(id, `${source}\nObject.assign(__exports, { ${exported.map(([name, local]) => `${name}: ${local}`).join(', ')} });`);
    return id;
  }
  const ids = [];
  for (const entry of entries) ids.push(await visit(entry));
  const code = `const __modules = Object.create(null);\nconst __cache = Object.create(null);\nfunction __require(id) {\n  if (__cache[id]) return __cache[id];\n  const result = __cache[id] = {};\n  if (!__modules[id]) throw new Error('Missing bundled module ' + id);\n  __modules[id](result);\n  return result;\n}\n` + [...modules].map(([id, source]) => `__modules[${JSON.stringify(id)}] = function(__exports) {\n${source}\n};\n`).join('');
  return { code, ids, count: modules.size };
}

await mkdir(lab, { recursive: true });
await readSource(fileURLToPath(import.meta.url));
const baseline = await readSource(resolve(root, 'src/sim/save.ts'));
await writeFile(resolve(lab, 'baseline.mjs'), '// Generated from src/sim/save.ts by build.mjs. Do not edit.\n' + baseline);

const exportsByModule = {
  'src/sim/game.ts': ['Game'],
  'src/sim/player.ts': ['emptyInput', 'Player', 'TUNE'],
  'src/data/defs.ts': ['BONES', 'SKILLS', 'LORE', 'TUTORIALS'],
  'src/sim/level.ts': ['buildLevel', 'ZONE_NAMES'],
  'src/sim/rail.ts': ['STATIONS'],
  'src/sim/save.ts': ['MemoryKV', 'SAVE_KEY', 'BACKUP_KEY', 'CORRUPT_KEY', 'SCHEMA', 'validate', 'loadSave', 'writeSave', 'clearSave'],
};
const runtime = await bundle(Object.keys(exportsByModule).map(path => resolve(root, path)));
const runtimeExports = Object.entries(exportsByModule).flatMap(([id, names]) => names.map(name => `export const ${name} = __require(${JSON.stringify(id)}).${name};`)).join('\n');
await writeFile(resolve(lab, 'runtime.mjs'), '// Generated actual Bon3D simulation. No browser storage or game entry point.\n' + runtime.code + runtimeExports + '\n');
console.log(`Generated actual simulation from ${runtime.count} local modules.`);

const htmlPath = resolve(lab, 'index.html');
const appPath = resolve(lab, 'app.mjs');
let artifact = null;
if (await exists(htmlPath) && await exists(appPath)) {
  const page = await readSource(htmlPath);
  const marker = /<script\s+type=["']module["']\s+src=["']\.\/app\.mjs["']\s*>\s*<\/script>/;
  if (!marker.test(page)) throw new Error('index.html must contain <script type="module" src="./app.mjs"></script>');
  const app = await bundle([appPath]);
  const script = ('(() => {\n' + app.code + `\n__require(${JSON.stringify(app.ids[0])});\n})();`).replace(/<\/script/gi, '<\\/script');
  const output = page.replace(marker, () => '<script>\n' + script + '\n</script>');
  await mkdir(resolve(lab, 'dist'), { recursive: true });
  await writeFile(resolve(lab, 'dist/Bon3D-Save-Lab.html'), output);
  artifact = { path: 'dist/Bon3D-Save-Lab.html', bytes: Buffer.byteLength(output), sha256: hash(output) };
  console.log(`Packaged offline page: ${Buffer.byteLength(output)} bytes; SHA256 ${hash(output)}.`);
}
await writeFile(resolve(lab, 'SOURCE-MANIFEST.json'), JSON.stringify({ tool: 'Node ' + process.version + ' built-in TypeScript stripping', artifact, sources: Object.fromEntries([...sources].sort(([a], [b]) => a.localeCompare(b))) }, null, 2) + '\n');
