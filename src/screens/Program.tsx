import { useState } from 'preact/hooks';
import { db, getProgram, useLive } from '../db';
import type { Profile, Program as ProgramT } from '../types';
import { parseProgram, PERSONS, WEEKDAYS, workoutFor } from '../lib/program';
import { addDays, todayStr } from '../lib/date';
import { weekStart } from '../lib/exercise';
import { MEALS } from './Today';

export function Program({ profile }: { profile: Profile }) {
  const program = useLive(() => getProgram(profile.person), [profile.person]);
  const [tab, setTab] = useState<'diet' | 'exercise'>('diet');
  const [msg, setMsg] = useState('');
  const name = PERSONS.find((p) => p.id === profile.person)?.name ?? profile.name;

  if (program === undefined) return null;

  return (
    <>
      <header class="pagehead">
        <h2>{name} · Program</h2>
      </header>
      {msg && (
        <p class="toast-inline" onClick={() => setMsg('')}>
          {msg}
        </p>
      )}

      {program ? (
        <>
          <section class="card">
            <p>{program.summary}</p>
            <p class="muted small">Oluşturulma: {program.createdAt}</p>
            {program.targets && Object.keys(program.targets).length > 0 && <Targets program={program} profile={profile} onDone={setMsg} />}
          </section>

          <div class="segmented">
            <button class={tab === 'diet' ? 'on' : ''} onClick={() => setTab('diet')}>
              Beslenme
            </button>
            <button class={tab === 'exercise' ? 'on' : ''} onClick={() => setTab('exercise')}>
              Spor
            </button>
          </div>

          {tab === 'diet' ? <Diet program={program} /> : <Exercise program={program} />}

          {program.warnings.length > 0 && (
            <section class="card rule warn">
              <strong>Dikkat</strong>
              <ul class="plain">
                {program.warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </section>
          )}
        </>
      ) : (
        <section class="card">
          <p>Henüz programın yok.</p>
          <p class="muted small">
            Programı ayrı bir Claude oturumunda bilgilerinle oluştur, çıkan metnin tamamını aşağıya yapıştır. Program sadece bu telefonda saklanır.
          </p>
        </section>
      )}

      <Importer profile={profile} hasProgram={!!program} onDone={setMsg} />

      <p class="hint center">Program genel bir öneridir. Hastalık, ilaç ve egzersiz sınırları için doktorunla konuş.</p>
    </>
  );
}

function Targets({ program, profile, onDone }: { program: ProgramT; profile: Profile; onDone: (m: string) => void }) {
  const t = program.targets!;
  const applied = (Object.keys(t) as (keyof typeof t)[]).every((k) => profile.targetsOverride?.[k] === t[k]);
  return (
    <div class="program-targets">
      <span class="muted small">
        Programın hedefi: {[t.kcal && `${t.kcal} kcal`, t.proteinG && `${t.proteinG} g protein`, t.waterMl && `${t.waterMl} ml su`].filter(Boolean).join(' · ')}
      </span>
      {applied ? (
        <span class="small">✓ Günlük hedeflerde</span>
      ) : (
        <button
          class="btn small"
          onClick={async () => {
            await db.profile.update(1, { targetsOverride: { ...profile.targetsOverride, ...t } });
            onDone('Program hedefleri günlük hedeflere yazıldı. Ayarlar\'dan değiştirebilirsin.');
          }}
        >
          Hedeflere uygula
        </button>
      )}
    </div>
  );
}

function List({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <section class="card">
      <h3>{title}</h3>
      <ul class="plain">
        {items.map((s, i) => (
          <li key={i}>{s}</li>
        ))}
      </ul>
    </section>
  );
}

function Diet({ program }: { program: ProgramT }) {
  const d = program.diet;
  return (
    <>
      <List title="İlkeler" items={d.principles} />
      {MEALS.map((m) => {
        const options = d.meals.filter((x) => x.meal === m.id).flatMap((x) => x.options);
        if (!options.length) return null;
        return (
          <section class="card" key={m.id}>
            <h3>{m.label}</h3>
            <ul class="plain options">
              {options.map((o, i) => (
                <li key={i}>{o}</li>
              ))}
            </ul>
          </section>
        );
      })}
      <List title="Kaçın / azalt" items={d.avoid} />
      <List title="Notlar" items={d.notes} />
    </>
  );
}

function Exercise({ program }: { program: ProgramT }) {
  const now = todayStr();
  const today = workoutFor(program, now)?.day;
  const start = weekStart(now);
  const done = useLive(async () => {
    const logs = await db.exercises.where('date').between(start, addDays(start, 6), true, true).toArray();
    return new Set(logs.map((l) => WEEKDAYS[Math.round((Date.parse(l.date) - Date.parse(start)) / 86_400_000)]));
  }, [start]);
  return (
    <>
      <a class="btn wide" href="#/spor">
        + Egzersiz kaydet
      </a>
      {program.exercise.week.map((d) => (
        <section class={d.day === today ? 'card today-day' : 'card'} key={d.day}>
          <div class="meal-head">
            <h3>{d.day}</h3>
            <span class="muted small">
              {done?.has(d.day) ? '✓ Yapıldı' : ''}
              {done?.has(d.day) && d.day === today ? ' · ' : ''}
              {d.day === today ? 'Bugün' : ''}
            </span>
          </div>
          <p>
            <strong>{d.title}</strong>
          </p>
          {d.items.map((it, i) => (
            <div class="log-row" key={i}>
              <span>{it.name}</span>
              <span class="muted small">{it.detail}</span>
            </div>
          ))}
        </section>
      ))}
      <List title="Notlar" items={program.exercise.notes} />
    </>
  );
}

function Importer({ profile, hasProgram, onDone }: { profile: Profile; hasProgram: boolean; onDone: (m: string) => void }) {
  const [open, setOpen] = useState(!hasProgram);
  const [text, setText] = useState('');
  const [error, setError] = useState('');

  const save = async () => {
    try {
      const p = parseProgram(text);
      if (p.person !== profile.person) {
        const who = PERSONS.find((x) => x.id === p.person)?.name;
        throw new Error(`Bu program ${who} için. Doğru programı yapıştır ya da Ayarlar'dan kişiyi değiştir.`);
      }
      await db.meta.put({ key: 'program', value: p });
      setText('');
      setError('');
      setOpen(false);
      onDone('Program kaydedildi.');
    } catch (e) {
      setError((e as Error).message);
    }
  };

  if (!open) {
    return (
      <button class="btn ghost wide" onClick={() => setOpen(true)}>
        Programı güncelle (yeni metin yapıştır)
      </button>
    );
  }
  return (
    <section class="card">
      <h3>{hasProgram ? 'Programı güncelle' : 'Program yükle'}</h3>
      <textarea class="note" rows={6} placeholder="Claude'un verdiği JSON çıktısını buraya yapıştır" value={text} onInput={(e) => setText(e.currentTarget.value)} />
      {error && <p class="error">{error}</p>}
      <div class="btn-row">
        <button class="btn primary" disabled={!text.trim()} onClick={save}>
          Kaydet
        </button>
        {hasProgram && (
          <button class="btn ghost" onClick={() => setOpen(false)}>
            Vazgeç
          </button>
        )}
      </div>
    </section>
  );
}
