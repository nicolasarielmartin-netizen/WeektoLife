export default function WeeklyReport({ report }) {
  if (!report) return null;
  return (
    <aside className="report-card rounded-2xl border border-paper bg-night p-5 text-paper">
      <h2 className="text-lg font-bold text-brand">Tu reporte semanal</h2>
      <p className="text-xs text-mist">{report.from} → {report.to}</p>
      <ul className="mt-3 space-y-2 text-sm">
        {report.lines.map((line, i) => <li key={i}>• {line}</li>)}
      </ul>
    </aside>
  );
}
