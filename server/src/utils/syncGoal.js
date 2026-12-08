import { Activity, Completion, Goal } from '../models/index.js';

// Recalcula Goal.current sumando los registros de sus actividades.
// El valor sale siempre de los registros, nunca del cliente.
export async function syncGoal(goalId, userId) {
  if (!goalId) return;
  const activityIds = await Activity.distinct('_id', { goal: goalId, owner: userId });
  const logs = await Completion.find({ owner: userId, activity: { $in: activityIds } }, 'value');
  const current = logs.reduce((sum, c) => sum + c.value, 0);
  await Goal.updateOne({ _id: goalId, owner: userId }, { $set: { current } });
}
