import { useEffect, useState } from 'react';
import { api } from '../api';
import Modal from './Modal';
import ObjectiveForm from './ObjectiveForm';
import GoalForm from './GoalForm';
import ActivityForm from './ActivityForm';

const TABS = {
  objetivos: { label: 'Objetivos', path: '/objectives', nuevo: 'Nuevo objetivo', editar: 'Editar objetivo' },
  metas: { label: 'Metas', path: '/goals', nuevo: 'Nueva meta', editar: 'Editar meta' },
  actividades: { label: 'Actividades', path: '/activities', nuevo: 'Nueva actividad', editar: 'Editar actividad' },
};

const KIND = {
  numeric: 'Numérica',
  monetary: 'Monetaria',
  boolean: 'Verdadero / Falso',
  status: 'Pendiente / En curso / Completado',
};
const PERIOD = { daily: 'Diaria', weekly: 'Semanal', monthly: 'Mensual' };

export default function ManageBar({ onChanged }) {
  const [tab, setTab] = useState('objetivos');
  const [data, setData] = useState({ objetivos: [], metas: [], actividades: [] });
  const [selected, setSelected] = useState(null);
  const [editing, setEditing] = useState(null); // null = cerrado, {} = nuevo, objeto = editar
  const [error, setError] = useState('');

  const loadAll = async () => {
    try {
      const [objetivos, metas, actividades] = await Promise.all([
        api.get('/objectives'),
        api.get('/goals'),
        api.get('/activities'),
      ]);
      setData({ objetivos, metas, actividades });
    } catch (e) {
      setError(e.message);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const cfg = TABS[tab];
  const items = data[tab];

  const goalName = (id) => data.metas.find((g) => g._id === id)?.name;

  const subtitle = (item) => {
    if (tab === 'objetivos') return item.description || 'Sin descripción';
    if (tab === 'metas') return KIND[item.kind];
    return [PERIOD[item.periodicity], `× ${item.quantity}`, goalName(item.goal)]
      .filter(Boolean)
      .join(' · ');
  };

  // Recarga la barra y avisa a App para que actualice las vistas
  const changed = async () => {
    setSelected(null);
    await loadAll();
    onChanged?.();
  };

  const remove = async () => {
    if (!selected || !window.confirm(`¿Eliminar "${selected.name}"?`)) return;
    setError('');
    try {
      await api.del(`${cfg.path}/${selected._id}`);
      await changed();
    } catch (e) {
      setError(e.message);
    }
  };

  const renderForm = () => {
    const initial = editing?._id ? editing : undefined;
    const common = {
      initial,
      onSaved: async () => {
        setEditing(null);
        await changed();
      },
      onCancel: () => setEditing(null),
    };

    if (tab === 'objetivos') return <ObjectiveForm {...common} />;
    if (tab === 'metas') return <GoalForm {...common} objectives={data.objetivos} />;
    return <ActivityForm {...common} goals={data.metas} objectives={data.objetivos} />;
  };

  return (
    <section className="space-y-3 rounded-lg border border-paper/30 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-mist">Gestionar:</span>
        {Object.entries(TABS).map(([k, t]) => (
          <button
            key={k}
            onClick={() => { setTab(k); setSelected(null); }}
            className={`rounded-full px-3 py-1 text-sm ${
              tab === k ? 'bg-brand text-night' : 'border border-paper/70 text-paper hover:bg-steel'
            }`}
          >
            {t.label}
          </button>
        ))}

        <div className="ml-auto flex gap-2">
          <button
            onClick={() => setEditing({})}
            className="rounded-full bg-brand px-3 py-1 text-sm font-medium text-night"
          >
            + Agregar
          </button>
          <button
            onClick={() => setEditing(selected)}
            disabled={!selected}
            className="rounded-full border border-paper/70 px-3 py-1 text-sm text-paper disabled:opacity-40"
          >
            Editar
          </button>
          <button
            onClick={remove}
            disabled={!selected}
            className="rounded-full border border-paper/70 px-3 py-1 text-sm text-red-600 disabled:opacity-40"
          >
            Eliminar
          </button>
        </div>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {items.length === 0 ? (
        <p className="text-sm text-mist">Aún no tienes {cfg.label.toLowerCase()}.</p>
      ) : (
        <ul className="max-h-56 space-y-1 overflow-y-auto">
          {items.map((it) => (
            <li key={it._id}>
              <button
                onClick={() => setSelected(selected?._id === it._id ? null : it)}
                className={`w-full rounded px-3 py-2 text-left text-sm ${
                  selected?._id === it._id ? 'bg-steel' : 'hover:bg-steel/50'
                }`}
              >
                <span className="font-medium">{it.name}</span>
                <span className="ml-2 text-xs text-mist">{subtitle(it)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {editing && (
        <Modal title={editing._id ? cfg.editar : cfg.nuevo} onClose={() => setEditing(null)}>
          {renderForm()}
        </Modal>
      )}
    </section>
  );
}
