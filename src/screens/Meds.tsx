import { useState } from 'preact/hooks';
import { db, useLive } from '../db';
import type { Med, MedSchedule, MedTag, MedTiming, Profile } from '../types';
import { addDays, todayStr } from '../lib/date';
import { adherence, buildIcs, cycleInfo, icsFileName, MED_TAG_LABELS, stockDays, TIMING_LABELS } from '../lib/meds';
import { shareOrDownload } from '../lib/backup';
import { useRuleCtx } from '../conditions/useRuleCtx';
import { DoseList } from '../components/Doses';

const EUTHYROX: Omit<Med, 'createdAt'> = {
  name: 'Euthyrox',
  dose: '75 mcg',
  times: ['07:00'],
  timing: 'empty',
  tags: ['levotiroksin'],
  schedule: { kind: 'daily' },
  active: 1,
};

const DIANE: Omit<Med, 'createdAt' | 'schedule'> = {
  name: 'Diane-35',
  dose: '1 tablet',
  times: ['21:00'],
  timing: 'any',
  tags: ['kombine-hap'],
  active: 1,
};
const POLISITOL: Omit<Med, 'createdAt'> = {
  name: 'Polisitol',
  dose: '1 ölçek',
  times: ['09:00'],
  timing: 'any',
  tags: ['inositol'],
  schedule: { kind: 'daily' },
  active: 1,
};

