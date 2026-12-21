import { useEffect, useState } from 'react';
import { perf } from './perfStore';

const HUD_KEY = 'frl-lab.perfHud';

/** Show the HUD with ?perf=1 (remembered) and hide it with ?perf=0. */
export function isPerfHudEnabled(): boolean {
  const q = new URLSearchParams(window.location.search).get('perf');
  if (q === '1' || q === '0') localStorage.setItem(HUD_KEY, q);
  return localStorage.getItem(HUD_KEY) === '1';
}

interface HudState {
  commits: number;
  lastMs: number;
  totalMs: number;
  rowRenders: number;
  domNodes: number;
}

/**
 * Small on-screen performance panel: React commits, last/total render time from
 * <Profiler>, row component renders, DOM size. Polls the store; it lives outside
 * the profiled subtree so it does not affect the numbers it shows.
 */
export function PerfHud() {
  const [s, setS] = useState<HudState | null>(null);
  useEffect(() => {
    const read = () => {
      const { commits, renders } = perf.snapshot();
      setS({
        commits: commits.length,
        lastMs: commits.at(-1)?.actualDuration ?? 0,
        totalMs: commits.reduce((a, c) => a + c.actualDuration, 0),
        rowRenders: renders.LogRow ?? 0,
        domNodes: document.getElementsByTagName('*').length,
      });
    };
    read();
    const t = window.setInterval(read, 500);
    return () => window.clearInterval(t);
  }, []);
  if (!s) return null;
  return (
    <aside className="perf-hud" aria-label="Performance HUD">
      <strong>Perf HUD</strong>
      <span>React commits: {s.commits}</span>
      <span>Last commit: {s.lastMs.toFixed(1)} ms</span>
      <span>Total render: {s.totalMs.toFixed(0)} ms</span>
      <span>LogRow renders: {s.rowRenders.toLocaleString('en-US')}</span>
      <span>DOM nodes: {s.domNodes.toLocaleString('en-US')}</span>
      <button className="link" onClick={() => perf.reset()}>
        Reset counters
      </button>
    </aside>
  );
}
