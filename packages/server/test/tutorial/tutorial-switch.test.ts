// (G10.44 ทีม G) สวิตช์บทสอนล่าครั้งแรก: ค่าเริ่มเปิด · ปิด = ถอดเฉพาะบริการ tutorial และ mainQuest
import assert from "node:assert/strict";
import { test } from "node:test";
import { createDurableServices } from "../../src/persistence/index.ts";
import { tutorialFromEnv, tutorialServices, withoutTutorial } from "../../src/tutorial/tutorial-switch.ts";

test("UPCLASS_TUTORIAL: default on; explicit false and unknown values opt out", () => {
  assert.equal(tutorialFromEnv({}), true);
  for (const v of ["0", "false", "yes", "on", "2"]) assert.equal(tutorialFromEnv({ UPCLASS_TUTORIAL: v }), false, v);
  for (const v of ["", "1", "true", " TRUE ", "True"]) assert.equal(tutorialFromEnv({ UPCLASS_TUTORIAL: v }), true, v);
});

test("switch off removes only tutorial and mainQuest; every other service is the same object", async () => {
  const services = createDurableServices(":memory:");
  try {
    assert.ok(services.tutorial, "durable services build the tutorial (tests opt out with withoutTutorial)");
    assert.ok(services.mainQuest);
    const off = withoutTutorial(services) as Record<string, unknown>;
    assert.equal("tutorial" in off, false);
    assert.equal("mainQuest" in off, false);
    for (const [key, value] of Object.entries(services)) {
      if (key === "tutorial" || key === "mainQuest") continue;
      assert.equal(off[key], value, key);
    }
    assert.equal(tutorialServices(services, true), services, "on = unchanged");
    assert.equal("tutorial" in (tutorialServices(services, false) as object), false);
  } finally {
    await services.save.close();
  }
});
