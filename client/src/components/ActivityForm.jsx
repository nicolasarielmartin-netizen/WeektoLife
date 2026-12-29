import { useState } from 'react';
import { format } from 'date-fns';
import { api } from '../api';
import { Field, FormActions, inputCls } from './formFields';

const WEEKDAYS = [[1, 'L'], [2, 'M'], [3, 'X'], [4, 'J'], [5, 'V'], [6, 'S'], [7, 'D']];

const PERIODS = [
  ['daily', 'Diaria'],
  ['weekly', 'Semanal'],
  ['monthly', 'Mensual'],
];

export default function ActivityForm({ initial, objectives = [], goals = [], onSaved, onCancel }) {
  const [form, setForm] = useState({
    name: initial?.name ?? '',
    periodicity: initial?.periodicity ?? 'daily',
    quantity: initial?.quantity ?? 1,
    goal: initial?.goal ?? '',
    objective: initial?.objective ?? '',
    startTime: initial?.startTime ?? '',
    durationMin: initial?.durationMin ?? 30,
    recurrence: initial?.weekdays?.length ? 'weekdays' : initial?.everyNDays ? 'every' : 'all',
    weekdays: initial?.weekdays ?? [],
    everyNDays: initial?.everyNDays ?? 2,
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [showMore, setShowMore] = useState(() =>
    Boolean(
      initial?.goal ||
      initial?.objective ||
      initial?.startTime ||
      initial?.weekdays?.length ||
      initial?.everyNDays
    )
  );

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

    if (form.periodicity === 'daily' && form.recurrence === 'weekdays' && form.weekdays.length === 0) {
      return setError('Elige al menos un día de la semana.');
    }
    if (
      form.periodicity === 'daily' &&
      form.recurrence === 'every' &&
      (!Number.isInteger(Number(form.everyNDays)) || Number(form.everyNDays) < 2 || Number(form.everyNDays) > 365)
    ) {
      return setError('"Cada cuántos días" debe ser un entero entre 2 y 365.');
    }
    if (
      form.periodicity === 'daily' &&
      form.startTime &&
      (!Number.isInteger(Number(form.durationMin)) || Number(form.durationMin) < 5)
    ) {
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
      weekdays: form.periodicity === 'daily' && form.recurrence === 'weekdays' ? form.weekdays : [],
      everyNDays: form.periodicity === 'daily' && form.recurrence === 'every' ? Number(form.everyNDays) : null,
      startDay:
        form.periodicity === 'daily' && form.recurrence === 'every'
          ? (initial?.startDay ?? format(new Date(), 'yyyy-MM-dd'))
          : null,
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

      <button
        type="button"
        onClick={() => setShowMore((s) => !s)}
        className="text-sm text-slate-600 underline"
      >
        {showMore ? 'Ocultar opciones' : 'Más opciones'}
      </button>

      {showMore && (
        <>
          {form.periodicity === 'daily' && (
            <>
              <Field label="Frecuencia">
                <select className={inputCls} value={form.recurrence} onChange={set('recurrence')}>
                  <option value="all">Todos los días</option>
                  <option value="weekdays">Días de la semana concretos</option>
                  <option value="every">Cada N días</option>
                </select>
              </Field>

              {form.recurrence === 'weekdays' && (
                <Field label="Días">
                  <div className="flex flex-wrap gap-1">
                    {WEEKDAYS.map(([n, label]) => {
                      const on = form.weekdays.includes(n);
                      return (
                        <button
                          key={n}
                          type="button"
                          onClick={() =>
                            setForm((f) => ({
                              ...f,
                              weekdays: on
                                ? f.weekdays.filter((x) => x !== n)
                                : [...f.weekdays, n].sort(),
                            }))
                          }
                          className={`rounded-full border px-3 py-1 text-xs ${on ? 'bg-brand text-night' : ''}`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </Field>
              )}

              {form.recurrence === 'every' && (
                <Field label="Cada cuántos días">
                  <input
                    type="number"
                    min="2"
                    max="365"
                    className={inputCls}
                    value={form.everyNDays}
                    onChange={set('everyNDays')}
                  />
                </Field>
              )}

              <Field label="Hora de inicio (opcional)">
                <input type="time" className={inputCls} value={form.startTime} onChange={set('startTime')} />
              </Field>

              <Field label="Duración (minutos)">
                <input
                  type="number"
                  min="5"
                  max="1440"
                  step="5"
                  className={inputCls}
                  value={form.durationMin}
                  onChange={set('durationMin')}
                />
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
        </>
      )}

      {error && <p className="text-sm text-brand">{error}</p>}
      <FormActions saving={saving} onCancel={onCancel} />
    </form>
  );
}
