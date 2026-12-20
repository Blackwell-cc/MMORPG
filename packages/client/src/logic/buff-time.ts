/** Compact display for an active status. Never show zero before expiry. */
export function buffTime(ms:number):string {
  if (ms <= 0) return "";
  if (ms >= 3600000) return Math.floor(ms / 3600000) + "H";
  if (ms >= 60000) return Math.floor(ms / 60000) + "M";
  return String(Math.ceil(ms / 1000));
}
