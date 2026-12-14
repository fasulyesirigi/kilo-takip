import { describe, expect, it } from 'vitest';
import { parseProgram, workoutFor } from './program';

const valid = {
  version: 1,
  person: 'yavuz',
  createdAt: '2026-12-14',
  summary: 'Haftada ~0,5 kg kayıp hedefli program.',
  targets: { kcal: 2100, proteinG: 110.4, waterMl: 2800 },
  diet: {
    principles: ['Her öğünde protein'],
    meals: [
      { meal: 'breakfast', options: ['2 yumurta, peynir, domates'] },
      { meal: 'dinner', options: ['Izgara tavuk + salata'] },
    ],
    avoid: ['Şekerli içecekler'],
  },
  exercise: {
    week: [
      { day: 'Pazartesi', title: 'Yürüyüş', items: [{ name: 'Tempolu yürüyüş', detail: '30 dk' }] },
      { day: 'Çarşamba', title: 'Direnç', items: [{ name: 'Squat', detail: '3x12' }] },
    ],
    notes: [],
  },
  warnings: ['İlaç ve doz kararları doktorundur.'],
};

describe('parseProgram', () => {
  it('kod bloğu ve açıklama metniyle yapıştırılsa da okur, eksik listeleri doldurur', () => {
    const p = parseProgram('İşte programın:\n```json\n' + JSON.stringify(valid) + '\n```\nİyi şanslar!');
    expect(p.person).toBe('yavuz');
    expect(p.targets).toEqual({ kcal: 2100, proteinG: 110, waterMl: 2800 });
    expect(p.diet.notes).toEqual([]);
    expect(p.exercise.week[0].items[0]).toEqual({ name: 'Tempolu yürüyüş', detail: '30 dk' });
  });

  it('anlaşılır hata mesajları', () => {
    expect(() => parseProgram('merhaba')).toThrow('JSON bulunamadı');
    expect(() => parseProgram('{"version":1,')).toThrow('JSON bulunamadı');
    expect(() => parseProgram(JSON.stringify({ ...valid, person: 'ali' }))).toThrow('person');
    expect(() => parseProgram(JSON.stringify({ ...valid, exercise: { week: [{ day: 'Monday', title: 'x' }] } }))).toThrow('gün adı');
    expect(() => parseProgram(JSON.stringify({ ...valid, diet: { meals: [{ meal: 'brunch', options: ['x'] }] } }))).toThrow('diet.meals[0]');
  });
});

describe('workoutFor', () => {
  it('tarihin gününü bulur', () => {
    const p = parseProgram(JSON.stringify(valid));
    expect(workoutFor(p, '2026-12-14')?.title).toBe('Yürüyüş'); // Pazartesi
    expect(workoutFor(p, '2026-12-16')?.title).toBe('Direnç'); // Çarşamba
    expect(workoutFor(p, '2026-12-20')).toBeNull(); // Pazar
  });
});
