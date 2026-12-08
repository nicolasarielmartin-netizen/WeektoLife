import {
  startOfMonth, endOfMonth, startOfWeek, endOfWeek,
  eachDayOfInterval, format, isSameMonth, isToday,
} from 'date-fns';

export default function MonthView({ date, completions, onSelectDay }) {
  const days = eachDayOfInterval({
    start: startOfWeek(startOfMonth(date), { weekStartsOn: 1 }),
    end: endOfWeek(endOfMonth(date), { weekStartsOn: 1 }),
  });

  return (
    <div className="grid grid-cols-7 gap-1">
      {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d) => (
        <div key={d} className="text-center text-xs font-semibold text-slate-500">{d}</div>
      ))}

      {days.map((d) => {
        const key = format(d, 'yyyy-MM-dd');
        const n = completions.filter((c) => c.day === key).length;
        return (
          <button
            key={key}
            onClick={() => onSelectDay(d)}
            className={`aspect-square rounded-lg p-1 text-left text-xs transition hover:ring-2 hover:ring-brand-300 ${
              isSameMonth(d, date) ? 'bg-night border border-paper/70' : 'bg-slate-50 text-slate-400'
            }`}
          >
            <span className={isToday(d) ? 'font-bold text-brand-600' : ''}>{format(d, 'd')}</span>
            {n > 0 && (
              <span className="mt-1 block rounded-full bg-brand-500 px-1 text-center text-night">
                {n}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
