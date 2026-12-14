import type { Med, MedLog } from '../types';
import { addDays, formatShort } from '../lib/date';
import { cycleInfo, hhmm, isDueOn, slotDate } from '../lib/meds';
import type { Card, ConditionProfile, RuleCtx, Warning } from './types';

/**
 * PMOS (eski adıyla PKOS/PCOS) profili. Kombine hap (Diane-35) + inositol (Polisitol) kullanımı için.
 * Hap kuralları prospektüse dayalı genel bilgidir; metinler "prospektüse bak / doktoruna sor" dilinde kalır.
 */

/** Diane prospektüsünde unutulan tablet için bilinen sınır (saat). Prospektüsten teyit edilmeli. */
export const MISSED_LIMIT_H = 12;
/** Hap sonrası bu süre içinde kusma/ishal emilimi etkileyebilir */
export const SICK_WINDOW_H = 4;

const isPill = (m: Med) => m.tags.includes('kombine-hap');
const H = 3_600_000;

export interface MissedPill {
  med: Med;
  date: string;
  slot: string;
  lateH: number;
}

/** Bugün ya da dün alınması gerekip "alındı" işaretlenmemiş hap dozları (en az 1 saat gecikmiş) */
export function missedPills(ctx: RuleCtx): MissedPill[] {
  const out: MissedPill[] = [];
  const yesterday = addDays(ctx.today, -1);
  const days: [string, MedLog[] | undefined][] = [
    [yesterday, ctx.yesterdayLogs],
    [ctx.today, ctx.medLogs],
  ];
  for (const med of ctx.meds.filter(isPill)) {
    for (const [date, logs] of days) {
      if (!logs || date < med.createdAt.slice(0, 10) || !isDueOn(med, date)) continue;
      for (const slot of med.times) {
        const taken = logs.some((l) => l.medId === med.id && l.date === date && l.slot === slot && l.status === 'taken');
        if (taken) continue;
        const lateH = (ctx.now.getTime() - slotDate(date, slot).getTime()) / H;
        if (lateH >= 1) out.push({ med, date, slot, lateH });
      }
    }
  }
  return out;
}

/** Hap alındıktan sonraki SICK_WINDOW_H saat içinde kaydedilen kusma/ishal */
export function sickAfterPill(ctx: RuleCtx): { med: Med; takenAt: string; sickAt: string } | null {
  const logs = [...(ctx.yesterdayLogs ?? []), ...ctx.medLogs].filter((l) => l.status === 'taken');
  const sick = ctx.notes.flatMap((n) => n.sickAt ?? []);
  for (const s of sick.sort().reverse()) {
    for (const l of logs) {
      const med = ctx.meds.find((m) => m.id === l.medId);
      if (!med || !isPill(med)) continue;
      const dh = (new Date(s).getTime() - new Date(l.at).getTime()) / H;
      if (dh >= 0 && dh <= SICK_WINDOW_H) return { med, takenAt: l.at, sickAt: s };
    }
  }
  return null;
}

function cycleCard(ctx: RuleCtx, med: Med): Card | null {
  const c = cycleInfo(med, ctx.today);
  if (!c) return null;
  if (c.inBreak) {
    const next = addDays(ctx.today, c.offDays - c.breakDay + 1);
    return {
      id: `pmos-cycle-${med.id}-${ctx.today}`,
      level: 'info',
      title: `${med.name}: ara haftası`,
      text: `Ara günü ${c.breakDay}/${c.offDays}. ${
        c.breakDay === c.offDays ? 'Yarın yeni kutuya başla.' : `Yeni kutu: ${formatShort(next)}.`
      } Bu günlerde adet kanaması olabilir.`,
      dismissible: true,
    };
  }
  return {
    id: `pmos-cycle-${med.id}-${ctx.today}`,
    level: 'info',
    title: `${med.name}: kutu günü ${c.day}/${c.onDays}`,
    text: c.day === c.onDays ? 'Bugün kutunun son hapı; yarından itibaren ara haftası.' : `Her gün aynı saatte (${med.times.join(', ')}).`,
    dismissible: true,
  };
}

