import type { Person } from '../types';
import { PERSONS } from '../lib/program';

/** İlk girişte "kimsin?" seçimi */
export function PersonPick({ onPick }: { onPick: (p: Person) => void }) {
  return (
    <div class="card">
      <h3>Kimsin?</h3>
      <p class="muted">Seçtiğin kişinin programı ve ayarları açılır. Sonradan Ayarlar'dan değiştirebilirsin.</p>
      <div class="person-btns">
        {PERSONS.map((p) => (
          <button key={p.id} class="btn primary person" onClick={() => onPick(p.id)}>
            {p.name}
          </button>
        ))}
      </div>
    </div>
  );
}
