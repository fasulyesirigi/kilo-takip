import { describe, expect, it } from 'vitest';
import type { Med, MedLog } from '../types';
import { adherence, buildIcs, cycleInfo, isDueOn, stockDays } from './meds';

const daily: Med = {
  id: 1,
  name: 'Euthyrox',
  dose: '75 mcg',
  times: ['07:00'],
  timing: 'empty',
  tags: ['levotiroksin'],
  schedule: { kind: 'daily' },
  active: 1,
  createdAt: '2026-12-01T08:00:00Z',
};
const cycle: Med = { ...daily, id: 2, name: 'Diane-35', schedule: { kind: 'cycle', onDays: 21, offDays: 7, startDate: '2026-12-01' } };

const log = (medId: number, date: string, status: MedLog['status'] = 'taken', slot = '07:00'): MedLog => ({
  medId,
  date,
  slot,
  status,
  at: `${date}T07:05:00`,
});

describe('döngü', () => {
  it('21+7: ilk 21 gün ilaç, sonraki 7 gün ara, sonra yeni kutu', () => {
    expect(isDueOn(cycle, '2026-11-30')).toBe(false);
    expect(isDueOn(cycle, '2026-12-01')).toBe(true);
    expect(isDueOn(cycle, '2026-12-21')).toBe(true);
    expect(isDueOn(cycle, '2026-12-22')).toBe(false);
    expect(isDueOn(cycle, '2026-12-28')).toBe(false);
    expect(isDueOn(cycle, '2026-12-29')).toBe(true);
    expect(cycleInfo(cycle, '2026-12-12')).toMatchObject({ day: 12, inBreak: false });
    expect(cycleInfo(cycle, '2026-12-23')).toMatchObject({ day: 23, inBreak: true, breakDay: 2 });
    expect(cycleInfo(daily, '2026-12-12')).toBeNull();
  });
});

describe('adherence', () => {
  it('geçmiş günler beklenir, bugün sadece işaretlendiyse sayılır', () => {
    const logs = [log(1, '2026-12-01'), log(1, '2026-12-02'), log(1, '2026-12-03', 'skipped'), log(1, '2026-12-05')];
    // 1–4 Aralık beklenen 4 doz, 5 Aralık (bugün) işaretli → 5; alınan 3
    expect(adherence(daily, logs, '2026-12-05')).toEqual({ taken: 3, expected: 5, pct: 60 });
  });
  it('ertelenen doz bugün için beklenmez, ara günleri sayılmaz', () => {
    expect(adherence(daily, [log(1, '2026-12-01', 'snoozed')], '2026-12-01').pct).toBeNull();
    const c = { ...cycle, createdAt: '2026-12-20T00:00:00Z' };
    // 20, 21 ilaç; 22–24 ara
    expect(adherence(c, [log(2, '2026-12-20'), log(2, '2026-12-21')], '2026-12-24')).toEqual({ taken: 2, expected: 2, pct: 100 });
  });
});

describe('stok', () => {
  it('günde iki dozda yarı gün', () => {
    expect(stockDays({ ...daily, times: ['07:00', '19:00'], stock: 9 })).toBe(4);
    expect(stockDays(daily)).toBeNull();
  });
});

describe('buildIcs', () => {
  it('günlük: tek etkinlik, sonsuz tekrar, alarm', () => {
    const ics = buildIcs(daily, '2026-12-14', new Date('2026-12-14T10:00:00Z'));
    expect(ics).toContain('DTSTART:20261214T070000');
    expect(ics).toContain('RRULE:FREQ=DAILY\r\n');
    expect(ics).toContain('TRIGGER:PT0M');
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(1);
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
  });
  it('döngü: içinde bulunulan kutunun kalan günleri + sonraki kutular', () => {
    const ics = buildIcs(cycle, '2026-12-12');
    expect(ics).toContain('DTSTART:20261212T070000\r\nDURATION:PT5M\r\nRRULE:FREQ=DAILY;COUNT=10');
    expect(ics).toContain('DTSTART:20261229T070000\r\nDURATION:PT5M\r\nRRULE:FREQ=DAILY;COUNT=21');
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(13);
    // ara haftasında: bu döngü atlanır
    expect(buildIcs(cycle, '2026-12-25').match(/BEGIN:VEVENT/g)).toHaveLength(12);
  });
  it('virgül ve noktalı virgül kaçışlanır', () => {
    expect(buildIcs({ ...daily, name: 'A,B;C' }, '2026-12-14')).toContain('SUMMARY:💊 A\\,B\\;C 75 mcg');
  });
});
