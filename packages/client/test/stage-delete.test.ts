// (G1.29 · แชมป์ ทีม G 23 ธ.ค. 2026) หน้าเลือกตัวละคร: ลบตัวละคร แสงตอนชี้ และขอบจอกว้าง
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DeleteRequest, deleteAnswerStep, deleteProblemText, sameName, seatKey, selectAfterDelete } from "../playtest/stage-delete.ts";

type Character = { name: string; level: number; job: string };
type Slot = { slot: "main" | "extra" | "third"; character: Character | null };
const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const page = read("../playtest/character-stages.ts");
const css = read("../playtest/character-stages.css");

/** ของปลอมตามข้อตกลงกับทีม H (G1.28): delete-character {slot,name} → {ok:true,slots} | {ok:false,reason} */
function fakeAccount(start: Slot[], online = new Set<string>()) {
  let slots: Slot[] = structuredClone(start);
  const calls: { path: string; body: unknown }[] = [];
  const post = async (path: string, body: unknown) => {
    calls.push({ path, body });
    await new Promise((r) => setTimeout(r, 5));
    const { slot, name } = body as { slot: string; name: string };
    const row = slots.find((s) => s.slot === slot);
    if (!row?.character) return { ok: false, reason: "empty" };
    if (row.character.name !== name) return { ok: false, reason: "name-mismatch" };
    if (online.has(slot)) return { ok: false, reason: "online" };
    slots = slots.map((s) => (s.slot === slot ? { slot: s.slot, character: null } : s));
    return { ok: true, slots: structuredClone(slots) };
  };
  return { post, calls, get slots() { return slots; } };
}
const roster = (): Slot[] => [
  { slot: "main", character: { name: "Champ", level: 7, job: "novice" } },
  { slot: "extra", character: { name: "แชมป์น้อย", level: 2, job: "novice" } },
  { slot: "third", character: null },
];

test("G1.29 the delete button works only when the typed name matches the character", () => {
  assert.equal(sameName("Champ", "Champ"), true);
  assert.equal(sameName("  Champ ", "Champ"), true, "ช่องว่างหัวท้ายที่พิมพ์เกินไม่นับ");
  assert.equal(sameName("champ", "Champ"), false, "ตัวพิมพ์เล็กใหญ่ต้องตรง");
  assert.equal(sameName("Cham", "Champ"), false);
  assert.equal(sameName("", ""), false, "ช่องว่างกดลบไม่ได้");
  assert.equal(sameName("   ", "Champ"), false);
  assert.equal(sameName("แชมป์น้อย", "แชมป์น้อย"), true);
  assert.equal(sameName("Cafe\u0301", "Caf\u00e9"), true, "ตัวอักษรประกอบต่างลำดับถือว่าตรง (NFC)");
  const r = new DeleteRequest("main", "Champ");
  assert.equal(r.canSend("Champ"), true);
  assert.equal(r.canSend("Champ2"), false);
});

test("G1.29 a double click or double Enter sends one delete request; a wrong name sends none", async () => {
  const fake = fakeAccount(roster());
  const r = new DeleteRequest<Slot>("main", "Champ");
  assert.equal(await r.send("Chimp", fake.post), undefined);
  assert.equal(fake.calls.length, 0, "ชื่อไม่ตรงไม่ส่ง");
  const first = r.send("Champ", fake.post);
  assert.equal(r.sending, true, "ระหว่างรอ ปุ่มลบกดไม่ได้");
  assert.equal(r.canSend("Champ"), false);
  const second = r.send("Champ", fake.post);
  const [a, b] = await Promise.all([first, second]);
  assert.equal(fake.calls.length, 1, "ส่งครั้งเดียว");
  assert.deepEqual(fake.calls[0], { path: "delete-character", body: { slot: "main", name: "Champ" } });
  assert.equal(a?.kind, "deleted");
  assert.equal(b, undefined);
  assert.equal(r.sending, false);
});

