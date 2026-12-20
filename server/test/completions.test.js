import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { app } from '../src/app.js';

const PASSWORD = 'contraseña-segura-123';
const DAY = '2026-12-10';
const FAKE_ID = '64b000000000000000000001';

let mongod;
let tokenA;
let tokenB;
let activityA;
let activityB;

const register = (email) =>
  request(app).post('/api/auth/register').send({ name: 'Prueba', email, password: PASSWORD });

const loginToken = async (email) => {
  const res = await request(app).post('/api/auth/login').send({ email, password: PASSWORD });
  assert.equal(res.status, 200);
  return res.body.token;
};

const insertActivity = async (email, name) => {
  const user = await mongoose.connection.collection('users').findOne({ email });
  const { insertedId } = await mongoose.connection.collection('activities').insertOne({
    name, owner: user._id, goal: null, createdAt: new Date(),
  });
  return insertedId.toString();
};

before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  await register('a@example.com');
  await register('b@example.com');
  tokenA = await loginToken('a@example.com');
  tokenB = await loginToken('b@example.com');
  activityA = await insertActivity('a@example.com', 'Leer');
  activityB = await insertActivity('b@example.com', 'Correr');
}, { timeout: 180000 });

after(async () => {
  await mongoose.disconnect();
  await mongod?.stop();
});

// Autenticación

test('completions sin token responde 401', async () => {
  const res = await request(app)
    .post('/api/completions')
    .send({ activity: activityA, day: DAY });
  assert.equal(res.status, 401);
});

// Creación

test('registra un cumplimiento propio y responde 201', async () => {
  const res = await request(app)
    .post('/api/completions')
    .set('Authorization', `Bearer ${tokenA}`)
    .send({ activity: activityA, day: DAY, value: 2 });
  assert.equal(res.status, 201);
  assert.equal(res.body.value, 2);
  assert.equal(res.body.day, DAY);
});

test('sin value usa 1 por defecto', async () => {
  const res = await request(app)
    .post('/api/completions')
    .set('Authorization', `Bearer ${tokenA}`)
    .send({ activity: activityA, day: '2026-12-11' });
  assert.equal(res.status, 201);
  assert.equal(res.body.value, 1);
});

test('no permite registrar sobre una actividad de otro usuario', async () => {
  const res = await request(app)
    .post('/api/completions')
    .set('Authorization', `Bearer ${tokenA}`)
    .send({ activity: activityB, day: DAY });
  assert.equal(res.status, 404);
});

test('rechaza un id de actividad no válido', async () => {
  const res = await request(app)
    .post('/api/completions')
    .set('Authorization', `Bearer ${tokenA}`)
    .send({ activity: 'no-es-id', day: DAY });
  assert.equal(res.status, 400);
});

test('rechaza valores fuera de rango', async () => {
  for (const value of [0, 1001, 'mucho']) {
    const res = await request(app)
      .post('/api/completions')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ activity: activityA, day: DAY, value });
    assert.equal(res.status, 400, `value=${value}`);
  }
});

test('rechaza una fecha imposible', async () => {
  const res = await request(app)
    .post('/api/completions')
    .set('Authorization', `Bearer ${tokenA}`)
    .send({ activity: activityA, day: '2026-02-30' });
  assert.equal(res.status, 400);
});

// Consulta

test('GET exige un rango de fechas válido', async () => {
  const res = await request(app)
    .get('/api/completions?from=2026-12-01')
    .set('Authorization', `Bearer ${tokenA}`);
  assert.equal(res.status, 400);
});

test('GET devuelve solo los cumplimientos del usuario', async () => {
  const resA = await request(app)
    .get(`/api/completions?from=${DAY}&to=${DAY}`)
    .set('Authorization', `Bearer ${tokenA}`);
  assert.equal(resA.status, 200);
  assert.equal(resA.body.length, 1);
  assert.equal(resA.body[0].activity, activityA);

  const resB = await request(app)
    .get(`/api/completions?from=${DAY}&to=${DAY}`)
    .set('Authorization', `Bearer ${tokenB}`);
  assert.equal(resB.body.length, 0);
});

