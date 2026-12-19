import { Router } from 'express';
import mongoose from 'mongoose';
import { Activity, Completion } from '../models/index.js';
import { requireAuth } from '../middleware/auth.js';
import { syncGoal } from '../utils/syncGoal.js';
import { isDay } from '../utils/dates.js';

const isId = (v) => typeof v === 'string' && mongoose.isValidObjectId(v);

const r = Router();
r.use(requireAuth);

// GET /api/completions?from=2026-12-07&to=2026-12-13
r.get('/', async (req, res) => {
  const { from, to } = req.query;
  if (!isDay(from) || !isDay(to)) {
    return res.status(400).json({ error: 'Rango de fechas no válido' });
  }
  res.json(await Completion.find({ owner: req.userId, day: { $gte: from, $lte: to } }));
});

// POST /api/completions  { activity, day, value? }
r.post('/', async (req, res) => {
  const { activity: activityId, day } = req.body ?? {};
  const value = req.body?.value ?? 1;
  if (!isId(activityId)) return res.status(400).json({ error: 'Actividad no válida' });
  if (!isDay(day)) return res.status(400).json({ error: 'Fecha no válida' });
  if (typeof value !== 'number' || !(value > 0) || value > 1000) {
    return res.status(400).json({ error: 'El valor debe ser mayor que 0 y hasta 1000' });
  }

  const activity = await Activity.findOne({ _id: activityId, owner: req.userId });
  if (!activity) return res.status(404).json({ error: 'Actividad no encontrada' });

    let created;
    try {
      created = await Completion.create({ activity: activity._id, day, value, owner: req.userId, single: !activity.repeatable });
    } catch (e) {
      if (e.code === 11000) return res.status(409).json({ error: 'Esta actividad ya se registró ese día' });
      throw e;
    }


  try {
  await syncGoal(activity.goal, req.userId);
} catch (e) {
  await Completion.deleteOne({ _id: created._id, owner: req.userId });
  throw e;
}
res.status(201).json(created);
});

// DELETE /api/completions/:id  (deshacer)
r.delete('/:id', async (req, res) => {
  const c = await Completion.findOneAndDelete({ _id: req.params.id, owner: req.userId });
  if (!c) return res.status(404).json({ error: 'Registro no encontrado' });

  const act = await Activity.findById(c.activity);
  await syncGoal(act?.goal, req.userId);
  res.status(204).end();
});

export default r;