test("G1.29 replies from H's interface become the right outcome", async () => {
  const online = fakeAccount(roster(), new Set(["extra"]));
  const busy = new DeleteRequest<Slot>("extra", "แชมป์น้อย");
  assert.deepEqual(await busy.send("แชมป์น้อย", online.post), { kind: "problem", reason: "online" });
  assert.equal(busy.canSend("แชมป์น้อย"), true, "ออกจากเกมแล้วลองใหม่ได้");

  const fake = fakeAccount(roster());
  const done = await new DeleteRequest<Slot>("main", "Champ").send(" Champ ", fake.post);
  assert.deepEqual(fake.calls[0]!.body, { slot: "main", name: "Champ" }, "ส่งชื่อที่ตัดช่องว่างแล้ว");
  assert.equal(done?.kind, "deleted");
  assert.deepEqual(done?.kind === "deleted" && done.slots.map((s) => s.character?.name ?? null), [null, "แชมป์น้อย", null]);

  const again = await new DeleteRequest<Slot>("main", "Champ").send("Champ", fake.post);
  assert.deepEqual(again, { kind: "empty" }, "ช่องที่ลบไปแล้ว (เช่นลบจากอีกแท็บ) = empty");

  const lied = await new DeleteRequest<Slot>("extra", "แชมป์น้อย").send("แชมป์น้อย", async () => ({ ok: false, reason: "name-mismatch" }));
  assert.deepEqual(lied, { kind: "problem", reason: "name-mismatch" });

  const down = new DeleteRequest<Slot>("main", "Champ");
  assert.deepEqual(await down.send("Champ", async () => { throw new Error("คำขอมากเกินไป กรุณารอสักครู่"); }), { kind: "failed", message: "คำขอมากเกินไป กรุณารอสักครู่" });
  assert.equal(down.canSend("Champ"), true, "เน็ตหลุดแล้วกดลองใหม่ได้");
  assert.deepEqual(await down.send("Champ", async () => ({ ok: true })), { kind: "failed" }, "ตอบผิดรูป (ไม่มี slots) ไม่ถือว่าลบแล้ว");
  assert.deepEqual(await down.send("Champ", async () => null), { kind: "failed" });
});

test("G1.29 an answer that arrives after the dialog was closed (Esc twice) still updates the page", async () => {
  // ลบสำเร็จ: ใช้ช่องใหม่เสมอ ไม่ว่ากล่องเปิดหรือปิด
  const fake = fakeAccount(roster());
  const r = new DeleteRequest<Slot>("main", "Champ");
  const pending = r.send("Champ", fake.post);
  const dialogOpen = false; // Esc สองครั้งระหว่างรอ: กล่องปิดไปแล้ว
  const outcome = (await pending)!;
  const step = deleteAnswerStep(outcome, dialogOpen, false);
  assert.equal(step.seats, "use");
  assert.deepEqual(step.seats === "use" && step.slots.map((s) => s.character?.name ?? null), [null, "แชมป์น้อย", null], "ช่องที่ลบว่างทันที");
  assert.deepEqual(deleteAnswerStep(outcome, true, false), step, "กล่องเปิดอยู่ก็ทำเหมือนกัน");
  assert.equal("page" in step && step.page, "ลบตัวละครแล้ว");
  const en = deleteAnswerStep(outcome, false, true);
  assert.equal("page" in en && en.page, "Character deleted");

  // ช่องว่างอยู่แล้ว: ขอรายชื่อใหม่และแจ้งในหน้า ทั้งกล่องเปิดและปิด
  for (const open of [true, false]) assert.deepEqual(deleteAnswerStep<Slot>({ kind: "empty" }, open, false), { seats: "refetch", page: "ช่องนี้ว่างอยู่แล้ว" });

  // ปัญหา: กล่องเปิด = ในกล่อง · กล่องปิด = ในหน้า ไม่เงียบ
  const online = { kind: "problem", reason: "online" } as const;
  assert.deepEqual(deleteAnswerStep<Slot>(online, true, false), { seats: "keep", dialog: "ตัวละครนี้ยังอยู่ในเกม ถ้าเพิ่งออกมา รอราว 1 นาทีแล้วลองใหม่", retypeName: false });
  assert.deepEqual(deleteAnswerStep<Slot>(online, false, false), { seats: "keep", page: "ตัวละครนี้ยังอยู่ในเกม ถ้าเพิ่งออกมา รอราว 1 นาทีแล้วลองใหม่" });
  assert.deepEqual(deleteAnswerStep<Slot>({ kind: "problem", reason: "name-mismatch" }, true, true), { seats: "keep", dialog: "The name does not match. Type it exactly as shown.", retypeName: true });
  assert.deepEqual(deleteAnswerStep<Slot>({ kind: "failed", message: "คำขอมากเกินไป กรุณารอสักครู่" }, false, false), { seats: "keep", page: "คำขอมากเกินไป กรุณารอสักครู่" });
  assert.deepEqual(deleteAnswerStep<Slot>({ kind: "failed", message: "Too many requests" }, false, true), { seats: "keep", page: "Could not delete the character. Try again." }, "อังกฤษไม่ใช้ข้อความไทยจากเซิร์ฟเวอร์");
  assert.deepEqual(deleteAnswerStep<Slot>({ kind: "failed" }, true, false), { seats: "keep", dialog: "ลบตัวละครไม่สำเร็จ กรุณาลองใหม่", retypeName: false });
});

