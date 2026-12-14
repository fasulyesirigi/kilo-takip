import type { ComponentChildren } from 'preact';

export function Ring({ value, max, size = 150, children }: { value: number; max: number; size?: number; children?: ComponentChildren }) {
  const r = size / 2 - 10;
  const c = 2 * Math.PI * r;
  const ratio = max > 0 ? value / max : 0;
  const over = ratio > 1;
  return (
    <div class="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} class="ring-bg" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          class={over ? 'ring-fg over' : 'ring-fg'}
          stroke-dasharray={c}
          stroke-dashoffset={c * (1 - Math.min(1, ratio))}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div class="ring-label">{children}</div>
    </div>
  );
}

export function Bar({ value, max, label, unit, text }: { value: number; max: number; label: string; unit?: string; text?: string }) {
  const ratio = max > 0 ? Math.min(1, value / max) : 0;
  return (
    <div class="bar">
      <div class="bar-head">
        <span>{label}</span>
        <span class="muted">
          {text ?? `${Math.round(value)} / ${max} ${unit ?? ''}`}
        </span>
      </div>
      <div class="bar-track">
        <div class={ratio >= 1 ? 'bar-fill done' : 'bar-fill'} style={{ width: `${ratio * 100}%` }} />
      </div>
    </div>
  );
}

export function Stepper({ value, onChange, step = 0.5, min = 0.25 }: { value: number; onChange: (v: number) => void; step?: number; min?: number }) {
  const set = (v: number) => onChange(Math.max(min, Math.round(v * 100) / 100));
  return (
    <div class="stepper">
      <button type="button" onClick={() => set(value - step)} aria-label="Azalt">
        −
      </button>
      <input
        inputMode="decimal"
        value={String(value).replace('.', ',')}
        onChange={(e) => {
          const v = Number(e.currentTarget.value.replace(',', '.'));
          if (v > 0) set(v);
        }}
      />
      <button type="button" onClick={() => set(value + step)} aria-label="Arttır">
        +
      </button>
    </div>
  );
}
