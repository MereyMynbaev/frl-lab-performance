// Screenshots for the report: the Training log page with the Perf HUD (profiling build),
// the Lighthouse reports and the bundle treemap. Usage: node perf/screenshots.mjs --label baseline --what app|reports
import { existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import puppeteer from 'puppeteer-core';
import { args, BASE, chromePath, ensurePreview, instrument, login, sleep } from './lib.mjs';

const opt = args({ label: 'baseline', what: 'app' });
const browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, defaultViewport: { width: 1440, height: 900 } });
const light = (page) => page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }]);
const shot = (page, name, clip) => page.screenshot({ path: `perf/screenshots/${opt.label}-${name}.png`, ...(clip ? { clip } : {}) });

try {
  if (opt.what === 'app') {
    const stop = await ensurePreview();
    try {
      const page = await browser.newPage();
      await light(page);
      await instrument(page);
      await login(page);
      await page.goto(`${BASE}/training-log?size=10000&perf=1`, { waitUntil: 'load' });
      await page.waitForFunction(() => window.__PERF__?.marks?.['log-table-ready'] !== undefined, { timeout: 120_000 });
      await sleep(5200); // let the HUD show what happens while the page is idle
      await shot(page, 'training-log');
      await page.focus('input[type=search]');
      await page.keyboard.type('bologna', { delay: 120 });
      await sleep(2500);
      await shot(page, 'training-log-search');
    } finally {
      stop();
    }
  } else {
    const page = await browser.newPage();
    await light(page);
    for (const [file, name, height, hash = ''] of [
      [`perf/lighthouse/${opt.label}-training-log.html`, 'lighthouse-training-log', 1500],
      [`perf/lighthouse/${opt.label}-login-mobile.html`, 'lighthouse-login-mobile', 1500],
      [`perf/lighthouse/${opt.label}-flow.html`, 'lighthouse-flow', 1300, '#index=1'],
      [`perf/bundle/${opt.label}.html`, 'bundle-treemap', 900],
    ]) {
      if (!existsSync(file)) continue;
      await page.setViewport({ width: 1200, height });
      await page.goto(pathToFileURL(file).href + hash, { waitUntil: 'networkidle0' });
      await sleep(1500);
      await shot(page, name);
    }
  }
} finally {
  await browser.close();
}
