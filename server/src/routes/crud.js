import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';

// CRUD limitado a los documentos del usuario autenticado.
// onDelete(doc, userId) se ejecuta antes de borrar, para limpiar referencias.
export const crud = (Model, onDelete) => {
  const r = Router();
  r.use(requireAuth);

  r.get('/', async (req, res) =>
    res.json(await Model.find({ owner: req.userId }).sort({ createdAt: -1 })));

  r.post('/', async (req, res) =>
    res.status(201).json(await Model.create({ ...req.body, owner: req.userId })));

  r.put('/:id', async (req, res) => {
    const { owner, ...body } = req.body; // no se puede cambiar el dueño
    const doc = await Model.findOneAndUpdate(
      { _id: req.params.id, owner: req.userId },
      body,
      { new: true }
    );
    if (!doc) return res.status(404).json({ error: 'No encontrado' });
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
