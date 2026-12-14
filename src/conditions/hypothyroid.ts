import type { Med, MedLog, MedTag } from '../types';
import { daysBetween } from '../lib/date';
import { addMonths, hhmm, isDueOn, slotDate } from '../lib/meds';
import type { Card, ConditionProfile, RuleCtx, Warning } from './types';

/** Tiroid ilacının emilimini azaltan takviyeler: araya ~4 saat koyulması önerilir */
const BINDERS: MedTag[] = ['kalsiyum', 'demir', 'magnezyum', 'antasit'];
const GAP_H = 4;
const DOCTOR = 'Doz değişikliği kararı doktorunundur.';

const isThyroid = (m: Med) => m.tags.includes('levotiroksin');
const isBinder = (m: Med) => m.tags.some((t) => BINDERS.includes(t));
const hoursSince = (iso: string, now: Date) => (now.getTime() - new Date(iso).getTime()) / 3_600_000;

function lastTaken(ctx: RuleCtx, pred: (m: Med) => boolean): { med: Med; log: MedLog } | null {
  let best: { med: Med; log: MedLog } | null = null;
  for (const log of ctx.medLogs) {
    if (log.status !== 'taken' || log.date !== ctx.today) continue;
    const med = ctx.meds.find((m) => m.id === log.medId);
    if (med && pred(med) && (!best || log.at > best.log.at)) best = { med, log };
  }
  return best;
}

export function breakfastWait(ctx: RuleCtx) {
  return ctx.profile.breakfastWaitMin ?? 30;
}

/** Tiroid ilacı bugün alındıysa kahvaltı sayacının bitiş zamanı */
export function breakfastUntil(ctx: RuleCtx): Date | null {
  const t = lastTaken(ctx, isThyroid);
  if (!t) return null;
  return new Date(new Date(t.log.at).getTime() + breakfastWait(ctx) * 60_000);
}

/** Bugün alınacak ama henüz alınmamış tiroid ilacı (sabah dozu) */
function pendingThyroid(ctx: RuleCtx): Med | null {
  if (lastTaken(ctx, isThyroid)) return null;
  return ctx.meds.find((m) => isThyroid(m) && isDueOn(m, ctx.today)) ?? null;
}

export function nextLabDate(ctx: RuleCtx): string | null {
  if (ctx.profile.nextLabDate) return ctx.profile.nextLabDate;
  const lastTsh = [...ctx.labs].reverse().find((l) => l.test === 'TSH');
  return lastTsh ? addMonths(lastTsh.date, 6) : null;
}

