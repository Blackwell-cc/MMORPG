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
    story: "บนสันผา พรานเกล็ดมังกรอ่านทิศลมจากเงาปีกเหนือหุบเขา เขาปักเท้าให้มั่นแล้วน้าวธนูกระดูกมังกรจนสุดสาย",
    portrait: "contain",
  },
  {
    id: "dragonbane", from: "drake", tier: 3, branch: "dragon", name: "จ้าวศรพิฆาตมังกร", english: "Dragonbane",
    place: "ยอดเขามังกรฟ้า",
    story: "เหนือทะเลเมฆ มังกรฟ้าขดตัวตามกระแสลม แสงจากดวงตาของมันสะท้อนบนเกราะบ่าและทอดยาวตลอดสายธนู",
    portrait: "contain",
  },
  {
    id: "nightstalker", from: "archer", tier: 2, branch: "night", name: "พรานรัตติกาล", english: "Nightstalker",
    place: "ปราสาทใต้แสงจันทร์",
    story: "ใต้เงาปราสาท พรานในฮู้ดจันทร์เสี้ยวประคองหน้าไม้แนบตัว มีเพียงชายผ้าสีแดงที่ไหวตามลม",
    portrait: "contain",
  },
  {
    id: "eclipse", from: "nightstalker", tier: 3, branch: "night", name: "จ้าวศรสุริยคราส", english: "Eclipse Hunter",
    place: "วิหารสุริยคราส",
    story: "ยามแสงสุดท้ายลับขอบดวงอาทิตย์ พรานรัตติกาลปลดฮู้ดออก เผยตราสุริยคราสสีทองเหนือผ้าคลุมขนนกดำ เขากางหน้าไม้คู่ออกราวกับปีกกา",
    portrait: "contain",
  },
];
/** (G5.84) ข้อมูลสายนักธนูให้หน้าเส้นทางอาชีพของ Novice (ui/class-path-page.ts) · คำอธิบาย = story เดิม */
export const ARCHER_PATH: readonly PathJob[] = jobs.map((j) => ({ id: j.id, name: j.name, english: j.english, tier: j.tier, ...(j.from ? { from: j.from } : {}), text: j.story }));
const paths = { dragon: "สายมังกร", night: "สายรัตติกาล" };
const title = "เส้นทางอาชีพนักธนู";
const art = (import.meta.env?.BASE_URL ?? "/") + "art/archer-career/";
const scenery = (tier: number) => art + (tier === 1 ? "woodland.webp?v=5" : "dragon-eclipse.webp");
const portrait = (job: Job) => art + job.id + (job.tier === 1 ? ".webp" : ".webp?v=dragon-eclipse");
/** (G5.90) ภาพของหน้านี้ โหลดล่วงหน้าตอนเควสเลือกอาชีพเปิด */
export const ARCHER_CAREER_PICTURES = [scenery(1), scenery(2), ...jobs.map(portrait)];

export class ArcherCareer extends PortraitCareer<Job> {
  constructor(host: HTMLElement, deps: CareerContext) {
    super(host, deps, {
      title, jobs,
      label: job => job.branch === "forest" ? firstClassNote(deps.growth()?.jobId, "archer") : paths[job.branch],
      scenery: job => scenery(job.tier),
      portrait,
    });
  }
}