export const pmos: ConditionProfile = {
  id: 'pmos',
  name: 'PMOS (PKOS)',

  onFoodLog(_ctx, food) {
    const out: Warning[] = [];
    if (food.tags.includes('sekerli')) {
      out.push({
        level: 'info',
        text: 'Şekerli yiyecekler kan şekerini hızlı yükseltir. PMOS\'ta düşük glisemik yük önerilir: küçük porsiyon, yanında protein ya da lif iyi gelir.',
      });
    } else if (food.tags.includes('rafine-karb')) {
      out.push({
        level: 'info',
        text: 'Rafine karbonhidrat. Tam tahıllı/kepekli seçenek ya da yanına protein ve sebze eklemek kan şekerini dengeler.',
      });
    }
    const proteinRich = !!food.kcal100 && (food.protein100 ?? 0) * 4 >= food.kcal100 * 0.3;
    if (!out.length && (proteinRich || food.tags.includes('yuksek-lif'))) {
      out.push({ level: 'good', text: `${proteinRich ? 'Protein' : 'Lif'} kan şekerini dengelemeye yardımcı. İyi seçim 👍` });
    }
    return out;
  },

  dashboardCards(ctx) {
    const cards: Card[] = [];
    const pills = ctx.meds.filter(isPill);

    for (const m of pills) {
      const c = cycleCard(ctx, m);
      if (c) cards.push(c);
    }

    for (const p of missedPills(ctx)) {
      const when = `${p.date === ctx.today ? 'bugün' : 'dün'} ${p.slot}`;
      const over = p.lateH >= MISSED_LIMIT_H;
      cards.push({
        id: `pmos-missed-${p.med.id}-${p.date}-${p.slot}-${over ? 'over' : 'under'}`,
        level: 'warn',
        title: over ? `${p.med.name}: ${MISSED_LIMIT_H} saat geçti` : `${p.med.name} unutuldu mu?`,
        text: over
          ? `${when} dozu işaretlenmedi (~${Math.floor(p.lateH)} saat). ${MISSED_LIMIT_H} saati geçen gecikmede koruma azalmış olabilir; ne yapacağın kutudaki haftaya göre değişir. Prospektüsteki "unutulan tablet" bölümüne bak ya da eczacına/doktoruna danış. Aldıysan İlaçlar'da işaretle.`
          : `${when} dozu henüz işaretlenmedi. Prospektüse göre gecikme ${MISSED_LIMIT_H} saatten azsa genelde hatırlayınca hemen alınır, sonraki hap her zamanki saatinde. Prospektüsünden teyit et.`,
        link: '/ilaclar',
      });
    }

    const sick = sickAfterPill(ctx);
    if (sick) {
      cards.push({
        id: `pmos-sick-${sick.sickAt}`,
        level: 'warn',
        title: 'Kusma/ishal ve hap',
        text: `${sick.med.name} ${hhmm(new Date(sick.takenAt))}'de alındı, ${SICK_WINDOW_H} saat içinde kusma/ishal kaydedildi. Hap emilmemiş olabilir, koruma etkilenebilir. Prospektüse bak (genelde unutulan tablet gibi değerlendirilir) ya da eczacına danış.`,
        dismissible: true,
      });
    }

    if (pills.length) {
      const signs = 'Bacakta ağrı/şişlik, ani nefes darlığı, göğüs ağrısı ya da ani şiddetli baş ağrısı olursa hemen acile git.';
      cards.push(
        ctx.profile.smoker
          ? {
              id: `pmos-smoke-${ctx.today.slice(0, 7)}`,
              level: 'warn',
              title: 'Sigara ve kombine hap',
              text: `Sigara, kombine hapla birlikte pıhtı riskini artırır. Bunu ve bırakma desteğini doktorunla konuş. ${signs}`,
              dismissible: true,
            }
          : {
              id: 'pmos-clot-info',
              level: 'info',
              title: 'Hap kullanırken',
              text: `${signs} Hapı ne kadar süre kullanacağın doktorunun kararı.`,
              dismissible: true,
            },
      );
    }

    const start = ctx.profile.startWeightKg;
    const lossPct = start > 0 ? ((start - ctx.currentKg) / start) * 100 : 0;
    const step = lossPct >= 10 ? 10 : lossPct >= 5 ? 5 : 0;
    if (step) {
      cards.push({
        id: `pmos-loss-${step}`,
        level: 'good',
        title: `%${step} kilo kaybı`,
        text: `Başlangıca göre %${Math.floor(lossPct)} verdin. PMOS'ta %5–10 kilo kaybıyla adet düzeni ve diğer belirtiler iyileşebilir. Böyle devam!`,
        dismissible: true,
      });
    }

    return cards;
  },
};
