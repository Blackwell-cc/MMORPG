import { firstClassNote, type PathJob } from "../logic/class-path.ts";
import type { CareerContext } from "./career-dialog.ts";
import { PortraitCareer, type PortraitJob } from "./portrait-career.ts";
import "./mage-career.css";

interface MageJob extends PortraitJob {
  branch: "academy" | "frostfire" | "thunderstone";
}

const jobs: MageJob[] = [
  { id: "mage", tier: 1, branch: "academy", name: "นักเวท", english: "Mage", portrait: [512, 512, 256, 198, 488],
    place: "พื้นฐานเวททั้งสี่ธาตุ", story: "ฝึกใช้คทาและตำราเวท ควบคุมพลังไฟ น้ำแข็ง สายฟ้า และดิน ก่อนเลือกสายเชี่ยวชาญ" },
  { id: "frostfire", from: "mage", tier: 2, branch: "frostfire", name: "จอมเวทเพลิงเหมันต์", english: "Frostfire Mage", portrait: [512, 512, 225, 165, 445],
    place: "ไฟและน้ำแข็ง", story: "ผสานพลังไฟและน้ำแข็ง เน้นคอมโบเวทและกวาดศัตรูเป็นกลุ่ม" },
  { id: "frostfire-archmage", from: "frostfire", tier: 3, branch: "frostfire", name: "จ้าวเวทอัคคีเหมันต์", english: "Frostfire Archmage", portrait: [512, 512, 225, 166, 448],
    place: "ไฟและน้ำแข็งขั้นสูง", story: "เชี่ยวชาญเพลิงและเหมันต์ขั้นสูง ต่อยอดคอมโบและพลังทำลายล้างเป็นวงกว้าง" },
  { id: "thunderstone", from: "mage", tier: 2, branch: "thunderstone", name: "จอมเวทอัสนีพิภพ", english: "Thunderstone Mage", portrait: [512, 512, 256, 154, 450],
    place: "สายฟ้าและดิน", story: "ผสานสายฟ้าและดิน เน้นควบคุมสนามและโจมตีจุดอ่อนด้วยพลังเวท" },
  { id: "skyshatter", from: "thunderstone", tier: 3, branch: "thunderstone", name: "จ้าวเวททลายฟ้าดิน", english: "Skyshatter Archmage", portrait: [512, 512, 246, 154, 449],
    place: "สายฟ้าและดินขั้นสูง", story: "เชี่ยวชาญอัสนีและพิภพขั้นสูง ต่อยอดแรงปะทะ การควบคุมพื้นที่ และการโจมตีรุนแรง" },
];

export const MAGE_PATH: readonly PathJob[] = jobs.map(({id,name,english,tier,from,story}) => ({ id,name,english,tier,...(from ? {from} : {}),text:story }));
const branch = { frostfire: "สายเพลิงเหมันต์", thunderstone: "สายอัสนีพิภพ" };
const art = (import.meta.env?.BASE_URL ?? "/") + "art/mage-career/";

export const MAGE_CAREER_PICTURES = jobs.flatMap(j => [art + j.id + ".webp", art + j.id + "-scene.webp"]);

export class MageCareer extends PortraitCareer<MageJob> {
  constructor(host: HTMLElement, deps: CareerContext) {
    super(host, deps, {
      title: "เส้นทางอาชีพนักเวท", jobs,
      label: job => job.branch === "academy" ? firstClassNote(deps.growth()?.jobId,"mage") : branch[job.branch],
      scenery: job => art + job.id + "-scene.webp",
      portrait: job => art + job.id + ".webp",
    });
  }
}
