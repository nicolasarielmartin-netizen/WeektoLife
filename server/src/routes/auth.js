import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';
import { requireAuth } from '../middleware/auth.js';

const r = Router();

const sign = (user) =>
  jwt.sign(
    { sub: user._id.toString(), v: user.tokenVersion },
    process.env.JWT_SECRET,
    {
      expiresIn: '7d',
      algorithm: 'HS256',
      issuer: 'weektolife',
      audience: 'weektolife-web',
    },
  );

const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email });

// POST /api/auth/register  { name?, email, password }
r.post('/register', async (req, res) => {
  const name = String(req.body.name ?? '').trim();
  const email = String(req.body.email ?? '').trim().toLowerCase();
  const password = String(req.body.password ?? '');

  if (!email.includes('@')) return res.status(400).json({ error: 'Correo no válido' });
  if (password.length < 8) {
    return res.status(400).json({ error: 'La contraseña debe tener al menos 8 caracteres' });
  }
  if (await User.exists({ email })) {
    return res.status(409).json({ error: 'Ese correo ya está registrado' });
  }

  const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 10) });
  res.status(201).json({ token: sign(user), user: publicUser(user) });
});

// POST /api/auth/login  { email, password }
r.post('/login', async (req, res) => {
  const email = String(req.body.email ?? '').trim().toLowerCase();
  const password = String(req.body.password ?? '');

  const user = await User.findOne({ email }).select('+passwordHash');
  const ok = user && (await bcrypt.compare(password, user.passwordHash));
  if (!ok) return res.status(401).json({ error: 'Correo o contraseña incorrectos' });

  res.json({ token: sign(user), user: publicUser(user) });
});

// GET /api/auth/me  (para recuperar la sesión al abrir la app)
r.get('/me', requireAuth, async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) return res.status(401).json({ error: 'Usuario no encontrado' });
  res.json(publicUser(user));
});

export default r;
