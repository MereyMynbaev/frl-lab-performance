// Lighthouse for the login page (initial bundle; desktop and mobile presets), the Training log page,
// and a user-flow timespan (search + sort) that reports INP and TBT.
// Usage: npm run build && node perf/lighthouse.mjs --label baseline [--runs 3]
import { writeFileSync } from 'node:fs';
import puppeteer from 'puppeteer-core';
import { desktopConfig, navigation, startFlow } from 'lighthouse';
import { args, BASE, chromePath, clickText, ensurePreview, instrument, login, median, sleep } from './lib.mjs';

const opt = args({ label: 'baseline', runs: '3' });
const RUNS = Number(opt.runs);
const LOG_URL = `${BASE}/training-log?size=10000`;

const launch = () =>
  puppeteer.launch({ executablePath: chromePath(), headless: true, defaultViewport: null, args: ['--window-size=1350,940', '--no-first-run'] });

const pick = (lhr) => {
  const a = lhr.audits;
  const v = (id) => a[id]?.numericValue ?? null;
  const js = (a['network-requests']?.details?.items ?? []).filter((r) => r.resourceType === 'Script');
  return {
    score: Math.round((lhr.categories.performance?.score ?? 0) * 100),
    fcpMs: v('first-contentful-paint'),
    lcpMs: v('largest-contentful-paint'),
    tbtMs: v('total-blocking-time'),
    siMs: v('speed-index'),
    cls: v('cumulative-layout-shift'),
    inpMs: v('interaction-to-next-paint'),
    mainThreadMs: v('mainthread-work-breakdown'),
    bootupMs: v('bootup-time'),
    totalBytes: v('total-byte-weight'),
    jsTransferKb: js.reduce((s, r) => s + (r.transferSize ?? 0), 0) / 1024,
    jsRequests: js.length,
    // Same categories as the DevTools Performance summary (Scripting, Style & Layout, Rendering…).
    breakdown: Object.fromEntries((a['mainthread-work-breakdown']?.details?.items ?? []).map((i) => [i.group, Math.round(i.duration)])),
  };
};

async function navReport(name, url, withLogin, mobile = false) {
  const runs = [];
  for (let i = 0; i < RUNS; i++) {
    const browser = await launch();
    try {
      const page = await browser.newPage();
      await instrument(page);
      if (withLogin) await login(page);
      const res = await navigation(page, url, {
        // mobile = Lighthouse default preset (slow 4G, 4× CPU slowdown), where bundle size matters most.
        config: mobile ? undefined : desktopConfig,
        flags: { onlyCategories: ['performance'], output: 'html', disableStorageReset: withLogin },
      });
      runs.push({ metrics: pick(res.lhr), html: res.report });
      console.log(`[${opt.label}] ${name} #${i + 1}: score ${runs.at(-1).metrics.score}, TBT ${Math.round(runs.at(-1).metrics.tbtMs)} ms`);
    } finally {
      await browser.close();
    }
  }
  const scores = runs.map((r) => r.metrics.score);
  const med = runs.find((r) => r.metrics.score === median(scores)) ?? runs[0];
  writeFileSync(`perf/lighthouse/${opt.label}-${name}.html`, med.html);
  const metrics = {};
  for (const k of Object.keys(runs[0].metrics)) metrics[k] = k === 'breakdown' ? med.metrics.breakdown : median(runs.map((r) => r.metrics[k]));
  return { metrics, runs: runs.map((r) => r.metrics) };
}

async function flowReport() {
  const runs = [];
  for (let i = 0; i < RUNS; i++) {
    const browser = await launch();
    try {
      const page = await browser.newPage();
      await instrument(page);
      await login(page);
      const flow = await startFlow(page, { config: desktopConfig, flags: { onlyCategories: ['performance'], disableStorageReset: true } });
      await flow.navigate(LOG_URL, { name: 'Open Training log (10 000 records)' });
      await page.waitForFunction(() => window.__PERF__?.marks?.['log-table-ready'] !== undefined, { timeout: 120_000 });
      await flow.startTimespan({ name: 'Search “bologna”, sort by waiting time, select a row' });
      await page.focus('input[type=search]');
      await page.keyboard.type('bologna', { delay: 120 });
      await sleep(800);
      await clickText(page, '.log-row--head button', 'Wait, s');
      await sleep(800);
      await clickText(page, '[data-testid=log-body] [role=row]', '');
      await sleep(1500);
      await flow.endTimespan();
      const result = await flow.createFlowResult();
      const ts = result.steps.find((s) => s.lhr.gatherMode === 'timespan').lhr;
      const m = {
        inpMs: ts.audits['interaction-to-next-paint']?.numericValue ?? null,
        tbtMs: ts.audits['total-blocking-time']?.numericValue ?? null,
        score: Math.round((ts.categories.performance?.score ?? 0) * 100),
        breakdown: Object.fromEntries((ts.audits['mainthread-work-breakdown']?.details?.items ?? []).map((i) => [i.group, Math.round(i.duration)])),
      };
      runs.push({ metrics: m, html: await flow.generateReport() });
      console.log(`[${opt.label}] flow #${i + 1}: INP ${m.inpMs} ms, TBT ${Math.round(m.tbtMs)} ms`);
    } finally {
      await browser.close();
    }
  }
  const med = runs.find((r) => r.metrics.inpMs === median(runs.map((x) => x.metrics.inpMs))) ?? runs[0];
  writeFileSync(`perf/lighthouse/${opt.label}-flow.html`, med.html);
  const metrics = {};
  for (const k of Object.keys(runs[0].metrics)) metrics[k] = k === 'breakdown' ? med.metrics.breakdown : median(runs.map((r) => r.metrics[k]));
  return { metrics, runs: runs.map((r) => r.metrics) };
}

const stop = await ensurePreview();
try {
  const out = { label: opt.label, date: new Date().toISOString(), preset: 'desktop', runs: RUNS };
  out.login = await navReport('login', `${BASE}/login`, false);
  out.loginMobile = await navReport('login-mobile', `${BASE}/login`, false, true);
  out.trainingLog = await navReport('training-log', LOG_URL, true);
  out.flow = await flowReport();
  writeFileSync(`perf/results/${opt.label}-lighthouse.json`, JSON.stringify(out, null, 2));
  console.log(`saved perf/results/${opt.label}-lighthouse.json`);
} finally {
  stop();
}
