import { describe, expect, it } from 'vitest';
import type { Food, Profile } from '../types';
import { bmr, computeTargets, goalProgress, movingAverage, norm, portion, searchFoods, streak } from './calc';

const profile: Profile = {
  id: 1,
  name: 'Test',
  sex: 'male',
  birthYear: 1996,
  heightCm: 180,
  startWeightKg: 95,
  goalWeightKg: 80,
  activity: 'light',
  conditions: [],
  targetsOverride: {},
  createdAt: '2026-12-01T00:00:00Z',
};
const now = new Date(2026, 11, 14);

describe('bmr', () => {
  it('Mifflin-St Jeor erkek/kadın', () => {
    expect(bmr('male', 80, 180, 30)).toBe(1780);
    expect(bmr('female', 60, 165, 30)).toBe(1320.25);
  });
});

describe('computeTargets', () => {
  it('TDEE − 500, 10\'a yuvarlanmış', () => {
    // bmr = 950 + 1125 - 150 + 5 = 1930; ×1.375 = 2653.75; −500 = 2153.75 → 2150
    const t = computeTargets(profile, 95, now);
    expect(t.kcal).toBe(2150);
    expect(t.proteinG).toBe(96);
    expect(t.waterMl).toBe(2850);
  });
  it('alt sınırın altına inmez', () => {
    const p: Profile = { ...profile, sex: 'female', heightCm: 150, activity: 'sedentary' };
    expect(computeTargets(p, 50, now).kcal).toBe(1200);
  });
  it('override hesaplananı ezer', () => {
    const p: Profile = { ...profile, targetsOverride: { kcal: 1800 } };
    expect(computeTargets(p, 95, now).kcal).toBe(1800);
  });
});

const food: Food = {
  name: 'Mercimek çorbası',
  category: 'corba',
  kcal100: 56,
  protein100: 3.2,
  units: [{ name: 'kase', grams: 250 }, { name: 'gram', grams: 1 }],
  tags: [],
  favorite: 0,
  custom: 0,
};

describe('portion', () => {
  it('birim × miktar', () => {
    expect(portion(food, 'kase', 1.5)).toEqual({ grams: 375, kcal: 210, proteinG: 12 });
  });
  it('bilinmeyen birim gram sayılır', () => {
    expect(portion(food, 'yok', 100).kcal).toBe(56);
  });
});

describe('movingAverage', () => {
  it('7 günlük pencere', () => {
    const r = movingAverage([
      { date: '2026-12-01', kg: 90 },
      { date: '2026-12-05', kg: 89 },
      { date: '2026-12-08', kg: 88 },
    ]);
    expect(r.map((x) => x.avg)).toEqual([90, 89.5, 88.5]);
  });
});

describe('streak', () => {
  it('bugün kayıt yoksa dünden sayar', () => {
    const s = new Set(['2026-12-11', '2026-12-12', '2026-12-13']);
    expect(streak(s, '2026-12-14')).toBe(3);
    expect(streak(new Set(['2026-12-14', '2026-12-12']), '2026-12-14')).toBe(1);
  });
});

describe('goalProgress', () => {
  it('0..1 arası', () => {
    expect(goalProgress(95, 90, 80)).toBeCloseTo(1 / 3);
    expect(goalProgress(95, 97, 80)).toBe(0);
  });
});

describe('arama', () => {
  it('Türkçe karakter duyarsız', () => {
    expect(norm('ÇİĞ Köfte')).toBe('cig kofte');
    expect(searchFoods([food], 'mercimek corba')).toHaveLength(1);
    expect(searchFoods([food], 'MERCİMEK')).toHaveLength(1);
    expect(searchFoods([food], 'nohut')).toHaveLength(0);
  });
});
