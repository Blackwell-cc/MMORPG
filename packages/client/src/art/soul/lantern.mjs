import { byId, recallDamage, vesselCapacity, vesselBonus } from "@upclass/shared/data/soul-plan.mjs";
export function lantern(ui, art, ranks) {
  const cell = ui.dt.cast.parentElement;
  const open = document.createElement("button");
  open.className = "soul-open";
  open.type = "button";
  open.title = "ดูวิธีเก็บและใช้วิญญาณ";
  open.setAttribute("aria-label", open.title);
  open.setAttribute("aria-haspopup", "dialog");
  open.textContent = "?";
  cell.append(open);
  cell.addEventListener("click", (e) => {
    if (e.target !== open) open.click();
  });
  const dialog = document.createElement("dialog");
  dialog.className = "lantern";
  dialog.setAttribute("aria-labelledby", "lantern-title");
  document.body.append(dialog);
  dialog.innerHTML = `
 <header><i></i><div><small>Soul Binder · ความสามารถประจำอาชีพ</small>
 <h2 id="lantern-title">ตะเกียงกักวิญญาณ</h2></div>
 <button type="button" aria-label="ปิดคำอธิบาย">×</button></header>
 <section>

 <b>เก็บวิญญาณ</b>
 <dl><dt>ผู้เล่นกำจัดมอนทั่วไป</dt><dd>+1 ดวง</dd>
 <dt>บริวารกำจัดมอน</dt><dd>0 ดวง</dd>
 <dt>ผู้เล่นกำจัดบอส</dt><dd>เติมเต็ม</dd></dl>
 <p>โจมตีปกติครบ 3 จังหวะโดนเป้า รับ 1 ดวง ทุก 4 วิ · วิญญาณไล่ล่าโดนเป้า รับ 1 ดวง</p>
 <b>ลองปรับจำนวนวิญญาณ</b>
 <div class="orbs"></div>
 <label><input aria-label="จำนวนวิญญาณจำลอง" type="range" min="0" step="1"><output></output></label>
 <dl><dt>มือจากสุสาน · เสี้ยวจันทร์โลหิต · วิญญาณไล่ล่า</dt><dd>ไม่ใช้</dd>
 <dt>ผู้เฝ้าสุสาน · คมเกี่ยววิญญาณ</dt><dd>1 ดวง</dd>
 <dt>โคมคร่าวิญญาณ</dt><dd>1 ดวง</dd>
 <dt>ปราการกระดูก · คมเคียวทมิฬ</dt><dd>2 ดวง</dd>
 <dt>วิญญาณหวนคืน</dt><dd>${byId.recall.cost} ดวง</dd></dl>
 <div class="total" aria-live="polite"></div>
 <p>ตะเกียงเริ่มต้นจุ 5 ดวง อัปภาชนะอนันต์เพิ่มได้ถึง 10 ดวง</p>
 </section>`;
  dialog.querySelector("header i").setAttribute("style", "background-image:url(" + art + ")");
  const range = dialog.querySelector("input");
  const paint = () => {
    const plan = ranks(), n = Number(range.value), cap = Number(range.max);
    const rank = plan.recall || 1;
    const sum = recallDamage(rank);
    dialog.querySelector("output").textContent = n + " / " + cap + " ดวง";
    dialog.querySelector(".orbs").innerHTML = Array.from({ length: cap }, (_, i) => i < n ? '<i class="full"></i>' : "<i></i>").join("");
    dialog.querySelector(".total").textContent = n < byId.recall.cost ? "เก็บอีก " + (byId.recall.cost - n) + " ดวงเพื่อใช้วิญญาณหวนคืน" : "ตัวอย่าง " + byId.recall.name + " Lv." + rank + " รวม " + sum + "% สองทาง · โบนัสภาชนะ +" + vesselBonus(plan.vessel, n) + "%";
  };
  range.oninput = paint;
  open.onclick = () => {
    range.max = String(vesselCapacity(ranks().vessel));
    range.value = range.max;
    paint();
    dialog.showModal();
  };
  dialog.querySelector("button").onclick = () => dialog.close();
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) dialog.close();
  });
}
