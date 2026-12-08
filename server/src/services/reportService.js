import { startOfWeek, endOfWeek, format, parseISO } from 'date-fns';
import { Completion, Goal, Objective } from '../models/index.js';
import { goalProgress } from '../utils/progress.js';

const fmt = (d) => format(d, 'yyyy-MM-dd');

export async function weeklyReport(dateStr, userId) {
  const ref = parseISO(dateStr);
  const from = fmt(startOfWeek(ref, { weekStartsOn: 1 }));
  const to = fmt(endOfWeek(ref, { weekStartsOn: 1 }));

  const completions = await Completion.find({
    owner: userId,
    day: { $gte: from, $lte: to },
  }).populate('activity');

  // Actividades distintas completadas en la semana
  const activityIds = new Set(
    completions.map((c) => c.activity?._id?.toString()).filter(Boolean)
  );
  const totalActivities = activityIds.size;

  // Avance de la semana agrupado por meta
  const weekByGoal = new Map();
  for (const c of completions) {
    const goalId = c.activity?.goal?.toString();
    if (goalId) weekByGoal.set(goalId, (weekByGoal.get(goalId) ?? 0) + c.value);
  }

  const goals = await Goal.find({
    owner: userId,
    _id: { $in: [...weekByGoal.keys()] },
  });
  const objectiveIds = [...new Set(goals.map((g) => g.objective?.toString()).filter(Boolean))];

  const lines = [
    `Esta semana completaste ${totalActivities} ${totalActivities === 1 ? 'actividad' : 'actividades'}.`,
  ];

  for (const g of goals) {
    lines.push(`Estás avanzando hacia tu meta «${g.name}»: ${Math.round(goalProgress(g))}% completado.`);
  }

  for (const oid of objectiveIds) {
    const [obj, linked] = await Promise.all([
      Objective.findOne({ _id: oid, owner: userId }),
      Goal.find({ owner: userId, objective: oid }),
    ]);
    if (!obj || linked.length === 0) continue;
    const avg = Math.round(linked.reduce((s, g) => s + goalProgress(g), 0) / linked.length);
    lines.push(`Estás un paso más cerca de tu objetivo «${obj.name}»: ${avg}% en total.`);
  }

  return { from, to, totalCompletions: totalActivities, lines };
}
