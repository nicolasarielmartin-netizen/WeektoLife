import { statusOf } from '../utils/agenda';

export default function ActivityButton({
  activity,
  completions,
  day,
  onAdd,
  onRemove,
  className = '',
  extra,
}) {
  const { count, total, done, last } = statusOf(activity, completions, day);
  const toggle = () => (done ? onRemove(last._id) : onAdd(activity._id, day));

  return (
    <button
      onClick={toggle}
      className={`flex w-full items-center justify-between rounded-md px-2 py-1 text-left text-xs transition ${
        done ? 'brand text-night' : 'bg-slate-100 hover:bg-slate-200'
      } ${className}`}
    >
      <span className="truncate">
        {extra && <span className="mr-1 font-mono opacity-70">{extra}</span>}
        {activity.name}
      </span>
      <span className="ml-1 font-mono">{count}/{total}</span>
    </button>
  );
}
