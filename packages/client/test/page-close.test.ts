// (G18.30) ปิดหน้าเกม: pagehide ส่ง "ปิดหน้า" · กลับจาก back/forward cache ต่อใหม่ · ไม่ออกจากห้องแบบตั้งใจ
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { watchPageClose } from "../src/net/page-close.ts";

function fakePage() {
  const listeners = new Map<string, Set<(e: unknown) => void>>();
  return {
    addEventListener(type: string, fn: (e: unknown) => void) {
      (listeners.get(type) ?? listeners.set(type, new Set()).get(type)!).add(fn);
    },
    removeEventListener(type: string, fn: (e: unknown) => void) {
      listeners.get(type)?.delete(fn);
    },
    fire(type: string, e: unknown = {}) {
      for (const fn of listeners.get(type) ?? []) fn(e);
    },
    count: () => [...listeners.values()].reduce((n, s) => n + s.size, 0),
  };
}

test("pagehide sends closingPage (reload, close and bfcache alike); only a persisted pageshow resumes", () => {
  const page = fakePage();
  const calls: string[] = [];
  const stop = watchPageClose(page as never, { closingPage: () => calls.push("close"), resumeAfterPageShow: () => calls.push("resume") });
  page.fire("pagehide", { persisted: false });
  page.fire("pagehide", { persisted: true });
  page.fire("pageshow", { persisted: false });
  page.fire("pageshow", { persisted: true });
  assert.deepEqual(calls, ["close", "close", "resume"]);
  stop();
  assert.equal(page.count(), 0, "เลิกฟังครบ");
});

test("the link never leaves the room on page close (leave would heal at spawn): it only sends closingPage", () => {
  const src = readFileSync(new URL("../src/net/connection.ts", import.meta.url), "utf8");
  assert.match(src, /watchPageClose\(window, this\)/);
  const body = /closingPage\(\): void \{([\s\S]*?)\n  \}/.exec(src)?.[1] ?? "";
  assert.match(body, /this\.room\.send\(C2S\.closingPage\)/);
  assert.doesNotMatch(body, /leave\(/);
});

test("FieldScene does not draw players whose page is closed", () => {
  const src = readFileSync(new URL("../src/scenes/FieldScene.ts", import.meta.url), "utf8");
  assert.match(src, /if \(p\.pageClosed\) return;\s*\n\s*seen\.add\(key\);/);
});
