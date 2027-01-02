/** Cosmetic equipment and wardrobe selection. All bonuses come from equipped items, not the selected visual. */
export const FASHION_SLOTS = ["fashion-head", "fashion-body", "fashion-cape", "fashion-accessory"] as const;
export type FashionSlot = typeof FASHION_SLOTS[number];
export const FASHION_SLOT_LABELS: Readonly<Record<FashionSlot, string>> = {
  "fashion-head": "หมวก", "fashion-body": "ชุด", "fashion-cape": "ผ้าคลุม", "fashion-accessory": "เครื่องประดับ",
};
export type FashionPreset = 0 | 1 | 2 | 3;
export interface FashionSettings { enabled: boolean; preset: FashionPreset; hidden: number }
export const DEFAULT_FASHION: FashionSettings = { enabled: true, preset: 0, hidden: 0 };
export const FASHION_ACTION = "fashionAction";
/** Class 2 and 3 are reserved until their actual class outfits are released. */
export const isFashionPresetUnlocked = (preset: number): preset is 0 | 1 => preset === 0 || preset === 1;
export const NEW_YEAR_ANTLERS = "fashion.new-year-antlers";
export const SOUL_CROWN = "fashion.soul-crown";
function parseFashion(raw: unknown): FashionSettings | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const {enabled,preset,hidden} = raw as Record<string,unknown>;
  if (typeof enabled !== "boolean" || (preset !== 0 && preset !== 1 && preset !== 2 && preset !== 3) ||
      typeof hidden !== "number" || !Number.isInteger(hidden) || hidden < 0 || hidden >= 2 ** FASHION_SLOTS.length) return undefined;
  return {enabled,preset,hidden};
}
export function cleanFashion(raw: unknown): FashionSettings | undefined {
  const settings = parseFashion(raw);
  return settings && isFashionPresetUnlocked(settings.preset) ? settings : undefined;
}
export function readFashion(raw: unknown): FashionSettings {
  if (typeof raw === "string") {
    try { raw = JSON.parse(raw); } catch { return {...DEFAULT_FASHION}; }
  }
  const settings = parseFashion(raw);
  if (!settings) return {...DEFAULT_FASHION};
  return isFashionPresetUnlocked(settings.preset) ? settings : {...settings,preset:1};
}
export function fashionVisible(settings: FashionSettings, slot: FashionSlot): boolean {
  return settings.enabled && !(settings.hidden & (1 << FASHION_SLOTS.indexOf(slot)));
}
export function fashionToggle(settings: FashionSettings, slot: FashionSlot): FashionSettings {
  return {...settings, hidden:settings.hidden ^ (1 << FASHION_SLOTS.indexOf(slot))};
}
export interface FashionItem {
  id: string; name: string; slot: FashionSlot; icon: string;
  visual?: Partial<Record<"head"|"body"|"legs",string>>;
  stats?: {agi?: number};
}
/** These are separate cosmetic pieces reusing approved wearable artwork. No drop or shop rules are added. */
export const FASHION_ITEMS: readonly FashionItem[] = [
  {id:NEW_YEAR_ANTLERS,name:"เขากวางแห่งปีใหม่",slot:"fashion-head",icon:NEW_YEAR_ANTLERS,visual:{head:NEW_YEAR_ANTLERS}},
  {id:SOUL_CROWN,name:"มงกุฎราชันวิญญาณ",slot:"fashion-head",icon:SOUL_CROWN,visual:{head:SOUL_CROWN}},
  {id:"fashion.traveler-cap",name:"หมวกแฟชั่นนักเดินทาง",slot:"fashion-head",icon:"hat.training-cap",visual:{head:"hat.training-cap"}},
  {id:"fashion.traveler-outfit",name:"ชุดแฟชั่นนักเดินทาง",slot:"fashion-body",icon:"top.traveler-outfit",visual:{body:"top.traveler-outfit",legs:"bottom.traveler-pants"},stats:{agi:1}},
  // A full outer robe uses an already rigged coat layer. It covers torso clothing while shown.
  {id:"fashion.ceremonial-cloak",name:"เสื้อคลุมพิธีแฟชั่น",slot:"fashion-cape",icon:"wr-jacket-cleric",visual:{body:"wr-jacket-cleric"}},
  {id:"fashion.leaf-brooch",name:"เข็มกลัดใบไม้แฟชั่น",slot:"fashion-accessory",icon:"meadow.camp-pin"},
];
export function fashionItem(id: string | undefined): FashionItem | undefined {
  return FASHION_ITEMS.find(item=>item.id===id);
}
type Role = "hunter-trainee"|"novice"|"warrior"|"mage"|"archer"|"assassin"|"cleric"|"soul-binder";
/** Class 1 uses the existing rig-compatible stock outfit. Higher class looks remain reserved. */
export function fashionGear<T extends Partial<Record<string,string>>>(gear:T, settings:FashionSettings, role:Role): T {
  const out = {...gear};
  if (!settings.enabled) return out;
  const draw = out as Partial<Record<string,string>>;
  if (settings.preset) {
    if (role==="novice" || role==="hunter-trainee") {
      draw.body="top.novice-b-shirt";
      draw.legs="bottom.novice-b-pants";
    } else if (role==="soul-binder") {
      // (G7.220) The Soul Binder rig draws its class robe from the starter set.
      draw.body="sb-gear-requiem-body";
      draw.legs="sb-gear-requiem-legs";
    } else {
      // Stock class costumes use the existing stock-body/legs flags.
      draw.body="top.tracker-outfit";
      draw.legs="bottom.tracker-pants";
    }
  }
  for (const slot of FASHION_SLOTS) {
    if (!fashionVisible(settings,slot)) continue;
    const item = fashionItem(gear[slot]);
    if (item?.slot===slot && item.visual) Object.assign(draw,item.visual);
  }
  return out;
}
