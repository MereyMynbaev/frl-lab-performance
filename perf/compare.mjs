// Builds the before/after comparison table (perf/RESULTS.md, perf/results/comparison.json)
// and the charts used in the report (perf/charts/*.png). Usage: node perf/compare.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import puppeteer from 'puppeteer-core';
import { chromePath } from './lib.mjs';

const load = (f) => JSON.parse(readFileSync(`perf/results/${f}.json`, 'utf8'));
const B = load('baseline');
const O = load('optimized');
const BL = load('baseline-lighthouse');
const OL = load('optimized-lighthouse');
const BB = load('baseline-bundle');
const OB = load('optimized-bundle');
const AM = load('ablation-memo');
const AV = load('ablation-virtual');

// [group, metric, unit, baseline, optimized, higherIsBetter]
const rows = [
  ['Rendering (React Profiler, 10 000 records)', 'React render time on mount', 'ms', B.summary.load.mountRenderMs, O.summary.load.mountRenderMs],
  ['', 'Time until the table is rendered (from navigation)', 'ms', B.summary.load.tableReadyMs, O.summary.load.tableReadyMs],
  ['', 'Main-thread blocking time while loading', 'ms', B.summary.load.loadBlockingMs, O.summary.load.loadBlockingMs],
  ['', 'Row components rendered while idle (5 s)', '', B.summary.idle.rowRenders, O.summary.idle.rowRenders],
  ['', 'Main-thread blocking time while idle (5 s)', 'ms', B.summary.idle.blockingMs, O.summary.idle.blockingMs],
  ['', 'Row renders while typing "bologna" (7 keys)', '', B.summary.search.rowRenders, O.summary.search.rowRenders],
  ['', 'React render time while typing (7 keys)', 'ms', B.summary.search.renderMs, O.summary.search.renderMs],
  ['', 'Row renders after selecting a row', '', B.summary.select.rowRenders, O.summary.select.rowRenders],
  ['Responsiveness (Event Timing)', 'Search: worst keystroke latency (INP-like)', 'ms', B.summary.search.maxInteractionMs, O.summary.search.maxInteractionMs],
  ['', 'Search: mean keystroke latency', 'ms', B.summary.search.meanInteractionMs, O.summary.search.meanInteractionMs],
  ['', 'Sort by waiting time: click latency', 'ms', B.summary.sort.maxInteractionMs, O.summary.sort.maxInteractionMs],
  ['', 'Select a row: click latency', 'ms', B.summary.select.maxInteractionMs, O.summary.select.maxInteractionMs],
  ['', 'Method filter: input latency', 'ms', B.summary.filter.maxInteractionMs, O.summary.filter.maxInteractionMs],
  ['', 'Scrolling the table: frames per second', 'fps', B.summary.scroll.fps, O.summary.scroll.fps, true],
  ['', 'Scrolling: frames longer than 50 ms (of 180)', '', B.summary.scroll.jankyFrames, O.summary.scroll.jankyFrames],
  ['Memory / DOM', 'DOM elements on the page', '', B.summary.load.domNodes, O.summary.load.domNodes],
  ['', 'JS heap after GC (end of session)', 'MB', B.summary.memory.jsHeapMb, O.summary.memory.jsHeapMb],
  ['Lighthouse (desktop)', 'Training log: Performance score', '', BL.trainingLog.metrics.score, OL.trainingLog.metrics.score, true],
  ['', 'Training log: Total Blocking Time', 'ms', BL.trainingLog.metrics.tbtMs, OL.trainingLog.metrics.tbtMs],
  ['', 'Training log: Speed Index', 'ms', BL.trainingLog.metrics.siMs, OL.trainingLog.metrics.siMs],
  ['', 'Training log: main-thread work', 'ms', BL.trainingLog.metrics.mainThreadMs, OL.trainingLog.metrics.mainThreadMs],
  ['', 'User flow (search, sort, select): INP', 'ms', BL.flow.metrics.inpMs, OL.flow.metrics.inpMs],
  ['', 'User flow: Total Blocking Time', 'ms', BL.flow.metrics.tbtMs, OL.flow.metrics.tbtMs],
  ['Loading (bundle)', 'Initial JS, raw', 'kB', BB.initialJs.rawKb, OB.initialJs.rawKb],
  ['', 'Initial JS, gzip', 'kB', BB.initialJs.gzipKb, OB.initialJs.gzipKb],
  ['', 'JS chunks produced by the build', '', BB.jsChunks, OB.jsChunks, null],
  ['', 'Login page (mobile preset): JS transferred', 'kB', BL.loginMobile.metrics.jsTransferKb, OL.loginMobile.metrics.jsTransferKb],
  ['', 'Login page (mobile preset): JS boot-up time', 'ms', BL.loginMobile.metrics.bootupMs, OL.loginMobile.metrics.bootupMs],
  ['', 'Login page (mobile preset): Total Blocking Time', 'ms', BL.loginMobile.metrics.tbtMs, OL.loginMobile.metrics.tbtMs],
  ['', 'Login page (mobile preset): LCP', 'ms', BL.loginMobile.metrics.lcpMs, OL.loginMobile.metrics.lcpMs],
];

