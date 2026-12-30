import { isAppearance } from "./appearance.ts";

// Only the room's appearance field has a job marker. Saves and avatar text
// keep the original validated hair, dye and skin code.
export const CLERIC_LOOK = "cleric.sun";
const prefix = CLERIC_LOOK + "/";
export function clericLook(value: unknown) {
  if (typeof value==="string" && isClericLook(value)) return value;
  return isAppearance(value) ? prefix + value : CLERIC_LOOK;
}
export function isClericLook(value: unknown) {
  return value === CLERIC_LOOK || (typeof value === "string" && value.startsWith(prefix) && isAppearance(value.slice(prefix.length)));
}
export function characterLook(value?: string) {
  return isClericLook(value) ? value?.slice(prefix.length) : value;
}
