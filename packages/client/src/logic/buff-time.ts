export function buffTime(ms: number): string {
  if (ms <= 0) return "";
  if (ms >= 3600000) return Math.floor(ms / 3600000) + "H";
  if (ms >= 60000) return Math.floor(ms / 60000) + "M";
  return String(Math.ceil(ms / 1000));
}

// Inventory buffs show the exact clock on hover and round up to the next minute on the tile.
export function boostTime(ms: number): string {
  const step = ms > 59_000 && ms <= 3_600_000 ? 60_000 : 1000;
  return buffTime(Math.ceil(ms / step) * step);
}
