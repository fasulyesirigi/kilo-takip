import { useMemo, useState } from 'preact/hooks';
import { db, useLive } from '../db';
import { go } from '../lib/router';
import type { Food, Meal, Profile } from '../types';
import { portion, round1, searchFoods } from '../lib/calc';
import { addDays, todayStr } from '../lib/date';
import { CATEGORIES } from '../data/foods';
import { Stepper } from '../components/ui';
import { MEALS } from './Today';
import { foodWarnings, type Warning } from '../conditions';
import { useRuleCtx } from '../conditions/useRuleCtx';

function guessMeal(): Meal {
  const h = new Date().getHours();
  if (h >= 5 && h < 11) return 'breakfast';
  if (h >= 11 && h < 16) return 'lunch';
  if (h >= 17 && h < 22) return 'dinner';
  return 'snack';
}

export function AddFood({ profile, params }: { profile: Profile; params: URLSearchParams }) {
  const date = params.get('tarih') ?? todayStr();
  const ctx = useRuleCtx(profile);
  const [meal, setMeal] = useState<Meal>((params.get('ogun') as Meal) ?? guessMeal());
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Food | null>(null);
  const [creating, setCreating] = useState(false);
  const [toast, setToast] = useState('');

  const foods = useLive(() => db.foods.toArray(), []) ?? [];
  const recentIds = useLive(async () => {
    const logs = await db.foodLogs.orderBy('time').reverse().limit(200).toArray();
    return [...new Set(logs.map((l) => l.foodId))].slice(0, 15);
  }, []);
  const mealLogs = useLive(() => db.foodLogs.where('date').equals(date).toArray(), [date]) ?? [];
  const yesterdayCount = useLive(
    () => db.foodLogs.where('date').equals(addDays(date, -1)).filter((l) => l.meal === meal).count(),
    [date, meal],
  );

  const byId = useMemo(() => new Map(foods.map((f) => [f.id!, f])), [foods]);
  const results = useMemo(() => searchFoods(foods, query), [foods, query]);
  const favorites = foods.filter((f) => f.favorite).sort((a, b) => a.name.localeCompare(b.name, 'tr'));
  const recents = (recentIds ?? []).map((id) => byId.get(id)).filter(Boolean) as Food[];
  const mealTotal = mealLogs.filter((l) => l.meal === meal).reduce((s, l) => s + l.kcal, 0);

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 1800);
  };

  const copyYesterday = async () => {
    const prev = await db.foodLogs.where('date').equals(addDays(date, -1)).filter((l) => l.meal === meal).toArray();
    const time = new Date().toISOString();
    await db.foodLogs.bulkAdd(
      prev.map((l) => {
        const copy = { ...l, date, time };
        delete copy.id;
        return copy;
      }),
    );
    flash(`${prev.length} kalem eklendi`);
  };

  if (creating) {
    return (
      <CustomFoodForm
        initialName={query}
        onCancel={() => setCreating(false)}
        onCreated={(f) => {
          setCreating(false);
          setSelected(f);
        }}
      />
    );
  }

  return (
    <>
      <header class="pagehead">
        <h2>Yemek ekle</h2>
        <button class="btn small primary" onClick={() => go('/', date === todayStr() ? undefined : { tarih: date })}>
          Bitti
        </button>
      </header>

      <div class="segmented">
        {MEALS.map((m) => (
          <button key={m.id} class={meal === m.id ? 'on' : ''} onClick={() => setMeal(m.id)}>
            {m.label}
          </button>
        ))}
      </div>
      <p class="muted small center">Bu öğünde: {mealTotal} kcal</p>

      <input
        class="search"
        type="search"
        placeholder="Ara: mercimek, simit, ayran…"
        value={query}
        onInput={(e) => setQuery(e.currentTarget.value)}
      />

      {query ? (
        <section class="card list">
          {results.map((f) => (
            <FoodRow key={f.id} food={f} onPick={setSelected} />
          ))}
          {!results.length && <p class="muted">“{query}” bulunamadı.</p>}
          <button class="btn ghost add" onClick={() => setCreating(true)}>
            + Listede yok, kendim ekleyeyim
          </button>
        </section>
      ) : (
        <>
          {!!yesterdayCount && (
            <button class="btn wide" onClick={copyYesterday}>
              Dünkü {MEALS.find((m) => m.id === meal)!.label.toLowerCase()} öğününü tekrarla ({yesterdayCount} kalem)
            </button>
          )}
          {!!favorites.length && (
            <section class="card list">
              <h3>Favoriler</h3>
              {favorites.map((f) => (
                <FoodRow key={f.id} food={f} onPick={setSelected} />
              ))}
            </section>
          )}
          {!!recents.length && (
            <section class="card list">
              <h3>Son yediklerim</h3>
              {recents.map((f) => (
                <FoodRow key={f.id} food={f} onPick={setSelected} />
              ))}
            </section>
          )}
          {!favorites.length && !recents.length && (
            <p class="muted center">Yukarıdan ara. Sık yediklerini ☆ ile favorilere ekleyebilirsin.</p>
          )}
          <button class="btn ghost wide" onClick={() => setCreating(true)}>
            + Kendi yemeğimi ekle
          </button>
        </>
      )}

      {selected && (
        <PortionSheet
          food={selected}
          warnings={ctx && date === ctx.today ? foodWarnings(ctx, selected) : []}
          onClose={() => setSelected(null)}
          onAdd={async (unitName, qty) => {
            const p = portion(selected, unitName, qty);
            await db.foodLogs.add({
              date,
              time: new Date().toISOString(),
              meal,
              foodId: selected.id!,
              foodName: selected.name,
              unitName,
              qty,
              ...p,
              tags: selected.tags,
            });
            setSelected(null);
            setQuery('');
            flash(`${selected.name} eklendi (${p.kcal} kcal)`);
          }}
        />
      )}

      {toast && <div class="toast">{toast}</div>}
    </>
  );
}

