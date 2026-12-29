import { useEffect, useState } from 'react';
import { addDays, format } from 'date-fns';
import { es } from 'date-fns/locale';
import { api } from '../api';
import EventForm from './EventForm';

const KIND_LABEL = { cita: 'Cita', pago: 'Pago', otro: 'Otro' };
const keyOf = (d) => format(d, 'yyyy-MM-dd');

export default function UpcomingEvents() {
  const [events, setEvents] = useState([]);
  const [editing, setEditing] = useState(null); // null = cerrado, 'new' = nuevo, objeto = editar
  const [error, setError] = useState(null);

  // Hoy y los 6 días siguientes. Se usan fechas locales, no UTC.
  const days = Array.from({ length: 7 }, (_, i) => addDays(new Date(), i));

  const load = () => api.get('/events').then(setEvents).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const toggle = (ev) =>
    api.put(`/events/${ev._id}`, { done: !ev.done }).then(load).catch((e) => setError(e.message));

  const remove = (ev) => {
    if (!window.confirm(`¿Borrar "${ev.name}"?`)) return;
    api.del(`/events/${ev._id}`).then(load).catch((e) => setError(e.message));
  };

  const byDay = days.map((d) => ({
    d,
    key: keyOf(d),
    items: events
      .filter((ev) => ev.date === keyOf(d))
      .sort((a, b) => (a.startTime ?? '').localeCompare(b.startTime ?? '')),
  }));

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Próximos 7 días</h2>
        <button onClick={() => setEditing('new')}
          className="rounded-full bg-brand px-4 py-1.5 text-sm font-medium text-night">
          Nuevo evento
        </button>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {editing && (
        <EventForm
          initial={editing === 'new' ? null : editing}
          defaultDate={keyOf(days[0])}
          onSaved={() => { setEditing(null); load(); }}
          onCancel={() => setEditing(null)}
        />
      )}

      {byDay.map(({ d, key, items }) => (
        <div key={key} className="rounded-lg border border-slate-200 p-3">
          <h3 className="mb-2 text-sm font-semibold capitalize text-slate-600">
            {format(d, "EEEE d 'de' MMMM", { locale: es })}
          </h3>
          {items.length === 0 ? (
            <p className="text-xs text-slate-400">Sin eventos</p>
          ) : (
            <ul className="space-y-2">
              {items.map((ev) => (
                <li key={ev._id} className="flex items-start gap-3 text-sm">
                  <input type="checkbox" className="mt-1" checked={ev.done} onChange={() => toggle(ev)} />
                  <div className="flex-1">
                    <span className={ev.done ? 'text-slate-400 line-through' : ''}>
                      {ev.startTime && <span className="mr-1 font-mono">{ev.startTime}</span>}
                      {ev.name}
                    </span>
                    <span className="ml-2 text-xs text-slate-500">{KIND_LABEL[ev.kind]}</span>
                    {ev.notes && <p className="text-xs text-slate-500">{ev.notes}</p>}
                  </div>
                  <button onClick={() => setEditing(ev)} className="text-xs text-slate-500 hover:underline">
                    Editar
                  </button>
                  <button onClick={() => remove(ev)} className="text-xs text-red-600 hover:underline">
                    Borrar
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </section>
  );
}
