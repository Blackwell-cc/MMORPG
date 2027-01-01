// (G1.47) ปุ่มตรวจสอบชื่อ และบรรทัดผลใต้ช่องชื่อ · ใช้ร่วมกัน: หน้าสร้างตัวละคร การ์ดเปลี่ยนชื่อ และกล่องตั้งชื่อใหม่
import { nameCheckText, type NameCheckView } from "../logic/name-check.ts";
import "./name-check.css";

export class NameCheckLine {
  readonly button = document.createElement("button");
  readonly line = document.createElement("p");

  constructor(id: string, onCheck: () => void) {
    this.button.type = "button";
    this.button.className = "name-check";
    this.button.onclick = onCheck;
    this.line.id = id;
    this.line.className = "name-check-line";
    this.line.setAttribute("role", "status");
  }

  /** ระหว่างตรวจไม่ใช้ disabled: ปุ่มที่โฟกัสอยู่จะหลุดโฟกัส แล้วคีย์ไปถึงเกม (กดซ้ำไม่ส่งซ้ำอยู่แล้ว) */
  render(view: NameCheckView, o: { en?: boolean; max: number; locked: boolean }): void {
    this.button.textContent = o.en ? "Check name" : "ตรวจสอบชื่อ";
    this.button.disabled = o.locked;
    this.button.setAttribute("aria-disabled", String(o.locked || view.state === "checking"));
    this.line.textContent = nameCheckText(view, o.en === true, o.max);
    this.line.dataset.state = view.state;
  }
}