export const hypothyroid: ConditionProfile = {
  id: 'hypothyroid',
  name: 'Hipotiroidi',

  onFoodLog(ctx, food) {
    const out: Warning[] = [];
    const until = breakfastUntil(ctx);
    if (until && ctx.now < until) {
      const left = Math.ceil((until.getTime() - ctx.now.getTime()) / 60_000);
      out.push({
        level: 'warn',
        text: `Tiroid ilacını aldıktan sonra ${breakfastWait(ctx)} dk beklemen önerilir; ${left} dk kaldı (${hhmm(until)}).${
          food.tags.includes('kafein') ? ' Kahve ve çay da emilimi azaltabilir.' : ''
        }`,
      });
    } else {
      const pending = pendingThyroid(ctx);
      if (pending && pending.times.length) {
        const slot = slotDate(ctx.today, pending.times[0]);
        if (ctx.now.getTime() < slot.getTime() + 3 * 3_600_000) {
          out.push({
            level: 'info',
            text: `Bugünkü ${pending.name} henüz "alındı" olarak işaretlenmedi. Genelde aç karnına, kahvaltıdan önce alınır.`,
          });
        }
      }
    }
    const t = lastTaken(ctx, isThyroid);
    if (t && hoursSince(t.log.at, ctx.now) < GAP_H && food.tags.some((x) => x === 'soya' || x === 'yuksek-lif')) {
      out.push({
        level: 'info',
        text: 'Soya ve çok lifli yiyecekler ilaca yakın saatte emilimi azaltabilir. Yasak değil; ilaçla arayı açmak yeterli.',
      });
    }
    return out;
  },

  onMedLog(ctx, med) {
    const out: Warning[] = [];
    if (isBinder(med)) {
      const t = lastTaken(ctx, isThyroid);
      if (t && hoursSince(t.log.at, ctx.now) < GAP_H) {
        out.push({
          level: 'warn',
          text: `${med.name}, tiroid ilacının emilimini azaltabilir. İlacı aldığın saat: ${hhmm(new Date(t.log.at))}. Arada en az ${GAP_H} saat olması önerilir.`,
        });
      }
    }
    if (isThyroid(med)) {
      const b = lastTaken(ctx, isBinder);
      if (b && hoursSince(b.log.at, ctx.now) < GAP_H) {
        out.push({
          level: 'warn',
          text: `${b.med.name} alındığı saat: ${hhmm(new Date(b.log.at))}. Tiroid ilacıyla arasında en az ${GAP_H} saat olması önerilir.`,
        });
      }
    }
    if (med.tags.includes('biotin')) {
      const lab = nextLabDate(ctx);
      if (lab && daysBetween(ctx.today, lab) >= 0 && daysBetween(ctx.today, lab) <= 7) {
        out.push({ level: 'warn', text: 'Biotin tiroid tahlil sonuçlarını yanıltabilir. Tahlilden kaç gün önce bırakman gerektiğini doktoruna sor.' });
      }
    }
    return out;
  },

  dashboardCards(ctx) {
    const cards: Card[] = [];

    const until = breakfastUntil(ctx);
    if (until && ctx.now < until) {
      cards.push({
        id: 'hypo-breakfast',
        level: 'warn',
        title: 'Kahvaltı sayacı',
        text: `Kahvaltı ve kahve için uygun saat: ${hhmm(until)}.`,
        until: until.toISOString(),
      });
    }

    const lab = nextLabDate(ctx);
    if (!lab) {
      cards.push({
        id: 'hypo-lab-missing',
        level: 'info',
        title: 'Tahlil tarihi',
        text: 'Son TSH sonucunu ya da sonraki tahlil tarihini Sağlık ekranına girersen zamanı gelince hatırlatırım.',
        dismissible: true,
        link: '/saglik',
      });
    } else {
      const d = daysBetween(ctx.today, lab);
      if (d <= 14) {
        cards.push({
          id: `hypo-lab-${lab}`,
          level: 'warn',
          title: 'Tiroid tahlili',
          text: d < 0 ? `Tahlil tarihi ${-d} gün geçti. Doktorunla tahlil planını konuş.` : d === 0 ? 'Tahlil bugün.' : `Tahlile ${d} gün kaldı.`,
          link: '/saglik',
        });
      }
      if (d >= 0 && d <= 7 && ctx.meds.some((m) => m.tags.includes('biotin'))) {
        cards.push({
          id: `hypo-biotin-${lab}`,
          level: 'warn',
          title: 'Biotin ve tahlil',
          text: 'Biotin tahlil sonuçlarını yanıltabilir. Tahlilden önce ne zaman bırakman gerektiğini doktoruna sor.',
        });
      }
    }

    const start = ctx.profile.startWeightKg;
    const lossPct = start > 0 ? ((start - ctx.currentKg) / start) * 100 : 0;
    const step = lossPct >= 10 ? 10 : lossPct >= 5 ? 5 : 0;
    if (step) {
      cards.push({
        id: `hypo-loss-${step}`,
        level: 'good',
        title: `%${step} kilo kaybı`,
        text: `Başlangıca göre %${Math.floor(lossPct)} verdin. Kilo değişince ilaç ihtiyacı değişebilir; TSH kontrolünü doktorunla konuş. ${DOCTOR}`,
        dismissible: true,
      });
    }

    const recent = ctx.notes.filter((n) => n.energy && daysBetween(n.date, ctx.today) < 5).slice(-3);
    if (recent.length >= 2 && recent.reduce((s, n) => s + n.energy!, 0) / recent.length <= 2) {
      cards.push({
        id: `hypo-energy-${ctx.today}`,
        level: 'info',
        title: 'Enerjin düşük',
        text: 'Son günlerde enerjin düşük görünüyor. Egzersizi hafiflet; birkaç hafta sürerse doktorunla konuş.',
        dismissible: true,
      });
    }

    return cards;
  },
};
