import { useState } from 'react';
import { api } from '../api';

const inputCls = 'w-full rounded border border-slate-300 bg-white px-2 py-1 text-sm';
const EMPTY = { name: '', kind: 'cita', date: '', startTime: '', durationMin: 30, notes: '' };

export default function EventForm({ initial, defaultDate, onSaved, onCancel }) {
  const [form, setForm] = useState(() =>
    initial
      ? {
          name: initial.name,
          kind: initial.kind,
          date: initial.date,
          startTime: initial.startTime ?? '',
          durationMin: initial.durationMin ?? 30,
          notes: initial.notes ?? '',
        }
      : { ...EMPTY, date: defaultDate }
  );
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setError('Escribe un nombre.');
    if (!form.date) return setError('Elige una fecha.');

    const hasTime = Boolean(form.startTime);
    if (hasTime && (!Number.isInteger(Number(form.durationMin)) || Number(form.durationMin) < 5)) {
      return setError('La duración debe ser un entero de al menos 5 minutos.');
    }

    const body = {
      name: form.name.trim(),
      kind: form.kind,
      date: form.date,
      startTime: hasTime ? form.startTime : null,
      durationMin: hasTime ? Number(form.durationMin) : null,
      notes: form.notes.trim(),
    };

    setSaving(true);
    setError(null);
    try {
      if (initial) await api.put(`/events/${initial._id}`, body);
      else await api.post('/events', body);
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3 rounded-lg border border-slate-200 p-4">
      <label className="block text-sm">
        Nombre
        <input className={inputCls} value={form.name} onChange={set('name')} />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block text-sm">
          Tipo
          <select className={inputCls} value={form.kind} onChange={set('kind')}>
            <option value="cita">Cita</option>
            <option value="pago">Pago</option>
            <option value="otro">Otro</option>
          </select>
        </label>
        <label className="block text-sm">
          Fecha
          <input type="date" className={inputCls} value={form.date} onChange={set('date')} />
        </label>
        <label className="block text-sm">
          Hora (opcional)
          <input type="time" className={inputCls} value={form.startTime} onChange={set('startTime')} />
        </label>
        <label className="block text-sm">
          Duración (minutos)
          <input type="number" min="5" max="1440" step="5" className={inputCls}
            value={form.durationMin} onChange={set('durationMin')} disabled={!form.startTime} />
        </label>
      </div>
      <label className="block text-sm">
        Notas
        <textarea rows={2} className={inputCls} value={form.notes} onChange={set('notes')} />
      </label>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={saving}
          className="rounded-full bg-brand px-4 py-1.5 text-sm font-medium text-night disabled:opacity-50">
          {initial ? 'Guardar' : 'Crear evento'}
        </button>
        <button type="button" onClick={onCancel} className="rounded-full border px-4 py-1.5 text-sm">
          Cancelar
        </button>
      </div>
    </form>
  );
}
