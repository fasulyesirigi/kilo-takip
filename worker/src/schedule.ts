/** Worker ve uygulama arasında ortak: bildirim zamanları (sağlık verisi içermez). */
export interface PushSlot {
  /** 'HH:MM' yerel saat */
  time: string;
  /** Döngülü ilaç (ör. 21/7): ara günlerinde bildirim gitmez */
  cycle?: { start: string; on: number; off: number };
}

export interface StoredSub {
  sub: { endpoint: string; keys?: Record<string, string> };
  tz: string;
  slots: PushSlot[];
  updatedAt: string;
}

/** Verilen anın o saat dilimindeki tarih ve saati: { date: 'YYYY-MM-DD', hm: 'HH:MM' } */
export function localParts(at: Date, tz: string): { date: string; hm: string } {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: tz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(at)
      .map((x) => [x.type, x.value]),
  );
  return { date: `${p.year}-${p.month}-${p.day}`, hm: `${p.hour}:${p.minute}` };
}

function dayDiff(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);
}

export function slotDue(slot: PushSlot, date: string, hm: string): boolean {
  if (slot.time !== hm) return false;
  if (!slot.cycle) return true;
  const d = dayDiff(slot.cycle.start, date);
  return d >= 0 && d % (slot.cycle.on + slot.cycle.off) < slot.cycle.on;
}

/** Bu dakikada bildirim alacak aboneliklerin id'leri */
export function dueSubs(subs: Record<string, StoredSub>, at: Date): string[] {
  return Object.entries(subs)
    .filter(([, s]) => {
      try {
        const { date, hm } = localParts(at, s.tz);
        return s.slots.some((slot) => slotDue(slot, date, hm));
      } catch {
        return false; // geçersiz saat dilimi
      }
    })
    .map(([id]) => id);
}

const HM = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** İstemciden gelen slotları doğrular (en fazla 24). */
export function validSlots(x: unknown): PushSlot[] | null {
  if (!Array.isArray(x) || x.length > 24) return null;
  const out: PushSlot[] = [];
  for (const s of x) {
    if (!s || typeof s.time !== 'string' || !HM.test(s.time)) return null;
    const c = s.cycle;
    if (c === undefined) out.push({ time: s.time });
    else if (typeof c.start === 'string' && DATE.test(c.start) && c.on > 0 && c.off >= 0 && c.on + c.off <= 120)
      out.push({ time: s.time, cycle: { start: c.start, on: Math.floor(c.on), off: Math.floor(c.off) } });
    else return null;
  }
  return out;
}
