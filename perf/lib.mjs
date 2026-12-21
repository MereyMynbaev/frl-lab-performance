// Shared helpers for the measurement scripts (Node 20+, puppeteer-core, Chrome).
import { spawn, execSync } from 'node:child_process';
import { existsSync } from 'node:fs';

export const BASE = process.env.BASE_URL ?? 'http://localhost:4173';

export function chromePath() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
  ].filter(Boolean);
  const found = candidates.find((p) => existsSync(p));
  if (!found) throw new Error('Chrome not found: set CHROME_PATH');
  return found;
}

export function args(defaults) {
  const out = { ...defaults };
  const argv = process.argv.slice(2);
  for (let i = 0; i < argv.length; i++) {
    const m = argv[i].match(/^--([\w-]+)$/);
    if (m) out[m[1]] = argv[i + 1]?.startsWith('--') || argv[i + 1] === undefined ? true : argv[++i];
  }
  return out;
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const median = (xs) => {
  const s = xs.filter((x) => Number.isFinite(x)).sort((a, b) => a - b);
  if (!s.length) return null;
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** Starts `vite preview` (serving ./dist) unless something already answers on BASE. */
export async function ensurePreview() {
  if (await up()) return () => {};
  const child = spawn('npx vite preview --port 4173 --strictPort', { shell: true, stdio: 'ignore' });
  for (let i = 0; i < 60 && !(await up()); i++) await sleep(500);
  if (!(await up())) throw new Error('vite preview did not start');
  return () => {
    if (process.platform === 'win32') execSync(`taskkill /pid ${child.pid} /T /F`, { stdio: 'ignore' });
    else child.kill();
  };
}

async function up() {
  try {
    return (await fetch(BASE)).ok;
  } catch {
    return false;
  }
}

/** Installs Event Timing / Long Task observers and fixes the mock network latency before any page script runs. */
export async function instrument(page) {
  await page.evaluateOnNewDocument(() => {
    try {
      localStorage.setItem('frl-lab.network', JSON.stringify({ minLatencyMs: 200, maxLatencyMs: 200, failureRate: 0 }));
    } catch {
      /* about:blank */
    }
    window.__EVENTS__ = [];
    window.__LONG__ = [];
    window.__LCP__ = 0;
    new PerformanceObserver((l) => {
      for (const e of l.getEntries())
        window.__EVENTS__.push({ name: e.name, duration: e.duration, interactionId: e.interactionId, start: e.startTime });
    }).observe({ type: 'event', durationThreshold: 16, buffered: true });
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) window.__LONG__.push({ start: e.startTime, duration: e.duration });
    }).observe({ type: 'longtask', buffered: true });
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) window.__LCP__ = e.startTime;
    }).observe({ type: 'largest-contentful-paint', buffered: true });
  });
}

/** Clicks the centre of the first element matching selector whose text includes `text` (trusted CDP input). */
export async function clickText(page, selector, text) {
  const box = await page.evaluate(
    (sel, t) => {
      const el = [...document.querySelectorAll(sel)].find((e) => e.textContent.trim().includes(t));
      if (!el) return null;
      el.scrollIntoView({ block: 'nearest' });
      const r = el.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    },
    selector,
    text,
  );
  if (!box) throw new Error(`Not found: ${selector} "${text}"`);
  await page.mouse.click(box.x, box.y);
}

export async function login(page) {
  await page.goto(`${BASE}/login`, { waitUntil: 'load' });
  await page.waitForSelector('form');
  await clickText(page, 'button', 'Researcher');
  await clickText(page, 'button[type=submit]', 'Sign in');
  await page.waitForFunction(() => location.pathname === '/', { timeout: 30_000 });
}

/** Resets profiler counters and the event/long-task buffers before a scenario. */
export async function resetCounters(page) {
  await page.evaluate(() => {
    window.__PERF__.commits = [];
    window.__PERF__.renders = {};
    window.__EVENTS__ = [];
    window.__LONG__ = [];
    window.__T0__ = performance.now();
  });
}

/** Reads what happened since resetCounters(): React commits, row renders, interaction latency, blocking time. */
export async function readCounters(page) {
  return page.evaluate(() => {
    const p = window.__PERF__;
    const byInteraction = new Map();
    for (const e of window.__EVENTS__) {
      if (!e.interactionId) continue;
      byInteraction.set(e.interactionId, Math.max(byInteraction.get(e.interactionId) ?? 0, e.duration));
    }
    const latencies = [...byInteraction.values()];
    const long = window.__LONG__;
    return {
      commits: p.commits.length,
      renderMs: p.commits.reduce((a, c) => a + c.actualDuration, 0),
      maxCommitMs: p.commits.reduce((a, c) => Math.max(a, c.actualDuration), 0),
      rowRenders: p.renders.LogRow ?? 0,
      interactions: latencies.length,
      maxInteractionMs: latencies.length ? Math.max(...latencies) : 0,
      meanInteractionMs: latencies.length ? latencies.reduce((a, b) => a + b, 0) / latencies.length : 0,
      longTasks: long.length,
      blockingMs: long.reduce((a, t) => a + Math.max(0, t.duration - 50), 0),
      elapsedMs: performance.now() - window.__T0__,
    };
  });
}

/** Clicks the n-th (0-based) element matching selector. */
export async function clickNth(page, selector, n) {
  const box = await page.evaluate(
    (sel, idx) => {
      const el = document.querySelectorAll(sel)[idx];
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.x + Math.min(r.width / 2, 200), y: r.y + r.height / 2 };
    },
    selector,
    n,
  );
  if (!box) throw new Error(`Not found: ${selector}[${n}]`);
  await page.mouse.click(box.x, box.y);
}
