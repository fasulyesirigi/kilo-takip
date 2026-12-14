import { useState } from 'preact/hooks';
import { db, useLive } from '../db';
import type { LabResult, Profile } from '../types';
import { addDays, daysBetween, formatShort, todayStr } from '../lib/date';
import { addMonths } from '../lib/meds';

const TESTS: { test: string; unit: string }[] = [
  { test: 'TSH', unit: 'mIU/L' },
  { test: 'sT4', unit: 'ng/dL' },
  { test: 'sT3', unit: 'pg/mL' },
];
const ENERGY = ['', 'Çok düşük', 'Düşük', 'Orta', 'İyi', 'Çok iyi'];

export function Health({ profile }: { profile: Profile }) {
  const today = todayStr();
  const labs = useLive(() => db.labs.orderBy('date').reverse().toArray(), []) ?? [];
  const note = useLive(() => db.dailyNotes.get(today), [today]);
  const history = useLive(() => db.dailyNotes.where('date').aboveOrEqual(addDays(today, -13)).sortBy('date'), [today]) ?? [];
  const hypo = profile.conditions.includes('hypothyroid');

  const lastTsh = labs.find((l) => l.test === 'TSH');
  const autoNext = lastTsh ? addMonths(lastTsh.date, 6) : '';
  const nextLab = profile.nextLabDate ?? autoNext;

  const setEnergy = (energy: number) => db.dailyNotes.put({ ...(note ?? { date: today }), date: today, energy });
  const setNote = (text: string) => db.dailyNotes.put({ ...(note ?? { date: today }), date: today, note: text.trim() || undefined });

  return (
    <>
      <header class="pagehead">
        <h2>Sağlık</h2>
      </header>

      <section class="card">
        <h3>Bugün enerjin</h3>
        <div class="segmented">
          {[1, 2, 3, 4, 5].map((v) => (
            <button key={v} class={note?.energy === v ? 'on' : ''} onClick={() => setEnergy(v)} aria-label={ENERGY[v]}>
              {v}
            </button>
          ))}
        </div>
        <p class="muted small">{note?.energy ? ENERGY[note.energy] : '1 = çok düşük, 5 = çok iyi'}</p>
        <textarea
          class="note"
          rows={2}
          placeholder="Not (isteğe bağlı): uyku, halsizlik, çarpıntı…"
          value={note?.note ?? ''}
          onChange={(e) => setNote(e.currentTarget.value)}
        />
        {history.some((n) => n.energy) && (
          <div class="energy-hist" aria-label="Son 14 gün enerji">
            {Array.from({ length: 14 }, (_, i) => addDays(today, i - 13)).map((d) => {
              const e = history.find((n) => n.date === d)?.energy;
              return (
                <div class="energy-col" key={d} title={`${formatShort(d)}: ${e ?? '—'}`}>
                  <div class={`energy-bar e${e ?? 0}`} style={{ height: `${(e ?? 0) * 20}%` }} />
                </div>
              );
            })}
          </div>
        )}
      </section>

      {hypo && (
        <section class="card">
          <h3>Sonraki tahlil</h3>
          <label class="form target">
            <span>
              Tarih{' '}
              <span class="muted small">{profile.nextLabDate ? '' : autoNext ? '(son TSH + 6 ay)' : '(doktorunun söylediği tarih)'}</span>
            </span>
            <input
              type="date"
              value={nextLab}
              onChange={(e) => db.profile.update(1, { nextLabDate: e.currentTarget.value || undefined })}
            />
          </label>
          {nextLab && (
            <p class="muted small">
              {daysBetween(today, nextLab) >= 0 ? `${daysBetween(today, nextLab)} gün kaldı.` : `${-daysBetween(today, nextLab)} gün geçti.`} 14 gün
              kala Bugün ekranında hatırlatırım.
            </p>
          )}
        </section>
      )}

      <LabForm />

      {!!labs.length && (
        <section class="card list">
          <h3>Tahlil geçmişi</h3>
          {labs.map((l) => (
            <div class="log-row" key={l.id}>
              <div>
                <div>
                  {l.test}: <strong>{String(l.value).replace('.', ',')}</strong> <span class="muted small">{l.unit}</span>
                </div>
                <div class="muted small">{formatShort(l.date)} {l.date.slice(0, 4)}</div>
              </div>
              <button
                class="icon-btn small"
                onClick={() => confirm(`${l.test} (${l.date}) silinsin mi?`) && db.labs.delete(l.id!)}
                aria-label="Sil"
              >
                ×
              </button>
            </div>
          ))}
        </section>
      )}

      <p class="hint center">
        Referans aralıkları laboratuvara göre değişir. Sonuçların yorumu ve doz kararı doktorunundur.
      </p>
    </>
  );
}

function LabForm() {
  const [date, setDate] = useState(todayStr());
  const [test, setTest] = useState(TESTS[0].test);
  const [custom, setCustom] = useState('');
  const [value, setValue] = useState('');
  const [unit, setUnit] = useState(TESTS[0].unit);
  const [error, setError] = useState('');

  const pick = (t: string) => {
    setTest(t);
    setUnit(TESTS.find((x) => x.test === t)?.unit ?? '');
  };

  const save = async (e: Event) => {
    e.preventDefault();
    const v = Number(value.replace(',', '.'));
    const name = test === 'Diğer' ? custom.trim() : test;
    if (!name) return setError('Tahlil adını gir.');
    if (!(v >= 0) || value.trim() === '') return setError('Değeri gir.');
    const lab: LabResult = { date, test: name, value: v, unit: unit.trim() };
    await db.labs.add(lab);
    setValue('');
    setError('');
  };

  return (
    <section class="card">
      <h3>Tahlil sonucu ekle</h3>
      <form class="form" onSubmit={save}>
        <div class="segmented">
          {[...TESTS.map((t) => t.test), 'Diğer'].map((t) => (
            <button type="button" key={t} class={test === t ? 'on' : ''} onClick={() => pick(t)}>
              {t}
            </button>
          ))}
        </div>
        {test === 'Diğer' && (
          <label>
            Tahlil adı
            <input value={custom} onInput={(e) => setCustom(e.currentTarget.value)} placeholder="ör. Anti-TPO, B12, D vitamini" />
          </label>
        )}
        <div class="row3">
          <label>
            Değer
            <input inputMode="decimal" value={value} onInput={(e) => setValue(e.currentTarget.value)} />
          </label>
          <label>
            Birim
            <input value={unit} onInput={(e) => setUnit(e.currentTarget.value)} />
          </label>
          <label>
            Tarih
            <input type="date" value={date} onInput={(e) => setDate(e.currentTarget.value)} />
          </label>
        </div>
        {error && <p class="error">{error}</p>}
        <button class="btn primary wide">Kaydet</button>
      </form>
    </section>
  );
}
