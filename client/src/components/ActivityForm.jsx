import { useState } from 'react';
import { api } from '../api';
import { Field, FormActions, inputCls } from './formFields';

const PERIODS = [
  ['daily', 'Diaria'],
  ['weekly', 'Semanal'],
  ['monthly', 'Mensual'],
];

export default function ActivityForm({ initial, objectives, goals, onSaved, onCancel }) {
  const [form, setForm] = useState({
    name: initial?.name ?? '',
    periodicity: initial?.periodicity ?? 'daily',
    quantity: initial?.quantity ?? 1,
    goal: initial?.goal ?? '',
    objective: initial?.objective ?? '',
    startTime: initial?.startTime ?? '',
    durationMin: initial?.durationMin ?? 30,

  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  // Al elegir una meta, hereda su objetivo si la actividad aún no tiene uno
  const pickGoal = (e) => {
    const id = e.target.value;
    const goal = goals.find((g) => g._id === id);
    setForm((f) => ({ ...f, goal: id, objective: f.objective || goal?.objective || '' }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const quantity = Number(form.quantity);
    if (form.periodicity === 'daily' && form.startTime &&
    (!Number.isInteger(Number(form.durationMin)) || Number(form.durationMin) < 5)) {
  return setError('La duración debe ser un entero de al menos 5 minutos.');
}
    if (!form.name.trim()) return setError('El nombre es obligatorio.');
    if (!Number.isInteger(quantity) || quantity < 1) {
      return setError('La cantidad debe ser un número entero de 1 o más.');
    }

    const body = {
      name: form.name.trim(),
      periodicity: form.periodicity,
      quantity,
            goal: form.goal || null,
      objective: form.objective || null,
      startTime: form.periodicity === 'daily' && form.startTime ? form.startTime : null,
durationMin: form.periodicity === 'daily' && form.startTime ? Number(form.durationMin) : null,

    };
    setSaving(true);
    setError('');
    try {
      await (initial ? api.put(`/activities/${initial._id}`, body) : api.post('/activities', body));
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

      <Field label="Periodicidad">
        <select className={inputCls} value={form.periodicity} onChange={set('periodicity')}>
          {PERIODS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </Field>

      <Field label="Cantidad (veces por periodo)">
        <input
          type="number"
          min="1"
          step="1"
          className={inputCls}
          value={form.quantity}
          onChange={set('quantity')}
        />
        <span className="text-xs text-slate-500">
          Ej.: 3 en una semanal significa «3 veces por semana».
        </span>
      </Field>
{form.periodicity === 'daily' && (
        <>
          <Field label="Hora de inicio (opcional)">
            <input type="time" className={inputCls} value={form.startTime} onChange={set('startTime')} />
          </Field>
          <Field label="Duración (minutos)">
            <input type="number" min="5" max="1440" step="5" className={inputCls}
              value={form.durationMin} onChange={set('durationMin')} />
          </Field>
        </>
      )}

      <Field label="Meta / categoría (opcional)">
        <select className={inputCls} value={form.goal} onChange={pickGoal}>
          <option value="">Sin meta</option>
          {goals.map((g) => <option key={g._id} value={g._id}>{g.name}</option>)}
        </select>
      </Field>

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
