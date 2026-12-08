import { Router } from 'express';
import { Activity, Goal, Completion } from '../models/index.js';
import { requireAuth } from '../middleware/auth.js';

const r = Router();
r.use(requireAuth);

// GET /api/completions?from=2026-12-07&to=2026-12-13
r.get('/', async (req, res) => {
  const { from, to } = req.query;
  res.json(await Completion.find({ owner: req.userId, day: { $gte: from, $lte: to } }));
});

// POST /api/completions  { activity, day, value? }
r.post('/', async (req, res) => {
  const { activity: activityId, day, value = 1 } = req.body;
  const activity = await Activity.findOne({ _id: activityId, owner: req.userId });
  if (!activity) return res.status(404).json({ error: 'Actividad no encontrada' });

  const created = await Completion.create({
    activity: activity._id, day, value, owner: req.userId,
  });
  if (activity.goal) {
    await Goal.updateOne({ _id: activity.goal, owner: req.userId }, { $inc: { current: value } });
  }
  res.status(201).json(created);
});

// DELETE /api/completions/:id  (deshacer)
r.delete('/:id', async (req, res) => {
  const c = await Completion.findOneAndDelete({ _id: req.params.id, owner: req.userId });
  if (c) {
    const act = await Activity.findById(c.activity);
    if (act?.goal) {
      await Goal.updateOne({ _id: act.goal, owner: req.userId }, { $inc: { current: -c.value } });
    }
  }
  res.status(204).end();
});

export default r;
