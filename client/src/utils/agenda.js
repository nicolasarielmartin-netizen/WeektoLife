import { startOfWeek, endOfWeek, startOfMonth, endOfMonth, format, parseISO } from 'date-fns';

const key = (d) => format(d, 'yyyy-MM-dd');

// Rango (YYYY-MM-DD) del periodo al que pertenece `day`
export function periodRange(periodicity, day) {
  if (periodicity === 'daily') return [day, day];
  const ref = parseISO(day);
  if (periodicity === 'weekly') {
    return [key(startOfWeek(ref, { weekStartsOn: 1 })), key(endOfWeek(ref, { weekStartsOn: 1 }))];
  }
  return [key(startOfMonth(ref)), key(endOfMonth(ref))];
}

// Avance de una actividad en el periodo que contiene `day`
export function statusOf(activity, completions, day) {
  const [from, to] = periodRange(activity.periodicity, day);
  const logs = completions.filter(
    (c) => c.activity === activity._id && c.day >= from && c.day <= to
  );
  const count = logs.length;
  const sum = logs.reduce((s, c) => s + c.value, 0);
  const last = logs.filter((c) => c.day === day).at(-1) ?? logs.at(-1);
  return { count, total: activity.quantity, done: count >= activity.quantity, last, sum };
}