function FoodRow({ food, onPick }: { food: Food; onPick: (f: Food) => void }) {
  const u = food.units[0];
  return (
    <button class="food-row" onClick={() => onPick(food)}>
      <span>
        {food.favorite ? '★ ' : ''}
        {food.name}
      </span>
      <span class="muted small">
        1 {u.name} · {portion(food, u.name, 1).kcal} kcal
      </span>
    </button>
  );
}

function PortionSheet({
  food,
  warnings,
  onClose,
  onAdd,
}: {
  food: Food;
  warnings: Warning[];
  onClose: () => void;
  onAdd: (unit: string, qty: number) => void;
}) {
  const [unit, setUnit] = useState(food.units[0].name);
  const [qty, setQty] = useState(unit === 'gram' ? 100 : 1);
  const isGram = unit === 'gram';
  const p = portion(food, unit, qty);

  const toggleFav = () => db.foods.update(food.id!, { favorite: food.favorite ? 0 : 1 });
  const fav = useLive(() => db.foods.get(food.id!).then((f) => f?.favorite ?? 0), [food.id]);

  return (
    <div class="sheet-backdrop" onClick={onClose}>
      <div class="sheet" onClick={(e) => e.stopPropagation()}>
        <div class="sheet-head">
          <h3>{food.name}</h3>
          <button class="icon-btn" onClick={toggleFav} aria-label="Favori">
            {fav ? '★' : '☆'}
          </button>
        </div>
        <p class="muted small">
          {CATEGORIES[food.category]} · 100 g: {food.kcal100} kcal, {food.protein100} g protein
        </p>
        {warnings.map((w, i) => (
          <p key={i} class={w.level === 'warn' ? 'warn' : 'toast-inline'}>
            {w.text}
          </p>
        ))}
        <div class="unit-chips">
          {food.units.map((u) => (
            <button
              key={u.name}
              class={u.name === unit ? 'chip on' : 'chip'}
              onClick={() => {
                setUnit(u.name);
                setQty(u.name === 'gram' ? 100 : 1);
              }}
            >
              {u.name}
              {u.name !== 'gram' && <span class="muted"> ({u.grams} g)</span>}
            </button>
          ))}
        </div>
        <Stepper value={qty} onChange={setQty} step={isGram ? 10 : 0.5} min={isGram ? 1 : 0.25} />
        {!isGram && (
          <div class="quick">
            {[0.5, 1, 1.5, 2].map((q) => (
              <button key={q} class={qty === q ? 'chip on' : 'chip'} onClick={() => setQty(q)}>
                {String(q).replace('.', ',')}
              </button>
            ))}
          </div>
        )}
        <div class="portion-total">
          <strong>{p.kcal} kcal</strong>
          <span class="muted">
            {round1(p.proteinG)} g protein · {p.grams} g
          </span>
        </div>
        <button class="btn primary wide" onClick={() => onAdd(unit, qty)}>
          Ekle
        </button>
      </div>
    </div>
  );
}