const fmt = (x) => (x === null || x === undefined ? '—' : Math.abs(x) >= 100 ? Math.round(x).toLocaleString('en-US') : Number(x.toFixed(1)).toLocaleString('en-US'));
const change = (b, o, higher) => {
  if (higher === null || b === null || o === null) return null;
  if (b === 0) return o === 0 ? 0 : null;
  return higher ? ((o - b) / b) * 100 : ((b - o) / b) * 100;
};
const table = rows.map(([group, metric, unit, b, o, higher = false]) => ({ group, metric, unit, baseline: b, optimized: o, improvementPct: change(b, o, higher) }));
writeFileSync('perf/results/comparison.json', JSON.stringify(table, null, 2));

const pct = (p) => (p === null ? '—' : `${p >= 0 ? '+' : ''}${p.toFixed(p >= 99.5 && p < 100 ? 1 : 0)}%`);
let md = `# Before / after results\n\nMedians of ${B.settings.runs} runs (runtime) and ${BL.runs} runs (Lighthouse), dataset ${B.settings.datasetSize.toLocaleString('en-US')} records.\n`;
md += `Environment: ${B.env.chrome}, ${B.env.cpu}, ${B.env.memGb} GB RAM, ${B.env.platform}, Node ${B.env.node}. Improvement = reduction for "lower is better" metrics, increase for FPS and score.\n\n`;
md += '| Group | Metric | Baseline (v1) | Optimized (v2) | Improvement |\n|---|---|---:|---:|---:|\n';
for (const r of table) md += `| ${r.group} | ${r.metric}${r.unit ? `, ${r.unit}` : ''} | ${fmt(r.baseline)} | ${fmt(r.optimized)} | ${pct(r.improvementPct)} |\n`;

const abl = [['v1 baseline', B], ['memoization only', AM], ['virtualization only', AV], ['v2 optimized (both)', O]];
md += '\n## Ablation: which technique matters most\n\nSame measurements with only one group of rendering optimizations applied (3 runs each).\n\n';
md += '| Variant | Search INP-like, ms | Sort, ms | Select, ms | Idle blocking 5 s, ms | DOM elements | Heap, MB | Scroll FPS |\n|---|---:|---:|---:|---:|---:|---:|---:|\n';
for (const [name, r] of abl) {
  const s = r.summary;
  md += `| ${name} | ${fmt(s.search.maxInteractionMs)} | ${fmt(s.sort.maxInteractionMs)} | ${fmt(s.select.maxInteractionMs)} | ${fmt(s.idle.blockingMs)} | ${fmt(s.load.domNodes)} | ${fmt(s.memory.jsHeapMb)} | ${fmt(s.scroll.fps)} |\n`;
}
md += '\n## Scaling with dataset size (time until the table is rendered, ms / DOM elements)\n\n| Records | Baseline | Optimized |\n|---:|---:|---:|\n';
for (let i = 0; i < B.scaling.length; i++)
  md += `| ${B.scaling[i].size.toLocaleString('en-US')} | ${fmt(B.scaling[i].tableReadyMs)} / ${fmt(B.scaling[i].domNodes)} | ${fmt(O.scaling[i].tableReadyMs)} / ${fmt(O.scaling[i].domNodes)} |\n`;
