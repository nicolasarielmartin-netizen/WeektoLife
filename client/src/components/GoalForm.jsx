import { useState } from 'react';
import { api } from '../api';
import { Field, FormActions, inputCls } from './formFields';

const KINDS = [
  ['numeric', 'Numérica'],
  ['monetary', 'Monetaria'],
  ['boolean', 'Verdadero / Falso'],
  ['status', 'Pendiente / En curso / Completado'],
];
const STATUSES = [
  ['pending', 'Pendiente'],
  ['in_progress', 'En curso'],
  ['completed', 'Completado'],
];
const CURRENCIES = ['USD', 'EUR', 'MXN', 'COP', 'ARS', 'PEN', 'CLP'];

export default function GoalForm({ initial, objectives, onSaved, onCancel }) {
  const [form, setForm] = useState({
    name: initial?.name ?? '',
    kind: initial?.kind ?? 'numeric',
    target: initial?.target ?? 100,
    unit: initial?.unit ?? '',
    currency: initial?.currency ?? 'USD',
    done: initial?.done ?? false,
    status: initial?.status ?? 'pending',
    objective: initial?.objective ?? '',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const quantitative = form.kind === 'numeric' || form.kind === 'monetary';

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setError('El nombre es obligatorio.');
    if (quantitative && !(Number(form.target) > 0)) {
      return setError('El valor objetivo debe ser mayor que 0.');
    }

    const body = {
      name: form.name.trim(),
      kind: form.kind,
      objective: form.objective || null,
      ...(quantitative && { target: Number(form.target) }),
      ...(form.kind === 'numeric' && { unit: form.unit.trim() || null }),
      ...(form.kind === 'monetary' && { currency: form.currency }),
      ...(form.kind === 'boolean' && { done: form.done }),
      ...(form.kind === 'status' && { status: form.status }),
    };
    setSaving(true);
    setError('');
    try {
      await (initial ? api.put(`/goals/${initial._id}`, body) : api.post('/goals', body));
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

      <Field label="Tipo de meta">
        <select className={inputCls} value={form.kind} onChange={set('kind')}>
          {KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </Field>

      {quantitative && (
        <Field label="Valor objetivo">
          <input
            type="number"
            min="0"
            step="any"
            className={inputCls}
            value={form.target}
            onChange={set('target')}
          />
        </Field>
      )}

      {form.kind === 'numeric' && (
        <Field label="Unidad (opcional, ej. km, libros)">
          <input className={inputCls} value={form.unit} onChange={set('unit')} maxLength={20} />
        </Field>
      )}

      {form.kind === 'monetary' && (
        <Field label="Moneda">
          <select className={inputCls} value={form.currency} onChange={set('currency')}>
            {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </Field>
      )}

      {form.kind === 'boolean' && (
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.done}
            onChange={(e) => setForm((f) => ({ ...f, done: e.target.checked }))}
          />
          Completada
        </label>
      )}

      {form.kind === 'status' && (
        <Field label="Estado">
          <select className={inputCls} value={form.status} onChange={set('status')}>
            {STATUSES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </Field>
      )}

      <Field label="Objetivo (opcional)">
        <select className={inputCls} value={form.objective} onChange={set('objective')}>
          <option value="">Sin objetivo</option>
          {objectives.map((o) => <option key={o._id} value={o._id}>{o.name}</option>)}
        </select>
      </Field>

      {error && <p className="text-sm text-brand">{error}</p>}
      <FormActions saving={saving} onCancel={onCancel} />
    </form>
  );
}
