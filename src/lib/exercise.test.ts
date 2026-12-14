import { describe, expect, it } from 'vitest';
import { ACTIVITIES, exerciseKcal, matchActivity, parseMinutes, weekStart, weekSummary } from './exercise';
import { norm } from './calc';
import type { ExerciseLog } from '../types';

const log = (date: string, kind: ExerciseLog['kind'], minutes: number, kcal = 100): ExerciseLog => ({
  date,
  time: `${date}T10:00:00.000Z`,
  activityId: 'x',
  name: 'x',
  kind,
  minutes,
  met: 4,
  kg: 80,
  kcal,
});

describe('exercise', () => {
  it('MET × kg × saat', () => {
    expect(exerciseKcal(3.5, 80, 60)).toBe(280);
    expect(exerciseKcal(5, 70, 30)).toBe(175);
    expect(exerciseKcal(5, 70, 0)).toBe(0);
  });

  it('aktivite id ve anahtarları tekil/normalize', () => {
    expect(new Set(ACTIVITIES.map((a) => a.id)).size).toBe(ACTIVITIES.length);
    for (const a of ACTIVITIES) for (const k of a.keys) expect(norm(k)).toBe(k);
  });

  it('program maddesini aktiviteyle eşleştirir (en uzun anahtar)', () => {
    expect(matchActivity('Tempolu yürüyüş')?.id).toBe('walk-brisk');
    expect(matchActivity('Yürüyüş')?.id).toBe('walk');
    expect(matchActivity('Hafif koşu')?.id).toBe('jog');
    expect(matchActivity('Squat 3x12')?.kind).toBe('strength');
    expect(matchActivity('Kondisyon bisikleti')?.id).toBe('bike');
    expect(matchActivity('Masa tenisi')?.id).toBe('tabletennis');
    expect(matchActivity('Meditasyon')).toBeNull();
  });

  it('detaydan dakika çıkarır', () => {
    expect(parseMinutes('30 dk')).toBe(30);
    expect(parseMinutes('20-30 dakika, orta tempo')).toBe(20);
    expect(parseMinutes('1 saat')).toBe(60);
    expect(parseMinutes('1,5 saat')).toBe(90);
    expect(parseMinutes('3 set × 12 tekrar')).toBeNull();
  });

  it('hafta pazartesi başlar', () => {
    expect(weekStart('2026-12-14')).toBe('2026-12-14'); // Pazartesi
    expect(weekStart('2026-12-20')).toBe('2026-12-14'); // Pazar
    expect(weekStart('2026-12-13')).toBe('2026-12-07');
  });

  it('haftalık özet', () => {
    const s = weekSummary(
      [
        log('2026-12-13', 'cardio', 60), // önceki hafta
        log('2026-12-14', 'cardio', 30),
        log('2026-12-14', 'strength', 20),
        log('2026-12-15', 'strength', 25),
        log('2026-12-16', 'sport', 40),
        log('2026-12-17', 'flex', 15),
      ],
      '2026-12-17',
    );
    expect(s.minutes).toBe(130);
    expect(s.aerobicMin).toBe(70);
    expect(s.strengthDays).toBe(2);
    expect(s.activeDays).toBe(4);
    expect(s.kcal).toBe(500);
  });
});
