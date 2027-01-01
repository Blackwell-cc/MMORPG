// (G1.49 แชมป์) ชื่อครึ่งไทยครึ่งอังกฤษถูกอ่านเป็นไทยล้วนก่อนตรวจ
import { test } from "node:test";
import assert from "node:assert/strict";
import { newNameProblem, unfitName } from "../../src/naming/bad-names.ts";
import { thaiReadings } from "../../src/naming/mixed-script.ts";

const list = (text: string) => text.split(" ");

test("G1.49 คำต้องห้ามที่เขียนปนสองภาษาไม่ผ่าน ทั้งตามเสียง หน้าตา และแทรกตัวอังกฤษคั่น", () => {
  for (const name of list("Adมินใจดี แอดMin Aดมิน แAดมิน Gเอ็มจ้า จีM Gmใจดี แอดมีน แอดมีนใจดี แอ๊ดมีนใจดี แอ๋ดมิน แอดดมีน แอดดี้มีน จีเอม จิเอ็มใจดี หssม หsรม lหี้ย คxวย เหxี้ย เหlี้ย คVวย มัuโง่ คwย hี เยd แอDมิน AddมินNgo NgoแอดMeen แอดMinNgoo")) {
    assert.match(newNameProblem(name) ?? "", /^(not-allowed|bad-chars)$/, name);
    assert.equal(unfitName(name), true, name);
  }
});

test("G1.49 ชื่อดีที่มีสองภาษายังใช้ได้", () => {
  for (const name of list(
    "พี่Max น้องAdam มังกรX เสือV2 เจ้าGoku หมีMini นักรบOmega สายฟ้าZ ดาวLuna จีเอมมี่ เอมอร จิมมี่ น้องAdele พ่อMin แม่Ming ซามูไรX สมชายS เด็กGenZ ครูAom Sใหญ่ คนมีG ทีมA พายุSu ตาOak สีXดา เจ้าหญิงA ดอกไม้S กาYกี เก่งOสุด ขาวVดำ เสือAสิงห์",
  ))
    assert.equal(newNameProblem(name), undefined, name);
});

test("G1.49 ชื่อภาษาเดียวไม่ถูกอ่านเพิ่ม", () => {
  for (const name of ["dragon", "มังกร", "มังกร99", "龍", "max99"]) assert.deepEqual(thaiReadings(name), [], name);
});
