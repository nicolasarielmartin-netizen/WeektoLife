import ActivityButton from './ActivityButton';

const START = 6;   // primera hora visible
const END = 24;    // última hora visible (exclusiva)
const MIN_HEIGHT = 24; // alto mínimo del botón (px)

const toMin = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

// Agrupa bloques que se solapan entre sí y les asigna un carril dentro de su grupo.
const layout = (items) => {
  const sorted = [...items].sort((a, b) => a.top - b.top || b.height - a.height);
  const out = [];
  let cluster = [];
  let clusterEnd = -Infinity;

  const flush = () => {
    const laneEnds = [];
    cluster.forEach((it) => {
      let lane = laneEnds.findIndex((end) => end <= it.top);
      if (lane === -1) {
        lane = laneEnds.length;
        laneEnds.push(0);
      }
      laneEnds[lane] = it.top + it.height;
      it.lane = lane;
    });
    cluster.forEach((it) => out.push({ ...it, cols: laneEnds.length }));
    cluster = [];
  };

  sorted.forEach((it) => {
    if (it.top >= clusterEnd) flush();
    cluster.push(it);
    clusterEnd = Math.max(clusterEnd, it.top + it.height);
  });
  flush();

  return out;
};

export default function Timeline({ activities, day, completions, onAdd, onRemove }) {
  const items = activities
    .filter((a) => a.periodicity === 'daily' && a.startTime)
    .map((a) => ({
      ...a,
      top: toMin(a.startTime) - START * 60,       // 1 px = 1 min
      height: Math.max(a.durationMin ?? 30, MIN_HEIGHT),
    }));

  const placed = layout(items);
  const hours = Array.from({ length: END - START }, (_, i) => START + i);

  return (
    <div className="relative" style={{ height: (END - START) * 60 }}>
      {hours.map((h) => (
        <div key={h} className="absolute left-0 right-0 border-t text-xs text-slate-400"
          style={{ top: (h - START) * 60 }}>
          {String(h).padStart(2, '0')}:00
        </div>
      ))}
      <div className="absolute left-14 right-2 top-0 bottom-0">
        {placed.map((a) => (
          <div key={a._id} className="absolute overflow-hidden px-0.5"
            style={{
              top: a.top,
              height: a.height,
              left: `${(a.lane * 100) / a.cols}%`,
              width: `${100 / a.cols}%`,
            }}>
            <ActivityButton
              activity={a}
              day={day}
              completions={completions}
              onAdd={onAdd}
              onRemove={onRemove}
              className="h-full"
              extra={a.startTime}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
