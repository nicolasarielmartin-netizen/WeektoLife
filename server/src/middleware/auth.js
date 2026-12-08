import jwt from 'jsonwebtoken';

export function requireAuth(req, res, next) {
  const header = req.headers.authorization ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Inicia sesión para continuar' });

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ['HS256'],
      issuer: 'weektolife',
      audience: 'weektolife-web',
    });
    req.userId = payload.sub;
    next();
  } catch {
    res.status(401).json({ error: 'Sesión no válida o vencida' });
  }
}