writeFileSync('perf/RESULTS.md', md);
console.log(md);

// ---------------- charts ----------------
const C = { base: '#d9480f', opt: '#1c7ed6', memo: '#9c36b5', virt: '#0ca678', grid: '#e9ecef', text: '#343a40', muted: '#868e96' };
const font = `font-family="Segoe UI, Arial, sans-serif"`;

function grouped({ title, groups, series, unit, w = 860, h = 360, max }) {
  const pad = { l: 64, r: 16, t: 48, b: 56 };
  const iw = w - pad.l - pad.r;
  const ih = h - pad.t - pad.b;
  const top = max ?? Math.max(...series.flatMap((s) => s.values)) * 1.15;
  const gw = iw / groups.length;
  const bw = Math.min(56, (gw * 0.75) / series.length);
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" ${font}><rect width="100%" height="100%" fill="#fff"/>`;
  svg += `<text x="${pad.l}" y="24" font-size="16" font-weight="600" fill="${C.text}">${title}</text>`;
  for (let i = 0; i <= 4; i++) {
    const y = pad.t + ih - (ih * i) / 4;
    svg += `<line x1="${pad.l}" x2="${w - pad.r}" y1="${y}" y2="${y}" stroke="${C.grid}"/><text x="${pad.l - 8}" y="${y + 4}" font-size="11" text-anchor="end" fill="${C.muted}">${Math.round((top * i) / 4).toLocaleString('en-US')}</text>`;
  }
  svg += `<text x="16" y="${pad.t + ih / 2}" font-size="11" fill="${C.muted}" transform="rotate(-90 16 ${pad.t + ih / 2})" text-anchor="middle">${unit}</text>`;
  groups.forEach((g, gi) => {
    const x0 = pad.l + gi * gw + (gw - bw * series.length) / 2;
    series.forEach((s, si) => {
      const v = s.values[gi];
      const bh = Math.max(1, (ih * v) / top);
      const x = x0 + si * bw;
      svg += `<rect x="${x + 2}" y="${pad.t + ih - bh}" width="${bw - 4}" height="${bh}" rx="3" fill="${s.color}"/>`;
      svg += `<text x="${x + bw / 2}" y="${pad.t + ih - bh - 5}" font-size="11" text-anchor="middle" fill="${C.text}">${v >= 100 ? Math.round(v).toLocaleString('en-US') : Number(v.toFixed(1))}</text>`;
    });
    svg += `<text x="${pad.l + gi * gw + gw / 2}" y="${pad.t + ih + 20}" font-size="12" text-anchor="middle" fill="${C.text}">${g}</text>`;
  });
  let lx = pad.l;
  for (const s of series) {
    svg += `<rect x="${lx}" y="${h - 18}" width="12" height="12" rx="2" fill="${s.color}"/><text x="${lx + 18}" y="${h - 8}" font-size="12" fill="${C.text}">${s.name}</text>`;
    lx += 30 + s.name.length * 7;
  }
  return svg + '</svg>';
}

