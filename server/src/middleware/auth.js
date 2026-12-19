import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';


export const requireAuth = async (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return unauthorized(res);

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

  let user;
  try {
    user = await User.findById(payload.sub).select('tokenVersion').lean();
  } catch (e) {
    return next(e);
  }
  if (!user || (user.tokenVersion ?? 0) !== (payload.v ?? 0)) return unauthorized(res);

  req.userId = payload.sub; // usa el mismo nombre que ya asigna tu archivo
  next();
};

const unauthorized = (res) =>
  res.status(401).json({ error: 'Sesión no válida o vencida' });