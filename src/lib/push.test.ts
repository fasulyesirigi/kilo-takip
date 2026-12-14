import { describe, expect, it } from 'vitest';
import type { Med } from '../types';
import { b64urlToBytes, buildSlots } from './push';

const med = (p: Partial<Med>): Med => ({
  name: 'x',
  dose: '',
  times: ['07:00'],
  timing: 'any',
  tags: [],
  schedule: { kind: 'daily' },
  active: 1,
  createdAt: '2026-12-01T00:00:00Z',
  ...p,
});

describe('buildSlots', () => {
  it('pasif ilaçları atlar, aynı saati birleştirir, sıralar', () => {
    const slots = buildSlots([
      med({ times: ['21:00', '07:00'] }),
      med({ times: ['07:00'] }),
      med({ times: ['12:00'], active: 0 }),
    ]);
    expect(slots).toEqual([{ time: '07:00' }, { time: '21:00' }]);
  });

  it('döngülü ilacı döngü bilgisiyle gönderir; aynı saatte günlük varsa gerek yok', () => {
    const diane = med({ times: ['21:00'], schedule: { kind: 'cycle', onDays: 21, offDays: 7, startDate: '2026-12-01' } });
    expect(buildSlots([diane])).toEqual([{ time: '21:00', cycle: { start: '2026-12-01', on: 21, off: 7 } }]);
    expect(buildSlots([diane, med({ times: ['21:00'] })])).toEqual([{ time: '21:00' }]);
  });

  it('ilaç adı ve dozu slotlara girmez', () => {
    const s = JSON.stringify(buildSlots([med({ name: 'Euthyrox', dose: '75 mcg' })]));
    expect(s).not.toMatch(/Euthyrox|75/);
  });
});

describe('b64urlToBytes', () => {
  it('base64url çözer', () => {
    expect([...b64urlToBytes('AQID_-8')]).toEqual([1, 2, 3, 255, 239]);
  });
});
