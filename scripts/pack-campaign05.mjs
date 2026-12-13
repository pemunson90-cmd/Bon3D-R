import { lstatSync } from 'node:fs';
import { link, mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const root = fileURLToPath(new URL('../', import.meta.url));
const campaign = process.argv[2] ?? '05';
if (!['05', '06', '07', '08', '09', '10', '11', '12', '13', '14', '15', '16', '17', '18', '19', '20', '21', '22', '23', '24', '25', '26', '27', '28', '29', '30', '31', '32', '33', '34', '35', '36', '37', '38', '39', '40', '41', '42', '43', '44', '45', '46', '47'].includes(campaign)) throw new Error('Unknown campaign package identity.');
const date = ['46','47'].includes(campaign) ? '20261212' : ['15', '16', '17', '18', '19', '20', '21', '22', '23', '24', '25', '26', '27', '28', '29', '30', '31', '32', '33', '34', '35', '36', '37', '38', '39', '40', '41', '42', '43', '44', '45'].includes(campaign) ? '20261211' : '20261210';
const outputDir = join(root, 'build');
const outputName = `Bon3D-R-Connected-Campaign-${campaign}-${date}.html`;
const review = process.argv[3] === '--local-cut';
const sourceHtml = await readFile(join(root, 'index.html'), 'utf8');
if (!sourceHtml.includes(`<title>Bon3D/R | Connected campaign ${campaign} ${date}</title>`)) {
  throw new Error(`The checkout does not match Campaign${campaign}.`);
}

const output = join(outputDir, outputName);
if (!review && lstatSync(output, { throwIfNoEntry: false })) {
  throw new Error(`Candidate already exists: ${output}`);
}

const stagingRoot = join(root, `.campaign${campaign}-staging`);
await mkdir(stagingRoot, { recursive: true });
const staging = await mkdtemp(join(stagingRoot, 'package-'));
console.log(`Campaign${campaign} staging: ${staging}`);

const result = await build({
  root,
  configFile: false,
  base: './',
  build: {
    outDir: staging,
    emptyOutDir: false,
    target: 'es2022',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 4000,
    modulePreload: false,
  },
});

if (Array.isArray(result) || !result.output) {
  throw new Error('Expected one offline build output.');
}

const bundle = result.output;
const entry = bundle.find(file => file.type === 'chunk' && file.isEntry);
const stylesheet = bundle.find(file => file.type === 'asset' && file.fileName.endsWith('.css'));
if (bundle.length !== 3 || !entry || !stylesheet || !bundle.some(file => file.fileName === 'index.html')
  || entry.imports.length || entry.dynamicImports.length) {
  throw new Error('Expected an HTML page, a self-contained script and one stylesheet.');
}

let html = await readFile(join(staging, 'index.html'), 'utf8');
const scriptTag = /<script type="module"[^>]* src="\.\/([^"]+)"[^>]*><\/script>/;
const styleTag = /<link rel="stylesheet"[^>]* href="\.\/([^"]+)"[^>]*>/;
if (scriptTag.exec(html)?.[1] !== entry.fileName || styleTag.exec(html)?.[1] !== stylesheet.fileName) {
  throw new Error('The HTML references an unexpected script or stylesheet.');
}

const [script, css] = await Promise.all([
  readFile(join(staging, entry.fileName), 'utf8'),
  readFile(join(staging, stylesheet.fileName), 'utf8'),
]);
if (/<\/style/i.test(css)) throw new Error('The stylesheet contains an HTML closing tag.');
html = html
  .replace(scriptTag, () => `<script type="module">\n${script.replace(/<\/script/gi, '<\\/script')}\n</script>`)
  .replace(styleTag, () => `<style>\n${css}\n</style>`);

const threeLicense = await readFile(join(root, 'node_modules', 'three', 'LICENSE'), 'utf8');
if (threeLicense.includes('-->')) throw new Error('The dependency notice cannot be embedded as an HTML comment.');
html = html.replace(/<\/html>\s*$/i, () => `<!-- Three.js license\n${threeLicense}\n-->\n</html>`);

const stagedOutput = join(staging, outputName);
await writeFile(stagedOutput, html, { flag: 'wx' });
await mkdir(outputDir, { recursive: true });
// A hard link publishes the completed file atomically and fails if another run won.
// Keep the staging copy and all previous candidates.
if (!review) await link(stagedOutput, output);
console.log(`Wrote ${review ? stagedOutput : output} (${Buffer.byteLength(html)} bytes).`);
