import ActivityButton from './ActivityButton';

export default function ActivityList({ title, items, day, completions, onAdd, onRemove }) {
  return (
    <section className="rounded-xl bg-night border border-paper/70 p-4 shadow-sm">
      <h3 className="mb-2 text-sm font-semibold text-slate-700">{title}</h3>
      <ul className="grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((a) => (
          <li key={a._id}>
            <ActivityButton
              activity={a}
              day={day}
              completions={completions}
              onAdd={onAdd}
              onRemove={onRemove}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
