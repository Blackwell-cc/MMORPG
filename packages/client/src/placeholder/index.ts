// ตัวสร้างตัววาดชั่วคราวทั้งชุด · ภาพจริงของ Codex จะมีตัวสร้างหน้าตาเดียวกันใน src/render/
import type { RendererFactory } from "../view/renderer.ts";
import { PlaceholderHud } from "./hud.ts";
import { PlaceholderWorld } from "./world.ts";

export const createPlaceholderRenderer: RendererFactory = (scene) => ({
  world: new PlaceholderWorld(scene),
  hud: new PlaceholderHud(scene),
});
