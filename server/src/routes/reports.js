import { Router } from 'express';
import { weeklyReport } from '../services/reportService.js';
import { requireAuth } from '../middleware/auth.js';

const r = Router();
r.use(requireAuth);

const today = () => new Date().toISOString().slice(0, 10);

// GET /api/reports/weekly?date=2026-12-08
r.get('/weekly', async (req, res) =>
  res.json(await weeklyReport(req.query.date ?? today(), req.userId)));

export default r;
