import { Router } from 'express';
import mongoose from 'mongoose';
import { requireAuth } from '../middleware/auth.js';

// Envuelve handlers async para que los errores lleguen al manejador central
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export const crud = (Model, { fields, readOnly = [], validate, onDelete, onUpdate } = {}) => {
  if (!Array.isArray(fields) || fields.length === 0) {
    throw new Error('crud: debes declarar "fields" (lista blanca de campos escribibles)');
  }

  const r = Router();
  r.use(requireAuth);

  // Solo copia campos declarados; nunca operadores ni owner/_id/timestamps
  const pick = (body = {}) => {
    const data = {};
    for (const f of fields) {
      if (!readOnly.includes(f) && body[f] !== undefined) data[f] = body[f];
    }
    return data;
  };

  const checkId = (req, res, next) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Identificador no válido' });
    }
    next();
  };

  r.get('/', wrap(async (req, res) =>
    res.json(await Model.find({ owner: req.userId }).sort({ createdAt: -1 }).limit(500))));

  r.post('/', wrap(async (req, res) => {
    const data = pick(req.body);
    const error = validate && (await validate(data, req.userId));
    if (error) return res.status(400).json({ error });
    const doc = await Model.create({ ...data, owner: req.userId });
    res.status(201).json(doc);
  }));

  r.put('/:id', checkId, wrap(async (req, res) => {
    const prev = await Model.findOne({ _id: req.params.id, owner: req.userId });
    if (!prev) return res.status(404).json({ error: 'No encontrado' });

    const data = pick(req.body);
    const error = validate && (await validate(data, req.userId));
    if (error) return res.status(400).json({ error });

    const doc = await Model.findOneAndUpdate(
      { _id: prev._id, owner: req.userId },
      { $set: data },
      { new: true, runValidators: true }
    );
    if (!doc) return res.status(404).json({ error: 'No encontrado' });
    if (onUpdate) await onUpdate(doc, req.userId, prev);
    res.json(doc);
  }));

  r.delete('/:id', checkId, wrap(async (req, res) => {
    const doc = await Model.findOne({ _id: req.params.id, owner: req.userId });
    if (!doc) return res.status(404).json({ error: 'No encontrado' });
    if (onDelete) await onDelete(doc, req.userId);
    await doc.deleteOne();
    res.status(204).end();
  }));

  return r;
};
