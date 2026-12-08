export const inputCls =
  'w-full rounded-md border border-slate-300 bg-night border border-paper/70 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none';

export function Field({ label, children }) {
  return (
    <label className="block space-y-1">
      <span className="text-sm font-medium text-slate-700">{label}</span>
      {children}
    </label>
  );
}

export function FormActions({ saving, onCancel }) {
  return (
    <div className="flex justify-end gap-2 pt-2">
      <button
        type="button"
        onClick={onCancel}
        className="rounded-md px-4 py-2 text-sm text-slate-600 hover:bg-slate-100"
      >
        Cancelar
      </button>
      <button
        type="submit"
        disabled={saving}
        className="rounded-md bg-brand px-4 py-2 text-sm font-medium text-night disabled:opacity-50"
      >
        {saving ? 'Guardando…' : 'Guardar'}
      </button>
    </div>
  );
}
