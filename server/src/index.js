import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { Activity, Goal, Objective } from './models/index.js';
import { crud } from './routes/crud.js';
import auth from './routes/auth.js';
import activities from './routes/activities.js';
import completions from './routes/completions.js';
import reports from './routes/reports.js';

if (!process.env.JWT_SECRET) throw new Error('Falta JWT_SECRET en server/.env');

// Al borrar un objetivo, sus metas y actividades quedan sin objetivo (no se borran)
const unlinkObjective = (objective, userId) =>
  Promise.all([
    Goal.updateMany({ objective: objective._id, owner: userId }, { $set: { objective: null } }),
    Activity.updateMany({ objective: objective._id, owner: userId }, { $set: { objective: null } }),
  ]);

// Al borrar una meta, sus actividades quedan sin meta (no se borran)
const unlinkGoal = (goal, userId) =>
  Activity.updateMany({ goal: goal._id, owner: userId }, { $set: { goal: null } });

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/auth', auth);
app.use('/api/objectives', crud(Objective, unlinkObjective));
app.use('/api/goals', crud(Goal, unlinkGoal));
app.use('/api/activities', activities);
app.use('/api/completions', completions);
app.use('/api/reports', reports);

await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/weektolife');
app.listen(process.env.PORT || 4000, () => console.log('API lista en :4000'));
