// (G15.79 แชมป์ 2 ม.ค. 2027) ที่อยู่เดียวกันสองภาษา: คุกกี้ภาษาเลือกไฟล์ ไม่มีหน้าอังกฤษ = หน้าไทย
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { UPDATE_NEWS, PAGE_BUILD_META } from "@upclass/shared/update-news.ts";
import { pageFor, wantsEnglish } from "../../src/beta/language.ts";
import { signInFiles } from "../../src/beta/file-gate.ts";
import { englishNews, parseNotice } from "../../src/beta/update-notice.ts";
import { stampPages } from "../../../../tools/beta-client-build.mjs";

const dist = mkdtempSync(join(tmpdir(), "upclass-language-"));
const put = (rel: string, text: string) => { mkdirSync(join(dist, rel, ".."), { recursive: true }); writeFileSync(join(dist, rel), text); };
put("index.html", "<!doctype html><html><head></head><body>thai</body></html>");
put("account.html", `<!doctype html><html><head><script type="module" src="/assets/account-th.js"></script></head></html>`);
put("characters.html", "<!doctype html><html><head></head></html>");
put("en/index.html", "<!doctype html><html><head></head><body>english</body></html>");
put("en/account.html", `<!doctype html><html><head><script type="module" src="/assets/account-en.js"></script></head></html>`);
put("assets/account-th.js", "1");
put("assets/account-en.js", `import("./words-en.js")`);
put("assets/words-en.js", "2");
put("assets/game-en.js", "3");
after(() => rmSync(dist, { recursive: true, force: true }));

test("only the English cookie gives the English file, for pages that have one", () => {
  const page = join(dist, "index.html"), english = join(dist, "en", "index.html");
  for (const cookie of ["upclass_lang=en", "a=1; upclass_lang=en.auto"]) assert.equal(pageFor(dist, page, cookie), english);
  for (const cookie of [undefined, "", "upclass_lang=th", "upclass_lang=th.auto", "x_upclass_lang=en", "upclass_lang=en/../.."]) assert.equal(pageFor(dist, page, cookie), page);
  assert.equal(pageFor(dist, join(dist, "characters.html"), "upclass_lang=en"), join(dist, "characters.html"), "no English file yet");
  assert.equal(pageFor(dist, join(dist, "assets", "game-en.js"), "upclass_lang=en"), join(dist, "assets", "game-en.js"));
  assert.equal(wantsEnglish("upclass_lang=english"), false);
});

test("a stranger may load what the English sign-in page needs, and no game file", () => {
  const open = signInFiles(dist);
  for (const file of ["en/account.html", "assets/account-en.js", "assets/words-en.js", "assets/account-th.js"]) assert.ok(open.has(file), file);
  assert.ok(!open.has("en/index.html") && !open.has("assets/game-en.js"));
});

test("the English pages carry the same build mark as the Thai ones", async () => {
  await stampPages(dist, "build-7");
  const { readFileSync } = await import("node:fs");
  for (const page of ["index.html", "en/index.html", "en/account.html"]) assert.match(readFileSync(join(dist, page), "utf8"), new RegExp(`<meta name="${PAGE_BUILD_META}" content="build-7">`), page);
});

test("news goes out with its English lines; a bad or missing one leaves the Thai news as it was", () => {
  const news = englishNews(UPDATE_NEWS[0]!);
  assert.equal(news.en?.items.length, news.items.length);
  assert.deepEqual(englishNews(UPDATE_NEWS[0]!, join(dist, "nothing.json")), UPDATE_NEWS[0]);
  const plan = (en: unknown) => parseNotice(JSON.stringify({ id: "close-1", closesAt: 60_000, next: { ...UPDATE_NEWS[0], en } }), 0)?.next;
  assert.deepEqual(plan(news.en)?.en, news.en);
  for (const wrong of [undefined, null, "x", { title: "a", items: [] }, { title: "see www.x.y", items: news.en!.items }]) {
    assert.equal(plan(wrong)?.en, undefined);
    assert.equal(plan(wrong)?.id, UPDATE_NEWS[0]!.id);
  }
});
