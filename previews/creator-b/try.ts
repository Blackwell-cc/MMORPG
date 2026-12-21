import { NameScreen } from "../../packages/client/src/ui/name-screen.ts";
import { NameFlow, randomName } from "../../packages/client/src/logic/player-name.ts";
import { slotNames, armor } from "../../packages/client/src/ui/creator-art.ts";
const flow = new NameFlow();
const screen = new NameScreen(document.body, flow, {
  onRandom() {
    flow.setText(randomName(flow.text));
    screen.render();
  },
  onSubmit() {
    const draft = flow.submit(() => "preview");
    if (draft) {
      const en = screen.creator.en;
      const d = document.querySelector("dialog")!;
      const copy = screen.el.querySelector(".nm-preview canvas") as HTMLCanvasElement;
      d.querySelector("img")!.src = copy.toDataURL();
      d.querySelector("strong")!.textContent = draft.name + " · " + screen.creator.selection.style;
      d.querySelector("p")!.textContent = en
        ? "Offline preview · No character created"
        : "ภาพทดลองในเครื่อง ยังไม่ได้สร้างตัวละครบนเซิร์ฟเวอร์";
      d.querySelector("button")!.textContent = en ? "Back to editor" : "กลับไปปรับแต่ง";
      flow.phase = "editing";
      d.showModal();
    }
    screen.render();
  },
});
// Keep the comparison renderer on a single raster backend across repeated readbacks.
if(location.hash==="#rigTest")screen.el.querySelector("canvas")!.getContext("2d",{willReadFrequently:true});
flow.required({ current: "Aster", maxLength: 16 });
screen.render();

const parts = document.createElement("dialog");
document.body.append(parts);
parts.className = "sheet";
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && parts.open) parts.close();
});
screen.creator.inspect(() => {
  const { en, selected, rear } = screen.creator;
  if (!selected || !rear) return;
  const labels = en ? ["Back", "Face", "Bangs", "Crown", "Locks"] : ["ผมหลัง", "ใบหน้าฐาน", "ผมหน้า", "ผมบน", "ปอยผม"];
  parts.replaceChildren();
  const title = document.createElement("h3");
  title.textContent = (en ? "Equipment layers" : "ชิ้นส่วนที่ใช้ประกอบ") + " · " + selected.id;
  const group = document.createElement("div");
  group.style.cssText = "display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-bottom:16px";
  parts.append(title, group);
  slotNames.forEach((slot, i) => {
    const tile = slot === "back" ? rear : selected;
    const img = tile.part(slot);
    if (!img) return;
    const cell = document.createElement("div");
    const canvas = document.createElement("canvas");
    canvas.width = img.width;
    canvas.height = img.height;
    canvas.style.cssText =
      "width:min(15vw,240px);display:block;margin-top:8px;border-radius:8px;background:repeating-conic-gradient(#ddd 0 25%,#fff 0 50%) 0/22px 22px";
    if (innerWidth < 700) canvas.style.width = "31vw";
    canvas.getContext("2d")!.drawImage(img, 0, 0);
    cell.textContent = labels[i] + " · " + (slot === "face" ? tile.id[0] : tile.id);
    cell.append(canvas);
    group.append(cell);
  });
  const close = document.createElement("button");
  close.textContent = en ? "Back" : "กลับ";
  close.onclick = () => parts.close();
  parts.append(close);
  parts.showModal();
});

if (location.hash === "#rigTest") {
  // Test bridge for this offline document only.
  Object.assign(window, {
    previewJob: (job: "warrior" | "mage" | "archer") => screen.creator.setClass(job),
    checkPoses: async () => {
      const rig = await armor();
      const el = document.createElement("canvas");
      el.width = 450;
      el.height = 520;
      let count = 0;
      for (const button of screen.el.querySelectorAll<HTMLButtonElement>(".nm-grid button")) {
        button.click();
        for (const left of [true, false])
          for (const action of ["idle", "walk", "rise"] as const) {
            for (const time of [0, 180, 440, 720]) {
              for (const band of [false, true]) {
                screen.creator.selected!.draw(el, rig, false, left, new Set(), band, action, time);
                count++;
              }
            }
          }
      }
      return count;
    },
  });
}
