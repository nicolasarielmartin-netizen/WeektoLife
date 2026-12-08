import { Router } from 'express';
import { Activity, Completion } from '../models/index.js';
import { requireAuth } from '../middleware/auth.js';
import { syncGoal } from '../utils/syncGoal.js';

const r = Router();
r.use(requireAuth);

const DAY = /^\d{4}-\d{2}-\d{2}$/;

// GET /api/completions?from=2026-12-07&to=2026-12-13
r.get('/', async (req, res) => {
  const { from, to } = req.query;
  if (!DAY.test(from ?? '') || !DAY.test(to ?? '')) {
    return res.status(400).json({ error: 'Rango de fechas no válido' });
  }
  res.json(await Completion.find({ owner: req.userId, day: { $gte: from, $lte: to } }));
});

// POST /api/completions  { activity, day, value? }
r.post('/', async (req, res) => {
  const { activity: activityId, day } = req.body;
  const value = Number(req.body.value ?? 1);

  if (!DAY.test(day ?? '')) return res.status(400).json({ error: 'Fecha no válida' });
  if (!(value > 0)) return res.status(400).json({ error: 'El valor debe ser mayor que 0' });

  const activity = await Activity.findOne({ _id: activityId, owner: req.userId });
  if (!activity) return res.status(404).json({ error: 'Actividad no encontrada' });

  const created = await Completion.create({
    activity: activity._id, day, value, owner: req.userId,
  });
  await syncGoal(activity.goal, req.userId);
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
