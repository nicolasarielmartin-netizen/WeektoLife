import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { app } from '../src/app.js';

test('sin token responde 401', async () => {
  const res = await request(app).get('/api/goals');
  assert.equal(res.status, 401);
});

test('token sin issuer responde 401', async () => {
  const token = jwt.sign(
    { sub: '64b000000000000000000001', v: 0 },
    process.env.JWT_SECRET,
    { algorithm: 'HS256', audience: 'weektolife-web', expiresIn: '1h' },
  );
  const res = await request(app).get('/api/goals').set('Authorization', `Bearer ${token}`);
  assert.equal(res.status, 401);
});

test('origen no permitido no recibe permiso CORS', async () => {
  const res = await request(app).get('/api/goals').set('Origin', 'http://evil.example');
  assert.notEqual(res.headers['access-control-allow-origin'], 'http://evil.example');
});
test('origen permitido recibe su cabecera CORS', async () => {
  const res = await request(app).get('/api/goals').set('Origin', 'http://localhost:5173');
  assert.equal(res.headers['access-control-allow-origin'], 'http://localhost:5173');
});