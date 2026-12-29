import ActivityButton from './ActivityButton';

const START = 6;   // primera hora visible
const END = 24;    // última hora visible (exclusiva)

const toMin = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

export default function Timeline({ activities, day, completions, onAdd, onRemove }) {
  const items = activities
    .filter((a) => a.periodicity === 'daily' && a.startTime)
    .map((a) => ({
      ...a,
      top: toMin(a.startTime) - START * 60,       // 1 px = 1 min
      height: Math.max(a.durationMin ?? 30, 24),  // 24 px: alto mínimo del botón
    }));

  const hours = Array.from({ length: END - START }, (_, i) => START + i);

  return (
    <div className="relative" style={{ height: (END - START) * 60 }}>
      {hours.map((h) => (
        <div key={h} className="absolute left-0 right-0 border-t text-xs text-slate-400"
          style={{ top: (h - START) * 60 }}>
          {String(h).padStart(2, '0')}:00
        </div>
      ))}
      {items.map((a) => (
        <div key={a._id} className="absolute left-14 right-2 overflow-hidden"
          style={{ top: a.top, height: a.height }}>
          <ActivityButton
            activity={a}
            day={day}
            completions={completions}
            onAdd={onAdd}
            onRemove={onRemove}
          />
        </div>
      ))}
    </div>
  );
}
