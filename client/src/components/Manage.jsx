import { useEffect, useState } from 'react';
import { api } from '../api';
import Modal from './Modal';
import ObjectiveForm from './ObjectiveForm';
import GoalForm from './GoalForm';
import ActivityForm from './ActivityForm';

const TABS = {
  objetivos: {
    label: 'Objetivos', path: '/objectives', Form: ObjectiveForm,
    nuevo: 'Nuevo objetivo', editar: 'Editar objetivo',
  },
  metas: {
    label: 'Metas', path: '/goals', Form: GoalForm,
    nuevo: 'Nueva meta', editar: 'Editar meta',
  },
  actividades: {
    label: 'Actividades', path: '/activities', Form: ActivityForm,
    nuevo: 'Nueva actividad', editar: 'Editar actividad',
  },
};

const KIND = {
  numeric: 'Numérica',
  monetary: 'Monetaria',
  boolean: 'Verdadero / Falso',
  status: 'Pendiente / En curso / Completado',
};
const PERIOD = { daily: 'Diaria', weekly: 'Semanal', monthly: 'Mensual' };

export default function Manage() {
  const [tab, setTab] = useState('objetivos');
  const [data, setData] = useState({ objetivos: [], metas: [], actividades: [] });
  const [editing, setEditing] = useState(null); // null = cerrado, {} = nuevo, registro = editar

  const loadAll = async () => {
    const [objetivos, metas, actividades] = await Promise.all([
      api.get('/objectives'),
      api.get('/goals'),
      api.get('/activities'),
    ]);
    setData({ objetivos, metas, actividades });
  };

  useEffect(() => { loadAll(); }, []);

  const { label, path, Form, nuevo, editar } = TABS[tab];
  const items = data[tab];

  const subtitle = (item) => {
    if (tab === 'objetivos') return item.description || 'Sin descripción';
    if (tab === 'metas') return KIND[item.kind];
    const goal = data.metas.find((g) => g._id === item.goal)?.name;
    return [PERIOD[item.periodicity], `×${item.quantity}`, goal].filter(Boolean).join(' · ');
  };

  const remove = async (item) => {
    if (!window.confirm(`¿Eliminar «${item.name}»?`)) return;
    await api.del(`${path}/${item._id}`);
    loadAll();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav className="flex gap-2">
          {Object.entries(TABS).map(([k, t]) => (
            <button
              key={k}
              onClick={() => setTab(k)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium ${
                tab === k ? 'bg-brand text-night' : 'bg-night border border-paper/70 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </nav>
        <button
          onClick={() => setEditing({})}
          className="rounded-full bg-brand px-4 py-1.5 text-sm font-medium text-night"
        >
          + {nuevo}
        </button>
      </div>

      {items.length === 0 && (
        <p className="text-slate-500">Aún no tienes {label.toLowerCase()}.</p>
      )}

      <ul className="grid gap-2 sm:grid-cols-2">
        {items.map((item) => (
          <li key={item._id} className="flex items-center justify-between gap-3 rounded-xl bg-night border border-paper/70 p-4 shadow-sm">
            <div className="min-w-0">
              <p className="truncate font-semibold">{item.name}</p>
              <p className="truncate text-xs text-slate-500">{subtitle(item)}</p>
            </div>
            <div className="flex shrink-0 gap-3 text-sm">
              <button onClick={() => setEditing(item)} className="text-brand-600 hover:underline">
                Editar
              </button>
              <button onClick={() => remove(item)} className="text-brand hover:underline">
                Eliminar
              </button>
            </div>
          </li>
        ))}
      </ul>

      {editing && (
        <Modal title={editing._id ? editar : nuevo} onClose={() => setEditing(null)}>
          <Form
            initial={editing._id ? editing : undefined}
            objectives={data.objetivos}
            goals={data.metas}
            onSaved={() => { setEditing(null); loadAll(); }}
            onCancel={() => setEditing(null)}
          />
        </Modal>
      )}
    </div>
  );
}
