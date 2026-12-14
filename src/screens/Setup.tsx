import { db } from '../db';
import { ProfileForm, type ProfileInput } from '../components/ProfileForm';
import { todayStr } from '../lib/date';
import { restoreBackup } from '../lib/backup';
import { useState } from 'preact/hooks';
import type { Person } from '../types';
import { PERSONS } from '../lib/program';
import { PersonPick } from '../components/PersonPick';

export function Setup() {
  const [error, setError] = useState('');
  const [person, setPerson] = useState<Person | null>(null);
  const info = PERSONS.find((p) => p.id === person);

  const create = async (p: ProfileInput) => {
    await db.transaction('rw', db.profile, db.weights, async () => {
      await db.weights.put({ date: todayStr(), kg: p.startWeightKg });
      await db.profile.put({ ...p, person: person ?? undefined, id: 1, targetsOverride: {}, createdAt: new Date().toISOString() });
    });
  };

  const restore = async (e: Event) => {
    const file = (e.currentTarget as HTMLInputElement).files?.[0];
    if (!file) return;
    try {
      await restoreBackup(file);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <main class="screen setup">
      <h1>Kilo Takip</h1>
      <p class="muted">Başlamak için birkaç bilgi lazım. Her şey sadece bu telefonda saklanır.</p>
      {!info ? (
        <PersonPick onPick={setPerson} />
      ) : (
        <div class="card">
          <button class="btn small ghost" onClick={() => setPerson(null)}>
            ‹ {info.name} değil misin?
          </button>
          <ProfileForm key={info.id} initial={{ name: info.name, conditions: info.conditions }} submitLabel="Başla" onSubmit={create} />
        </div>
      )}
      <div class="card">
        <h3>Yedeğin var mı?</h3>
        <p class="muted">Daha önce aldığın yedek dosyasını yükleyerek devam edebilirsin.</p>
        <label class="btn">
          Yedekten yükle
          <input type="file" accept="application/json,.json" hidden onChange={restore} />
        </label>
        {error && <p class="error">{error}</p>}
      </div>
    </main>
  );
}
