import { useState } from 'preact/hooks';
import { db, getProgram, useLive } from '../db';
import type { ExerciseKind, ExerciseLog, Profile } from '../types';
import { ACTIVITIES, activityById, exerciseKcal, KIND_LABEL, matchActivity, parseMinutes, weekStart, weekSummary, WEEKLY_GOAL } from '../lib/exercise';
import { workoutFor } from '../lib/program';
import { addDays, formatLong, formatShort, todayStr } from '../lib/date';
import { go } from '../lib/router';
import { Bar, Stepper } from '../components/ui';

const KINDS = Object.keys(KIND_LABEL) as ExerciseKind[];

export function Exercise({ profile, params }: { profile: Profile; params: URLSearchParams }) {
  const today = todayStr();
  const date = params.get('tarih') ?? today;
  const setDate = (d: string) => go('/spor', d === today ? undefined : { tarih: d });
  const start = weekStart(date);

  const weekLogs = useLive(() => db.exercises.where('date').between(start, addDays(start, 6), true, true).sortBy('time'), [start]) ?? [];
  const latest = useLive(() => db.weights.orderBy('date').last(), []);
  const note = useLive(() => db.dailyNotes.get(date), [date]);
  const program = useLive(() => getProgram(profile.person), [profile.person]);
  const workout = program ? workoutFor(program, date) : null;

  const kg = latest?.kg ?? profile.startWeightKg;
  const dayLogs = weekLogs.filter((l) => l.date === date);
  const week = weekSummary(weekLogs, date);
  const [prefill, setPrefill] = useState<{ activityId: string; minutes: number; key: number }>({ activityId: 'walk', minutes: 30, key: 0 });

  const remove = async (l: ExerciseLog) => {
    if (confirm(`${l.name} silinsin mi?`)) await db.exercises.delete(l.id!);
  };

  return (
    <>
      <header class="dayhead">
        <button class="icon-btn" onClick={() => setDate(addDays(date, -1))} aria-label="Önceki gün">
          ‹
        </button>
        <div>
          <div class="dayhead-title">Egzersiz</div>
          <div class="muted small">{date === today ? 'Bugün' : formatLong(date)}</div>
        </div>
        <button class="icon-btn" disabled={date >= today} onClick={() => setDate(addDays(date, 1))} aria-label="Sonraki gün">
          ›
        </button>
      </header>

      <section class="card">
        <div class="meal-head">
          <h3>Bu hafta</h3>
          <span class="muted small">
            {formatShort(start)} – {formatShort(addDays(start, 6))}
          </span>
        </div>
        <Bar label="Kardiyo / spor" value={week.aerobicMin} max={WEEKLY_GOAL.minutes} unit="dk" />
        <Bar label="Direnç günü" value={week.strengthDays} max={WEEKLY_GOAL.strengthDays} text={`${week.strengthDays} / ${WEEKLY_GOAL.strengthDays} gün`} />
        <p class="muted small">
          Toplam {week.minutes} dk · {week.activeDays} aktif gün · ≈ {week.kcal} kcal
        </p>
        <p class="hint">Genel öneri: haftada en az 150 dk orta tempolu aerobik + 2 gün direnç. Senin için uygun yoğunluğu doktorunla konuş.</p>
      </section>

      {note?.energy != null && note.energy <= 2 && (
        <section class="card rule">Enerjin bugün düşük görünüyor. Hafif bir yürüyüş ya da esneme yeterli olabilir; dinlenmek de programın parçası.</section>
      )}

      {workout && (
        <section class="card">
          <div class="meal-head">
            <h3>Programda: {workout.title}</h3>
            <a class="muted small" href="#/program">
              Program ›
            </a>
          </div>
          <p class="muted small">Dokununca aşağıdaki forma doldurulur.</p>
          <div class="quick">
            {workout.items.map((it, i) => {
              const a = matchActivity(`${it.name} ${it.detail}`);
              return (
                <button
                  key={i}
                  class="chip"
                  onClick={() =>
                    setPrefill({ activityId: a?.id ?? 'custom:' + it.name, minutes: parseMinutes(it.detail) ?? 30, key: Date.now() })
                  }
                >
                  {it.name}
                  {it.detail && <span class="muted"> · {it.detail}</span>}
                </button>
              );
            })}
          </div>
        </section>
      )}

      <LogForm key={prefill.key} date={date} kg={kg} initial={prefill} />

      <section class="card">
        <h3>{date === today ? 'Bugün' : formatShort(date)}</h3>
        {!dayLogs.length && <p class="muted small">Bu gün için kayıt yok.</p>}
        {dayLogs.map((l) => (
          <div class="log-row" key={l.id}>
            <div>
              <div>{l.name}</div>
              <div class="muted small">
                {l.minutes} dk · {KIND_LABEL[l.kind]} · MET {String(l.met).replace('.', ',')}
              </div>
            </div>
            <div class="log-right">
              <span>{l.kcal}</span>
              <button class="icon-btn small" onClick={() => remove(l)} aria-label="Sil">
                ×
              </button>
            </div>
          </div>
        ))}
      </section>

      <p class="hint center">
        Kalori MET × kilo × süre ile hesaplanır; yaklaşıktır. {profile.exerciseAddBack ? 'Yakılan kalori günlük hedefe ekleniyor.' : 'Yakılan kalori yemek hedefine eklenmez (Ayarlar\'dan değişir).'}
      </p>
    </>
  );
}

