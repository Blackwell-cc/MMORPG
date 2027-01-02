// (G11.129 · แชมป์ 2 ม.ค. 2027) หน้าตาของช่องอุปกรณ์ 1 ช่อง ใช้ร่วมกันทั้งหน้าตัวละครของเรา (bag-v88) และโปรไฟล์คนอื่น (social-ui)
// ช่องว่าง = ภาพ empty-<ช่อง> ของ V97 · มีของ = กรอบ D2 กรอบระดับ ขีด I–V เลเวล (gear-quality) และ +ตีบวก · ไม่มีภาพใหม่
// สไตล์ .v88-equip .v88-qty .d2-skin .gear-frame อยู่กับหน้าต่างกระเป๋าและร้านเหมือนเดิม (สร้างพร้อม HUD เสมอ)
import { WORN_ICON } from "../art/ui/item-art.ts";
import { V97_EMPTY_SLOT, v97Art } from "../art/ui/v97-art.ts";
import { d2BorderImage } from "../art/ui/v86-art.ts";
import { TH } from "../logic/text-th.ts";
import { paintQuality, type FramedItem } from "./gear-quality.ts";
import { itemIcon } from "./item-icon.ts";

export interface SlotItem extends FramedItem {
  itemTypeId: string;
  name: string;
  forgeLevel?: number | undefined;
}

export function paintEquipSlot(slot: HTMLElement, id: string, item: SlotItem | undefined, open = false): void {
  slot.replaceChildren();
  paintQuality(slot, item);
  slot.removeAttribute("title"); // (G7.113) กล่องขึ้นตอนชี้แทนป้ายของเบราว์เซอร์
  slot.style.setProperty("--d2-skin", d2BorderImage(item ? (open ? "slot-selected" : "slot-item") : "slot-empty"));
  slot.classList.toggle("filled", item !== undefined);
  // V97: ช่องว่างใช้ภาพ empty-<ช่อง> (ไม่มีกรอบ D2) · สวมของแล้วเอาภาพช่องว่างออก ใช้กรอบ D2 slot-item / slot-selected
  const empty = Object.hasOwn(V97_EMPTY_SLOT, id) ? V97_EMPTY_SLOT[id as keyof typeof V97_EMPTY_SLOT] : undefined;
  slot.style.backgroundImage = item || !empty ? "" : `url("${v97Art(empty.id)}")`;
  slot.classList.toggle("d2-skin", item !== undefined);
  const label = TH.v88.equip[id] ?? id;
  slot.setAttribute("aria-label", `${label} ${item ? item.name : TH.v88.emptySlot}`);
  if (!item) {
    delete slot.dataset.item;
    return;
  }
  slot.dataset.item = item.itemTypeId;
  itemIcon(item.itemTypeId, slot, WORN_ICON.size, "v88-ico", WORN_ICON.prefer);
  if (!item.forgeLevel) return;
  const plus = document.createElement("span");
  plus.className = "v88-qty";
  plus.textContent = "+" + item.forgeLevel;
  slot.append(plus);
}
