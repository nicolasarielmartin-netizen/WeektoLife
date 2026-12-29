import { Activity, Completion, Goal, Objective } from '../models/index.js';
import { crud } from '../crud.js';
import { checkRefs, ownedRef } from '../utils/refs.js';
import { syncGoal } from '../utils/syncGoal.js';

// Al borrar: elimina sus registros y recalcula el avance de su meta
async function onDelete(act, userId) {
  await Completion.deleteMany({ activity: act._id, owner: userId });
  await syncGoal(act.goal, userId);
}

// Al cambiar de meta: sus registros pasan con ella, así que se recalculan ambas metas
async function onUpdate(act, userId, prev) {
  if (String(prev.goal ?? '') === String(act.goal ?? '')) return;
  await syncGoal(prev.goal, userId);
  await syncGoal(act.goal, userId);
}

export default crud(Activity, {
  fields: ['name', 'periodicity', 'quantity', 'goal', 'objective', 'repeatable', 'startTime', 'durationMin', 'weekdays', 'everyNDays', 'startDay'],
  onDelete,
  onUpdate,
  validate: checkRefs(
    ownedRef(Goal, 'goal', 'Meta'),
  ),
});
