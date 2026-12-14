import { describe, expect, it } from 'vitest';
import type { Med, MedLog, Profile } from '../types';
import type { RuleCtx } from './types';
import { dashboardCards, foodWarnings, medCards, medWarnings } from './index';

const profile: Profile = {
  id: 1,
  name: 'Test',
  sex: 'male',
  birthYear: 1996,
  heightCm: 180,
  startWeightKg: 100,
  goalWeightKg: 80,
  activity: 'light',
  conditions: ['hypothyroid'],
  targetsOverride: {},
  createdAt: '2026-12-01T00:00:00Z',
};
const thyroid: Med = {
  id: 1,
  name: 'Euthyrox',
  dose: '75 mcg',
  times: ['07:00'],
  timing: 'empty',
  tags: ['levotiroksin'],
  schedule: { kind: 'daily' },
  active: 1,
  createdAt: '2026-12-01T00:00:00Z',
};
const calcium: Med = { ...thyroid, id: 2, name: 'Kalsiyum', tags: ['kalsiyum'], times: ['13:00'], timing: 'food' };
const biotin: Med = { ...thyroid, id: 3, name: 'Biotin', tags: ['biotin'], times: ['09:00'], timing: 'any' };

const today = '2026-12-14';
const at = (h: number, m = 0) => new Date(2026, 11, 14, h, m);
const taken = (med: Med, d: Date): MedLog => ({ medId: med.id!, date: today, slot: med.times[0], status: 'taken', at: d.toISOString() });

function ctx(over: Partial<RuleCtx> = {}): RuleCtx {
  return { profile, now: at(7, 10), today, meds: [thyroid, calcium], medLogs: [], labs: [], currentKg: 100, notes: [], ...over };
}

describe('kahvaltı sayacı', () => {
  it('ilaçtan 10 dk sonra yemek → uyarı, kafeinde ek not', () => {
    const c = ctx({ medLogs: [taken(thyroid, at(7))] });
    const w = foodWarnings(c, { name: 'Türk kahvesi', tags: ['kafein'] });
    expect(w[0].level).toBe('warn');
    expect(w[0].text).toContain('20 dk kaldı');
    expect(w[0].text).toContain('Kahve');
    const card = dashboardCards(c, []).find((x) => x.id === 'hypo-breakfast');
    expect(card?.until).toBe(new Date(at(7, 30)).toISOString());
  });
  it('ayarlanmış 60 dk; süre geçince uyarı ve kart yok', () => {
    const c = ctx({ profile: { ...profile, breakfastWaitMin: 60 }, medLogs: [taken(thyroid, at(7))], now: at(7, 45) });
    expect(foodWarnings(c, { name: 'Peynir', tags: [] })[0].text).toContain('15 dk kaldı');
    const later = { ...c, now: at(8, 1) };
    expect(foodWarnings(later, { name: 'Peynir', tags: [] })).toEqual([]);
    expect(dashboardCards(later, []).some((x) => x.id === 'hypo-breakfast')).toBe(false);
  });
  it('ilaç alınmadan sabah yemek → bilgi notu', () => {
    const w = foodWarnings(ctx({ now: at(8) }), { name: 'Yumurta', tags: [] });
    expect(w).toHaveLength(1);
    expect(w[0].level).toBe('info');
    expect(foodWarnings(ctx({ now: at(13) }), { name: 'Yumurta', tags: [] })).toEqual([]);
  });
  it('soya/yüksek lif ilaçtan sonraki 4 saatte bilgi notu', () => {
    const c = ctx({ medLogs: [taken(thyroid, at(7))], now: at(9) });
    expect(foodWarnings(c, { name: 'Mercimek', tags: ['yuksek-lif'] })).toEqual([expect.objectContaining({ level: 'info' })]);
    expect(foodWarnings({ ...c, now: at(11, 30) }, { name: 'Mercimek', tags: ['yuksek-lif'] })).toEqual([]);
  });
  it('hipotiroid profili kapalıysa kural yok', () => {
    const c = ctx({ profile: { ...profile, conditions: [] }, medLogs: [taken(thyroid, at(7))] });
    expect(foodWarnings(c, { name: 'Kahve', tags: ['kafein'] })).toEqual([]);
  });
});

