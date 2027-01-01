import { CLERIC_ADVANCE_LEVEL } from "@upclass/shared/data/cleric-advance.ts";
import { firstClassNote } from "../logic/class-path.ts";
import type { CareerContext } from "./career-dialog.ts";
import { PortraitCareer, type PortraitJob } from "./portrait-career.ts";
import "./cleric-career.css";

type ClericJob = PortraitJob & {
  branch: "cleric" | "dawn" | "fallen";
  backdrop: string;
};

const jobs: ClericJob[] = [
  {
    id: "cleric", tier: 1, branch: "cleric", name: "ครีลิก", english: "Cleric",
    backdrop: "chapel", place: "โบสถ์เนินระฆัง",
    story: "ใต้หอระฆังเล็ก ๆ ครีลิกเรียนรู้คำสวดแรกเพื่อรักษาผู้บาดเจ็บ วันหนึ่งเขาพบหน้ากระดาษที่ถูกฉีกออกจากคัมภีร์ บนนั้นมีคำสวดเดียวกันเขียนย้อนจากท้ายไปต้น",
    portrait: [840, 960, 355, 315, 919],
  },
  {
    id: "dawn-bishop", from: "cleric", tier: 2, branch: "dawn", name: "บิชอปแห่งรุ่งอรุณ", english: "Dawn Bishop",
    backdrop: "rose-window", place: "มหาวิหารแสงแรก",
    story: "เมื่อแสงแรกส่องผ่านกระจกสี บิชอปจะชูคทาปีกขาวรับแสงไว้ในผลึก แล้วร่ายพรแผ่ไปถึงสหายทั้งกลุ่ม เพื่อสมานแผลและชำระคำสาป",
    portrait: [640, 590, 331, 201, 573],
  },
  {
    id: "seraph-saint", from: "dawn-bishop", tier: 3, branch: "dawn", name: "นักบุญเซราฟ", english: "Seraph Saint",
    backdrop: "sky-gate", place: "ประตูสวรรค์",
    story: "ปีกที่เคยประดับหัวคทาคลี่ออกกลางหลังนักบุญเซราฟ เมื่อเขาเปิดคัมภีร์ แสงจากประตูสวรรค์จะโอบล้อมสหายและนำผู้ล้มลงกลับสู่สนามรบ",
    portrait: [640, 590, 321, 201, 571],
  },
  {
    id: "apostate", from: "cleric", tier: 2, branch: "fallen", name: "นักบวชนอกรีต", english: "Apostate",
    backdrop: "ruins", place: "ซากวิหารจันทร์โลหิต",
    story: "นักบวชนอกรีตเอ่ยคำสวดย้อนกลับในซากวิหาร ดวงตาบนปกคัมภีร์พลันลืมขึ้น ทุกครั้งที่เขาสาปศัตรู ตะเกียงบนคทาจะดึงพลังชีวิตของเหยื่อมาหล่อเลี้ยงผู้ร่าย",
    portrait: [640, 664, 329, 209, 611],
  },
  {
    id: "dread-pontiff", from: "apostate", tier: 3, branch: "fallen", name: "สังฆราชทมิฬ", english: "Dread Pontiff",
    backdrop: "eclipse", place: "บัลลังก์คราส",
    story: "ใต้เงาคราส ตะเกียงดวงเดิมกลายเป็นกรงวิญญาณ สังฆราชทมิฬเปิดผนึกคัมภีร์เพื่อปล่อยวิญญาณที่กักไว้ ให้คำสาปแตกกระจายจากศัตรูตัวหนึ่งไปสู่ทั้งฝูง",
    portrait: [640, 664, 338, 229, 612],
  },
];

export const CLERIC_PATH = jobs.map(({id,name,english,tier,from,story}) => ({ id,name,english,tier,...(from ? {from} : {}),text:story }));
const labels = { cleric: "อาชีพปัจจุบัน", dawn: "สายศรัทธา", fallen: "สายนอกรีต" };
const art = (import.meta.env?.BASE_URL ?? "/") + "art/cleric-career/";

export class ClericCareer extends PortraitCareer<ClericJob> {
  constructor(host: HTMLElement, context: CareerContext) {
    super(host, context, {
      title: "เส้นทางอาชีพครีลิก", jobs,
      label: job => {
        const g=context.growth();
        if(job.branch==="cleric")return g?.clericPath ? "อาชีพพื้นฐาน" : firstClassNote(g?.jobId,"cleric");
        if(job.tier!==2)return labels[job.branch];
        if(g?.clericPath===job.id)return "สายที่เลือกถาวร";
        return labels[job.branch]+" · Lv. "+CLERIC_ADVANCE_LEVEL+" / Job "+CLERIC_ADVANCE_LEVEL;
      },
      scenery: job => art + job.backdrop + ".webp",
      portrait: job => art + job.id + ".webp",
    });
  }
}
