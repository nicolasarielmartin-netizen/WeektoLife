import { Completion, Goal } from '../models/index.js';
import { Activity } from '../models/index.js';
import { crud } from './crud.js';

// Al borrar una actividad: borra sus registros y descuenta su avance de la meta
async function cleanActivity(act, userId) {
  const logs = await Completion.find({ activity: act._id, owner: userId });
  const total = logs.reduce((sum, c) => sum + c.value, 0);

  await Completion.deleteMany({ activity: act._id, owner: userId });

  if (act.goal && total > 0) {
    await Goal.updateOne({ _id: act.goal, owner: userId }, { $inc: { current: -total } });
  }
}

export default crud(Activity, cleanActivity);
