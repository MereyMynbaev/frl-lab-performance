// Runtime measurements of the Training log page (React Profiler + Event Timing + Long Tasks + CDP).
// Usage: npm run build:profile && node perf/measure.mjs --label baseline [--runs 5]
import { writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import os from 'node:os';
import puppeteer from 'puppeteer-core';
import { args, BASE, chromePath, clickNth, clickText, ensurePreview, instrument, login, median, readCounters, resetCounters, sleep } from './lib.mjs';

const opt = args({ label: 'baseline', runs: '5', size: '10000', sizes: '2000,5000,10000,20000', 'size-runs': '3', trace: true });
const RUNS = Number(opt.runs);
const SIZE = Number(opt.size);
const SETTLE = 1500;

async function newBrowser() {
  return puppeteer.launch({
    executablePath: chromePath(),
    headless: true,
    defaultViewport: { width: 1440, height: 900 },
    args: ['--window-size=1440,900', '--no-first-run', '--disable-extensions', '--js-flags=--expose-gc'],
  });
}

async function openLog(page, size) {
  await page.goto(`${BASE}/training-log?size=${size}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__PERF__?.marks?.['log-table-ready'] !== undefined, { timeout: 120_000 });
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  return page.evaluate(() => ({
    tableReadyMs: window.__PERF__.marks['log-table-ready'],
    lcpMs: window.__LCP__,
    mountRenderMs: window.__PERF__.commits.reduce((a, c) => a + c.actualDuration, 0),
    domNodes: document.getElementsByTagName('*').length,
    rowsInDom: document.querySelectorAll('[data-testid=log-body] [role=row]').length,
    loadBlockingMs: window.__LONG__.reduce((a, t) => a + Math.max(0, t.duration - 50), 0),
  }));
}

async function heap(page) {
  const cdp = await page.createCDPSession();
  await cdp.send('HeapProfiler.collectGarbage');
  await cdp.send('Performance.enable');
  const { metrics } = await cdp.send('Performance.getMetrics');
  const m = Object.fromEntries(metrics.map((x) => [x.name, x.value]));
  return { jsHeapMb: m.JSHeapUsedSize / 1048576, nodes: m.Nodes, layoutCount: m.LayoutCount, recalcStyleCount: m.RecalcStyleCount };
}

async function scenario(page, fn, settle = SETTLE) {
  await resetCounters(page);
  await fn();
  await sleep(settle);
  return readCounters(page);
}

/** Scrolls the table body to the bottom in ~3 s of animation frames and records frame times. */
async function scrollTest(page) {
  await resetCounters(page);
  const frames = await page.evaluate(async () => {
    const el = document.querySelector('[data-testid=log-body]');
    const target = Math.min(el.scrollHeight - el.clientHeight, 300_000);
    const steps = 180;
    const times = [];
    let last = performance.now();
    for (let i = 1; i <= steps; i++) {
      await new Promise((r) => requestAnimationFrame(r));
      const now = performance.now();
      times.push(now - last);
      last = now;
      el.scrollTop = (target * i) / steps;
    }
    return times;
  });
  const c = await readCounters(page);
  const sorted = [...frames].sort((a, b) => a - b);
  return {
    ...c,
    frames: frames.length,
    meanFrameMs: frames.reduce((a, b) => a + b, 0) / frames.length,
    p95FrameMs: sorted[Math.floor(sorted.length * 0.95)],
    jankyFrames: frames.filter((t) => t > 50).length,
    fps: 1000 / (frames.reduce((a, b) => a + b, 0) / frames.length),
  };
}

async function oneRun(i) {
  const browser = await newBrowser();
  try {
    const page = await browser.newPage();
    await instrument(page);
    await login(page);
    const load = await openLog(page, SIZE);
    const r = { run: i + 1, load };

    r.idle = await scenario(page, () => sleep(5000), 0);

    await page.focus('input[type=search]');
    const tracing = opt.trace && i === 0;
    if (tracing) await page.tracing.start({ screenshots: false });
    r.search = await scenario(page, () => page.keyboard.type('bologna', { delay: 120 }));
    if (tracing) {
      const buf = await page.tracing.stop();
      writeFileSync(`perf/traces/${opt.label}-search.json.gz`, gzipSync(buf));
    }
    // clear the search (not measured)
    await page.focus('input[type=search]');
    await page.keyboard.down('Control');
    await page.keyboard.press('KeyA');
    await page.keyboard.up('Control');
    await page.keyboard.press('Backspace');
    await page.waitForFunction(() => document.querySelector('input[type=search]').value === '');
    await sleep(SETTLE);
    r.rowsAfterClear = await page.evaluate(() => document.querySelector('.log-footer').textContent);

    r.sort = await scenario(page, () => clickText(page, '.log-row--head button', 'Wait, s'));
    r.select = await scenario(page, () => clickNth(page, '[data-testid=log-body] [role=row]', 3));
    await page.focus('.log-toolbar select');
    r.filter = await scenario(page, () => page.keyboard.press('ArrowDown'));
    await page.focus('.log-toolbar select');
    await page.keyboard.press('ArrowUp');
    await sleep(SETTLE);
    r.scroll = await scrollTest(page);
    r.memory = await heap(page);
    return r;
  } finally {
    await browser.close();
  }
}

async function sizeRun(size) {
  const browser = await newBrowser();
  try {
    const page = await browser.newPage();
    await instrument(page);
    await login(page);
    const load = await openLog(page, size);
    return { size, ...load, ...(await heap(page)) };
  } finally {
    await browser.close();
  }
}

function summarize(runs) {
  const out = {};
  for (const section of Object.keys(runs[0]).filter((k) => typeof runs[0][k] === 'object')) {
    out[section] = {};
    for (const metric of Object.keys(runs[0][section])) out[section][metric] = median(runs.map((r) => r[section][metric]));
  }
  return out;
}

const stop = await ensurePreview();
try {
  const browser = await newBrowser();
  const chrome = await browser.version();
  await browser.close();

  const runs = [];
  for (let i = 0; i < RUNS; i++) {
    process.stdout.write(`[${opt.label}] run ${i + 1}/${RUNS} … `);
    runs.push(await oneRun(i));
    console.log(`search max ${runs.at(-1).search.maxInteractionMs} ms, idle commits ${runs.at(-1).idle.commits}`);
  }
  const scaling = [];
  for (const size of opt.sizes.split(',').map(Number)) {
    const reps = [];
    for (let k = 0; k < Number(opt['size-runs']); k++) reps.push(await sizeRun(size));
    const row = { size };
    for (const key of Object.keys(reps[0]).filter((k) => k !== 'size')) row[key] = median(reps.map((x) => x[key]));
    scaling.push(row);
    console.log(`[${opt.label}] size ${size}: table ready ${Math.round(row.tableReadyMs)} ms, DOM ${row.domNodes}`);
  }
  const result = {
    label: opt.label,
    date: new Date().toISOString(),
    env: { chrome, node: process.version, cpu: os.cpus()[0].model, cores: os.cpus().length, memGb: Math.round(os.totalmem() / 2 ** 30), platform: `${os.type()} ${os.release()}` },
    settings: { datasetSize: SIZE, runs: RUNS, viewport: '1440x900', mockLatencyMs: 200, build: 'vite build with react-dom/profiling (PROFILE=1)' },
    summary: summarize(runs),
    scaling,
    runs,
  };
  writeFileSync(`perf/results/${opt.label}.json`, JSON.stringify(result, null, 2));
  console.log(`saved perf/results/${opt.label}.json`);
} finally {
  stop();
}
