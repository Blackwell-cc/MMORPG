import assert from "node:assert/strict";
import { test } from "node:test";
import { chunkGroups } from "../chunk-groups";

/** Two pages, the game behind the front page, a portrait page's own art and one class's late effects. */
const imports: Record<string, string[]> = {
  "/index.html": ["/main.ts"],
  "/account.html": ["/sign-in.ts"],
  "/main.ts": ["/words.ts", "/items.ts"],
  "/sign-in.ts": ["/words.ts"],
  "/game-start.ts": ["/field.ts", "/body.ts", "/fx.ts", "/items.ts"],
  "/field.ts": ["/words.ts"],
  "/portrait.ts": ["/body.ts"],
  "/late-class.ts": ["/fx.ts", "/body.ts"],
  "/body.ts": ["/items.ts"],
  "/fx.ts": [],
  "/items.ts": ["/words.ts"],
  "/words.ts": [],
};
const later: Record<string, string[]> = { "/main.ts": ["/game-start.ts", "/portrait.ts"], "/fx.ts": ["/late-class.ts"] };
const from = (map: Record<string, string[]>, id: string) => Object.keys(map).filter((k) => map[k]!.includes(id));
const ctx = {
  getModuleInfo: (id: string) =>
    imports[id] ? { isEntry: id.endsWith(".html"), importers: from(imports, id), dynamicImporters: from(later, id) } : null,
};
const groups = [...chunkGroups()].sort((a, b) => b.priority - a.priority);
const groupOf = (id: string) => {
  for (const g of groups) {
    const name = g.name(id, ctx);
    if (name) return { name, priority: g.priority };
  }
  return undefined;
};

test("G17.68 shared modules gather by who needs them first", () => {
  assert.equal(groupOf("/words.ts")?.name, "page-ai", "both pages");
  assert.equal(groupOf("/items.ts")?.name, "page-i", "the front page, and the game later");
  assert.equal(groupOf("/body.ts")?.name, "art", "the game and a page's portraits");
  assert.equal(groupOf("/fx.ts")?.name, "game", "the game and one class's late effects");
  for (const alone of ["/field.ts", "/sign-in.ts", "/game-start.ts", "/late-class.ts"]) assert.equal(groupOf(alone), undefined, alone);
});

test("G17.68 a module never lands in a later group than one that imports it", () => {
  for (const [id, needs] of Object.entries(imports))
    for (const dep of needs) {
      const mine = groupOf(id), its = groupOf(dep);
      if (mine) assert.ok(its && its.priority >= mine.priority, `${id} -> ${dep}`);
    }
});
