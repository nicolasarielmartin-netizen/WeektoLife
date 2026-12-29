import { useEffect, useRef, useState } from 'react';
import {
  format, addDays, addMonths, startOfWeek, endOfWeek, startOfMonth, endOfMonth,
} from 'date-fns';
import { es } from 'date-fns/locale';
import { api, session } from './api';
import AuthForm from './components/AuthForm';
import DayView from './components/DayView';
import WeekView from './components/WeekView';
import MonthView from './components/MonthView';
import WeeklyReport from './components/WeeklyReport';
import Manage from './components/Manage';
import './styles/index.scss';
import UpcomingEvents from './components/UpcomingEvents';

const VIEWS = { diaria: 'Diaria', semanal: 'Semanal', mensual: 'Mensual', proximos: 'Próximos 7 días', gestionar: 'Gestionar' };


const shiftOf = {
  diaria: (d, n) => addDays(d, n),
  semanal: (d, n) => addDays(d, 7 * n),
  mensual: (d, n) => addMonths(d, n),
};

const titleOf = {
  diaria: (d) => format(d, "EEEE d 'de' MMMM yyyy", { locale: es }),
  semanal: (d) => `Semana del ${format(startOfWeek(d, { weekStartsOn: 1 }), 'd MMM', { locale: es })}`,
  mensual: (d) => format(d, 'MMMM yyyy', { locale: es }),
};

const key = (d) => format(d, 'yyyy-MM-dd');

export default function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [view, setView] = useState('semanal');
  const [date, setDate] = useState(() => new Date());
  const [activities, setActivities] = useState([]);
  const [completions, setCompletions] = useState([]);
  const [report, setReport] = useState(null);
  const [error, setError] = useState(null);
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);

  // Si el token venció o no es válido, vuelve a la pantalla de acceso
  useEffect(() => {
    const expired = () => setUser(null);
    window.addEventListener('auth:expired', expired);
    return () => window.removeEventListener('auth:expired', expired);
  }, []);

  // Al abrir la app, recupera la sesión guardada
  useEffect(() => {
    if (user && view !== 'gestionar' && view !== 'proximos') load();
    if (!session.get()) {
      setChecking(false);
      return;
    }
    api.get('/auth/me')
      .then(setUser)
      .catch(() => {})
      .finally(() => setChecking(false));
  }, []);

  const load = async () => {
    setError(null);
    try {
      const from = key(startOfWeek(startOfMonth(date), { weekStartsOn: 1 }));
      const to = key(endOfWeek(endOfMonth(date), { weekStartsOn: 1 }));
      const [acts, goals, comps, rep] = await Promise.all([
        api.get('/activities'),
        api.get('/goals'),
        api.get(`/completions?from=${from}&to=${to}`),
        api.get(`/reports/weekly?date=${key(date)}`),
      ]);

      const goalById = Object.fromEntries(goals.map((g) => [g._id, g]));
      setActivities(
        acts.map((a) => {
          const g = goalById[a.goal];
          return {
            ...a,
            goalKind: g?.kind ?? null,
            goalUnit: g?.kind === 'monetary' ? g.currency : (g?.unit ?? null),
          };
        })
      );
      setCompletions(comps);
      setReport(rep);
    } catch (e) {
      setError(e.message);
    }
  };

  useEffect(() => {
    if (user && view !== 'gestionar' && view !== 'proximos') load();
  }, [user, view, date]);

  // useRef evita dobles envíos: dos clics en el mismo ciclo ven pending=false con useState
  const add = async (activity, day, value = 1) => {
    if (pendingRef.current) return;
    pendingRef.current = true;
    setPending(true);
    setError(null);
    try {
      await api.post('/completions', { activity, day, value });
    } catch (e) {
      // 409: la actividad ya estaba registrada ese día, no es un error para el usuario
      if (e.status !== 409) {
        setError(e.message);
        return;
      }
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
    await load();
  };

  const remove = async (id) => {
    setError(null);
    try {
      await api.del(`/completions/${id}`);
    } catch (e) {
      setError(e.message);
      return;
    }
    await load();
  };

  const logout = () => {
    session.clear();
    setUser(null);
  };

  if (checking) return <p className="p-6 text-paper">Cargando…</p>;
  if (!user) return <AuthForm onLogin={setUser} />;

  const shared = { activities, completions, onAdd: add, onRemove: remove, pending };

  return (
    <div className="mx-auto max-w-7xl p-6">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-extrabold text-brand">WeektoLife</h1>

        <nav className="flex flex-wrap gap-2">
          {Object.entries(VIEWS).map(([k, label]) => (
            <button
              key={k}
              onClick={() => setView(k)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium ${
                view === k ? 'bg-brand text-night' : 'border border-paper/70 text-paper hover:bg-steel'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

{view !== 'gestionar' && view !== 'proximos' && (
  <div className="flex items-center gap-2 text-sm">

            <button onClick={() => setDate((d) => shiftOf[view](d, -1))} className="rounded border border-paper/70 px-2 py-1">‹</button>
            <span className="min-w-56 text-center capitalize">{titleOf[view](date)}</span>
            <button onClick={() => setDate((d) => shiftOf[view](d, 1))} className="rounded border border-paper/70 px-2 py-1">›</button>
          </div>
        )}

        <div className="flex items-center gap-3 text-sm">
          <span className="hidden text-mist md:inline">{user.name || user.email}</span>
          <button onClick={logout} className="rounded-full border border-paper px-3 py-1 hover:bg-steel">
            Salir
          </button>
        </div>
      </header>

      {error && <p className="mb-4 text-red-600">{error}</p>}

      {view === 'gestionar' ? (
        <Manage />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <main>
            {view === 'diaria' && <DayView date={date} {...shared} />}
            {view === 'semanal' && <WeekView date={date} {...shared} />}
            {view === 'proximos' && <UpcomingEvents />}
            {view === 'mensual' && (
              <MonthView
                date={date}
                completions={completions}
                onSelectDay={(d) => { setDate(d); setView('diaria'); }}
              />
            )}
          </main>
          <WeeklyReport report={report} />
        </div>
      )}
    </div>
  );
}
