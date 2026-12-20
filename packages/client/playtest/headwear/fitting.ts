import { MageArt } from "../../src/art/world/mage-art.ts";
import { ArcherArt } from "../../src/art/world/archer-art.ts";
import type { WorldImages } from "../../src/art/world/assets.ts";
import { fitting, hats, type Hat } from "./layers.ts";
const names = { wizard: "หมวกเมจ", steel: "หมวกเหล็ก", hood: "ฮู้ด", bare: "ทรงเดิม" };
const roles = ["Mage", "Warrior", "Archer"];
const jobs = ["M08:9:0", "M01:3:0", "F05:3:0"];
const mage = new MageArt(),
  archer = new ArcherArt();
mage.set("lab", true);
archer.set("lab", true);
const canvas = document.querySelector("canvas")!,
  c = canvas.getContext("2d")!;
const img = {} as WorldImages;
let reverse = false;
let selected: Hat | "all" = "all";
async function load() {
  const art = { rig: "v99g/rig.png", idle: "v62/warrior/idle.png", wolfShield: "v93-extra/azure-wolf-shield.png" };
  await Promise.all(
    Object.entries(art).map(async ([id, path]) => {
      const el = new Image();
      el.src = "/art/" + path;
      await el.decode();
      img[id as keyof WorldImages] = el;
    }),
  );
  const looks = await Promise.all(jobs.map((job) => fitting(job)));
  function render() {
    const grid = selected === "all";
    const w = 512,
      h = grid ? 332 : 642;
    canvas.width = w * 3;
    canvas.height = 60 + (grid ? h * 3 : h);
    c.imageSmoothingQuality = "high";
    c.textAlign = "center";
    c.font = "bold 32px Tahoma, sans-serif";
    c.fillStyle = "#103f37";
    c.fillRect(0, 0, canvas.width, 60);
    let ready = true;
    for (const [j, look] of looks.entries()) {
      for (const [k, hat] of (selected === "all" ? hats : [selected]).entries()) {
        const x = (grid ? k : j) * w,
          y = 60 + (grid ? j : 0) * h;
        if (y === 60) {
          c.fillStyle = "#ffe6b2";
          c.fillText(grid ? names[hat] : roles[j]!, x + w / 2, 42);
        }
        c.fillStyle = "#c39252";
        c.fillRect(x, y, w, h);
        const paper = c.createRadialGradient(x + w / 2, y + h * 0.52, 4, x + w / 2, y + h * 0.52, w * 0.78);
        paper.addColorStop(0, "#fffaf0");
        paper.addColorStop(1, "#f6e4c4");
        c.fillStyle = paper;
        c.fillRect(x, y, w - 1, h - 1);
        c.save();
        c.beginPath();
        c.rect(x, y, w - 1, h - 1);
        c.clip();
        c.translate(x + w / 2, y + (grid ? 0 : 22));
        c.scale(reverse ? -1 : 1, 1);
        c.scale(grid ? 1.27 : 1.15, grid ? 1.27 : 1.15);
        c.translate(j === 2 ? -194 : -204, grid ? -57 : 0);
        const head = look(hat);
        const done = j === 2 ? archer.drawPortrait(c, img, 0, head) : mage.drawPortrait(c, img, 0, j === 0, head);
        if (!done) ready = false;
        c.restore();
      }
    }
    document
      .querySelectorAll<HTMLButtonElement>("button[data-hat]")
      .forEach((btn) => btn.setAttribute("aria-pressed", String(btn.dataset.hat === selected)));
    document.querySelector("#mirror")!.setAttribute("aria-pressed", String(reverse));
    if (!ready) setTimeout(render, 100);
    else canvas.dataset.ready = "yes";
  }
  document.querySelectorAll<HTMLButtonElement>("button[data-hat]").forEach(
    (btn) =>
      (btn.onclick = () => {
        selected = btn.dataset.hat as Hat | "all";
        render();
      }),
  );
  document.querySelector<HTMLButtonElement>("#mirror")!.onclick = () => {
    reverse = !reverse;
    render();
  };
  render();
}
void load();
