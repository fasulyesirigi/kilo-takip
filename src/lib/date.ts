const pad = (n: number) => String(n).padStart(2, '0');

/** Yerel saatle YYYY-MM-DD */
export function toDateStr(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function todayStr(): string {
  return toDateStr(new Date());
}

export function parseDateStr(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(s: string, n: number): string {
  const d = parseDateStr(s);
  d.setDate(d.getDate() + n);
  return toDateStr(d);
}

export function daysBetween(a: string, b: string): number {
  return Math.round((parseDateStr(b).getTime() - parseDateStr(a).getTime()) / 86_400_000);
}

export function formatLong(s: string): string {
  return parseDateStr(s).toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });
}

export function formatShort(s: string): string {
  return parseDateStr(s).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
}
