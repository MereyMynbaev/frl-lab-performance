// Sizes of the production bundle in ./dist (raw, gzip, brotli) and what the first page load downloads.
// Usage: npm run build && node perf/bundle-stats.mjs --label baseline
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { brotliCompressSync, gzipSync } from 'node:zlib';
import { args } from './lib.mjs';

const opt = args({ label: 'baseline' });
const dir = 'dist/assets';
const kb = (n) => Math.round((n / 1024) * 10) / 10;
const files = readdirSync(dir)
  .filter((f) => f.endsWith('.js') || f.endsWith('.css'))
  .map((f) => {
    const buf = readFileSync(`${dir}/${f}`);
    return { file: f, rawKb: kb(buf.length), gzipKb: kb(gzipSync(buf, { level: 9 }).length), brotliKb: kb(brotliCompressSync(buf).length) };
  })
  .sort((a, b) => b.rawKb - a.rawKb);

const html = readFileSync('dist/index.html', 'utf8');
const initialNames = [...html.matchAll(/(?:src|href)="\/assets\/([^"]+\.(?:js|css))"/g)].map((m) => m[1]);
const initial = files.filter((f) => initialNames.includes(f.file));
const sum = (xs, k) => Math.round(xs.reduce((a, f) => a + f[k], 0) * 10) / 10;
const js = files.filter((f) => f.file.endsWith('.js'));
const initialJs = initial.filter((f) => f.file.endsWith('.js'));

const out = {
  label: opt.label,
  jsChunks: js.length,
  totalJs: { rawKb: sum(js, 'rawKb'), gzipKb: sum(js, 'gzipKb'), brotliKb: sum(js, 'brotliKb') },
  initialJs: { files: initialJs.map((f) => f.file), rawKb: sum(initialJs, 'rawKb'), gzipKb: sum(initialJs, 'gzipKb'), brotliKb: sum(initialJs, 'brotliKb') },
  files,
};
writeFileSync(`perf/results/${opt.label}-bundle.json`, JSON.stringify(out, null, 2));
console.log(`[${opt.label}] ${js.length} JS chunks; initial JS ${out.initialJs.rawKb} kB raw / ${out.initialJs.gzipKb} kB gzip; total ${out.totalJs.rawKb} kB raw`);
