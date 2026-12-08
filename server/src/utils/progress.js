export function goalProgress(g) {
  switch (g.kind) {
    case 'numeric':
    case 'monetary':
      return g.target > 0 ? Math.min(100, (g.current / g.target) * 100) : 0;
    case 'boolean':
      return g.done ? 100 : 0;
    case 'status':
      return { pending: 0, in_progress: 50, completed: 100 }[g.status] ?? 0;
    default:
      return 0;
  }
}
