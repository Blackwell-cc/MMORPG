/** G1.12 v1. Stable palette indices, independent of equipment and locale. */
export function isAppearance(value: unknown): value is string {
  return typeof value === "string" && value.length === 7 && /^[MF]0[1-9]:[0-9]:[0-4]$/.test(value);
}

export function encodeAppearance({ style, dye, skin }: { style: string; dye: number; skin: number }): string {
  const value = `${style}:${dye}:${skin}`;
  if (!isAppearance(value)) throw new RangeError("Invalid character appearance");
  return value;
}

export function appearanceFields(value: unknown): { appearance?: string } {
  return isAppearance(value) ? { appearance: value } : {};
}