test('actividad única: segundo registro el mismo día responde 409', async () => {
  await mongoose.connection.collection('completions').createIndex(
    { activity: 1, day: 1, owner: 1 },
    { unique: true, partialFilterExpression: { single: true } },
  );
  const res = await request(app)
    .post('/api/completions')
    .set('Authorization', `Bearer ${tokenA}`)
    .send({ activity: activityA, day: '2026-12-20' });
  assert.equal(res.status, 201);
  const dup = await request(app)
    .post('/api/completions')
    .set('Authorization', `Bearer ${tokenA}`)
    .send({ activity: activityA, day: '2026-12-20' });
  assert.equal(dup.status, 409);
});

test('actividad repetible: varios registros el mismo día', async () => {
  const user = await mongoose.connection.collection('users').findOne({ email: 'a@example.com' });
  const { insertedId } = await mongoose.connection.collection('activities').insertOne({
    name: 'Series', owner: user._id, goal: null, repeatable: true, createdAt: new Date(),
  });
  for (let i = 0; i < 2; i++) {
    const res = await request(app)
      .post('/api/completions')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ activity: insertedId.toString(), day: '2026-12-21', value: 5 });
    assert.equal(res.status, 201);
  }
});

test('crear actividad repetible por la API conserva repeatable', async () => {
  const res = await request(app)
    .post('/api/activities')
    .set('Authorization', `Bearer ${tokenA}`)
    .send({ name: 'Series API', periodicity: 'daily', repeatable: true });
  assert.equal(res.status, 201);
  assert.equal(res.body.repeatable, true);
});

test('dos registros simultáneos de actividad única: uno 201 y otro 409', async () => {
  const user = await mongoose.connection.collection('users').findOne({ email: 'a@example.com' });
  const { insertedId } = await mongoose.connection.collection('activities').insertOne({
    name: 'Concurrente', owner: user._id, goal: null, repeatable: false, createdAt: new Date(),
  });
  const send = () => request(app)
    .post('/api/completions')
    .set('Authorization', `Bearer ${tokenA}`)
    .send({ activity: insertedId.toString(), day: '2026-12-25' });

  const [r1, r2] = await Promise.all([send(), send()]);
  assert.deepEqual([r1.status, r2.status].sort(), [201, 409]);

  const count = await mongoose.connection.collection('completions')
    .countDocuments({ activity: insertedId, day: '2026-12-25' });
  assert.equal(count, 1);
});

// Borrado

test('borra un cumplimiento propio y no uno ajeno', async () => {
  const created = await request(app)
    .post('/api/completions')
    .set('Authorization', `Bearer ${tokenA}`)
    .send({ activity: activityA, day: '2026-12-12' });
  assert.equal(created.status, 201);
  const url = `/api/completions/${created.body._id}`;

  const ajeno = await request(app).delete(url).set('Authorization', `Bearer ${tokenB}`);
  assert.equal(ajeno.status, 404);

  const propio = await request(app).delete(url).set('Authorization', `Bearer ${tokenA}`);
  assert.equal(propio.status, 204);
});

test('DELETE con id no válido responde 400', { timeout: 10000 }, async () => {
  const res = await request(app)
    .delete('/api/completions/no-es-id')
    .set('Authorization', `Bearer ${tokenA}`);
  assert.equal(res.status, 400);
});

// Reportes

test('reports sin token responde 401', async () => {
  const res = await request(app).get(`/api/reports/weekly?date=${DAY}`);
  assert.equal(res.status, 401);
});

test('reports con fecha no válida responde 400', async () => {
  const res = await request(app)
    .get('/api/reports/weekly?date=abc')
    .set('Authorization', `Bearer ${tokenA}`);
  assert.equal(res.status, 400);
});

test('reports con token y fecha válida responde 200', async () => {
  const res = await request(app)
    .get(`/api/reports/weekly?date=${DAY}`)
    .set('Authorization', `Bearer ${tokenA}`);
  assert.equal(res.status, 200);
});
