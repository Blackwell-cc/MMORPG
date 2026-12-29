import { firstClassNote, type PathJob } from "../logic/class-path.ts";
import type { CareerContext } from "./career-dialog.ts";
import { PortraitCareer, type PortraitJob } from "./portrait-career.ts";
import "./assassin-career.css";

type AssassinJob = PortraitJob & {
  branch: "assassin" | "gale" | "venom";
  backdrop: string;
};

const jobs: AssassinJob[] = [
  {
    id: "assassin", tier: 1, branch: "assassin", name: "นักฆ่า", english: "Assassin",
    backdrop: "rooftops", place: "หลังคานครจันทร์แดง",
    story: "นักฆ่าฝึกย่องผ่านหลังคาเรือนใต้แสงจันทร์ เมื่อชำนาญมีดคู่แล้ว เขาเลือกได้ว่าจะตามวิหคขึ้นสู่ยอดผา หรือเลื้อยผ่านเงาไม้ไปกับอสรพิษ",
    portrait: [1039, 1514, 556, 450, 1440],
  },
  {
    id: "gale-dancer", from: "assassin", tier: 2, branch: "gale", name: "นักระบำวายุ", english: "Gale Dancer",
    backdrop: "swallow", place: "ผานางแอ่น",
    story: "บนสะพานเชือกเหนือหุบเขา นักระบำวายุฝึกเปลี่ยนทิศกลางก้าวตามปีกนางแอ่น พู่แดงข้างหน้ากากบอกทิศลมก่อนมีดขนนกทั้งสองจะตวัดผ่าน",
    portrait: [627, 627, 337, 233, 597],
  },
  {
    id: "tempest-reaper", from: "gale-dancer", tier: 3, branch: "gale", name: "จ้าวพายุสังหาร", english: "Tempest Reaper",
    backdrop: "falcon", place: "ยอดเขาเนตรพายุ",
    story: "ที่ใจกลางพายุ เขาหลอมหน้ากากวิหคเป็นปีกเงิน เก็บพู่แดงเดิมไว้ข้างขมับ ทุกครั้งที่ขยับมีดกรงเล็บ ใบมีดวายุจะหมุนตามจังหวะร่ายรำ",
    portrait: [627, 627, 311, 228, 597],
  },
  {
    id: "shadow-fang", from: "assassin", tier: 2, branch: "venom", name: "เขี้ยวอำมหิต", english: "Shadow Fang",
    backdrop: "viper", place: "ซากวิหารอสรพิษ",
    story: "เขี้ยวอำมหิตซ่อนตัวอยู่ใต้เงาไผ่ เฝ้าดูงูม่วงรอจังหวะฉก พิษในขวดข้างเอวไหลลงร่องมีดทั้งสองก่อนเขาก้าวออกจากเงา",
    portrait: [627, 627, 327, 209, 600],
  },
  {
    id: "venom-sovereign", from: "shadow-fang", tier: 3, branch: "venom", name: "จ้าวพิษทมิฬ", english: "Venom Sovereign",
    backdrop: "cobra", place: "ตำหนักนาคราชทอง",
    story: "เกราะงูม่วงบนบ่าเปลี่ยนเป็นงูเห่าทอง ดวงตาสีเขียวและปอยผมขาวยังเผยตัวตนของเขี้ยวอำมหิตใต้หน้ากากใหม่ ไอพิษสีม่วงเลื้อยตามคมมีดมรกตทั้งคู่",
    portrait: [627, 627, 302, 198, 601],
  },
];

export const ASSASSIN_PATH: readonly PathJob[] = jobs.map(({id,name,english,tier,from,story}) => ({ id,name,english,tier,...(from ? {from} : {}),text:story }));
const branch = { gale: "สายวายุสังหาร", venom: "สายพิษทมิฬ" };
const art = (import.meta.env?.BASE_URL ?? "/") + "art/assassin-career/";

export const ASSASSIN_CAREER_PICTURES = jobs.flatMap(j => [art + j.id + ".webp", art + j.backdrop + ".webp"]);

export class AssassinCareer extends PortraitCareer<AssassinJob> {
  constructor(host: HTMLElement, deps: CareerContext) {
    super(host, deps, {
      title: "เส้นทางอาชีพนักฆ่า", jobs,
      label: job => job.branch === "assassin" ? firstClassNote(deps.growth()?.jobId,"assassin") : branch[job.branch],
      scenery: job => art + job.backdrop + ".webp",
      portrait: job => art + job.id + ".webp",
    });
  }
}
