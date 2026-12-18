import { test } from "node:test";
import assert from "node:assert/strict";
import { blockRects, hudLayout, overlaps } from "../src/art/hud/v34-layout.ts";
import { partyFramePlace } from "../src/logic/party.ts";

test("G15.21 วางปุ่มเควสใต้แผนที่ จอแคบและแนวนอน 50–110% ไม่มีแผงล้นหรือชนกัน", () => {
  for (const [w, h] of [[320,568], [375,667], [390,844], [430,932], [600,800], [768,1024], [844,390], [960,540], [1024,768], [1366,768], [1920,1080]] as const) {
    for (let percent = 50; percent <= 110; percent += 5) {
      const r = blockRects(w, h, percent);
      const layout = hudLayout(w, h, percent);
      const quest = { ...r.minimap, y: r.minimap.y + r.minimap.h + 13 * layout.css, h: 75 * layout.css };
      const panels = Object.entries({ ...r, quest });
      const label = w + "×" + h + " HUD " + percent;
      for (const [i, [key, rect]] of panels.entries()) {
        assert.ok(rect.x >= 0 && rect.y >= 0 && rect.w > 0 && rect.h > 0 && rect.x + rect.w <= w + .5 && rect.y + rect.h <= h + .5, label + " overflow " + key);
        for (const [other, b] of panels.slice(i+1)) assert.ok(!overlaps(rect,b), label + " " + key + " vs " + other);
      }
      if (w < h) {
        const party = partyFramePlace(w,h,percent,4);
        assert.ok(r.shortcuts.y + r.shortcuts.h < r.status.y);
        assert.ok(r.hotbar.y > r.chat.y + r.chat.h);
        assert.ok(r.hotbar.y > r.menu.y + r.menu.h);
        assert.ok(party.y > r.status.y + r.status.h && party.bottom < r.chat.y, label + " party");
      }
      if (w >= 1366) {
        assert.equal(layout.stacked, false);
        assert.equal(layout.canvas, percent / 100);
        assert.equal(layout.topY, layout.margin);
        assert.equal(layout.dockY, h - layout.margin);
      }
    }
  }
});
