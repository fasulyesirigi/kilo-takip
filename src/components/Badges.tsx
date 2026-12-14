import { db, useLive } from '../db';
import type { Profile, WeightEntry } from '../types';
import { computeTargets } from '../lib/calc';
import { computeBadges, waterGoalDates } from '../lib/badges';

export function Badges({ profile, weights }: { profile: Profile; weights: WeightEntry[] }) {
  const foodDates = useLive(async () => new Set((await db.foodLogs.orderBy('date').uniqueKeys()) as string[]), []);
  const water = useLive(() => db.waterLogs.toArray(), []);
  const exerciseCount = useLive(() => db.exercises.count(), []);
  if (!foodDates || !water || exerciseCount === undefined) return null;

  const currentKg = weights.at(-1)?.kg ?? profile.startWeightKg;
  const badges = computeBadges({
    foodDates,
    waterDates: waterGoalDates(water, computeTargets(profile, currentKg).waterMl),
    exerciseCount,
    weights,
    startKg: profile.startWeightKg,
    goalKg: profile.goalWeightKg,
  });
  const earned = badges.filter((b) => b.earned).length;

  return (
    <section class="card">
      <div class="meal-head">
        <h3>Rozetler</h3>
        <span class="muted small">
          {earned}/{badges.length}
        </span>
      </div>
      <div class="badges">
        {badges.map((b) => (
          <div class={`badge${b.earned ? ' on' : ''}`} key={b.id} title={b.desc}>
            <span class="badge-icon">{b.icon}</span>
            <strong class="small">{b.title}</strong>
            <span class="muted tiny">{b.earned ? b.desc : `%${Math.floor(b.progress * 100)}`}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