export function Meds({ profile }: { profile: Profile }) {
  const today = todayStr();
  const ctx = useRuleCtx(profile);
  const meds = useLive(() => db.meds.toArray(), []);
  const logs = useLive(() => db.medLogs.where('date').aboveOrEqual(addDays(today, -29)).toArray(), [today]) ?? [];
  const [editing, setEditing] = useState<Med | 'new' | null>(null);
  const [msg, setMsg] = useState('');

  if (!meds) return null;
  const active = meds.filter((m) => m.active);
  const inactive = meds.filter((m) => !m.active);
  const todayLogs = logs.filter((l) => l.date === today);

  const addCalendar = async (m: Med) => {
    const file = new File([buildIcs(m, today)], icsFileName(m), { type: 'text/calendar' });
    try {
      if (await shareOrDownload(file)) setMsg('Takvim dosyası hazır. Açınca telefonun takvimine eklenir; bildirimi takvim gönderir.');
    } catch (e) {
      setMsg(`Takvim dosyası oluşturulamadı: ${(e as Error).message}`);
    }
  };

  return (
    <>
      <header class="pagehead">
        <h2>İlaçlar</h2>
        <button class="btn small primary" onClick={() => setEditing('new')}>
          + Ekle
        </button>
      </header>
      {msg && (
        <p class="toast-inline" onClick={() => setMsg('')}>
          {msg}
        </p>
      )}

      {!!active.length && (
        <section class="card">
          <h3>Bugün</h3>
          <DoseList ctx={ctx} meds={active} logs={todayLogs} date={today} />
        </section>
      )}

      {!meds.length && (
        <section class="card">
          <p class="muted">Henüz ilaç ya da takviye eklemedin.</p>
          {profile.conditions.includes('hypothyroid') && (
            <button class="btn wide" onClick={() => db.meds.add({ ...EUTHYROX, createdAt: new Date().toISOString() })}>
              Euthyrox 75 mcg ekle (07:00, aç karnına)
            </button>
          )}
          {profile.conditions.includes('pmos') && (
            <>
              <button
                class="btn wide"
                onClick={() =>
                  setEditing({ ...DIANE, schedule: { kind: 'cycle', onDays: 21, offDays: 7, startDate: today }, createdAt: new Date().toISOString() })
                }
              >
                Diane-35 ekle (21 gün + 7 gün ara)
              </button>
              <button class="btn wide" onClick={() => setEditing({ ...POLISITOL, createdAt: new Date().toISOString() })}>
                Polisitol ekle (günde 1)
              </button>
              <p class="hint">Saatleri ve kutuya başladığın günü formda kendine göre ayarla; dozu kutudan teyit et.</p>
            </>
          )}
        </section>
      )}

      {active.map((m) => (
        <MedCard key={m.id} med={m} logs={logs} today={today} onEdit={() => setEditing(m)} onCalendar={() => addCalendar(m)} />
      ))}

      {!!inactive.length && (
        <section class="card list">
          <h3>Bırakılanlar</h3>
          {inactive.map((m) => (
            <button class="food-row" key={m.id} onClick={() => setEditing(m)}>
              <span>{m.name}</span>
              <span class="muted small">{m.dose}</span>
            </button>
          ))}
        </section>
      )}

      <p class="hint center">
        Telefon, uygulama kapalıyken bildirim gönderemiyor. Hatırlatma için "Takvime ekle" ile ilacı telefonunun takvimine ekle.
        İlaç ve doz kararlarını doktorunla ver.
      </p>

      {editing && <MedForm med={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function scheduleText(m: Med, today: string): string {
  if (m.schedule.kind === 'daily') return 'Her gün';
  const c = cycleInfo(m, today);
  const base = `${m.schedule.onDays} gün + ${m.schedule.offDays} gün ara`;
  if (!c) return `${base} (başlangıç ${m.schedule.startDate})`;
  return c.inBreak ? `${base} · ara ${c.breakDay}/${c.offDays}` : `${base} · gün ${c.day}/${c.onDays}`;
}

function MedCard({ med, logs, today, onEdit, onCalendar }: { med: Med; logs: import('../types').MedLog[]; today: string; onEdit: () => void; onCalendar: () => void }) {
  const a = adherence(med, logs, today, 30);
  const sd = stockDays(med);
  return (
    <section class="card">
      <div class="meal-head">
        <h3>
          {med.name} <span class="muted small">{med.dose}</span>
        </h3>
        <button class="btn small ghost" onClick={onEdit}>
          Düzenle
        </button>
      </div>
      <p class="muted small">
        {med.times.join(', ')} · {TIMING_LABELS[med.timing]} · {scheduleText(med, today)}
      </p>
      <div class="stats compact">
        <div>
          <span class="muted small">Uyum (30 gün)</span>
          <strong>{a.pct == null ? '—' : `%${a.pct}`}</strong>
          {a.expected > 0 && <span class="muted small">{a.taken}/{a.expected} doz</span>}
        </div>
        <div>
          <span class="muted small">Stok</span>
          <strong>{med.stock == null ? '—' : `${med.stock} adet`}</strong>
          {sd != null && <span class={sd <= 7 ? 'small warn-text' : 'muted small'}>~{sd} gün</span>}
        </div>
      </div>
      <button class="btn small wide" onClick={onCalendar}>
        Takvime ekle (.ics)
      </button>
    </section>
  );
}

const ALL_TAGS = Object.keys(MED_TAG_LABELS) as MedTag[];

function MedForm({ med, onClose }: { med: Med | null; onClose: () => void }) {
  const [name, setName] = useState(med?.name ?? '');
  const [dose, setDose] = useState(med?.dose ?? '');
  const [times, setTimes] = useState<string[]>(med?.times ?? ['08:00']);
  const [timing, setTiming] = useState<MedTiming>(med?.timing ?? 'any');
  const [tags, setTags] = useState<MedTag[]>(med?.tags ?? []);
  const [stock, setStock] = useState(med?.stock != null ? String(med.stock) : '');
  const [kind, setKind] = useState<MedSchedule['kind']>(med?.schedule.kind ?? 'daily');
  const cyc = med?.schedule.kind === 'cycle' ? med.schedule : null;
  const [onDays, setOnDays] = useState(String(cyc?.onDays ?? 21));
  const [offDays, setOffDays] = useState(String(cyc?.offDays ?? 7));
  const [startDate, setStartDate] = useState(cyc?.startDate ?? todayStr());
  const [error, setError] = useState('');

  const save = async (e: Event) => {
    e.preventDefault();
    const cleanTimes = [...new Set(times.filter(Boolean))].sort();
    if (!name.trim()) return setError('İlaç adını gir.');
    if (!cleanTimes.length) return setError('En az bir saat gir.');
    const schedule: MedSchedule =
      kind === 'daily' ? { kind } : { kind, onDays: Number(onDays), offDays: Number(offDays), startDate };
    if (schedule.kind === 'cycle' && !(schedule.onDays > 0 && schedule.offDays >= 0 && startDate)) return setError('Döngü günlerini kontrol et.');
    const s = stock.trim() === '' ? undefined : Math.max(0, Math.round(Number(stock)));
    const data: Med = {
      name: name.trim(),
      dose: dose.trim(),
      times: cleanTimes,
      timing,
      tags,
      stock: Number.isFinite(s) ? s : undefined,
      schedule,
      active: med?.active ?? 1,
      createdAt: med?.createdAt ?? new Date().toISOString(),
    };
    if (med?.id) await db.meds.put({ ...data, id: med.id });
    else await db.meds.add(data);
    onClose();
  };

  const toggleActive = async () => {
    if (!med?.id) return;
    await db.meds.update(med.id, { active: med.active ? 0 : 1 });
    onClose();
  };

  const remove = async () => {
    if (!med?.id || !confirm(`${med.name} ve tüm geçmiş kayıtları silinsin mi? Sadece bırakmak istiyorsan "Bıraktım" de.`)) return;
    await db.transaction('rw', db.meds, db.medLogs, async () => {
      await db.medLogs.where('medId').equals(med.id!).delete();
      await db.meds.delete(med.id!);
    });
    onClose();
  };

  return (
    <div class="sheet-backdrop" onClick={onClose}>
      <form class="sheet form tall" onClick={(e) => e.stopPropagation()} onSubmit={save}>
        <div class="sheet-head">
          <h3>{med ? 'İlacı düzenle' : 'İlaç / takviye ekle'}</h3>
          <button type="button" class="icon-btn" onClick={onClose} aria-label="Kapat">
            ×
          </button>
        </div>
        <div class="row2">
          <label>
            Ad
            <input value={name} onInput={(e) => setName(e.currentTarget.value)} placeholder="Euthyrox" />
          </label>
          <label>
            Doz
            <input value={dose} onInput={(e) => setDose(e.currentTarget.value)} placeholder="75 mcg" />
          </label>
        </div>

        <span>Saatler</span>
        <div class="times">
          {times.map((t, i) => (
            <div class="time-item" key={i}>
              <input type="time" value={t} onInput={(e) => setTimes(times.map((x, j) => (j === i ? e.currentTarget.value : x)))} />
              {times.length > 1 && (
                <button type="button" class="icon-btn small" onClick={() => setTimes(times.filter((_, j) => j !== i))} aria-label="Saati sil">
                  ×
                </button>
              )}
            </div>
          ))}
          <button type="button" class="btn small ghost" onClick={() => setTimes([...times, '20:00'])}>
            + Saat
          </button>
        </div>

        <span>Nasıl alınır</span>
        <div class="segmented">
          {(Object.keys(TIMING_LABELS) as MedTiming[]).map((t) => (
            <button type="button" key={t} class={timing === t ? 'on' : ''} onClick={() => setTiming(t)}>
              {TIMING_LABELS[t]}
            </button>
          ))}
        </div>

        <span>Takvim</span>
        <div class="segmented">
          <button type="button" class={kind === 'daily' ? 'on' : ''} onClick={() => setKind('daily')}>
            Her gün
          </button>
          <button type="button" class={kind === 'cycle' ? 'on' : ''} onClick={() => setKind('cycle')}>
            Döngülü (ör. 21+7)
          </button>
        </div>
        {kind === 'cycle' && (
          <div class="row3">
            <label>
              İlaç günü
              <input inputMode="numeric" value={onDays} onInput={(e) => setOnDays(e.currentTarget.value)} />
            </label>
            <label>
              Ara günü
              <input inputMode="numeric" value={offDays} onInput={(e) => setOffDays(e.currentTarget.value)} />
            </label>
            <label>
              Kutuya başlama
              <input type="date" value={startDate} onInput={(e) => setStartDate(e.currentTarget.value)} />
            </label>
          </div>
        )}

        <label>
          Kalan adet <span class="muted small">(boş = takip etme)</span>
          <input inputMode="numeric" value={stock} onInput={(e) => setStock(e.currentTarget.value)} />
        </label>

        <span>
          Türü <span class="muted small">(etkileşim uyarıları için)</span>
        </span>
        <div class="unit-chips">
          {ALL_TAGS.map((t) => (
            <button
              type="button"
              key={t}
              class={tags.includes(t) ? 'chip on' : 'chip'}
              onClick={() => setTags(tags.includes(t) ? tags.filter((x) => x !== t) : [...tags, t])}
            >
              {MED_TAG_LABELS[t]}
            </button>
          ))}
        </div>

        {error && <p class="error">{error}</p>}
        <button class="btn primary wide">Kaydet</button>
        {med && (
          <div class="btn-row">
            <button type="button" class="btn small" onClick={toggleActive}>
              {med.active ? 'Bıraktım' : 'Tekrar başladım'}
            </button>
            <button type="button" class="btn small ghost danger" onClick={remove}>
              Sil
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