test("G1.29 every reason has its own Thai and English text; online tells a player who just left to wait", () => {
  assert.equal(deleteProblemText("online", false), "ตัวละครนี้ยังอยู่ในเกม ถ้าเพิ่งออกมา รอราว 1 นาทีแล้วลองใหม่");
  const reasons = ["online", "name-mismatch", "empty", "something-new"];
  for (const en of [false, true]) {
    const texts = reasons.map((r) => deleteProblemText(r, en));
    assert.equal(new Set(texts).size, reasons.length, "ข้อความไม่ซ้ำกัน");
    for (const text of texts) assert.equal(/[ก-๙]/.test(text), !en, en ? "อังกฤษไม่มีตัวไทย" : "ไทยเป็นภาษาไทย");
  }
});

test("G1.29 after a delete the page keeps a sensible choice and redraws only the changed seat", () => {
  const before = roster();
  const after: Slot[] = [{ slot: "main", character: null }, before[1]!, before[2]!];
  assert.equal(selectAfterDelete(after, 0), 1, "ลบตัวที่เลือก → เลือกตัวที่เหลือ");
  assert.equal(selectAfterDelete(after, 1), 1, "ลบตัวอื่น → ยังเลือกตัวเดิม");
  const none: Slot[] = [{ slot: "main", character: null }, { slot: "extra", character: null }, { slot: "third", character: null }];
  assert.equal(selectAfterDelete(none, 1), 1, "ไม่เหลือตัวละคร → ช่องเดิม (ปุ่มกลายเป็นสร้างตัวละคร)");
  assert.equal(selectAfterDelete(none, 9), 2);
  assert.equal(selectAfterDelete([], 0), 0);
  assert.notEqual(seatKey(before[0]!), seatKey(after[0]!), "ช่องที่ลบวาดใหม่");
  assert.equal(seatKey(before[1]!), seatKey(structuredClone(after[1]!)), "ตัวที่ไม่ได้ลบไม่ต้องวาดภาพใหม่");
});

