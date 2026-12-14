import { useState } from 'preact/hooks';
import { db, useLive } from '../db';
import type { Profile } from '../types';
import { ageFrom, bmi, computeTargets, movingAverage } from '../lib/calc';
import { addDays, formatShort, todayStr } from '../lib/date';
import { adherence } from '../lib/meds';
import { cycleStats } from '../lib/cycle';
import { periodSummary, symptomSummary, weeklyWeights } from '../lib/report';
import { activeConditions } from '../conditions';

const n = (v: number | null, unit = '') => (v === null ? '—' : `${String(v).replace('.', ',')}${unit}`);
const TIMING = { empty: 'aç karnına', food: 'tok', any: '' } as const;

/** Doktor/diyetisyen için yazdırılabilir özet; telefonda "Yazdır → PDF olarak kaydet". */
export function Report({ profile }: { profile: Profile }) {
  const today = todayStr();
  const [range, setRange] = useState(90);
  const from = addDays(today, -(range - 1));

  const d = useLive(async () => {
    const [foodLogs, waterLogs, exercises, weights, notes, labs, waists, meds, medLogs] = await Promise.all([
      db.foodLogs.where('date').aboveOrEqual(from).toArray(),
      db.waterLogs.where('date').aboveOrEqual(from).toArray(),
      db.exercises.where('date').aboveOrEqual(from).toArray(),
      db.weights.orderBy('date').toArray(),
      db.dailyNotes.toArray(),
      db.labs.orderBy('date').reverse().toArray(),
      db.measurements.where('kind').equals('waist').sortBy('date'),
      db.meds.where('active').equals(1).toArray(),
      db.medLogs.where('date').aboveOrEqual(from).toArray(),
    ]);
    return { foodLogs, waterLogs, exercises, weights, notes, labs, waists, meds, medLogs };
  }, [from]);
  if (!d) return null;

  const avg = movingAverage(d.weights);
  const currentKg = avg.at(-1)?.avg ?? profile.startWeightKg;
  // Bugün ekranıyla aynı hedefler: son tartıya göre
  const t = computeTargets(profile, d.weights.at(-1)?.kg ?? profile.startWeightKg);
  const s = periodSummary(d, from, today, t.waterMl);
  const weekly = weeklyWeights(d.weights, from, today);
  const waists = d.waists.filter((w) => w.date >= from);
  const conds = activeConditions(profile);
  const hasPmos = profile.conditions.includes('pmos');
  const sym = symptomSummary(d.notes, from, today);
  const cyc = cycleStats(d.notes, today);

  return (
    <div class="report">
      <header class="pagehead no-print">
        <h2>Doktor özeti</h2>
      </header>
      <div class="no-print report-tools">
        <div class="segmented tiny">
          {[30, 90, 180].map((r) => (
            <button key={r} class={range === r ? 'on' : ''} onClick={() => setRange(r)}>
              {r} gün
            </button>
          ))}
        </div>
        <button class="btn small" onClick={() => window.print()}>
          Yazdır / PDF
        </button>
      </div>
      <p class="hint no-print">Telefonda "Yazdır" ekranında yazıcı yerine "PDF olarak kaydet"i seç, sonra dosyayı doktoruna gönder.</p>

      <section class="card">
        <h3>
          {profile.name} · {formatShort(from)} – {formatShort(today)}
        </h3>
        <p class="small">
          {profile.sex === 'female' ? 'Kadın' : 'Erkek'}, {ageFrom(profile.birthYear)} yaş, {profile.heightCm} cm
          {conds.length > 0 && <> · {conds.map((c) => c.name).join(', ')}</>}
          {profile.smoker && <> · sigara kullanıyor</>}
        </p>
      </section>

      <section class="card">
        <h3>Kilo</h3>
        <table class="rtable">
          <tbody>
            <tr><td>Başlangıç (uygulama)</td><td>{n(profile.startWeightKg, ' kg')}</td></tr>
            <tr><td>Şu an (7 gün ort.)</td><td>{n(currentKg, ' kg')} · VKİ {n(bmi(currentKg, profile.heightCm))}</td></tr>
            <tr><td>Hedef</td><td>{n(profile.goalWeightKg, ' kg')}</td></tr>
            <tr><td>Bu dönemde değişim</td><td>{s.weightChange === null ? '—' : `${s.weightChange > 0 ? '+' : ''}${n(s.weightChange, ' kg')}`}</td></tr>
            {waists.length > 0 && (
              <tr><td>Bel çevresi</td><td>{waists.length > 1 ? `${n(waists[0].cm)} → ${n(waists.at(-1)!.cm, ' cm')}` : n(waists[0].cm, ' cm')}</td></tr>
            )}
          </tbody>
        </table>
        {weekly.length > 1 && (
          <table class="rtable">
            <thead><tr><th>Hafta</th><th>Ort. kg</th><th>Tartı</th></tr></thead>
            <tbody>
              {weekly.map((w) => (
                <tr key={w.week}><td>{formatShort(w.week)}</td><td>{n(w.avg)}</td><td>{w.n}</td></tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section class="card">
        <h3>Beslenme ve hareket</h3>
        <table class="rtable">
          <tbody>
            <tr><td>Kayıt yapılan gün</td><td>{s.loggedDays} / {s.days}</td></tr>
            <tr><td>Ort. kalori (kayıtlı günler)</td><td>{n(s.avgKcal, ' kcal')} · hedef {t.kcal}</td></tr>
            <tr><td>Ort. protein</td><td>{n(s.avgProteinG, ' g')} · hedef {t.proteinG}</td></tr>
            <tr><td>Ort. su</td><td>{n(s.avgWaterMl, ' ml')} · hedef {t.waterMl}</td></tr>
            <tr><td>Egzersiz</td><td>{s.exerciseSessions} kayıt, {s.exerciseMin} dk (haftada ort. {Math.round((s.exerciseMin / s.days) * 7)} dk)</td></tr>
            {s.avgEnergy !== null && <tr><td>Ort. enerji (1–5)</td><td>{n(s.avgEnergy)}</td></tr>}
          </tbody>
        </table>
      </section>

      {d.meds.length > 0 && (
        <section class="card">
          <h3>İlaçlar</h3>
          <table class="rtable">
            <thead><tr><th>İlaç</th><th>Kullanım</th><th>Uyum</th></tr></thead>
            <tbody>
              {d.meds.map((m) => {
                const a = adherence(m, d.medLogs, today, range);
                const sched = m.schedule.kind === 'cycle' ? ` (${m.schedule.onDays}/${m.schedule.offDays})` : '';
                return (
                  <tr key={m.id}>
                    <td>{m.name} {m.dose}</td>
                    <td>{m.times.join(', ')} {TIMING[m.timing]}{sched}</td>
                    <td>{a.pct === null ? '—' : `%${a.pct} (${a.taken}/${a.expected})`}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p class="hint">Uyum, uygulamada işaretlenen dozlara göre hesaplanır; işaretlenmeyen doz alınmamış sayılır.</p>
        </section>
      )}

      {d.labs.length > 0 && (
        <section class="card">
          <h3>Tahliller</h3>
          <table class="rtable">
            <thead><tr><th>Tarih</th><th>Test</th><th>Sonuç</th></tr></thead>
            <tbody>
              {d.labs.slice(0, 20).map((l) => (
                <tr key={l.id}><td>{formatShort(l.date)}</td><td>{l.test}</td><td>{n(l.value)} {l.unit}</td></tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {hasPmos && (
        <section class="card">
          <h3>Döngü ve belirtiler</h3>
          <table class="rtable">
            <tbody>
              <tr><td>Son adet başlangıcı</td><td>{cyc.lastStart ? formatShort(cyc.lastStart) : '—'}</td></tr>
              <tr><td>Döngü uzunlukları</td><td>{cyc.lengths.length ? cyc.lengths.slice(-6).join(', ') + ' gün' : '—'}</td></tr>
              <tr><td>Adet günü (dönemde)</td><td>{sym.periodDays}</td></tr>
              <tr><td>Ort. sivilce (1–5)</td><td>{n(sym.avgAcne)}</td></tr>
              <tr><td>Ort. kıllanma (1–5)</td><td>{n(sym.avgHair)}</td></tr>
              <tr><td>Kusma/ishal olan gün</td><td>{sym.sickDays}</td></tr>
            </tbody>
          </table>
        </section>
      )}

      <p class="hint">
        Bu özet, kişinin uygulamaya girdiği kayıtlardan otomatik oluşturuldu. Kalori ve protein değerleri yaklaşıktır; tıbbi değerlendirme yerine geçmez.
      </p>
    </div>
  );
}
