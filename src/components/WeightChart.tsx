import { useEffect, useRef } from 'preact/hooks';
import { CategoryScale, Chart, Filler, LinearScale, LineController, LineElement, PointElement, Tooltip } from 'chart.js';
import type { WeightEntry } from '../types';
import { movingAverage } from '../lib/calc';
import { formatShort } from '../lib/date';

Chart.register(LineController, LineElement, PointElement, LinearScale, CategoryScale, Tooltip, Filler);

export function WeightChart({ entries, goalKg }: { entries: WeightEntry[]; goalKg: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!canvas.current || !entries.length) return;
    const css = getComputedStyle(document.documentElement);
    const accent = css.getPropertyValue('--accent').trim();
    const muted = css.getPropertyValue('--muted').trim();
    const grid = css.getPropertyValue('--line').trim();
    const goalColor = css.getPropertyValue('--warn').trim();
    const avg = movingAverage(entries);

    const chart = new Chart(canvas.current, {
      type: 'line',
      data: {
        labels: entries.map((e) => formatShort(e.date)),
        datasets: [
          {
            label: 'Tartı',
            data: entries.map((e) => e.kg),
            borderColor: 'transparent',
            backgroundColor: muted,
            pointRadius: 3,
            showLine: false,
          },
          {
            label: '7 gün ort.',
            data: avg.map((a) => a.avg),
            borderColor: accent,
            borderWidth: 2.5,
            pointRadius: 0,
            tension: 0.3,
          },
          {
            label: 'Hedef',
            data: entries.map(() => goalKg),
            borderColor: goalColor,
            borderDash: [6, 4],
            borderWidth: 1.5,
            pointRadius: 0,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        interaction: { mode: 'index', intersect: false },
        plugins: { tooltip: { callbacks: { label: (c) => `${c.dataset.label}: ${c.parsed.y} kg` } } },
        scales: {
          x: { ticks: { color: muted, maxTicksLimit: 6 }, grid: { display: false } },
          y: { ticks: { color: muted }, grid: { color: grid } },
        },
      },
    });
    return () => chart.destroy();
  }, [entries, goalKg]);

  return (
    <div class="chart">
      <canvas ref={canvas} />
    </div>
  );
}
