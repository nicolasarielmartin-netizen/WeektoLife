import { Router } from 'express';
import { Activity, Completion } from '../models/index.js';
import { requireAuth } from '../middleware/auth.js';
import { syncGoal } from '../utils/syncGoal.js';
import mongoose from 'mongoose';


const isId = (v) => typeof v === 'string' && mongoose.isValidObjectId(v);
const isDay = (v) => {
  if (typeof v !== 'string' || !DAY.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.valueOf()) && d.toISOString().slice(0, 10) === v;
};

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const r = Router();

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
const { activity: activityId, day } = req.body ?? {};
const value = req.body?.value ?? 1;
  if (!isId(activityId)) return res.status(400).json({ error: 'Actividad no válida' });
  if (!isDay(day)) return res.status(400).json({ error: 'Fecha no válida' });
  if (typeof value !== 'number' || !(value > 0) || value > 1000) {
    return res.status(400).json({ error: 'El valor debe estar entre 0 y 1000' });
  }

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
