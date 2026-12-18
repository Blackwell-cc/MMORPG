import archer from "./archer.png?url";
import mage from "../../../art/proposals/mage-b-fit/idle.png?url";

type Job = "warrior" | "mage" | "archer";
type Card = Job | "extra";
const jobs = { warrior: "Warrior", mage: "Mage", archer: "Archer" };
const cards = document.querySelectorAll<HTMLButtonElement>("[data-card]");
const options = document.querySelectorAll<HTMLButtonElement>("[data-job]");
const choice = document.querySelector<HTMLElement>("#choice")!;
const enter = document.querySelector<HTMLButtonElement>("#enter")!;
const note = document.querySelector<HTMLParagraphElement>("#note")!;
const lab = document.querySelector<HTMLButtonElement>("#lab")!;
document.querySelector<HTMLImageElement>("#mage")!.src = mage;
document.querySelector<HTMLImageElement>("#archer")!.src = archer;
let card: Card = "warrior";
let extra: Job = "warrior";
let revision = 0;
const extraKey = (job: Job) => job !== "warrior" ? "upclass.extra.shared." + job : "upclass.extra.warrior";

function select(next: Card) {
  card = next;
  revision++;
  for (const b of cards) b.setAttribute("aria-pressed", String(b.dataset.card === card));
  for (const b of options) b.setAttribute("aria-pressed", String(b.dataset.job === extra));
  choice.hidden = card !== "extra";
  const job = card === "extra" ? extra : card;
  const exists = localStorage.getItem(extraKey(job));
  enter.querySelector("span")!.textContent = card !== "extra" ? "เข้าเกมด้วย " + jobs[job]
    : (exists ? "เข้าช่องสำรอง " : "สร้างตัวละคร ") + jobs[job];
  note.className = "";
  note.textContent = card === "extra"
    ? "มีช่องสำรองอาชีพละ 1 ช่อง · ตั้งชื่อเมื่อเข้าเกมครั้งแรก"
    : card === "archer" ? "คลิกมอนเพื่อล็อกเป้า · เดินและยิงต่อเนื่องได้ด้วย WASD" : card === "mage" ? "เล่นร่วมกับ Warrior ในแผนที่เดียวกัน · แยกเซฟตามตัวละคร" : "ใช้เซฟ Warrior เดิมบนเบราว์เซอร์นี้";
}

async function launch(target: Job | "lab") {
  const id = ++revision;
  note.className = "";
  note.textContent = "กำลังเชื่อมต่อเซิร์ฟเวอร์…";
  try {
    const reply = await fetch("/__playtest/" + target, { cache: "no-store" });
    if (id !== revision) return;
    if (reply.status !== 204) throw Error();
    const url = new URL(target === "archer" ? "/?archer=1" : target === "mage" ? "/?mage=1"
      : target === "lab" ? "/?port=28914" : "/?play=warrior", location.href);
    const port = reply.headers.get("X-Playtest-Port");
    if (port && target !== "lab") url.searchParams.set("port",port);
    if (card === "extra" && target !== "lab") {
      url.searchParams.set("slot", "picker-extra");
      localStorage.setItem(extraKey(target), "1");
    }
    location.assign(url);
  } catch {
    if (id !== revision) return;
    note.className = "error";
    note.textContent = "ห้อง " + (target === "lab" ? "Warrior Lv.10" : jobs[target]) + " ยังไม่เปิด · เปิดเซิร์ฟเวอร์แล้วลองอีกครั้ง";
  }
}

for (const button of cards) button.onclick = () => select(button.dataset.card as Card);
for (const button of options) button.onclick = () => { extra = button.dataset.job as Job; select("extra"); };
enter.onclick = () => launch(card === "extra" ? extra : card);
lab.onclick = () => launch("lab");
window.addEventListener("pageshow", () => select(card));
select("warrior");
