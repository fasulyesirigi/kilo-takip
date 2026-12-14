import { useState } from 'preact/hooks';
import type { ActivityLevel, Profile, Sex } from '../types';
import { ACTIVITY_LABELS, bmi } from '../lib/calc';
import { CONDITIONS } from '../conditions';

export type ProfileInput = Omit<Profile, 'id' | 'createdAt' | 'lastBackupAt' | 'targetsOverride'>;

interface Props {
  initial?: Partial<Profile>;
  submitLabel: string;
  onSubmit: (p: ProfileInput) => void | Promise<void>;
}

const num = (s: string) => Number(s.replace(',', '.'));

export function ProfileForm({ initial, submitLabel, onSubmit }: Props) {
  const [name, setName] = useState(initial?.name ?? '');
  const [sex, setSex] = useState<Sex>(initial?.sex ?? 'male');
  const [birthYear, setBirthYear] = useState(String(initial?.birthYear ?? ''));
  const [height, setHeight] = useState(String(initial?.heightCm ?? ''));
  const [start, setStart] = useState(String(initial?.startWeightKg ?? ''));
  const [goal, setGoal] = useState(String(initial?.goalWeightKg ?? ''));
  const [activity, setActivity] = useState<ActivityLevel>(initial?.activity ?? 'light');
  const [conditions, setConditions] = useState<string[]>(initial?.conditions ?? []);
  const [error, setError] = useState('');

  const thisYear = new Date().getFullYear();
  const goalBmi = num(height) > 0 && num(goal) > 0 ? bmi(num(goal), num(height)) : null;

  const submit = async (e: Event) => {
    e.preventDefault();
    const p: ProfileInput = {
      name: name.trim(),
      sex,
      birthYear: num(birthYear),
      heightCm: num(height),
      startWeightKg: num(start),
      goalWeightKg: num(goal),
      activity,
      conditions,
    };
    if (!p.name) return setError('İsim gir.');
    if (!(p.birthYear > thisYear - 100 && p.birthYear < thisYear - 12)) return setError('Doğum yılını kontrol et.');
    if (!(p.heightCm >= 120 && p.heightCm <= 230)) return setError('Boyu cm olarak gir (ör. 178).');
    if (!(p.startWeightKg >= 30 && p.startWeightKg <= 300)) return setError('Başlangıç kilosunu kontrol et.');
    if (!(p.goalWeightKg >= 30 && p.goalWeightKg <= 300)) return setError('Hedef kiloyu kontrol et.');
    setError('');
    await onSubmit(p);
  };

  const toggle = (id: string) =>
    setConditions((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));

  return (
    <form onSubmit={submit} class="form">
      <label>
        İsim
        <input value={name} onInput={(e) => setName(e.currentTarget.value)} autoComplete="given-name" />
      </label>
      <label>
        Cinsiyet
        <select value={sex} onChange={(e) => setSex(e.currentTarget.value as Sex)}>
          <option value="male">Erkek</option>
          <option value="female">Kadın</option>
        </select>
      </label>
      <div class="row2">
        <label>
          Doğum yılı
          <input inputMode="numeric" value={birthYear} onInput={(e) => setBirthYear(e.currentTarget.value)} placeholder="1996" />
        </label>
        <label>
          Boy (cm)
          <input inputMode="numeric" value={height} onInput={(e) => setHeight(e.currentTarget.value)} placeholder="178" />
        </label>
      </div>
      <div class="row2">
        <label>
          Başlangıç kilosu
          <input inputMode="decimal" value={start} onInput={(e) => setStart(e.currentTarget.value)} placeholder="90" />
        </label>
        <label>
          Hedef kilo
          <input inputMode="decimal" value={goal} onInput={(e) => setGoal(e.currentTarget.value)} placeholder="78" />
        </label>
      </div>
      {goalBmi !== null && goalBmi < 18.5 && (
        <p class="warn">Bu hedef, boyuna göre zayıf aralıkta (VKİ {goalBmi}). Hedefi doktorunla konuşmanı öneririm.</p>
      )}
      <label>
        Hareket seviyesi
        <select value={activity} onChange={(e) => setActivity(e.currentTarget.value as ActivityLevel)}>
          {(Object.keys(ACTIVITY_LABELS) as ActivityLevel[]).map((a) => (
            <option key={a} value={a}>
              {ACTIVITY_LABELS[a]}
            </option>
          ))}
        </select>
      </label>
      <fieldset>
        <legend>Kronik hastalıklar</legend>
        {CONDITIONS.map((c) => (
          <label key={c.id} class="check">
            <input type="checkbox" checked={conditions.includes(c.id)} onChange={() => toggle(c.id)} />
            {c.name}
          </label>
        ))}
        <p class="hint">Seçtiğin profile göre Bugün ekranında uyarılar, ilaç ve Sağlık ekranında ek takipler açılır.</p>
      </fieldset>
      {error && <p class="error">{error}</p>}
      <button type="submit" class="btn primary">
        {submitLabel}
      </button>
    </form>
  );
}
