import jwt from 'jsonwebtoken';

export const signToken = (user) =>
  jwt.sign({ v: user.tokenVersion }, process.env.JWT_SECRET, {
    subject: String(user._id),
    algorithm: 'HS256',
    expiresIn: '1d',
    issuer: 'weektolife',
    audience: 'weektolife-web',
  });