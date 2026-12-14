import { describe, expect, it } from 'vitest';
import type { Med, MedLog, Profile } from '../types';
import type { RuleCtx } from './types';
import { dashboardCards, foodWarnings } from './index';
import { missedPills, sickAfterPill } from './pmos';
import { cycleStats, periodStarts } from '../lib/cycle';
import { GL_TAGS, SEED_FOODS } from '../data/foods';

const profile: Profile = {
  id: 1,
  name: 'Test',
  sex: 'female',
  birthYear: 1998,
  heightCm: 165,
  startWeightKg: 80,
  goalWeightKg: 65,
  activity: 'light',
  conditions: ['pmos'],
  targetsOverride: {},
  createdAt: '2026-11-01T00:00:00Z',
};
// 2026-12-01'de kutuya başlandı: 14 Aralık = 14. gün
const diane: Med = {
  id: 1,
  name: 'Diane-35',
  dose: '1 tablet',
  times: ['21:00'],
  timing: 'any',
  tags: ['kombine-hap'],
  schedule: { kind: 'cycle', onDays: 21, offDays: 7, startDate: '2026-12-01' },
  active: 1,
  createdAt: '2026-11-01T00:00:00Z',
};

const today = '2026-12-14';
const at = (d: number, h: number, m = 0) => new Date(2026, 11, d, h, m);
const taken = (date: string, when: Date): MedLog => ({ medId: 1, date, slot: '21:00', status: 'taken', at: when.toISOString() });
const yLog = taken('2026-12-13', at(13, 21));

function ctx(over: Partial<RuleCtx> = {}): RuleCtx {
  return { profile, now: at(14, 12), today, meds: [diane], medLogs: [], yesterdayLogs: [yLog], labs: [], currentKg: 80, notes: [], ...over };
}
const ids = (c: RuleCtx) => dashboardCards(c, []).map((x) => x.id);

describe('pmos: kutu günü', () => {
  it('14. gün ve ara haftası', () => {
    const card = dashboardCards(ctx(), []).find((x) => x.id.startsWith('pmos-cycle'));
    expect(card?.title).toContain('14/21');
    const brk = dashboardCards(ctx({ today: '2026-12-24', now: at(24, 12), yesterdayLogs: [] }), []).find((x) => x.id.startsWith('pmos-cycle'));
    expect(brk?.title).toContain('ara haftası');
    expect(brk?.text).toContain('Ara günü 3/7');
    const last = dashboardCards(ctx({ today: '2026-12-28', now: at(28, 12), yesterdayLogs: [] }), []).find((x) => x.id.startsWith('pmos-cycle'));
    expect(last?.text).toContain('Yarın yeni kutuya');
  });
});

describe('pmos: unutulan hap', () => {
  it('saati gelmeden uyarı yok; dün alındıysa uyarı yok', () => {
    expect(missedPills(ctx())).toEqual([]);
  });
  it('12 saatten az gecikme → hemen al notu', () => {
    const m = missedPills(ctx({ now: at(14, 23) }));
    expect(m).toHaveLength(1);
    const card = dashboardCards(ctx({ now: at(14, 23) }), []).find((x) => x.id.startsWith('pmos-missed'));
    expect(card?.text).toContain('hemen alınır');
  });
  it('dün alınmadı, 12 saat geçti → prospektüs uyarısı', () => {
    const c = ctx({ yesterdayLogs: [], now: at(14, 10) });
    const card = dashboardCards(c, []).find((x) => x.id.startsWith('pmos-missed'));
    expect(card?.title).toContain('12 saat geçti');
    expect(card?.text).toContain('Prospektüs');
  });
  it('ara haftasında unutulan hap sayılmaz', () => {
    expect(missedPills(ctx({ today: '2026-12-24', now: at(24, 23), yesterdayLogs: [] }))).toEqual([]);
  });
});

describe('pmos: kusma/ishal', () => {
  it('haptan 3 saat sonra → uyarı; 5 saat sonra → yok', () => {
    const c = ctx({ notes: [{ date: '2026-12-14', sickAt: [at(14, 0).toISOString()] }] });
    expect(sickAfterPill(c)).not.toBeNull();
    expect(ids(c).some((i) => i.startsWith('pmos-sick'))).toBe(true);
    const late = ctx({ notes: [{ date: '2026-12-14', sickAt: [at(14, 2, 30).toISOString()] }] });
    expect(sickAfterPill(late)).toBeNull();
  });
});

describe('pmos: sigara ve kilo', () => {
  it('sigara içiyorsa aylık uyarı, içmiyorsa bilgi notu', () => {
    expect(ids(ctx({ profile: { ...profile, smoker: true } }))).toContain('pmos-smoke-2026-12');
    expect(ids(ctx())).toContain('pmos-clot-info');
    expect(ids(ctx({ meds: [] }))).not.toContain('pmos-clot-info');
  });
  it('%5 kilo kaybı → motivasyon', () => {
    expect(ids(ctx({ currentKg: 75.5 }))).toContain('pmos-loss-5');
  });
});

describe('pmos: yemek', () => {
  it('şekerli → bilgi, proteinli → olumlu', () => {
    expect(foodWarnings(ctx(), { name: 'Baklava', tags: ['sekerli'] })[0].level).toBe('info');
    expect(foodWarnings(ctx(), { name: 'Beyaz ekmek', tags: ['rafine-karb'] })[0].text).toContain('Rafine');
    expect(foodWarnings(ctx(), { name: 'Yumurta', tags: [], kcal100: 155, protein100: 13 })[0].level).toBe('good');
    expect(foodWarnings(ctx(), { name: 'Elma', tags: [], kcal100: 52, protein100: 0.3 })).toEqual([]);
  });
});

describe('glisemik etiketler', () => {
  it('her isim hazır listede var', () => {
    const names = new Set(SEED_FOODS.map((f) => f.name));
    expect(Object.keys(GL_TAGS).filter((n) => !names.has(n))).toEqual([]);
    expect(SEED_FOODS.find((f) => f.name === 'Baklava')?.tags).toContain('sekerli');
  });
});

describe('adet döngüsü', () => {
  const notes = ['2026-10-05', '2026-10-06', '2026-11-02', '2026-11-03', '2026-11-30', '2026-12-01'].map((date) => ({ date, period: true }));
  it('başlangıçlar ve ortalama', () => {
    expect(periodStarts(notes)).toEqual(['2026-10-05', '2026-11-02', '2026-11-30']);
    const s = cycleStats(notes, today);
    expect(s.lengths).toEqual([28, 28]);
    expect(s.avgLength).toBe(28);
    expect(s.dayOfCycle).toBe(15);
  });
  it('kayıt yoksa boş', () => {
    expect(cycleStats([], today)).toEqual({ lastStart: null, dayOfCycle: null, avgLength: null, lengths: [] });
  });
});
