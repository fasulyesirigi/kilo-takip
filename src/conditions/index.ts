import type { Med, MedLog, Profile } from '../types';
import { isDueOn, slotDate, stockDays } from '../lib/meds';
import { hypothyroid } from './hypothyroid';
import { pmos } from './pmos';
import type { Card, ConditionProfile, FoodInfo, RuleCtx, Warning } from './types';

export type { Card, ConditionProfile, FoodInfo, RuleCtx, Warning } from './types';

/** Kayıtlı hastalık profilleri. Yeni profil: modülü yaz, buraya ekle. */
export const CONDITIONS: ConditionProfile[] = [hypothyroid, pmos];

export function activeConditions(p: Profile): ConditionProfile[] {
  return CONDITIONS.filter((c) => p.conditions.includes(c.id));
}

export function foodWarnings(ctx: RuleCtx, food: FoodInfo): Warning[] {
  return activeConditions(ctx.profile).flatMap((c) => c.onFoodLog?.(ctx, food) ?? []);
}

export function medWarnings(ctx: RuleCtx, med: Med): Warning[] {
  return activeConditions(ctx.profile).flatMap((c) => c.onMedLog?.(ctx, med) ?? []);
}

/** Hastalıktan bağımsız ilaç kartları: geciken doz, azalan stok */
export function medCards(meds: Med[], logs: MedLog[], today: string, now: Date): Card[] {
  const cards: Card[] = [];
  const late = meds.flatMap((m) =>
    isDueOn(m, today)
      ? m.times
          .filter((t) => {
            const log = logs.find((l) => l.medId === m.id && l.date === today && l.slot === t);
            if (log?.status === 'snoozed') return !!log.snoozeUntil && new Date(log.snoozeUntil) <= now;
            return !log && slotDate(today, t).getTime() + 60 * 60_000 <= now.getTime();
          })
          .map((t) => `${m.name} (${t})`)
      : [],
  );
  if (late.length) {
    cards.push({ id: `late-${today}`, level: 'warn', title: 'Bekleyen ilaç', text: late.join(', '), link: '/ilaclar' });
  }
  for (const m of meds) {
    const d = stockDays(m);
    if (d != null && d <= 7) {
      cards.push({
        id: `stock-${m.id}-${m.stock}`,
        level: 'info',
        title: 'Stok azalıyor',
        text: `${m.name}: ${m.stock} adet kaldı (~${d} gün).`,
        dismissible: true,
        link: '/ilaclar',
      });
    }
  }
  return cards;
}

export function dashboardCards(ctx: RuleCtx, dismissed: string[]): Card[] {
  const all = [
    ...medCards(ctx.meds, ctx.medLogs, ctx.today, ctx.now),
    ...activeConditions(ctx.profile).flatMap((c) => c.dashboardCards?.(ctx) ?? []),
  ];
  return all.filter((c) => !dismissed.includes(c.id) && (!c.until || new Date(c.until) > ctx.now));
}
