import { useMemo, useState } from 'preact/hooks';
import { db, useLive } from '../db';
import type { Profile } from '../types';
import { bmi, goalProgress, movingAverage, round1 } from '../lib/calc';
import { addDays, formatShort, todayStr } from '../lib/date';
import { WeightChart } from '../components/WeightChart';
import { Bar } from '../components/ui';
import { Badges } from '../components/Badges';
import { WeekSummary } from '../components/WeekSummary';

const n = (s: string) => Number(s.replace(',', '.'));

export function Progress({ profile }: { profile: Profile }) {
  const today = todayStr();
  const [date, setDate] = useState(today);
  const [kg, setKg] = useState('');
  const [waist, setWaist] = useState('');
  const [range, setRange] = useState(90);

  const weights = useLive(() => db.weights.orderBy('date').toArray(), []) ?? [];
  const waists = useLive(() => db.measurements.where('kind').equals('waist').sortBy('date'), []) ?? [];

  const shown = useMemo(() => weights.filter((w) => w.date >= addDays(today, -range)), [weights, range, today]);
  const avg = movingAverage(weights);
  const current = avg.at(-1)?.avg ?? profile.startWeightKg;
  const lost = round1(profile.startWeightKg - current);
  const remaining = round1(current - profile.goalWeightKg);
  const progress = goalProgress(profile.startWeightKg, current, profile.goalWeightKg);

  // Son 14 gündeki ortalama değişim → haftalık hız
  const twoWeeksAgo = avg.filter((a) => a.date <= addDays(today, -14)).at(-1);
  const weeklyRate = twoWeeksAgo ? round1((twoWeeksAgo.avg - current) / 2) : null;

  const saveWeight = async (e: Event) => {
    e.preventDefault();
    if (!(n(kg) >= 30 && n(kg) <= 300)) return;
    await db.weights.put({ date, kg: round1(n(kg)) });
    setKg('');
  };
  const saveWaist = async (e: Event) => {
    e.preventDefault();
    if (!(n(waist) >= 40 && n(waist) <= 200)) return;
    await db.measurements.put({ date, kind: 'waist', cm: round1(n(waist)) });
    setWaist('');
  };

  return (
    <>
      <header class="pagehead">
        <h2>İlerleme</h2>
      </header>

      <section class="card stats">
        <div>
          <span class="muted small">Şu an (7 gün ort.)</span>
          <strong class="big">{current} kg</strong>
        </div>
        <div>
          <span class="muted small">Verilen</span>
          <strong>{lost > 0 ? `−${lost}` : `+${Math.abs(lost)}`} kg</strong>
        </div>
        <div>
          <span class="muted small">Hedefe kalan</span>
          <strong>{remaining > 0 ? `${remaining} kg` : 'Ulaştın!'}</strong>
        </div>
        <div>
          <span class="muted small">VKİ</span>
          <strong>{bmi(current, profile.heightCm)}</strong>
        </div>
        {weeklyRate !== null && (
          <div>
            <span class="muted small">Haftalık hız</span>
            <strong>{weeklyRate > 0 ? `−${weeklyRate}` : `+${Math.abs(weeklyRate)}`} kg</strong>
          </div>
        )}
      </section>
      {weeklyRate !== null && weeklyRate > 1 && (
        <p class="warn">Haftada 1 kg'dan hızlı veriyorsun. Kas kaybı ve yorgunluk riskine karşı kaloriyi biraz artırmayı düşün.</p>
      )}

      <section class="card">
        <Bar label="Hedefe ilerleme" value={progress} max={1} text={`%${Math.round(progress * 100)}`} />
      </section>

      <WeekSummary profile={profile} currentKg={weights.at(-1)?.kg ?? profile.startWeightKg} />

      <Badges profile={profile} weights={weights} />

      <section class="card">
        <div class="meal-head">
          <h3>Kilo grafiği</h3>
          <div class="segmented tiny">
            {[30, 90, 365].map((r) => (
              <button key={r} class={range === r ? 'on' : ''} onClick={() => setRange(r)}>
                {r === 365 ? '1 yıl' : `${r} gün`}
              </button>
            ))}
          </div>
        </div>
        {shown.length > 1 ? (
          <WeightChart entries={shown} goalKg={profile.goalWeightKg} />
        ) : (
          <p class="muted">Grafik için en az 2 tartı gerekli.</p>
        )}
        <p class="hint">Günlük tartı su ve tuza göre 1–2 kg oynar; asıl bakman gereken çizgi 7 günlük ortalama.</p>
      </section>

      <section class="card">
        <h3>Ölçüm ekle</h3>
        <label class="form">
          Tarih
          <input type="date" value={date} max={today} onInput={(e) => setDate(e.currentTarget.value || today)} />
        </label>
        <form class="inline-form" onSubmit={saveWeight}>
          <input inputMode="decimal" placeholder="Kilo (kg)" value={kg} onInput={(e) => setKg(e.currentTarget.value)} />
          <button class="btn primary" type="submit">
            Kaydet
          </button>
        </form>
        <form class="inline-form" onSubmit={saveWaist}>
          <input inputMode="decimal" placeholder="Bel çevresi (cm)" value={waist} onInput={(e) => setWaist(e.currentTarget.value)} />
          <button class="btn" type="submit">
            Kaydet
          </button>
        </form>
        <p class="hint">Sabah, tuvaletten sonra, kahvaltıdan önce tartılmak en tutarlı sonucu verir.</p>
      </section>

      <section class="card list">
        <h3>Son tartılar</h3>
        {[...weights]
          .reverse()
          .slice(0, 10)
          .map((w) => (
            <div class="log-row" key={w.date}>
              <span>{formatShort(w.date)}</span>
              <div class="log-right">
                <span>{w.kg} kg</span>
                <button class="icon-btn small" aria-label="Sil" onClick={() => confirm('Bu tartı silinsin mi?') && db.weights.delete(w.date)}>
                  ×
                </button>
              </div>
            </div>
          ))}
        {!!waists.length && (
          <>
            <h3>Bel çevresi</h3>
            {[...waists]
              .reverse()
              .slice(0, 5)
              .map((m) => (
                <div class="log-row" key={m.date}>
                  <span>{formatShort(m.date)}</span>
                  <span>{m.cm} cm</span>
                </div>
              ))}
          </>
        )}
      </section>
    </>
  );
}
