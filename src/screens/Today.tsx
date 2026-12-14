import { db, useLive } from '../db';
import { go } from '../lib/router';
import type { Meal, Profile } from '../types';
import { computeTargets, round1, streak } from '../lib/calc';
import { addDays, daysBetween, formatLong, todayStr } from '../lib/date';
import { Bar, Ring } from '../components/ui';
import { DoseList, RuleCards } from '../components/Doses';
import { useRuleCtx } from '../conditions/useRuleCtx';
import { getProgram } from '../db';
import { workoutFor } from '../lib/program';
import { waterGoalDates } from '../lib/badges';

export const MEALS: { id: Meal; label: string }[] = [
  { id: 'breakfast', label: 'Kahvaltı' },
  { id: 'lunch', label: 'Öğle' },
  { id: 'dinner', label: 'Akşam' },
  { id: 'snack', label: 'Ara öğün' },
];

export function Today({ profile, params }: { profile: Profile; params: URLSearchParams }) {
  const today = todayStr();
  const date = params.get('tarih') ?? today;
  const setDate = (d: string) => go('/', d === today ? undefined : { tarih: d });

  const logs = useLive(() => db.foodLogs.where('date').equals(date).sortBy('time'), [date]) ?? [];
  const water = useLive(() => db.waterLogs.where('date').equals(date).toArray(), [date]) ?? [];
  const latest = useLive(() => db.weights.orderBy('date').last(), []);
  const meds = useLive(() => db.meds.where('active').equals(1).toArray(), []) ?? [];
  const medLogs = useLive(() => db.medLogs.where('date').equals(date).toArray(), [date]) ?? [];
  const ctx = useRuleCtx(profile);
  const program = useLive(() => getProgram(profile.person), [profile.person]);
  const workout = program ? workoutFor(program, date) : null;
  const exercises = useLive(() => db.exercises.where('date').equals(date).toArray(), [date]) ?? [];
  const logDates = useLive(async () => new Set((await db.foodLogs.orderBy('date').uniqueKeys()) as string[]), []);

  const currentKg = latest?.kg ?? profile.startWeightKg;
  const burned = exercises.reduce((s, e) => s + e.kcal, 0);
  const exMin = exercises.reduce((s, e) => s + e.minutes, 0);
  const base = computeTargets(profile, currentKg);
  const targets = profile.exerciseAddBack ? { ...base, kcal: base.kcal + burned } : base;
  const kcal = logs.reduce((s, l) => s + l.kcal, 0);
  const protein = round1(logs.reduce((s, l) => s + l.proteinG, 0));
  const waterMl = water.reduce((s, w) => s + w.ml, 0);
  const left = targets.kcal - kcal;
  const days = logDates ? streak(logDates, today) : 0;
  const allWater = useLive(() => db.waterLogs.toArray(), []);
  const waterDays = allWater ? streak(waterGoalDates(allWater, targets.waterMl), today) : 0;

  const addWater = (ml: number) => db.waterLogs.add({ date, time: new Date().toISOString(), ml });
  const undoWater = async () => {
    const last = water.at(-1);
    if (last?.id) await db.waterLogs.delete(last.id);
  };
  const removeLog = async (id: number, name: string) => {
    if (confirm(`${name} silinsin mi?`)) await db.foodLogs.delete(id);
  };

  const backupDue = profile.lastBackupAt
    ? daysBetween(profile.lastBackupAt.slice(0, 10), today) >= 30
    : daysBetween(profile.createdAt.slice(0, 10), today) >= 7;

  return (
    <>
      <header class="dayhead">
        <button class="icon-btn" onClick={() => setDate(addDays(date, -1))} aria-label="Önceki gün">
          ‹
        </button>
        <div>
          <div class="dayhead-title">{date === today ? 'Bugün' : date === addDays(today, -1) ? 'Dün' : formatLong(date)}</div>
          {date === today && <div class="muted small">{formatLong(date)}</div>}
        </div>
        <button class="icon-btn" disabled={date >= today} onClick={() => setDate(addDays(date, 1))} aria-label="Sonraki gün">
          ›
        </button>
      </header>

      <section class="card summary">
        <Ring value={kcal} max={targets.kcal}>
          <strong class="big">{Math.abs(left)}</strong>
          <span class="muted small">{left >= 0 ? 'kcal kaldı' : 'kcal fazla'}</span>
        </Ring>
        <div class="summary-side">
          <div>
            <span class="muted small">Alınan</span>
            <strong>{kcal} kcal</strong>
          </div>
          <div>
            <span class="muted small">Hedef</span>
            <strong>{targets.kcal} kcal</strong>
          </div>
          {burned > 0 && (
            <div>
              <span class="muted small">Egzersiz</span>
              <strong>
                {exMin} dk · {burned} kcal
              </strong>
            </div>
          )}
          {days > 0 && (
            <div>
              <span class="muted small">Kayıt serisi</span>
              <strong>🔥 {days} gün</strong>
            </div>
          )}
          {waterDays > 0 && (
            <div>
              <span class="muted small">Su serisi</span>
              <strong>💧 {waterDays} gün</strong>
            </div>
          )}
        </div>
      </section>

      <section class="card">
        <Bar label="Protein" value={protein} max={targets.proteinG} unit="g" />
        <Bar label="Su" value={waterMl} max={targets.waterMl} unit="ml" />
        <div class="water-btns">
          <button class="btn small" onClick={() => addWater(200)}>
            + Bardak (200)
          </button>
          <button class="btn small" onClick={() => addWater(500)}>
            + Şişe (500)
          </button>
          <button class="btn small ghost" disabled={!water.length} onClick={undoWater}>
            Geri al
          </button>
        </div>
      </section>

      {date === today && ctx && <RuleCards ctx={ctx} />}

      {!!meds.length && (
        <section class="card">
          <div class="meal-head">
            <h3>İlaçlar</h3>
            <a class="muted small" href="#/ilaclar">
              Tümü ›
            </a>
          </div>
          <DoseList ctx={ctx} meds={meds} logs={medLogs} date={date} />
        </section>
      )}

      {program !== undefined && (
        <section class="card">
          <div class="meal-head">
            <h3>{program ? (workout ? `Spor: ${workout.title}` : 'Spor: dinlenme günü') : 'Programın'}</h3>
            <a class="muted small" href="#/program">
              {program ? 'Program ›' : 'Ekle ›'}
            </a>
          </div>
          {!program && <p class="muted small">Diyet ve spor programını ekleyince günün antrenmanı burada görünür.</p>}
          {workout?.items.map((it, i) => (
            <div class="log-row" key={i}>
              <span>{it.name}</span>
              <span class="muted small">{it.detail}</span>
            </div>
          ))}
          {exercises.map((e) => (
            <div class="log-row" key={e.id}>
              <span>✓ {e.name}</span>
              <span class="muted small">
                {e.minutes} dk · {e.kcal} kcal
              </span>
            </div>
          ))}
          <button class="btn ghost add" onClick={() => go('/spor', date === today ? undefined : { tarih: date })}>
            + Egzersiz kaydet
          </button>
        </section>
      )}

      {backupDue && date === today && (
        <section class="card notice">
          <span>Uzun süredir yedek almadın. Telefon değişirse veriler kaybolmasın.</span>
          <a class="btn small" href="#/ayarlar">
            Yedek al
          </a>
        </section>
      )}

      {MEALS.map((m) => {
        const items = logs.filter((l) => l.meal === m.id);
        const total = items.reduce((s, l) => s + l.kcal, 0);
        return (
          <section class="card meal" key={m.id}>
            <div class="meal-head">
              <h3>{m.label}</h3>
              <span class="muted">{total ? `${total} kcal` : ''}</span>
            </div>
            {items.map((l) => (
              <div class="log-row" key={l.id}>
                <div>
                  <div>{l.foodName}</div>
                  <div class="muted small">
                    {String(l.qty).replace('.', ',')} {l.unitName} · {l.proteinG} g protein
                  </div>
                </div>
                <div class="log-right">
                  <span>{l.kcal}</span>
                  <button class="icon-btn small" onClick={() => removeLog(l.id!, l.foodName)} aria-label="Sil">
                    ×
                  </button>
                </div>
              </div>
            ))}
            <button class="btn ghost add" onClick={() => go('/ekle', { ogun: m.id, tarih: date })}>
              + Ekle
            </button>
          </section>
        );
      })}
    </>
  );
}
