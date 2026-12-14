import { dismissCard, setDoseStatus, useLive, getDismissed } from '../db';
import { go } from '../lib/router';
import { cycleInfo, hhmm, isDueOn } from '../lib/meds';
import type { Med, MedLog } from '../types';
import { dashboardCards, medWarnings, type Card, type RuleCtx, type Warning } from '../conditions';

/** Uyarı varsa onay ister; kullanıcı vazgeçerse false */
export function confirmWarnings(warnings: Warning[], action: string): boolean {
  const warns = warnings.filter((w) => w.level === 'warn');
  if (!warns.length) return true;
  return confirm(`${warns.map((w) => `• ${w.text}`).join('\n\n')}\n\n${action}`);
}

/** Bir günün dozları: Aldım / Atla / Ertele */
export function DoseList({ ctx, meds, logs, date }: { ctx: RuleCtx | null; meds: Med[]; logs: MedLog[]; date: string }) {
  const due = meds.filter((m) => isDueOn(m, date));
  const breaks = meds.filter((m) => !isDueOn(m, date) && cycleInfo(m, date)?.inBreak);

  const mark = async (med: Med, slot: string, status: MedLog['status'] | null) => {
    if (status === 'taken' && ctx && date === ctx.today) {
      if (!confirmWarnings(medWarnings(ctx, med), 'Yine de "alındı" olarak kaydedilsin mi?')) return;
    }
    await setDoseStatus(med, date, slot, status);
  };

  if (!due.length && !breaks.length) return null;
  return (
    <div class="doses">
      {due.flatMap((m) =>
        m.times.map((slot) => {
          const log = logs.find((l) => l.medId === m.id && l.date === date && l.slot === slot);
          const cyc = cycleInfo(m, date);
          return (
            <div class={`dose ${log?.status ?? ''}`} key={`${m.id}-${slot}`}>
              <div class="dose-info">
                <div>
                  <strong>{m.name}</strong> <span class="muted small">{m.dose}</span>
                </div>
                <div class="muted small">
                  {slot}
                  {cyc && ` · gün ${cyc.day}/${cyc.onDays}`}
                  {log?.status === 'taken' && ` · alındı ${hhmm(new Date(log.at))}`}
                  {log?.status === 'skipped' && ' · atlandı'}
                  {log?.status === 'snoozed' && log.snoozeUntil && ` · ertelendi (${hhmm(new Date(log.snoozeUntil))})`}
                </div>
              </div>
              {log && log.status !== 'snoozed' ? (
                <button class="btn small ghost" onClick={() => mark(m, slot, null)}>
                  Geri al
                </button>
              ) : (
                <div class="dose-btns">
                  <button class="btn small primary" onClick={() => mark(m, slot, 'taken')}>
                    Aldım
                  </button>
                  <button class="btn small" onClick={() => mark(m, slot, 'skipped')}>
                    Atla
                  </button>
                  {date === ctx?.today && !log && (
                    <button class="btn small ghost" onClick={() => mark(m, slot, 'snoozed')} aria-label="30 dakika ertele">
                      +30 dk
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        }),
      )}
      {breaks.map((m) => {
        const c = cycleInfo(m, date)!;
        return (
          <div class="dose" key={`b-${m.id}`}>
            <div class="dose-info">
              <strong>{m.name}</strong>
              <div class="muted small">
                Ara haftası: {c.breakDay}/{c.offDays}. gün
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Countdown({ until, now }: { until: string; now: Date }) {
  const left = Math.max(0, Math.ceil((new Date(until).getTime() - now.getTime()) / 60_000));
  return <strong class="countdown">{left} dk</strong>;
}

/** Bugün ekranındaki kural kartları */
export function RuleCards({ ctx }: { ctx: RuleCtx }) {
  const dismissed = useLive(getDismissed, []);
  if (!dismissed) return null;
  const cards: Card[] = dashboardCards(ctx, dismissed);
  return (
    <>
      {cards.map((c) => (
        <section class={`card rule ${c.level}`} key={c.id}>
          <div class="rule-head">
            <strong>{c.title}</strong>
            {c.until && <Countdown until={c.until} now={ctx.now} />}
            {c.dismissible && (
              <button class="icon-btn small" onClick={() => dismissCard(c.id)} aria-label="Kapat">
                ×
              </button>
            )}
          </div>
          <p>{c.text}</p>
          {c.link && (
            <button class="btn small ghost link" onClick={() => go(c.link!)}>
              Aç ›
            </button>
          )}
        </section>
      ))}
    </>
  );
}
