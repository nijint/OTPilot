const esbuild = require('esbuild');
const fs = require('fs');
const path = require('path');

const outDir = 'dist';

if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir);
}

// Copy static files
const staticFiles = [
  'manifest.json',
  'src/popup/index.html',
  'src/popup/style.css',
  'src/settings/index.html',
  'src/settings/style.css',
  'src/settings/options.html',
  'src/assets'
];

function copyFile(src, dest) {
  if (fs.existsSync(src)) {
    const destDir = path.dirname(dest);
    if (!fs.existsSync(destDir)) {
      fs.mkdirSync(destDir, { recursive: true });
    }
    const stat = fs.statSync(src);
    if (stat.isDirectory()) {
      fs.mkdirSync(dest, { recursive: true });
      for (const file of fs.readdirSync(src)) {
        copyFile(path.join(src, file), path.join(dest, file));
      }
    } else {
      fs.copyFileSync(src, dest);
    }
  }
}

staticFiles.forEach(file => {
  copyFile(file, path.join(outDir, file.replace('src/', '')));
});

// Build TS files
esbuild.build({
  entryPoints: [
    'src/background/index.ts',
    'src/content/index.ts',
    'src/popup/index.ts',
    'src/settings/index.ts'
  ],
  bundle: true,
  outdir: outDir,
  target: ['chrome110'],
  format: 'iife',
  sourcemap: true,
  minify: process.argv.includes('--minify'),
}).catch(() => process.exit(1));
