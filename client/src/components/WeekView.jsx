import { startOfWeek, addDays, format } from 'date-fns';
import { es } from 'date-fns/locale';
import ActivityButton from './ActivityButton';
import ActivityList from './ActivityList';
import { isActiveOn } from '../utils/agenda';


export default function WeekView({ date, activities, completions, onAdd, onRemove }) {
  const start = startOfWeek(date, { weekStartsOn: 1 });
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const selected = format(date, 'yyyy-MM-dd');

  const weekly = activities.filter((a) => a.periodicity === 'weekly');
  const monthly = activities.filter((a) => a.periodicity === 'monthly');
  const daily = activities.filter((a) => a.periodicity === 'daily');
  const shared = { completions, onAdd, onRemove };

  return (
    <div className="space-y-4">
      {(weekly.length > 0 || monthly.length > 0) && (
        <div className="grid gap-4 md:grid-cols-2">
          {weekly.length > 0 && (
            <ActivityList title="Semanales" items={weekly} day={selected} {...shared} />
          )}
          {monthly.length > 0 && (
            <ActivityList title="Mensuales" items={monthly} day={selected} {...shared} />
          )}
        </div>
      )}

      <div className="grid grid-cols-7 gap-2">
        {days.map((d) => {
          const key = format(d, 'yyyy-MM-dd');
          return (
            <section key={key} className="week-day bg-night border border-paper/70 p-3 shadow-sm">
              <h3 className="text-sm font-semibold capitalize text-slate-700">
                {format(d, 'EEE d', { locale: es })}
              </h3>
              <ul className="mt-2 space-y-1">
                {daily.filter((a) => isActiveOn(a, key)).map((a) => (
                  <li key={a._id}>
                    <ActivityButton activity={a} day={key} {...shared} />
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
