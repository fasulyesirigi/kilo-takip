import { describe, expect, it } from 'vitest';
import { bestStreak, computeBadges, currentStreaks, waterGoalDates } from './badges';

const set = (...d: string[]) => new Set(d);

describe('bestStreak', () => {
  it('en uzun ardışık seriyi bulur', () => {
    expect(bestStreak(set())).toBe(0);
    expect(bestStreak(set('2026-12-01', '2026-12-02', '2026-12-03', '2026-12-10', '2026-12-11'))).toBe(3);
    expect(bestStreak(set('2026-12-31', '2027-01-01'))).toBe(2);
  });
});

describe('waterGoalDates', () => {
  it('günlük toplamı hedefe ulaşan günleri verir', () => {
    const logs = [
      { date: '2026-12-01', ml: 1000 },
      { date: '2026-12-01', ml: 1200 },
      { date: '2026-12-02', ml: 500 },
    ];
    expect([...waterGoalDates(logs, 2000)]).toEqual(['2026-12-01']);
  });
});

describe('currentStreaks', () => {
  it('kayıt ve su serisini ayrı hesaplar', () => {
    const s = currentStreaks({ foodDates: set('2026-12-13', '2026-12-14'), waterDates: set('2026-12-13') }, '2026-12-14');
    expect(s).toEqual({ food: 2, water: 1 });
  });
});

describe('computeBadges', () => {
  const base = { foodDates: set(), waterDates: set(), exerciseCount: 0, weights: [], startKg: 100, goalKg: 80 };
  const get = (b: ReturnType<typeof computeBadges>, id: string) => b.find((x) => x.id === id)!;

  it('boş veride hiçbir rozet yok', () => {
    expect(computeBadges(base).some((b) => b.earned)).toBe(false);
  });

  it('kırılmış seri de rozeti korur, ilerleme oranı verir', () => {
    const days = Array.from({ length: 7 }, (_, i) => `2026-11-0${i + 1}`);
    const b = computeBadges({ ...base, foodDates: new Set(days), exerciseCount: 4 });
    expect(get(b, 'log-7').earned).toBe(true);
    expect(get(b, 'log-30').progress).toBeCloseTo(7 / 30);
    expect(get(b, 'ex-1').earned).toBe(true);
    expect(get(b, 'ex-10').progress).toBeCloseTo(0.4);
  });

  it('kilo rozetleri 7 günlük ortalamaya bakar', () => {
    // Tek tartı 99 olsa da ortalama 99,5: rozet yok
    const spike = computeBadges({ ...base, weights: [{ date: '2026-12-01', kg: 100 }, { date: '2026-12-02', kg: 99 }] });
    expect(get(spike, 'kg-1').earned).toBe(false);
    const w = [
      { date: '2026-12-01', kg: 95 },
      { date: '2026-12-02', kg: 94.8 },
    ];
    const b = computeBadges({ ...base, weights: w });
    expect(get(b, 'kg-5p').earned).toBe(true);
    expect(get(b, 'kg-10p').earned).toBe(false);
    expect(get(b, 'goal').progress).toBeCloseTo(5.1 / 20, 2);
  });

  it('hedef başlangıçtan düşük değilse hedef rozeti yok', () => {
    expect(computeBadges({ ...base, goalKg: 100 }).find((b) => b.id === 'goal')).toBeUndefined();
  });
});
