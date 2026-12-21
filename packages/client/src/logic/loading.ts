// Weighted startup stages, not a timer or an estimate of bytes left.
export function arrivalPercent(assets: number, connected: boolean, view?: number): number {
  if (assets < 1) return Math.floor(45 * Math.max(0, assets));
  if (!connected) return 45;
  if (view === undefined) return 52;
  return Math.min(99, 55 + Math.floor(44 * Math.max(0, view)));
}
