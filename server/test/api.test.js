import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { app } from '../src/app.js';
import { User } from '../src/models/index.js';

const EMAIL = 'prueba@example.com';
const PASSWORD = 'contraseña-segura-123';

let mongod;

before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
}, { timeout: 180000 });

after(async () => {
  await mongoose.disconnect();
  await mongod?.stop();
});

const register = (email) =>
  request(app).post('/api/auth/register').send({ name: 'Prueba', email, password: PASSWORD });

const loginToken = async (email) => {
  const res = await request(app).post('/api/auth/login').send({ email, password: PASSWORD });
  assert.equal(res.status, 200);
  return res.body.token;
};

// Pruebas sin base de datos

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

// Pruebas con MongoDB en memoria (el orden importa: el usuario se crea primero)

test('registro crea el usuario y devuelve token', async () => {
  const res = await register(EMAIL);
  assert.equal(res.status, 201);
  assert.ok(res.body.token);
  assert.equal(res.body.user.email, EMAIL);
});

test('registro con correo repetido responde 409', async () => {
  const res = await register(EMAIL);
  assert.equal(res.status, 409);
});

test('login correcto da un token que abre rutas protegidas', async () => {
  const token = await loginToken(EMAIL);
  const res = await request(app).get('/api/goals').set('Authorization', `Bearer ${token}`);
  assert.equal(res.status, 200);
  assert.ok(Array.isArray(res.body));
});

test('contraseña incorrecta responde 401', async () => {
  const res = await request(app).post('/api/auth/login').send({ email: EMAIL, password: 'incorrecta-123' });
  assert.equal(res.status, 401);
});

test('subir tokenVersion invalida el token anterior', async () => {
  const token = await loginToken(EMAIL);
  await User.updateOne({ email: EMAIL }, { $inc: { tokenVersion: 1 } });
  const res = await request(app).get('/api/goals').set('Authorization', `Bearer ${token}`);
  assert.equal(res.status, 401);
});

test('cada usuario solo ve sus propias metas', async () => {
  await register('otro@example.com');
  const tokenA = await loginToken(EMAIL);
  const tokenB = await loginToken('otro@example.com');

  const userA = await User.findOne({ email: EMAIL }).lean();
  await mongoose.connection.collection('goals').insertOne({
    name: 'Meta de A',
    owner: userA._id,
    createdAt: new Date(),
  });

  const resA = await request(app).get('/api/goals').set('Authorization', `Bearer ${tokenA}`);
  const resB = await request(app).get('/api/goals').set('Authorization', `Bearer ${tokenB}`);
  assert.equal(resA.body.length, 1);
  assert.equal(resB.body.length, 0);
});
