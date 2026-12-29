import { format } from 'date-fns';
import ActivityList from './ActivityList';
import Timeline from './Timeline';
import { isActiveOn } from '../utils/agenda';

const cmpTime = (a, b) => {
  if (!a.startTime && !b.startTime) return 0;
  if (!a.startTime) return 1;
  if (!b.startTime) return -1;
  return a.startTime.localeCompare(b.startTime);
};

export default function DayView({ date, activities, completions, onAdd, onRemove }) {
  const day = format(date, 'yyyy-MM-dd');
  const active = activities.filter((a) => isActiveOn(a, day));

  if (activities.length === 0) {
    return <p className="text-slate-500">Aún no tienes actividades.</p>;
  }

  const dailies = active.filter((a) => a.periodicity === 'daily').sort(cmpTime);
  const timedDailies = dailies.filter((a) => a.startTime);
  const untimedDailies = dailies.filter((a) => !a.startTime);
  const weekly = active.filter((a) => a.periodicity === 'weekly').sort(cmpTime);
  const monthly = active.filter((a) => a.periodicity === 'monthly').sort(cmpTime);

  const sections = [
    ['Diarias', timedDailies],
    ['Sin horario', untimedDailies],
    ['Semanales (avance de la semana)', weekly],
    ['Mensuales (avance del mes)', monthly],
  ];

  return (
    <div className="space-y-6">
      <Timeline
        activities={active}
        day={day}
        completions={completions}
        onAdd={onAdd}
        onRemove={onRemove}
      />

      {active.length === 0 ? (
        <p className="text-slate-500">No hay actividades para este día.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {sections.map(([title, items]) =>
            items.length > 0 ? (
              <ActivityList
                key={title}
                title={title}
                items={items}
                day={day}
                completions={completions}
                onAdd={onAdd}
                onRemove={onRemove}
              />
            ) : null
          )}
        </div>
      )}
    </div>
  );
}
