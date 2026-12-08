import { useState } from 'react';
import { api } from '../api';
import { Field, FormActions, inputCls } from './formFields';

export default function ObjectiveForm({ initial, onSaved, onCancel }) {
  const [form, setForm] = useState({
    name: initial?.name ?? '',
    description: initial?.description ?? '',
    deadline: initial?.deadline?.slice(0, 10) ?? '',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setError('El nombre es obligatorio.');

    const body = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      deadline: form.deadline || null,
    };
    setSaving(true);
    setError('');
    try {
      await (initial ? api.put(`/objectives/${initial._id}`, body) : api.post('/objectives', body));
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Nombre *">
        <input className={inputCls} value={form.name} onChange={set('name')} maxLength={80} />
      </Field>
      <Field label="Descripción">
        <textarea className={inputCls} rows={3} value={form.description} onChange={set('description')} />
      </Field>
      <Field label="Fecha límite">
        <input type="date" className={inputCls} value={form.deadline} onChange={set('deadline')} />
      </Field>
      {error && <p className="text-sm text-brand">{error}</p>}
      <FormActions saving={saving} onCancel={onCancel} />
    </form>
  );
}
