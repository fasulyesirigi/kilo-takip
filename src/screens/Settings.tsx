import { useState } from 'preact/hooks';
import { db, useLive } from '../db';
import type { Profile, Targets } from '../types';
import { computeBaseTargets } from '../lib/calc';
import { ProfileForm, type ProfileInput } from '../components/ProfileForm';
import { restoreBackup, saveBackup } from '../lib/backup';
import { PERSONS } from '../lib/program';
import { PushCard } from '../components/PushCard';

export function Settings({ profile }: { profile: Profile }) {
  const latest = useLive(() => db.weights.orderBy('date').last(), []);
  const base = computeBaseTargets(profile, latest?.kg ?? profile.startWeightKg);
  const [msg, setMsg] = useState('');

  const saveProfile = async (p: ProfileInput) => {
    await db.profile.update(1, p);
    setMsg('Profil kaydedildi.');
  };

  const backup = async () => {
    try {
      if (await saveBackup()) setMsg('Yedek kaydedildi. Dosyayı Drive/iCloud gibi güvenli bir yere koy.');
    } catch (e) {
      setMsg(`Yedek alınamadı: ${(e as Error).message}`);
    }
  };

  const restore = async (e: Event) => {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (!confirm('Yedek yüklenince bu telefondaki mevcut verilerin yerine geçer. Devam edilsin mi?')) return;
    try {
      await restoreBackup(file);
      setMsg('Yedek yüklendi.');
    } catch (err) {
      setMsg((err as Error).message);
    }
  };

  return (
    <>
      <header class="pagehead">
        <h2>Ayarlar</h2>
      </header>
      {msg && (
        <p class="toast-inline" onClick={() => setMsg('')}>
          {msg}
        </p>
      )}

      <section class="card">
        <h3>Günlük hedefler</h3>
        <p class="hint">
          Boş bırakırsan uygulama hesaplar. Doktorun veya diyetisyenin bir değer verdiyse buraya yaz; hesaplananın yerine geçer.
        </p>
        <TargetInput field="kcal" label="Kalori (kcal)" base={base} profile={profile} />
        <TargetInput field="proteinG" label="Protein (g)" base={base} profile={profile} />
        <TargetInput field="waterMl" label="Su (ml)" base={base} profile={profile} />
        <label class="check target">
          <input type="checkbox" checked={!!profile.exerciseAddBack} onChange={(e) => db.profile.update(1, { exerciseAddBack: e.currentTarget.checked })} />
          Egzersizde yakılan kaloriyi günlük hedefe ekle
        </label>
        <p class="hint">Kapalı önerilir: yakılan kalori tahminidir ve genelde olduğundan yüksek çıkar.</p>
      </section>

      {profile.conditions.includes('hypothyroid') && (
        <section class="card">
          <h3>Hipotiroidi</h3>
          <p class="hint">Tiroid ilacından sonra kahvaltı ve kahve için beklenecek süre. Doktorunun söylediği süreyi seç.</p>
          <div class="segmented">
            {[30, 45, 60].map((m) => (
              <button key={m} class={(profile.breakfastWaitMin ?? 30) === m ? 'on' : ''} onClick={() => db.profile.update(1, { breakfastWaitMin: m })}>
                {m} dk
              </button>
            ))}
          </div>
        </section>
      )}

      {profile.conditions.includes('pmos') && (
        <section class="card">
          <h3>PMOS (PKOS)</h3>
          <label class="check target">
            <input type="checkbox" checked={!!profile.smoker} onChange={(e) => db.profile.update(1, { smoker: e.currentTarget.checked })} />
            Sigara kullanıyorum
          </label>
          <p class="hint">Kombine hapla ilgili uyarıları buna göre gösteririm. Bu bilgi sadece bu telefonda kalır.</p>
        </section>
      )}

      <PushCard />

      <section class="card">
        <h3>Yedek</h3>
        <p class="hint">
          Veriler sadece bu telefonda. Ayda bir yedek al ve dosyayı Drive, iCloud ya da WhatsApp'ta kendine göndererek sakla.
          {profile.lastBackupAt && ` Son yedek: ${new Date(profile.lastBackupAt).toLocaleDateString('tr-TR')}.`}
        </p>
        <div class="btn-row">
          <button class="btn primary" onClick={backup}>
            Yedek al
          </button>
          <label class="btn">
            Yedekten yükle
            <input type="file" accept="application/json,.json" hidden onChange={restore} />
          </label>
        </div>
      </section>

      <section class="card">
        <h3>Kişi ve program</h3>
        <p class="hint">Bu telefon kimin? Program ekranı seçilen kişinin programını gösterir.</p>
        <div class="segmented">
          {PERSONS.map((p) => (
            <button key={p.id} class={profile.person === p.id ? 'on' : ''} onClick={() => db.profile.update(1, { person: p.id })}>
              {p.name}
            </button>
          ))}
        </div>
        <a class="btn small ghost" href="#/program">
          Programı aç ›
        </a>
      </section>

      <section class="card">
        <h3>Profil</h3>
        <ProfileForm initial={profile} submitLabel="Kaydet" onSubmit={saveProfile} />
      </section>

      <p class="hint center">
        Bu uygulama tıbbi tavsiye vermez. Kalori ve hedefler genel formüllere dayanır; ilaç ve diyet kararlarını doktorunla ver.
      </p>
    </>
  );
}

function TargetInput({ field, label, base, profile }: { field: keyof Targets; label: string; base: Targets; profile: Profile }) {
  const current = profile.targetsOverride?.[field];
  const save = (raw: string) => {
    const v = Number(raw.replace(',', '.'));
    const next = { ...profile.targetsOverride };
    if (v > 0) next[field] = Math.round(v);
    else delete next[field];
    db.profile.update(1, { targetsOverride: next });
  };
  return (
    <label class="form target">
      <span>
        {label} <span class="muted small">hesaplanan: {base[field]}</span>
      </span>
      <input inputMode="numeric" placeholder={String(base[field])} value={current ?? ''} onChange={(e) => save(e.currentTarget.value)} />
    </label>
  );
}