describe('takviye aralığı', () => {
  it('kalsiyum ilaçtan 4 saat içinde → uyarı, sonra yok', () => {
    const c = ctx({ medLogs: [taken(thyroid, at(7))], now: at(10) });
    expect(medWarnings(c, calcium)[0].text).toContain('4 saat');
    expect(medWarnings({ ...c, now: at(11, 30) }, calcium)).toEqual([]);
  });
  it('önce kalsiyum alındıysa tiroid ilacında uyarı', () => {
    const c = ctx({ medLogs: [taken(calcium, at(6))], now: at(7) });
    expect(medWarnings(c, thyroid)[0].text).toContain('Kalsiyum');
  });
  it('biotin + 7 gün içinde tahlil', () => {
    const c = ctx({ meds: [thyroid, biotin], profile: { ...profile, nextLabDate: '2026-12-18' } });
    expect(medWarnings(c, biotin)[0].text).toContain('Biotin');
    expect(dashboardCards(c, []).some((x) => x.id === 'hypo-biotin-2026-12-18')).toBe(true);
  });
});

describe('Bugün kartları', () => {
  it('tahlil tarihi yoksa kapatılabilir bilgi kartı', () => {
    const cards = dashboardCards(ctx(), []);
    expect(cards.find((x) => x.id === 'hypo-lab-missing')?.dismissible).toBe(true);
    expect(dashboardCards(ctx(), ['hypo-lab-missing']).some((x) => x.id === 'hypo-lab-missing')).toBe(false);
  });
  it('son TSH + 6 ay; 14 gün kala uyarı', () => {
    const labs = [{ date: '2026-06-20', test: 'TSH', value: 2.1, unit: 'mIU/L' }];
    const card = dashboardCards(ctx({ labs }), []).find((x) => x.id.startsWith('hypo-lab-'));
    expect(card?.text).toBe('Tahlile 6 gün kaldı.');
    const early = dashboardCards(ctx({ labs: [{ ...labs[0], date: '2026-08-01' }] }), []);
    expect(early.some((x) => x.id.startsWith('hypo-lab'))).toBe(false);
  });
  it('%5 ve %10 kilo kaybında TSH notu', () => {
    const p = { ...profile, nextLabDate: '2027-06-01' };
    expect(dashboardCards(ctx({ profile: p, currentKg: 96 }), []).map((c) => c.id)).not.toContain('hypo-loss-5');
    expect(dashboardCards(ctx({ profile: p, currentKg: 95 }), []).map((c) => c.id)).toContain('hypo-loss-5');
    const ten = dashboardCards(ctx({ profile: p, currentKg: 89 }), []).find((c) => c.id === 'hypo-loss-10');
    expect(ten?.text).toContain('doktorunla');
  });
  it('düşük enerji', () => {
    const notes = [
      { date: '2026-12-12', energy: 2 },
      { date: '2026-12-13', energy: 1 },
      { date: '2026-12-14', energy: 2 },
    ];
    expect(dashboardCards(ctx({ notes }), []).some((c) => c.title === 'Enerjin düşük')).toBe(true);
  });
});

describe('ilaç kartları', () => {
  it('saati 1 saat geçen işaretsiz doz bekleyen olarak görünür; erteleme süresince gizlenir', () => {
    expect(medCards([thyroid], [], today, at(7, 30))).toEqual([]);
    expect(medCards([thyroid], [], today, at(8, 1))[0].text).toBe('Euthyrox (07:00)');
    const snoozed: MedLog = { ...taken(thyroid, at(8)), status: 'snoozed', snoozeUntil: at(8, 30).toISOString() };
    expect(medCards([thyroid], [snoozed], today, at(8, 10))).toEqual([]);
    expect(medCards([thyroid], [snoozed], today, at(8, 31))).toHaveLength(1);
  });
  it('stok 7 günden az', () => {
    expect(medCards([{ ...thyroid, stock: 5 }], [taken(thyroid, at(7))], today, at(9))[0].title).toBe('Stok azalıyor');
  });
});