function lines({ title, xs, series, unit, w = 420, h = 320 }) {
  const pad = { l: 60, r: 16, t: 48, b: 56 };
  const iw = w - pad.l - pad.r;
  const ih = h - pad.t - pad.b;
  const top = Math.max(...series.flatMap((s) => s.values)) * 1.12;
  const X = (i) => pad.l + (iw * i) / (xs.length - 1);
  const Y = (v) => pad.t + ih - (ih * v) / top;
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" ${font}><rect width="100%" height="100%" fill="#fff"/>`;
  svg += `<text x="${pad.l}" y="24" font-size="15" font-weight="600" fill="${C.text}">${title}</text>`;
  for (let i = 0; i <= 4; i++) {
    const v = (top * i) / 4;
    svg += `<line x1="${pad.l}" x2="${w - pad.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="${C.grid}"/><text x="${pad.l - 8}" y="${Y(v) + 4}" font-size="11" text-anchor="end" fill="${C.muted}">${Math.round(v).toLocaleString('en-US')}</text>`;
  }
  svg += `<text x="14" y="${pad.t + ih / 2}" font-size="11" fill="${C.muted}" transform="rotate(-90 14 ${pad.t + ih / 2})" text-anchor="middle">${unit}</text>`;
  xs.forEach((x, i) => (svg += `<text x="${X(i)}" y="${pad.t + ih + 18}" font-size="11" text-anchor="middle" fill="${C.text}">${x.toLocaleString('en-US')}</text>`));
  svg += `<text x="${pad.l + iw / 2}" y="${pad.t + ih + 34}" font-size="11" text-anchor="middle" fill="${C.muted}">records</text>`;
  for (const s of series) {
    svg += `<polyline fill="none" stroke="${s.color}" stroke-width="2.5" points="${s.values.map((v, i) => `${X(i)},${Y(v)}`).join(' ')}"/>`;
    s.values.forEach((v, i) => (svg += `<circle cx="${X(i)}" cy="${Y(v)}" r="3.5" fill="${s.color}"/>`));
  }
  let lx = pad.l;
  for (const s of series) {
    svg += `<rect x="${lx}" y="${h - 14}" width="12" height="4" fill="${s.color}"/><text x="${lx + 18}" y="${h - 8}" font-size="12" fill="${C.text}">${s.name}</text>`;
    lx += 30 + s.name.length * 7;
  }
  return svg + '</svg>';
}

function stacked({ title, bars, keys, colors, labels, unit, w = 860, h = 175 }) {
  const pad = { l: 120, r: 70, t: 44, b: 44 };
  const iw = w - pad.l - pad.r;
  const total = Math.max(...bars.map((b) => keys.reduce((a, k) => a + (b.values[k] ?? 0), 0)));
  const bh = 34;
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" ${font}><rect width="100%" height="100%" fill="#fff"/>`;
  svg += `<text x="16" y="24" font-size="16" font-weight="600" fill="${C.text}">${title}</text>`;
  bars.forEach((b, i) => {
    const y = pad.t + i * (bh + 18);
    let x = pad.l;
    svg += `<text x="${pad.l - 10}" y="${y + bh / 2 + 4}" font-size="12" text-anchor="end" fill="${C.text}">${b.name}</text>`;
    for (const k of keys) {
      const v = b.values[k] ?? 0;
      const bw = (iw * v) / total;
      svg += `<rect x="${x}" y="${y}" width="${Math.max(0, bw)}" height="${bh}" fill="${colors[k]}"/>`;
      x += bw;
    }
    const sum = keys.reduce((a, k) => a + (b.values[k] ?? 0), 0);
    svg += `<text x="${x + 6}" y="${y + bh / 2 + 4}" font-size="12" fill="${C.text}">${Math.round(sum).toLocaleString('en-US')} ${unit}</text>`;
  });
  let lx = pad.l;
  for (const k of keys) {
    svg += `<rect x="${lx}" y="${h - 22}" width="12" height="12" rx="2" fill="${colors[k]}"/><text x="${lx + 17}" y="${h - 12}" font-size="12" fill="${C.text}">${labels[k]}</text>`;
    lx += 26 + labels[k].length * 6.6;
  }
  return svg + '</svg>';
}

