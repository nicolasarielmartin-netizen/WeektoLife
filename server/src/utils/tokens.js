import jwt from 'jsonwebtoken';
export const signToken = (user) =>
  jwt.sign(
    { sub: user._id.toString(), v: user.tokenVersion ?? 0 },
    process.env.JWT_SECRET,
    {
      expiresIn: '7d',
      algorithm: 'HS256',
      issuer: 'weektolife',
      audience: 'weektolife-web',
    },
  );
