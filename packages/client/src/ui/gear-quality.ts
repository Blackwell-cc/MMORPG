import { fashionItem } from "@upclass/shared/fashion.ts";
import { equipmentOf } from "@upclass/shared/data/equipment.ts";
import { MEADOW_GRADES, meadowLevel, optionText, type Quality } from "@upclass/shared/data/meadow-quality.ts";

const roman = {common:"I",uncommon:"II",rare:"III",epic:"IV",legendary:"V"};
/** ชิ้นที่จะวาดกรอบ: รหัสชนิด และระดับของชิ้นนั้นถ้ามี */
export interface FramedItem { itemTypeId?: string | undefined; quality?: Pick<Quality,"grade"|"options"> | undefined }

/**
 * (G7.202) ระดับและเลเวลบนกรอบ · ของสวมใส่ที่ไม่มีระดับบันทึกไว้ (ของเริ่มต้น แหวนอำพัน ของจากร้าน) = ธรรมดา
 * เลเวล: กติกาเดียวกับกล่องรายละเอียดและปุ่มสวมใส่ (logic/item-card.ts) · แฟชั่นใช้กรอบแยกใน item-icon · แสดงผลอย่างเดียว ไม่แตะเซฟ
 */
export function gearMark(item?: FramedItem): {grade: Quality["grade"]; level: number; options: Quality["options"]} | undefined {
  const id = item?.itemTypeId;
  if (!id || fashionItem(id)) return;
  if (item.quality) return {grade:item.quality.grade, level:meadowLevel(id), options:item.quality.options};
  const def = equipmentOf(id);
  if (!def || def.slot.startsWith("fashion-")) return;
  return {grade:"common", level:def.minLevel, options:[]};
}

/** กรอบ ขีดระดับ และเลเวลของชิ้นนี้ลงในช่อง · ใช้ตัวเดียวทุกหน้าต่าง · ช่องต้องมี position */
export function paintQuality(slot: HTMLElement, item?: FramedItem) {
  delete slot.dataset.grade;
  slot.removeAttribute("title");
  slot.style.removeProperty("--quality");
  const mark = gearMark(item);
  if (!mark) return;
  const grade = MEADOW_GRADES[mark.grade];
  slot.dataset.grade = mark.grade;
  slot.style.setProperty("--quality",grade.color);
  const frame = document.createElement("span");
  frame.className = "gear-frame";
  frame.setAttribute("aria-hidden","true");
  const level = "Lv." + mark.level;
  frame.dataset.level = level;
  frame.dataset.rank = roman[mark.grade];
  slot.appendChild(frame);
  slot.title = [grade.name, level, ...mark.options.map(optionText)].join(" · ");
}

export const LORE: Record<string,string> = {
  "top.azure-wolf-outfit":"เสื้อสีน้ำเงินครามเสริมแผ่นเกราะที่หัวไหล่สำหรับวิ่งฝ่าพงไม้",
  "bottom.azure-wolf-pants":"กางเกงเดินป่ารัดปลายขา คล่องตัวเมื่อไล่ตามรอยหมาป่า",
  "top.moon-alpha-outfit":"เสื้อคลุมสีเข้มของจ่าฝูง ซ่อนเงายามล่าใต้แสงจันทร์",
  "bottom.moon-alpha-pants":"กางเกงจ่าฝูงเย็บเสริมข้อเข่าสำหรับย่อตัวซุ่มในโพรงไม้",
  "hat.oak-guard":"หมวกเหล็กของยามฝึกหัด ตีสันหมวกตามแนวปีกด้วงลูกโอ๊ก",
  "hat.spore-sage":"หมวกของศิษย์นักเวท ปักจุดสปอร์สีครีมไว้บนผ้าสีมะกอก",
  "hat.ranger-leaf":"พรานทุ่งพับปีกหมวกขึ้นข้างหนึ่งเพื่อไม่ให้ขวางสายธนู",
  "offhand.oakwing-quiver":"พรานสานหญ้ากับหนังเคลือบยางไม้ สะพายหลังโดยไม่ต้องเติมลูกธนู",
  "hat.leather-cap":"ชาวบ้านเคลือบใบโอ๊กด้วยวุ้นสไลม์ ผ้าคาดผืนนี้จึงกันหยดน้ำค้างได้ตลอดเช้า",
  "top.traveler-outfit":"เสื้อผ้าทอของพรานทุ่งใบอ่อน ตะเข็บไหล่เย็บซ้ำไว้รับสายสะพายย่าม",
  "bottom.traveler-pants":"สนับเข่าฟอกด้วยยางไม้ ช่วยให้พรานย่อตัวลอดกอหนามได้คล่อง",
  "offhand.traveler-shield":"ช่างหมู่บ้านนำกระดองปูลำธารมาดามขอบโล่ไม้ให้ทนแรงกระแทก",
  "top.tracker-outfit":"เสื้อหนังของพรานชายป่า ผ้าพันคอสีเขียวใช้โบกส่งสัญญาณ เกราะไหล่รับกิ่งไม้ที่ดีดกลับ",
  "bottom.tracker-pants":"กางเกงผ้าหนาปะหนังที่เข่า กระเป๋าข้างเอวเก็บเชือกและก้อนหินไว้ทำเครื่องหมายทาง",
  "offhand.tracker-shield":"พรานรุ่นเก่าซ้อนเกล็ดแข็งเป็นชั้น ให้คมเขี้ยวไถลพ้นแขนที่ถือโล่",
  "weapon.tracker-sword":"ดาบยาวของหน่วยลาดตระเวน รอยบากบนด้ามบอกจำนวนคืนที่เฝ้าชายป่า",
  "weapon.acorn-bow":"คันธนูไม้โอ๊กเสริมปีกด้วง เมื่อขึ้นสายจะได้ยินเสียงเบาคล้ายใบไม้ไหว",
  "weapon.leaf-staff":"ยอดคทาเก็บหยดน้ำค้างจากใบอ่อน เมื่อร่ายเวท หยดน้ำจะลอยขึ้นเหนือปลายไม้",
  "offhand.puffcap-book":"หมึกสปอร์จากเห็ดปุ๊กปิ๊กจะเรืองแสง เมื่อผู้ถือเอ่ยคาถาถูกบท",
};