test("G1.29 the bin is its own button beside the slot button, on character seats only", () => {
  assert.match(page, /seat\.append\(button\);/);
  assert.match(page, /if\(slot\.character\)\{bin=document\.createElement\("button"\);bin\.type="button";bin\.className="stage-bin";[^\n]*seat\.append\(bin\);\}/);
  assert.doesNotMatch(page, /button\.append\(bin\)|stage-bin[^\n]*<\/button>/, "ไม่ซ้อนปุ่มในปุ่ม");
  // ข้อตกลงที่ e2e (tools/e2e/new-player.mjs) ใช้อยู่: .stage-slot[data-slot] .stage-name .stage-job aria-pressed
  assert.match(page, /button\.className="stage-slot";button\.dataset\.slot=slot\.slot;/);
  assert.match(page, /<strong class="stage-name"><\/strong><strong class="stage-name-new" aria-hidden="true"><\/strong><small class="stage-job"><\/small>/);
  assert.match(page, /b\.setAttribute\("aria-pressed",String\(i===selected\)\);/);
  assert.match(css, /\.stage-seat:is\(:hover,:focus-within,\.is-chosen\) \.stage-bin\{opacity:1;visibility:visible;/, "ขึ้นเฉพาะตัวที่เลือกหรือชี้");
  assert.match(css, /\.character-stages \.stage-bin\{[^}]*opacity:0;visibility:hidden;/, "ซ่อนแล้วกด Tab ไม่ไปถึง");
});

test("G1.29 the delete dialog: Cancel has focus first, Esc closes, Thai and English text, no reload after a delete", () => {
  assert.match(page, /<button type="button" class="stage-delete-cancel" autofocus><\/button><button type="submit" class="stage-delete-confirm" disabled><\/button>/);
  assert.match(page, /dialog\.showModal\(\);cancel\.focus\(\);/);
  // ยกเลิกอยู่หลังช่องชื่อในหน้าเว็บ: Tab จากยกเลิกต้องวนไปช่องชื่อ ไม่หลุดออกนอกกล่อง (เจอตอนตรวจในเบราว์เซอร์)
  assert.match(page, /const order=\[nameInput,cancel,confirm\]\.filter\(x=>!x\.disabled\);/);
  assert.match(page, /dialog\.addEventListener\("cancel",e=>\{if\(request\?\.sending\)e\.preventDefault\(\);\}\);/, "Esc ปิดได้ ยกเว้นระหว่างส่ง");
  assert.match(page, /t\("ลบแล้วเล่นตัวนี้ต่อไม่ได้","[^"]+"\)/);
  assert.match(page, /r\.send\(nameInput\.value,\(path,body\)=>accountPost<unknown>\(path,body\)\)/);
  // ผลที่ตอบกลับใช้เสมอแม้กล่องปิดไปแล้วระหว่างรอ (เดิม request!==r แล้วออกเลย ช่องค้างตัวที่ลบไปแล้ว)
  assert.match(page, /const open=request===r&&dialog\.open;\n\s*const step=deleteAnswerStep\(outcome,open,english\);/);
  assert.doesNotMatch(page, /request!==r/);
  assert.match(page, /buildSeats\(\);\n\s*if\(request===r&&dialog\.open\)dialog\.close\(\);\n\s*update\(\);say\(step\.page\);/);
  assert.match(page, /else \{update\(\);say\(step\.page\);if\(!document\.activeElement\|\|document\.activeElement===document\.body\)\(bins\[selected\]\?\?buttons\[selected\]\)\?\.focus\(\);\}/, "กล่องปิดแล้วและมีปัญหา = แจ้งในหน้า โฟกัสกลับที่ถัง");
  assert.doesNotMatch(page.slice(page.indexOf("const step=deleteAnswerStep")), /location\.(reload|assign)\(\)/, "ลบแล้วไม่รีโหลดหน้า");
});

test("G1.29 pointing and chosen light use CSS on the approved art only; breathing stops with reduced motion", () => {
  const pictures = [...new Set([...css.matchAll(/url\('([^']+)'\)/g)].map((m) => m[1]))];
  assert.deepEqual(pictures, ["/art/v62/fonts/Prompt-SemiBold.ttf", "/art/loading/character-stages.png"], "ไม่มีภาพใหม่");
  // (G9.117 เจ้าของสั่ง 29 ธ.ค. 2026) ภาพชัดเต็มจอ ไม่มีขอบเบลอ: จอกว้างขยายฉากจนเต็มความกว้าง ปุ่มและหัวเรื่องยึดขอบจอ
  assert.doesNotMatch(css, /blur\(/, "ไม่มีภาพเบลอ");
  const wide = css.slice(css.indexOf("@media(min-aspect-ratio:1778/1000){"));
  assert.match(wide, /\.character-stages\{--w:min\(100vw,236svh\);--over:calc\(var\(--w\)\*\.5625 - 100svh\);[^}]*width:var\(--w\);height:calc\(var\(--w\)\*\.5625\)/, "ฉากกว้างเต็มจอ");
  assert.match(wide, /\.stage-title\{top:calc\([^}]*var\(--cut-t\)\)\}/);
  assert.match(wide, /\.stage-enter\{[^}]*bottom:calc\(var\(--cut-b\)/, "ปุ่มเข้าเกมไม่หลุดจอเมื่อขอบล่างถูกตัด");
  assert.match(css, /\.character-stages\{position:relative;width:min\(100vw,177\.7778svh\);height:min\(100svh,56\.25vw\);/, "จอปกติ แท่นยังขนาดเดิม 16:9 ไม่ถูกตัด");
  assert.match(css, /\.stage-seat:is\(:hover,:focus-within\) \.stage-slot::before\{opacity:\.85\}\n\.stage-seat:is\(:hover,:focus-within\) \.stage-slot::after\{opacity:\.5\}/, "ชี้ = แสงบนแท่นและขอบแท่นครึ่งหนึ่ง");
  assert.match(css, /\.stage-seat\.is-chosen \.stage-slot::after\{opacity:1;/, "เลือก = วงแสงบนแท่นตลอด");
  assert.match(css, /\.stage-slots \.stage-seat:is\(:hover,:focus-within\) canvas\{translate:0 -2\.2%;filter:drop-shadow/, "ชี้ = ยกตัวและแสงตามเส้นตัว");
  assert.match(css, /\.stage-seat:not\(\.has-character\):is\(:hover,:focus-within\) \.stage-name-new\{display:block\}/, "ชี้ช่องว่าง = สร้างตัวละครใหม่");
  assert.match(css, /\.stage-figure canvas\{transform-origin:50% 94%;[^}]*animation:stage-breathe/, "หายใจจากเท้า");
  assert.match(css, /\.character-stages:has\(\.stage-message:not\(:empty\)\) header p\{opacity:0\}/, "ข้อความในหน้าไม่ซ้อนคำโปรย");
  const reduced = css.slice(css.indexOf("@media (prefers-reduced-motion:reduce)"));
  assert.match(reduced, /\.stage-figure canvas,\.stage-slot::after\{animation:none!important\}/);
  // กฎหรี่ตัวที่ไม่ได้เลือกต้องเบากว่ากฎชี้ ไม่งั้นชี้ตัวอื่นแล้วไม่มีแสง
  assert.match(css, /\.stage-slots:has\(:where\(\.is-chosen\.has-character\)\) \.stage-seat:not\(:where\(\.is-chosen\)\) canvas\{/);
});
