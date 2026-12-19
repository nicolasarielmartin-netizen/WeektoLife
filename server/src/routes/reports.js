import { Router } from 'express';
import { weeklyReport } from '../services/reportService.js';
import { requireAuth } from '../middleware/auth.js';
import { isDay } from '../utils/dates.js';

const r = Router();
r.use(requireAuth);

const today = () => new Date().toISOString().slice(0, 10);

// GET /api/reports/weekly?date=2026-12-08
r.get('/weekly', async (req, res) => {
  const date = req.query.date ?? today();
  if (!isDay(date)) return res.status(400).json({ error: 'Fecha no válida' });
  res.json(await weeklyReport(date, req.userId));
});

export default r;
