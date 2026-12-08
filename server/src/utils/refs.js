import mongoose from 'mongoose';

// Comprueba que un campo que apunta a otro documento sea del mismo usuario.
// Si viene vacío, lo guarda como null.
export const ownedRef = (Model, field, label) => async (data, userId) => {
  if (!(field in data)) return null;
  const id = data[field];
  if (id === null || id === '') {
    data[field] = null;
    return null;
  }
  if (!mongoose.isValidObjectId(id)) return `${label} no válido`;
  const found = await Model.exists({ _id: id, owner: userId });
  return found ? null : `${label} no encontrado`;
};

// Ejecuta varias validaciones y devuelve el primer error
export const checkRefs = (...checks) => async (data, userId) => {
  for (const check of checks) {
    const error = await check(data, userId);
    if (error) return error;
  }
  return null;
};