const charts = {
  'interaction-latency': grouped({
    title: 'Interaction latency, 10 000 records (lower is better)',
    groups: ['Search keystroke (worst)', 'Sort column', 'Select row', 'Method filter'],
    unit: 'ms',
    series: [
      { name: 'Baseline (v1)', color: C.base, values: ['search', 'sort', 'select', 'filter'].map((k) => B.summary[k].maxInteractionMs) },
      { name: 'Optimized (v2)', color: C.opt, values: ['search', 'sort', 'select', 'filter'].map((k) => O.summary[k].maxInteractionMs) },
    ],
  }),
  ablation: grouped({
    title: 'Ablation: contribution of each technique (lower is better)',
    groups: ['Search keystroke, ms', 'Sort, ms', 'Idle blocking 5 s, ms', 'JS heap ×10, MB'],
    unit: 'ms (heap: MB × 10)',
    series: abl.map(([name, r], i) => ({
      name,
      color: [C.base, C.memo, C.virt, C.opt][i],
      values: [r.summary.search.maxInteractionMs, r.summary.sort.maxInteractionMs, r.summary.idle.blockingMs, r.summary.memory.jsHeapMb * 10],
    })),
  }),
  'scaling-time': lines({
    title: 'Time until the table is rendered',
    xs: B.scaling.map((s) => s.size),
    unit: 'ms',
    series: [
      { name: 'Baseline', color: C.base, values: B.scaling.map((s) => s.tableReadyMs) },
      { name: 'Optimized', color: C.opt, values: O.scaling.map((s) => s.tableReadyMs) },
    ],
  }),
  'scaling-dom': lines({
    title: 'DOM elements on the page (thousands)',
    xs: B.scaling.map((s) => s.size),
    unit: 'thousand elements',
    series: [
      { name: 'Baseline', color: C.base, values: B.scaling.map((s) => s.domNodes / 1000) },
      { name: 'Optimized', color: C.opt, values: O.scaling.map((s) => s.domNodes / 1000) },
    ],
  }),
  'main-thread': stacked({
    title: 'Lighthouse: main-thread work while loading the Training log (desktop)',
    bars: [
      { name: 'Baseline (v1)', values: BL.trainingLog.metrics.breakdown },
      { name: 'Optimized (v2)', values: OL.trainingLog.metrics.breakdown },
    ],
    keys: ['scriptEvaluation', 'styleLayout', 'paintCompositeRender', 'garbageCollection', 'other'],
    colors: { scriptEvaluation: '#f59f00', styleLayout: '#7048e8', paintCompositeRender: '#37b24d', garbageCollection: '#adb5bd', other: '#dee2e6' },
    labels: { scriptEvaluation: 'Script evaluation', styleLayout: 'Style & layout', paintCompositeRender: 'Paint & composite', garbageCollection: 'Garbage collection', other: 'Other' },
    unit: 'ms',
  }),
  bundle: stacked({
    title: 'JavaScript bundle (gzip): what the first page load downloads',
    bars: [
      { name: 'Baseline (v1)', values: { initial: BB.initialJs.gzipKb, lazy: BB.totalJs.gzipKb - BB.initialJs.gzipKb } },
      { name: 'Optimized (v2)', values: { initial: OB.initialJs.gzipKb, lazy: OB.totalJs.gzipKb - OB.initialJs.gzipKb } },
    ],
    keys: ['initial', 'lazy'],
    colors: { initial: C.base, lazy: '#a5d8ff' },
    labels: { initial: 'Initial (downloaded on first visit)', lazy: 'Lazy chunks (pages, ExcelJS) loaded on demand' },
    unit: 'kB total',
  }),
};

const browser = await puppeteer.launch({ executablePath: chromePath(), headless: true });
try {
  const page = await browser.newPage();
  for (const [name, svg] of Object.entries(charts)) {
    const m = svg.match(/width="(\d+)" height="(\d+)"/);
    await page.setViewport({ width: Number(m[1]), height: Number(m[2]), deviceScaleFactor: 2 });
    await page.setContent(`<html><body style="margin:0">${svg}</body></html>`);
    await page.screenshot({ path: `perf/charts/${name}.png`, clip: { x: 0, y: 0, width: Number(m[1]), height: Number(m[2]) } });
    writeFileSync(`perf/charts/${name}.svg`, svg);
  }
} finally {
  await browser.close();
}
console.log('charts written to perf/charts/');
