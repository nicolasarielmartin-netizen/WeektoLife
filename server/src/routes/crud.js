import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';

// Campos que el cliente nunca escribe
const PROTECTED = ['_id', 'owner', 'createdAt', 'updatedAt'];

// Opciones:
// - readOnly: campos que calcula el servidor (p. ej. 'current')
// - validate(data, userId): devuelve un mensaje de error o null
// - onDelete(doc, userId): limpieza antes de borrar
// - onUpdate(doc, userId, prev): ajustes después de editar
export const crud = (Model, { readOnly = [], validate, onDelete, onUpdate } = {}) => {
  const r = Router();
  r.use(requireAuth);

  const clean = (body = {}) => {
    const data = { ...body };
    for (const field of [...PROTECTED, ...readOnly]) delete data[field];
    return data;
  };

  r.get('/', async (req, res) =>
    res.json(await Model.find({ owner: req.userId }).sort({ createdAt: -1 })));

  r.post('/', async (req, res) => {
    const data = clean(req.body);
    const error = validate && (await validate(data, req.userId));
    if (error) return res.status(400).json({ error });
    const doc = await Model.create({ ...data, owner: req.userId });
    res.status(201).json(doc);
  });

  r.put('/:id', async (req, res) => {
    const prev = await Model.findOne({ _id: req.params.id, owner: req.userId });
    if (!prev) return res.status(404).json({ error: 'No encontrado' });

    const data = clean(req.body);
    const error = validate && (await validate(data, req.userId));
    if (error) return res.status(400).json({ error });

    const doc = await Model.findByIdAndUpdate(prev._id, data, { new: true, runValidators: true });
    if (onUpdate) await onUpdate(doc, req.userId, prev);
    res.json(doc);
  });

  r.delete('/:id', async (req, res) => {
    const doc = await Model.findOne({ _id: req.params.id, owner: req.userId });
    if (!doc) return res.status(404).json({ error: 'No encontrado' });
    if (onDelete) await onDelete(doc, req.userId);
    await doc.deleteOne();
    res.status(204).end();
  });

  return r;
};
