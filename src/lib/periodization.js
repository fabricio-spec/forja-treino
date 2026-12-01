// Ciclo de 6 meses: aviso a partir de 150 dias, renovação a partir de 180.
import { daysBetween } from './utils';

const PERIOD_DAYS = 180;
const WARN_DAYS = 150;

export function periodStatus(workout, snoozes = {}) {
  const age = daysBetween(workout.createdAt);
  const snoozedUntil = snoozes[workout.id];
  const snoozed = snoozedUntil && new Date(snoozedUntil) > new Date();
  if (age >= PERIOD_DAYS) return { level: 'due', age, snoozed, left: 0 };
  if (age >= WARN_DAYS) return { level: 'soon', age, snoozed, left: PERIOD_DAYS - age };
  return { level: 'ok', age, snoozed, left: PERIOD_DAYS - age };
}

/** Sugere trocas: para cada exercício, outro do mesmo grupo que ainda não está na ficha. */
export function swapSuggestions(workout, library) {
  const used = new Set(workout.blocks.flatMap((b) => b.items.map((i) => i.exerciseId)));
  const taken = new Set();
  return workout.blocks.flatMap((b) => b.items.map((it) => {
    const cur = library.find((e) => e.id === it.exerciseId);
    if (!cur) return null;
    const alt = library.find((e) => e.group === cur.group && !used.has(e.id) && !taken.has(e.id));
    if (!alt) return null;
    taken.add(alt.id);
    return { from: cur, to: alt };
  })).filter(Boolean);
}
