import type { CareerContext } from "./career-dialog.ts";
import { PortraitCareer, type PortraitJob } from "./portrait-career.ts";
import { firstClassNote, type PathJob } from "../logic/class-path.ts";

type JobId = "archer" | "drake" | "dragonbane" | "nightstalker" | "eclipse";
interface Job extends PortraitJob {
  id: JobId;
  from?: JobId;
  branch: "forest" | "dragon" | "night";
}

const jobs: Job[] = [
  {
    id: "archer", tier: 1, branch: "forest", name: "นักธนู", english: "Archer",
    place: "ชายป่าแสงอรุณ",
    story: "จากชายป่าที่ฝึกฟังเสียงลม นักธนูเลือกตามรอยเกล็ดมังกรขึ้นสู่ยอดเขา หรือแกะรอยเงาจันทร์เข้าไปในป่าลึก",
    portrait: [500, 520, 252, 193, 492],
  },
  {
    id: "drake", from: "archer", tier: 2, branch: "dragon", name: "พรานเกล็ดมังกร", english: "Drake Ranger",
    place: "หุบผามังกร",
    story: "พรานบนสันผาอ่านทิศลมจากเงาปีกเหนือหุบเขา เขาสวมเกราะเกล็ดสีน้ำเงินและประดับบ่าด้วยกะโหลกมังกรสีงาช้าง",
    portrait: [1254, 1254, 628, 463, 1187],
  },
  {
    id: "dragonbane", from: "drake", tier: 3, branch: "dragon", name: "จ้าวศรพิฆาตมังกร", english: "Dragonbane",
    place: "ยอดเขามังกรฟ้า",
    story: "เหนือทะเลเมฆ มังกรฟ้าขดตัวตามกระแสลม แสงจากดวงตาของมันสะท้อนบนเกราะบ่าและทอดยาวตลอดสายธนู",
    portrait: [1229, 1280, 620, 455, 1185],
  },
  {
    id: "nightstalker", from: "archer", tier: 2, branch: "night", name: "พรานรัตติกาล", english: "Nightstalker",
    place: "ป่าจันทร์เสี้ยว",
    story: "ใต้เงาปราสาท พรานในฮู้ดขลิบเงินกลืนไปกับกิ่งไม้ เหลือเพียงชายผ้าสีแดงที่ไหวปะปนกับใบเมเปิล",
    portrait: [1229, 1280, 611, 454, 1180],
  },
  {
    id: "eclipse", from: "nightstalker", tier: 3, branch: "night", name: "จ้าวศรสุริยคราส", english: "Eclipse Hunter",
    place: "วิหารสุริยคราส",
    story: "ยามแสงสุดท้ายลับขอบดวงอาทิตย์ พรานรัตติกาลปลดฮู้ดออก เผยตราสุริยคราสสีทองที่เข้าคู่กับคันธนูและผ้าคลุมขนนกดำ",
    portrait: [1254, 1254, 635, 461, 1190],
  },
];
/** (G5.84) ข้อมูลสายนักธนูให้หน้าเส้นทางอาชีพของ Novice (ui/class-path-page.ts) · คำอธิบาย = story เดิม */
export const ARCHER_PATH: readonly PathJob[] = jobs.map((j) => ({ id: j.id, name: j.name, english: j.english, tier: j.tier, ...(j.from ? { from: j.from } : {}), text: j.story }));
const paths = { dragon: "สายมังกร", night: "สายรัตติกาล" };
const title = "เส้นทางอาชีพนักธนู";
const art = (import.meta.env?.BASE_URL ?? "/") + "art/archer-career/";
const scenery = (tier: number) => art + (tier === 1 ? "woodland" : "kingdoms") + ".webp?v=5";
/** (G5.90) ภาพของหน้านี้ โหลดล่วงหน้าตอนเควสเลือกอาชีพเปิด */
export const ARCHER_CAREER_PICTURES = [scenery(1), scenery(2), ...jobs.map((j) => art + j.id + ".webp")];

export class ArcherCareer extends PortraitCareer<Job> {
  constructor(host: HTMLElement, deps: CareerContext) {
    super(host, deps, {
      title, jobs,
      label: job => job.branch === "forest" ? firstClassNote(deps.growth()?.jobId, "archer") : paths[job.branch],
      scenery: job => scenery(job.tier),
      portrait: job => art + job.id + ".webp",
    });
  }
}
