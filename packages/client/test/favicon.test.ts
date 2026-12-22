// (G18.31) ไอคอนแท็บ: index.html ต้องชี้ไปที่ภาพที่มีอยู่จริงใน public/ ไม่อย่างนั้นเบราว์เซอร์ขอ /favicon.ico แล้วได้ 404
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const CLIENT = new URL("../", import.meta.url);

test("index.html declares a tab icon that exists in public/", () => {
  const html = readFileSync(new URL("index.html", CLIENT), "utf8");
  const icon = /<link rel="icon"[^>]*href="\/([^"]+)"/.exec(html);
  assert.ok(icon, "index.html needs <link rel=\"icon\">");
  assert.ok(existsSync(new URL(`public/${icon[1]}`, CLIENT)), `public/${icon[1]} is missing`);
  assert.match(icon[1], /^art\//, "reuse existing game art, no new image");
});
