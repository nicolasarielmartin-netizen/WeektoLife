import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';

const unauthorized = (res) =>
  res.status(401).json({ error: 'Sesión no válida o vencida' });

export async function requireAuth(req, res, next) {
  const header = req.headers.authorization ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Inicia sesión para continuar' });

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ['HS256'],
      issuer: 'weektolife',
      audience: 'weektolife-web',
    });
  } catch {
    return unauthorized(res);
  }

  const user = await User.findById(payload.sub).select('tokenVersion').lean();
  if (!user || user.tokenVersion !== payload.v) return unauthorized(res);

  req.userId = payload.sub;
  next();
}

let user;
try {
  user = await User.findById(payload.sub).select('tokenVersion').lean();
} catch (e) {
  return next(e); // llega al manejador de errores de index.js (500)
}
if (!user || user.tokenVersion !== payload.v) return unauthorized(res);