import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { Activity, Goal, Objective } from './models/index.js';
import { crud } from './crud.js';
import auth from './routes/auth.js';
import activities from './routes/activities.js';
import completions from './routes/completions.js';
import reports from './routes/reports.js';
import { checkRefs, ownedRef } from './utils/refs.js';
import { rateLimit } from 'express-rate-limit';
import events from './routes/events.js';

const origin = process.env.CLIENT_ORIGIN;
if (!origin) throw new Error('Falta CLIENT_ORIGIN en server/.env');
if (!process.env.JWT_SECRET) throw new Error('Falta JWT_SECRET en server/.env');

export const app = express();
app.set('trust proxy', 1);
app.use(cors({ origin }));
app.use(express.json());
app.use('/api/events', events);

// Al borrar un objetivo, sus metas y actividades quedan sin objetivo (no se borran)
const unlinkObjective = (objective, userId) =>
  Promise.all([
    Goal.updateMany({ objective: objective._id, owner: userId }, { $set: { objective: null } }),
    Activity.updateMany({ objective: objective._id, owner: userId }, { $set: { objective: null } }),
  ]);

// Al borrar una meta, sus actividades quedan sin meta (no se borran)
const unlinkGoal = (goal, userId) =>
  Activity.updateMany({ goal: goal._id, owner: userId }, { $set: { goal: null } });

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: { error: 'Demasiados intentos. Espera 15 minutos.' },
});
app.use('/api/auth/login', loginLimiter);

app.use('/api/auth', auth);
app.use('/api/objectives', crud(Objective, {
  fields: ['name', 'description', 'deadline'],
  onDelete: unlinkObjective,
}));
app.use('/api/goals', crud(Goal, {
  fields: ['name', 'kind', 'target', 'current', 'currency', 'unit', 'done', 'status', 'objective'],
  readOnly: ['current'], // lo calcula el servidor a partir de los registros
  onDelete: unlinkGoal,
  validate: checkRefs(ownedRef(Objective, 'objective', 'Objetivo')),
}));
app.use('/api/activities', activities);
app.use('/api/completions', completions);
app.use('/api/reports', reports);

// Errores en JSON, con mensajes claros en lugar de HTML
app.use((err, _req, res, _next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'JSON no válido' });
  if (err.name === 'CastError') return res.status(400).json({ error: 'ID no válido' });
  if (err.name === 'ValidationError') {
    return res.status(400).json({ error: 'Datos no válidos. Revisa los campos obligatorios.' });
  }
  console.error(err);
  res.status(500).json({ error: 'Error interno del servidor' });
});
