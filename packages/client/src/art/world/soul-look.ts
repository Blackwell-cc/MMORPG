// (G7.219 แชมป์ 2 ม.ค. 2027 · เจ้าของสั่ง) ชุดที่ Soul Binder ใส่จริง บนโครงของ Soul Binder (art/soul)
// กฎเดียวกับทุกอาชีพ (class-costume.ts): หน้าและทรงผมเป็นของผู้เล่นเสมอ · ของทั่วไปและของแฟชั่นขึ้นบนตัว
// ช่องว่าง = ชุดเริ่มต้น · ชุดประจำอาชีพและชุด sb-gear-* วาดจากโครง Soul Binder เอง
import * as body from "../soul/body.ts";
import { classLayers } from "./class-costume.ts";
import { fittedHead, type CharacterHead } from "./character-look.ts";
import { outfitLayers } from "./outfit-layers.ts";
import { lookBits, type WornGear } from "../../logic/warrior-look.ts";

type Ctx = CanvasRenderingContext2D;
const known = new WeakMap<object, number>();

function wear(gear: WornGear, head?: CharacterHead) {
  let bits = known.get(gear);
  if (bits === undefined) known.set(gear, bits = lookBits(gear));
  const layers = classLayers(outfitLayers({}, bits, head?.key), bits);
  return { layers, customHead: fittedHead(head, layers, "hood") };
}
export const warm = body.warm;
export const ready = body.ready;
export function draw(c: Ctx, gear: WornGear, p: { look: { head?: CharacterHead } }, now: number, calm: boolean, x: number, y: number) {
  return body.draw(c, gear, p, now, calm, x, y, wear(gear, p.look.head));
}
export function portrait(c: Ctx, gear: WornGear, head?: CharacterHead) {
  return body.portrait(c, gear, wear(gear, head));
}