function LogForm({ date, kg, initial }: { date: string; kg: number; initial: { activityId: string; minutes: number } }) {
  const customName = initial.activityId.startsWith('custom:') ? initial.activityId.slice(7) : '';
  const [activityId, setActivityId] = useState(customName ? 'custom' : initial.activityId);
  const [minutes, setMinutes] = useState(initial.minutes);
  const [name, setName] = useState(customName);
  const [met, setMet] = useState('4');
  const [kind, setKind] = useState<ExerciseKind>('other');
  const [error, setError] = useState('');

  const preset = activityById(activityId);
  const metNum = preset ? preset.met : Number(met.replace(',', '.'));
  const kcal = exerciseKcal(metNum, kg, minutes);

  const save = async (e: Event) => {
    e.preventDefault();
    if (!preset && !name.trim()) return setError('Egzersizin adını yaz.');
    if (!(metNum > 0 && metNum < 25)) return setError('MET 1 ile 24 arasında olmalı.');
    await db.exercises.add({
      date,
      time: new Date().toISOString(),
      activityId: preset?.id ?? 'custom',
      name: preset?.name ?? name.trim(),
      kind: preset?.kind ?? kind,
      minutes,
      met: metNum,
      kg,
      kcal,
    });
    setError('');
  };

  return (
    <form class="card form" onSubmit={save}>
      <h3>Kaydet</h3>
      <label>
        Egzersiz
        <select value={activityId} onChange={(e) => setActivityId(e.currentTarget.value)}>
          {KINDS.map((k) => {
            const list = ACTIVITIES.filter((a) => a.kind === k);
            return list.length ? (
              <optgroup key={k} label={KIND_LABEL[k]}>
                {list.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </optgroup>
            ) : null;
          })}
          <option value="custom">Diğer (elle gir)</option>
        </select>
      </label>
      {!preset && (
        <>
          <div class="row2">
            <label>
              Ad
              <input value={name} onInput={(e) => setName(e.currentTarget.value)} placeholder="ör. Bahçe işi" />
            </label>
            <label>
              MET
              <input inputMode="decimal" value={met} onInput={(e) => setMet(e.currentTarget.value)} />
            </label>
          </div>
          <div class="segmented tiny">
            {KINDS.map((k) => (
              <button type="button" key={k} class={kind === k ? 'on' : ''} onClick={() => setKind(k)}>
                {KIND_LABEL[k]}
              </button>
            ))}
          </div>
          <p class="hint">MET: hafif ≈ 2–3, orta ≈ 3–6, yoğun ≈ 6+.</p>
        </>
      )}
      <span>Süre (dk)</span>
      <Stepper value={minutes} onChange={setMinutes} step={5} min={5} />
      <p class="muted small">
        ≈ {kcal} kcal · {Math.round(kg * 10) / 10} kg ile{preset ? ` · MET ${String(preset.met).replace('.', ',')}` : ''}
      </p>
      {error && <p class="error">{error}</p>}
      <button class="btn primary wide">Kaydet</button>
    </form>
  );
}
