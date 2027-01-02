// (G7.129 · แชมป์ 27 ธ.ค.) เครื่องหมาย ▲ มุมขวาล่างของช่อง: ใส่ได้ตอนนี้และดีกว่าชิ้นที่ใส่อยู่ (logic/gear-compare.ts upgrade)
// ใช้ในกระเป๋า คลัง และร้าน · รูปทรงและสีเดียวกับป้าย ▲ ในกล่องเทียบ · ผู้เรียกใส่ผลไว้ใน key ของช่อง จึงวาดเฉพาะเมื่อผลเปลี่ยน
import { TH } from "../logic/text-th.ts";

const STYLE_ID = "upclass-upgrade-mark-style";

function ensureStyle(): void {
  if (document.getElementById(STYLE_ID)) return;
  const s = document.createElement("style");
  s.id = STYLE_ID;
  s.textContent = `
.up-mark{position:absolute;right:1px;bottom:1px;z-index:4;box-sizing:border-box;width:20px;height:20px;border:2px solid #fffaec;border-radius:7px;background:#3f7a28;box-shadow:0 1px 3px #0008;pointer-events:none}
.up-mark::before{content:"";position:absolute;left:3px;top:4px;border:5px solid transparent;border-top-width:0;border-bottom:7px solid #fff}
.d2-slot-qty~.up-mark,.sta-slot>strong~.up-mark{bottom:19px}
/* (G7.202) ช่องร้านและคลังแคบกว่ากระเป๋า: ▲ เล็กลง อยู่ริมขวาระหว่างขีดระดับกับป้ายเลเวล ไม่ทับทั้งสองป้าย */
[data-grade]>.d2-slot-qty~.up-mark,.sta-slot[data-grade]>.up-mark,.sta-slot[data-grade]>strong~.up-mark{right:2px;bottom:33%;width:14px;height:14px;border-width:1px;border-radius:5px}
[data-grade]>.d2-slot-qty~.up-mark::before,.sta-slot[data-grade]>.up-mark::before{left:2px;top:3px;border-width:0 4px 5px}
.d2-card>.up-mark{right:auto;left:10px;bottom:auto;top:26px}
`;
  document.head.append(s);
}

export function upgradeMark(slot: HTMLElement): void {
  ensureStyle();
  const m = document.createElement("span");
  m.className = "up-mark";
  m.setAttribute("role", "img");
  m.setAttribute("aria-label", TH.compare.mark);
  slot.append(m);
}
