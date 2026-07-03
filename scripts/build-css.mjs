import { existsSync, mkdirSync, readdirSync, watch, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as sass from 'sass';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const themeRoot = path.resolve(scriptDir, '..');
const scssRoot = path.join(themeRoot, 'assets', 'scss');
const watchMode = process.argv.includes('--watch') || process.argv.includes('-w');

if (watchMode) {
  buildSafely();
  watchScss();
} else {
  build();
}

function build() {
  const entries = [
    {
      source: path.join(scssRoot, 'main.scss'),
      output: path.join(themeRoot, 'css', 'main.min.css')
    },
    ...pageEntries()
  ];

  for (const entry of entries) {
    const result = sass.compile(entry.source, {
      loadPaths: [scssRoot],
      sourceMap: false,
      style: 'compressed'
    });

    mkdirSync(path.dirname(entry.output), { recursive: true });
    writeFileSync(entry.output, result.css);
  }

  console.log(`Built ${entries.length} minified CSS files.`);
}

function buildSafely() {
  try {
    build();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
  }
}

function watchScss() {
  let rebuildTimer;

  console.log('Watching assets/scss for changes. Press Ctrl+C to stop.');

  watch(scssRoot, { recursive: true }, (_eventType, filename) => {
    if (filename && !filename.endsWith('.scss')) {
      return;
    }

    clearTimeout(rebuildTimer);
    rebuildTimer = setTimeout(buildSafely, 120);
  });
}

function pageEntries() {
  const pageDir = path.join(scssRoot, 'pages');

  if (!existsSync(pageDir)) {
    return [];
  }

  return readdirSync(pageDir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.scss') && !entry.name.startsWith('_'))
    .map((entry) => {
      const name = entry.name.replace(/\.scss$/, '');

      return {
        source: path.join(pageDir, entry.name),
        output: path.join(themeRoot, 'css', 'pages', `${name}.min.css`)
      };
    });
}
