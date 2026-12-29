import { format } from 'date-fns';
import ActivityList from './ActivityList';
import Timeline from './Timeline';
import { isActiveOn } from '../utils/agenda';

const GROUPS = [
  ['daily', 'Diarias'],
  ['weekly', 'Semanales (avance de la semana)'],
  ['monthly', 'Mensuales (avance del mes)'],
];

export default function DayView({ date, activities, completions, onAdd, onRemove }) {
  const day = format(date, 'yyyy-MM-dd');
  const active = activities.filter((a) => isActiveOn(a, day));

  if (activities.length === 0) {
    return <p className="text-slate-500">Aún no tienes actividades.</p>;
  }

  return (
    <div className="space-y-6">
    <Timeline
  activities={activities}
  day={day}
  completions={completions}
  onAdd={onAdd}
  onRemove={onRemove}
/>

    <div className="grid gap-4 md:grid-cols-2">
      {GROUPS.map(([periodicity, title]) => {
        const items = activities.filter((a) => a.periodicity === periodicity);
        return items.length > 0 ? (
          <ActivityList
            key={periodicity}
            title={title}
            items={items}
            day={day}
            completions={completions}
            onAdd={onAdd}
            onRemove={onRemove}
          />
        ) : null;
      })}
    </div>
  </div>
    
  );
}