function CustomFoodForm({ initialName, onCancel, onCreated }: { initialName: string; onCancel: () => void; onCreated: (f: Food) => void }) {
  const [name, setName] = useState(initialName);
  const [unitName, setUnitName] = useState('porsiyon');
  const [grams, setGrams] = useState('');
  const [kcal, setKcal] = useState('');
  const [protein, setProtein] = useState('');
  const [error, setError] = useState('');

  const n = (s: string) => Number(s.replace(',', '.'));

  const save = async (e: Event) => {
    e.preventDefault();
    if (!name.trim()) return setError('Yemeğin adını yaz.');
    if (!(n(kcal) >= 0) || kcal === '') return setError('Kaloriyi gir.');
    const g = n(grams) > 0 ? n(grams) : 100;
    const food: Food = {
      name: name.trim(),
      category: 'ozel',
      kcal100: round1((n(kcal) / g) * 100),
      protein100: round1(((n(protein) || 0) / g) * 100),
      units: [{ name: unitName.trim() || 'porsiyon', grams: g }, { name: 'gram', grams: 1 }],
      tags: [],
      favorite: 1,
      custom: 1,
    };
    const id = await db.foods.add(food);
    onCreated({ ...food, id });
  };

  return (
    <>
      <header class="pagehead">
        <h2>Kendi yemeğini ekle</h2>
        <button class="btn small ghost" onClick={onCancel}>
          Vazgeç
        </button>
      </header>
      <form class="card form" onSubmit={save}>
        <label>
          Adı
          <input value={name} onInput={(e) => setName(e.currentTarget.value)} placeholder="Annemin karnıyarığı" />
        </label>
        <div class="row2">
          <label>
            Birim
            <input value={unitName} onInput={(e) => setUnitName(e.currentTarget.value)} placeholder="porsiyon, paket…" />
          </label>
          <label>
            Birim kaç gram? <span class="muted">(bilmiyorsan boş)</span>
            <input inputMode="decimal" value={grams} onInput={(e) => setGrams(e.currentTarget.value)} placeholder="opsiyonel" />
          </label>
        </div>
        <div class="row2">
          <label>
            1 birimde kalori
            <input inputMode="decimal" value={kcal} onInput={(e) => setKcal(e.currentTarget.value)} placeholder="350" />
          </label>
          <label>
            1 birimde protein (g)
            <input inputMode="decimal" value={protein} onInput={(e) => setProtein(e.currentTarget.value)} placeholder="opsiyonel" />
          </label>
        </div>
        <p class="hint">Paketli üründe etiketteki “porsiyon” ya da “100 g” değerlerini yazabilirsin. Kaydedince favorilere eklenir.</p>
        {error && <p class="error">{error}</p>}
        <button class="btn primary" type="submit">
          Kaydet ve seç
        </button>
      </form>
    </>
  );
}
