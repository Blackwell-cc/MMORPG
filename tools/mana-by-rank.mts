// (G4.49 แชมป์ 31 ธ.ค. 2026) คิดมานาตามระดับสกิลจากตารางสกิลจริง และพิมพ์ตาราง
//   node --import tsx tools/mana-by-rank.mts            ตารางทุกสกิล: ระดับ มานาเดิม เบา กลาง และแรงต่อมานา
//   node --import tsx tools/mana-by-rank.mts --data     เนื้อของ packages/shared/src/data/mana-ranks.ts (LIGHT และ MEDIUM)
//   node --import tsx tools/mana-by-rank.mts --md       ตารางแบบ markdown สำหรับเอกสารเสนอ
// กติกา: ระดับ 1 เท่าเดิม · ขึ้นไม่เกิน 1 ต่อระดับ · เลขเต็ม
//   เบา  ขึ้นเฉพาะระดับที่ความแรงต่อมานาไม่ลดจากระดับก่อนเลย · มานาขึ้นไม่เกินครึ่งของความแรงที่ขึ้น
//   กลาง ขึ้นเมื่อความแรงที่เพิ่มตั้งแต่ขึ้นมานาครั้งก่อนจ่ายไหว · มานาขึ้นไม่เกิน 70% ของความแรงที่ขึ้น
import { growth, manaSkills } from "../packages/shared/test/rules/mana-value.ts";

const E = 1e-9;
type Rule = { share: number; cap: number; strict: boolean };
const RULES: Record<"light" | "medium", Rule> = { light: { share: 0.5, cap: 1.5, strict: true }, medium: { share: 0.7, cap: 1.6, strict: false } };
/** กลางเท่านั้น: ท่าล่ามอนของ Mage และ Cleric เริ่มขึ้นช้ากว่า (ท่า 10 ระดับเริ่มที่ระดับ 6 · ท่า 5 ระดับเริ่มที่ระดับ 3)
 *  เพราะที่ Lv 10 สองอาชีพนี้จ่ายค่ายามานาราว 1 ใน 3 ของเหรียญอยู่แล้ว (จำลอง 3 รอบ) */
const LATE = ["mage541.fire.1", "mage541.ice.1", "mage541.lightning.1", "mage541.earth.1", "mage541.fire.2", "mage541.ice.2", "mage541.lightning.2", "mage541.earth.2", "cleric.lance", "cleric.verdict", "cleric.stream", "cleric.rupture"];
function costs(id: string, base: number, max: number, rule: Rule): number[] {
  const from = rule.strict || !LATE.includes(id) ? 2 : max === 10 ? 6 : 3;
  const out = [base];
  let paidAt = 1;
  for (let r = 2; r <= max; r++) {
    const now = out[r - 2]!, next = now + 1;
    const limit = base * Math.min(rule.cap, 1 + rule.share * (growth(id, 1, r) - 1));
    const up = r >= from && next <= limit + E && next / now <= growth(id, rule.strict ? r - 1 : paidAt, r) + E;
    if (up) paidAt = r;
    out.push(up ? next : now);
  }
  return out;
}
const list = manaSkills().map((s) => {
  const light = costs(s.id, s.base, s.max, RULES.light);
  // กลางไม่ถูกกว่าเบาที่ระดับไหนเลย
  return { ...s, light, medium: costs(s.id, s.base, s.max, RULES.medium).map((n, i) => Math.max(n, light[i]!)) };
});
/** แรงต่อมานาเทียบระดับ 1 = 100 */
const worth = (id: string, c: number[]) => c.map((n, i) => Math.round(100 * growth(id, 1, i + 1) * c[0]! / n));
const mode = process.argv[2];
if (mode === "--data") {
  for (const k of ["light", "medium"] as const) {
    console.log(`const ${k.toUpperCase()}: ManaTable = {`);
    for (const s of list) console.log(`  "${s.id}": [${s[k].join(", ")}],`);
    console.log("};");
  }
} else if (mode === "--md") {
  let job = "";
  for (const s of list) {
    if (s.job !== job) { job = s.job; console.log(`\n### ${job[0]!.toUpperCase()}${job.slice(1)}\n\n| สกิล | สูงสุด | ตอนนี้ | เบา: ทุกระดับ | กลาง: ทุกระดับ | แรงขึ้น (เท่า) | แรงต่อมานา เบา ทุกระดับ | แรงต่อมานา กลาง ทุกระดับ |\n| --- | ---: | ---: | --- | --- | ---: | --- | --- |`); }
    console.log(`| ${s.name} | ${s.max} | ${s.base} | ${s.light.join(" ")} | ${s.medium.join(" ")} | ${growth(s.id, 1, s.max).toFixed(2)} | ${worth(s.id, s.light).join(" ")} | ${worth(s.id, s.medium).join(" ")} |`);
  }
} else for (const s of list) {
  const dips = (c: number[]) => c.flatMap((n, i) => { if (!i) return []; const d = growth(s.id, i, i + 1) * c[i - 1]! / n; return d < 1 - E ? [Math.round(1000 * (1 - d)) / 10] : []; });
  console.log(s.id.padEnd(27), "เบา", s.light.join(" "), "ลด", dips(s.light).join(",") || "-", "| กลาง", s.medium.join(" "), "แรง/มานา", worth(s.id, s.medium).join(" "), "ลด%", dips(s.medium).join(",") || "-");
}
