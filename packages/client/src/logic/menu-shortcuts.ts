/**
 * Physical keys also work while the OS keyboard layout is Thai. · (G15.30) C = character page, same as clicking the portrait
 * (G2.15 แชมป์ 25 ธ.ค. 2026 เจ้าของสั่ง) Z = เปิด/ปิด AUTO เหมือนกดปุ่ม AUTO (ไม่ใช่หน้าต่าง: ฉากส่งให้ AUTO เอง)
 */
export const MENU_KEYS = { bag: "I", skills: "K", quest: "J", map: "M", party: "P", character: "C", auto: "Z" } as const;
export type MenuShortcut = keyof typeof MENU_KEYS;
const actions = new Map((Object.keys(MENU_KEYS) as MenuShortcut[]).map(action => ["Key" + MENU_KEYS[action], action]));

export function menuShortcut(e: Pick<KeyboardEvent, "code" | "ctrlKey" | "metaKey" | "altKey" | "shiftKey" |
  "defaultPrevented" | "repeat" | "isComposing">): MenuShortcut | undefined {
  if (e.defaultPrevented || e.isComposing || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
  return actions.get(e.code);
}

export function menuKeyHint(action: string): string | undefined {
  return Object.hasOwn(MENU_KEYS, action) ? MENU_KEYS[action as MenuShortcut] : undefined;
}
