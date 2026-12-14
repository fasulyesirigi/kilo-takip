import { describe, expect, it } from 'vitest';
import { lastTwoWeeks, periodSummary, symptomSummary, weeklyWeights, type PeriodData } from './report';

const data: PeriodData = {
  foodLogs: [
    { date: '2026-12-10', kcal: 800, proteinG: 30 },
    { date: '2026-12-10', kcal: 1000, proteinG: 40 },
    { date: '2026-12-12', kcal: 1600, proteinG: 80 },
    { date: '2026-12-01', kcal: 3000, proteinG: 10 },
  ],
  waterLogs: [
    { date: '2026-12-10', ml: 2000 },
    { date: '2026-12-12', ml: 1000 },
  ],
  exercises: [
    { date: '2026-12-11', minutes: 30 },
    { date: '2026-12-13', minutes: 45 },
  ],
  weights: [
    { date: '2026-12-13', kg: 94.6 },
    { date: '2026-12-08', kg: 95.4 },
    { date: '2026-12-01', kg: 96 },
  ],
  notes: [
    { date: '2026-12-10', energy: 3, acne: 2 },
    { date: '2026-12-12', energy: 4, period: true, sickAt: ['2026-12-12T08:00:00Z'] },
  ],
};

describe('periodSummary', () => {
  it('ortalamaları sadece kayıtlı günlerden alır', () => {
    const s = periodSummary(data, '2026-12-08', '2026-12-14', 2000);
    expect(s.days).toBe(7);
    expect(s.loggedDays).toBe(2);
    expect(s.avgKcal).toBe(1700);
    expect(s.avgProteinG).toBe(75);
    expect(s.avgWaterMl).toBe(1500);
    expect(s.waterGoalDays).toBe(1);
    expect(s.exerciseMin).toBe(75);
    expect(s.exerciseSessions).toBe(2);
    expect(s.weightChange).toBe(-0.8);
    expect(s.avgEnergy).toBe(3.5);
  });

  it('boş aralıkta null döner', () => {
    const s = periodSummary(data, '2026-11-01', '2026-11-07', 2000);
    expect(s.avgKcal).toBeNull();
    expect(s.weightChange).toBeNull();
  });
});

describe('lastTwoWeeks', () => {
  it('son 7 ve önceki 7 günü ayırır', () => {
    const { current, previous } = lastTwoWeeks(data, '2026-12-14', 2000);
    expect(current.loggedDays).toBe(2);
    expect(previous.loggedDays).toBe(1);
    expect(previous.avgKcal).toBe(3000);
  });
});

describe('weeklyWeights', () => {
  it('pazartesi başlangıçlı haftalara böler', () => {
    expect(weeklyWeights(data.weights, '2026-11-01', '2026-12-14')).toEqual([
      { week: '2026-11-30', avg: 96, n: 1 },
      { week: '2026-12-07', avg: 95, n: 2 },
    ]);
  });
});

describe('symptomSummary', () => {
  it('adet, sivilce ve kusma günlerini sayar', () => {
    expect(symptomSummary(data.notes, '2026-12-01', '2026-12-14')).toEqual({ periodDays: 1, avgAcne: 2, avgHair: null, sickDays: 1 });
  });
});
