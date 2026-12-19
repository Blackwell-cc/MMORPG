// G8.33 · ค่าทดลองของบรอน ใช้ทั้งร้าน กระเป๋า และคำนวณจากของที่สวมบนเซิร์ฟเวอร์
export const TRAINING = [
  { id: "weapon.training-sword", hand: "sword", name: "ดาบเหล็กฝึกหัด", price: 60, level: 10, role: "Warrior", atk: 4, lore: "บรอนตีดาบเล่มนี้ให้ทหารยามฝึกใหม่ ด้ามพันผ้าจับกระชับ เหมาะกับการฝึกฟัน" },
  { id: "weapon.training-staff", hand: "staff", name: "คทาไม้ฝึกหัด", price: 60, level: 10, role: "Mage", matk: 4, lore: "คทาไม้เนื้อเบาจากทุ่งใบอ่อน ช่างดัดปลายไม้เป็นก้นหอยไว้ให้ศิษย์ใหม่ฝึกควบคุมเวท" },
  { id: "weapon.training-bow", hand: "bow", name: "ธนูไม้ฝึกหัด", price: 60, level: 10, role: "Archer", atk: 4, lore: "ธนูไม้ยืดหยุ่นที่พรานในหมู่บ้านใช้สอนลูกศิษย์ แรงดึงน้อย เล็งได้นานโดยไม่ล้า" },
  { id: "hat.training-cap", slot: "head", name: "หมวกผ้าฝึกหัด", price: 35, level: 5, role: "ทุกอาชีพ", hp: 5, lore: "หมวกผ้าฝ้ายบุนวมจากร้านตัดเย็บในหมู่บ้าน ช่วยลดแรงกระแทกระหว่างฝึก" },
  { id: "top.training-shirt", slot: "body", name: "เสื้อฝึกหัด", price: 55, level: 5, role: "ทุกอาชีพ", def: 2, hp: 5, lore: "เสื้อผ้าฝ้ายทอแน่นของนักผจญภัยรุ่นแรก บรอนเสริมตะเข็บไหล่ให้ทนต่อการฝึกทุกวัน" },
  { id: "bottom.training-pants", slot: "legs", name: "กางเกงฝึกหัด", price: 40, level: 5, role: "ทุกอาชีพ", def: 1, lore: "กางเกงผ้าหนาเสริมเข่าแบบที่พลเดินสารใช้ เดินทางไกลได้คล่องตัว" },
] as const;

export type Bonus = Partial<Record<"atk" | "matk" | "def" | "hp", number>>;
export type Training = typeof TRAINING[number] & Bonus;
export const trainingOf = (id: string): Training | undefined => TRAINING.find(row => row.id === id);

export function bonusLines(item: Bonus): [string, number][] {
  const lines: [string, number][] = [];
  if (item.atk) lines.push(["พลังโจมตีกายภาพ", item.atk]);
  if (item.matk) lines.push(["พลังโจมตีเวท", item.matk]);
  if (item.def) lines.push(["พลังป้องกัน", item.def]);
  if (item.hp) lines.push(["พลังชีวิตสูงสุด", item.hp]);
  return lines;
}
