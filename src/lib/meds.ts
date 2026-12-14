import type { Med, MedLog, MedTag, MedTiming } from '../types';
import { addDays, daysBetween, parseDateStr, toDateStr } from './date';

export const MED_TAG_LABELS: Record<MedTag, string> = {
  levotiroksin: 'Tiroid ilacı (levotiroksin)',
  kalsiyum: 'Kalsiyum',
  demir: 'Demir',
  magnezyum: 'Magnezyum',
  antasit: 'Mide ilacı / antasit',
  biotin: 'Biotin',
  'kombine-hap': 'Kombine hap (ör. Diane-35)',
  inositol: 'İnositol (ör. Polisitol)',
};

export const TIMING_LABELS: Record<MedTiming, string> = {
  empty: 'Aç karnına',
  food: 'Tok karnına',
  any: 'Fark etmez',
};

/** O gün ilaç alınacak mı? Döngüde ara haftasındaysa false. */
export function isDueOn(med: Med, date: string): boolean {
  const s = med.schedule;
  if (s.kind === 'daily') return true;
  const d = daysBetween(s.startDate, date);
  if (d < 0) return false;
  return d % (s.onDays + s.offDays) < s.onDays;
}

export interface CycleInfo {
  /** Döngüdeki gün, 1'den başlar */
  day: number;
  onDays: number;
  offDays: number;
  inBreak: boolean;
  /** Ara haftasındaysa kaçıncı ara günü */
  breakDay: number;
}

export function cycleInfo(med: Med, date: string): CycleInfo | null {
  const s = med.schedule;
  if (s.kind !== 'cycle') return null;
  const d = daysBetween(s.startDate, date);
  if (d < 0) return null;
  const pos = d % (s.onDays + s.offDays);
  const inBreak = pos >= s.onDays;
  return { day: pos + 1, onDays: s.onDays, offDays: s.offDays, inBreak, breakDay: inBreak ? pos - s.onDays + 1 : 0 };
}

/** Uyum: son `days` gün (ilacın eklendiği günden önce sayılmaz). Bugünün sadece kayıt girilmiş dozları sayılır. */
export function adherence(med: Med, logs: MedLog[], today: string, days = 30): { taken: number; expected: number; pct: number | null } {
  const created = med.createdAt.slice(0, 10);
  let start = addDays(today, -(days - 1));
  if (created > start) start = created;
  const mine = logs.filter((l) => l.medId === med.id && l.date >= start && l.date <= today);
  const decided = new Set(mine.filter((l) => l.status !== 'snoozed').map((l) => `${l.date} ${l.slot}`));
  let expected = 0;
  for (let d = start; d <= today; d = addDays(d, 1)) {
    if (!isDueOn(med, d)) continue;
    for (const t of med.times) if (d < today || decided.has(`${d} ${t}`)) expected++;
  }
  const taken = mine.filter((l) => l.status === 'taken' && isDueOn(med, l.date)).length;
  return { taken, expected, pct: expected ? Math.round((Math.min(taken, expected) / expected) * 100) : null };
}

/** Stok kaç gün yeter (döngüdeki ara günleri hesaba katmaz, yaklaşık). */
export function stockDays(med: Med): number | null {
  if (med.stock == null || !med.times.length) return null;
  return Math.floor(med.stock / med.times.length);
}

export function takenLog(logs: MedLog[], med: Med): MedLog | undefined {
  return logs.filter((l) => l.medId === med.id && l.status === 'taken').sort((a, b) => b.at.localeCompare(a.at))[0];
}

export function hhmm(d: Date): string {
  return d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
}

/** 'HH:MM' → o günün Date'i */
export function slotDate(date: string, slot: string): Date {
  const d = parseDateStr(date);
  const [h, m] = slot.split(':').map(Number);
  d.setHours(h, m, 0, 0);
  return d;
}

// ---- Takvim (.ics) ----

const icsEscape = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
const icsLocal = (date: string, slot: string) => `${date.replace(/-/g, '')}T${slot.replace(':', '')}00`;
const icsUtc = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

/**
 * Tekrarlayan takvim etkinliği üretir (yerel saat, saat dilimi yok). Telefonun takvimi bildirimi gönderir.
 * Günlük: sonsuz tekrar. Döngüsel: sonraki 13 döngü için "N gün tekrar" blokları.
 */
export function buildIcs(med: Med, today: string, now = new Date()): string {
  const title = `${med.name}${med.dose ? ` ${med.dose}` : ''}`;
  const desc = `${TIMING_LABELS[med.timing]}. Kilo Takip hatırlatması. Uygulamada "Aldım" olarak işaretlemeyi unutma.`;
  const events: { start: string; count?: number }[] = [];
  const s = med.schedule;
  if (s.kind === 'daily') {
    events.push({ start: today });
  } else {
    const period = s.onDays + s.offDays;
    const d = daysBetween(s.startDate, today);
    let cycleStart = d < 0 ? s.startDate : addDays(s.startDate, Math.floor(d / period) * period);
    for (let i = 0; i < 13; i++) {
      const offset = Math.max(0, daysBetween(cycleStart, today));
      if (offset < s.onDays) events.push({ start: addDays(cycleStart, offset), count: s.onDays - offset });
      cycleStart = addDays(cycleStart, period);
    }
  }
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Kilo Takip//TR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  events.forEach((ev, i) => {
    for (const slot of med.times) {
      lines.push(
        'BEGIN:VEVENT',
        `UID:kilo-takip-${med.id ?? 0}-${slot.replace(':', '')}-${ev.start}-${i}@kilo-takip`,
        `DTSTAMP:${icsUtc(now)}`,
        `DTSTART:${icsLocal(ev.start, slot)}`,
        'DURATION:PT5M',
        ev.count ? `RRULE:FREQ=DAILY;COUNT=${ev.count}` : 'RRULE:FREQ=DAILY',
        `SUMMARY:${icsEscape(`💊 ${title}`)}`,
        `DESCRIPTION:${icsEscape(desc)}`,
        'BEGIN:VALARM',
        'ACTION:DISPLAY',
        'TRIGGER:PT0M',
        `DESCRIPTION:${icsEscape(title)}`,
        'END:VALARM',
        'END:VEVENT',
      );
    }
  });
  lines.push('END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}

export function icsFileName(med: Med): string {
  return `ilac-${med.name.toLocaleLowerCase('tr-TR').replace(/[^a-z0-9ğüşıöç]+/g, '-')}.ics`;
}

/** Yaklaşık "ay ekle" (tahlil hatırlatması için) */
export function addMonths(date: string, n: number): string {
  const d = parseDateStr(date);
  d.setMonth(d.getMonth() + n);
  return toDateStr(d);
}
