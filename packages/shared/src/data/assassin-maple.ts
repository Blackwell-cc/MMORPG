// G7.138 · fitting pair only. No new monster or crafting rewards.
export const MAPLE_KNIVES = [
  { id: "hw-maple-dagger", slot: "right-hand", kind: "dagger", level: 15,
    stats: { str: 0, agi: 2, vit: 0, int: 0, dex: 0, luk: 0 }, bonus: { atk: 9 } },
  { id: "hw-maple-dagger-off", slot: "left-hand", kind: "offDagger", level: 15,
    stats: { str: 0, agi: 0, vit: 0, int: 0, dex: 0, luk: 1 }, bonus: { def: 2 } }
] as const;

export const MAPLE_KNIFE_ITEMS = [
  { id: MAPLE_KNIVES[0].id, name: "มีดเขี้ยวเมเปิลชาด", maxStack: 1, sell: 400, grade: "common",
    description: "คมเงินเรียวแทรกเส้นทอง ด้ามพันหนังสีน้ำตาลเข้ม การ์ดใบเมเปิลรับนิ้วหัวแม่มือขวา", pool: "equipment", sources: [] },
  { id: MAPLE_KNIVES[1].id, name: "มีดเกี่ยวเงาเมเปิล", maxStack: 1, sell: 340, grade: "common",
    description: "มีดคมตรงคู่กับมีดเขี้ยวเมเปิลชาด ใช้มือซ้ายปัดคมอาวุธ มีหยดอำพันประดับการ์ดใบเมเปิล", pool: "equipment", sources: [] }
] as const;
