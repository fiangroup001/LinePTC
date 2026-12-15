import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';
import JavaScriptObfuscator from 'javascript-obfuscator';
import { minify as minifyHtml } from 'html-minifier-terser';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');
const SRC_DIR = path.join(PROJECT_ROOT, 'client');
const OUT_DIR = path.join(PROJECT_ROOT, 'dist', 'public');

const JS_ENTRYPOINTS = [
  'auth.js',
  'app.js',
  'login.js',
  'proposal.js',
  'tailwind-config.js'
];

const HTML_FILES = [
  'index.html',
  'login.html',
  'proposal.html'
];

const STATIC_ASSETS = [
  'campus.jpg',
  'institution.css',
  'manifest.json',
  'favicon.png',
  'logo.png',
  'apple-touch-icon.png',
  'icon-192.png',
  'icon-512.png'
];

const OBFUSCATOR_OPTIONS = {
  compact: true,
  controlFlowFlattening: false,
  deadCodeInjection: false,
  debugProtection: false,
  disableConsoleOutput: false,
  identifierNamesGenerator: 'hexadecimal',
  log: false,
  numbersToExpressions: false,
  renameGlobals: false,
  selfDefending: false,
  simplify: true,
  splitStrings: false,
  stringArray: true,
  stringArrayCallsTransform: true,
  stringArrayEncoding: ['base64'],
  stringArrayIndexShift: true,
  stringArrayRotate: true,
  stringArrayShuffle: true,
  stringArrayWrappersCount: 1,
  stringArrayWrappersType: 'variable',
  stringArrayThreshold: 0.75,
  unicodeEscapeSequence: false
};

async function buildJavaScript() {
  for (const entry of JS_ENTRYPOINTS) {
    const entryPath = path.join(SRC_DIR, entry);
    if (!fs.existsSync(entryPath)) {
      throw new Error(`Missing JS entrypoint: ${entryPath}`);
    }

    const result = await esbuild.build({
      entryPoints: [entryPath],
      bundle: true,
      minify: true,
      sourcemap: false,
      format: 'iife',
      target: ['es2020'],
      legalComments: 'none',
      drop: ['console', 'debugger'],
      write: false
    });

    const bundledCode = result.outputFiles[0].text;
    const obfuscated = JavaScriptObfuscator.obfuscate(bundledCode, OBFUSCATOR_OPTIONS);
    const outPath = path.join(OUT_DIR, entry);
    fs.writeFileSync(outPath, obfuscated.getObfuscatedCode(), 'utf8');
  }
}

async function buildHtml() {
  for (const file of HTML_FILES) {
    const srcPath = path.join(SRC_DIR, file);
    if (!fs.existsSync(srcPath)) {
      throw new Error(`Missing HTML file: ${srcPath}`);
    }

    const rawHtml = fs.readFileSync(srcPath, 'utf8');
    const minified = await minifyHtml(rawHtml, {
      collapseWhitespace: true,
      removeComments: true,
      removeRedundantAttributes: false,
      removeScriptTypeAttributes: true,
      removeStyleLinkTypeAttributes: true,
      minifyCSS: true,
      minifyJS: false
    });

    const outPath = path.join(OUT_DIR, file);
    fs.writeFileSync(outPath, minified, 'utf8');
  }
}

function copyStaticAssets() {
  for (const asset of STATIC_ASSETS) {
    const srcPath = path.join(SRC_DIR, asset);
    if (fs.existsSync(srcPath)) {
      fs.copyFileSync(srcPath, path.join(OUT_DIR, asset));
    }
  }
}

async function main() {
  fs.rmSync(OUT_DIR, { recursive: true, force: true });
  fs.mkdirSync(OUT_DIR, { recursive: true });

  await buildJavaScript();
  await buildHtml();
  copyStaticAssets();

  const generatedFiles = fs.readdirSync(OUT_DIR).sort();
  process.stdout.write(`Built ${generatedFiles.length} files to ${OUT_DIR}: ${generatedFiles.join(', ')}\n`);
}

main().catch((err) => {
  process.stderr.write(`Build failed: ${err.stack || err.message}\n`);
  process.exit(1);
});
