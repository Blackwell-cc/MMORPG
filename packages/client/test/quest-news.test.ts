import assert from "node:assert/strict";
import test from "node:test";
import { firstQuestNews } from "../src/logic/quest-news.ts";

test("G10.90 the 'new quest' notice shows once per character and quest, and waits until the character is known", () => {
  const data = new Map<string, string>();
  const store = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
  assert.equal(firstQuestNews(store, undefined, "a"), false);
  assert.equal(data.size, 0);
  assert.equal(firstQuestNews(store, "p1", "a"), true);
  assert.equal(firstQuestNews(store, "p1", "a"), false);
  assert.equal(firstQuestNews(store, "p1", "b"), true);
  assert.equal(firstQuestNews(store, "p1", "a"), false);
  assert.equal(firstQuestNews(store, "p2", "a"), true);
});
