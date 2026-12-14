import { describe, expect, it } from 'vitest';
import { CATEGORIES, SEED_FOODS } from './foods';

describe('hazır yemek listesi', () => {
  it('isimler tekil', () => {
    const names = SEED_FOODS.map((f) => f.name);
    expect(new Set(names).size).toBe(names.length);
  });
  it('değerler ve birimler geçerli', () => {
    for (const f of SEED_FOODS) {
      expect(CATEGORIES[f.category], f.name).toBeDefined();
      expect(f.kcal100, f.name).toBeGreaterThanOrEqual(0);
      expect(f.protein100, f.name).toBeGreaterThanOrEqual(0);
      expect(f.units.length, f.name).toBeGreaterThan(1);
      for (const u of f.units) {
        expect(u.name, f.name).toBeTruthy();
        expect(u.grams, `${f.name} / ${u.name}`).toBeGreaterThan(0);
      }
    }
  });
});
