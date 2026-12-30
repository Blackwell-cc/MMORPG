import { test } from "node:test";
import assert from "node:assert/strict";
import { allowed, budgetAt, empty, example, paths, skills, sum, valid } from "./cleric-plan.ts";

test("Cleric preview · class budget, distinct icons and affordable showcase", () => {
  assert.equal(budgetAt(1), 9);
  assert.equal(budgetAt(50), 58);
  assert.equal(new Set(skills.map((s) => s.index)).size, 16);
  assert.equal(
    skills.reduce((n, s) => n + s.max, 0),
    120,
  );
  assert.equal(sum(example), 57);
  assert.ok(valid(example, 58));
  assert.ok(!valid(example, 56));
  assert.ok(!valid({ ...example, sun: 6 }, 105));
  assert.ok(!valid({ ...example, lance: 4 }, 58));
});
for (const {
  label,
  ids: [base, second, third, finisher],
} of paths) {
  test(label + " · both sides of the fork require level five", () => {
    const p = empty();
    assert.ok(allowed(base, p));
    p[base] = 4;
    assert.ok(!allowed(second, p) && !allowed(third, p));
    p[base] = 5;
    assert.ok(allowed(second, p) && allowed(third, p) && allowed("faith", p));
    p[second] = 5;
    p[third] = 4;
    assert.ok(!allowed(finisher, p));
    p[third] = 5;
    assert.ok(allowed(finisher, p));
    p[second] = 4;
    assert.ok(!allowed(finisher, p));
  });
}
test("Cross-path passives · alternatives are independent of finishers", () => {
  const p = { ...empty(), stream: 5, blessing: 5, lance: 5, seal: 5, faith: 4 };
  assert.ok(!allowed("haste", p));
  assert.ok(!allowed("mercy", p));
  p.faith = 5;
  assert.ok(allowed("haste", p));
  assert.ok(valid({ ...p, bell: 1, mercy: 1 }, 58));
  p.blessing = 4;
  assert.ok(!allowed("bell", p) && !allowed("mercy", p));
  assert.ok(valid({ ...p, rupture: 5, shield: 5, mercy: 1, bell: 1 }, 58));
  assert.ok(valid({ ...p, verdict: 5, bell: 1 }, 58));
  assert.ok(!allowed("mercy", { ...p, verdict: 5 }));
});
