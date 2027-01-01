// G10.98 V2 · Floating quest symbols in the scene, with simple static map glyphs.
export type QuestSignKind = "accept" | "report" | "survey";
export const QUEST_WORLD_MARK_SIZE = 46;
export const QUEST_MAP_MARK_SIZE = 22;
export const QUEST_MINI_MARK_SIZE = 18;
export const QUEST_SURVEY_MARK_SIZE = 40;

const ENV = (import.meta as { env?: { BASE_URL?: string } }).env;
const ROOT = `${ENV?.BASE_URL ?? "/"}art/quest-signs-v2/`;
const COLORS: Record<QuestSignKind, { fill: string; r: number; g: number; b: number }> = {
  accept: { fill: "#ffde69", r: 255, g: 199, b: 58 },
  report: { fill: "#99ffb5", r: 102, g: 255, b: 145 },
  survey: { fill: "#99efff", r: 84, g: 221, b: 255 },
};
export const QUEST_SIGN_GLYPH: Record<QuestSignKind, string> = { accept: "!", report: "?", survey: "⌕" };
export const questSignUrl = (kind: QuestSignKind): string => ROOT + kind + ".png";

const images = new Map<QuestSignKind, HTMLImageElement>();
function questImage(kind: QuestSignKind): HTMLImageElement | undefined {
  if (typeof Image === "undefined") return;
  let img = images.get(kind);
  if (!img) {
    img = new Image();
    images.set(kind, img);
    img.src = questSignUrl(kind);
  }
  return img.complete && img.naturalWidth > 0 ? img : undefined;
}

function rgba(kind: QuestSignKind, alpha: number): string {
  const { r, g, b } = COLORS[kind];
  return `rgba(${r},${g},${b},${alpha})`;
}

/** Smooth breathing and a small vertical float (CSS screen pixels). */
export function questSignMotion(now: number, calm: boolean) {
  const wave = calm ? 0 : Math.sin(now * Math.PI * 2 / 1.9);
  return { rise: 4 * wave, scale: 1 + .04 * wave, light: .72 + .22 * wave };
}

function paintGlyph(c: CanvasRenderingContext2D, kind: QuestSignKind, size: number): void {
  c.font = `900 ${Math.round(size)}px system-ui, sans-serif`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineJoin = "round";
  c.lineWidth = Math.max(2, size * .13);
  c.strokeStyle = "#26312a";
  c.fillStyle = COLORS[kind].fill;
  const glyph = QUEST_SIGN_GLYPH[kind];
  c.strokeText(glyph, 0, 0);
  c.fillText(glyph, 0, 0);
}

/** Map indicators remain still, with a contour around the glyph for contrast. */
export function paintQuestMapSign(c: CanvasRenderingContext2D, kind: QuestSignKind, x: number, y: number, size: number): void {
  c.save();
  c.translate(x, y);
  paintGlyph(c, kind, size);
  c.restore();
}

/** Animate only the in-world art. The click target stays at the nominal centre. */
export function paintQuestSign(
  c: CanvasRenderingContext2D, kind: QuestSignKind, x: number, y: number,
  size: number, now = 0, calm = true, halo = true,
): void {
  c.save();
  const motion = questSignMotion(now, calm || !halo);
  c.translate(x, y - motion.rise);
  c.scale(motion.scale, motion.scale);
  const img = questImage(kind);
  if (halo) {
    // A soft bloom directly behind the symbol, with no ring or filled badge.
    const light = c.createRadialGradient(0, 0, 0, 0, 0, size * .86);
    light.addColorStop(0, rgba(kind, .48 * motion.light));
    light.addColorStop(.46, rgba(kind, .25 * motion.light));
    light.addColorStop(1, rgba(kind, 0));
    c.fillStyle = light;
    c.fillRect(-size, -size, size * 2, size * 2);
    c.shadowColor = rgba(kind, motion.light);
    c.shadowBlur = 9 + 13 * motion.light;
  }
  if (img) {
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = "high";
    c.drawImage(img, -size / 2, -size / 2, size, size);
  } else {
    paintGlyph(c, kind, size * .90);
  }
  c.restore();
}

/** Low, diffuse reflection under a quest contact or survey object. */
export function paintQuestGroundGlow(
  c: CanvasRenderingContext2D, kind: QuestSignKind, x: number, y: number, now: number, calm: boolean,
): void {
  const radius = 72;
  c.save();
  c.translate(x, y);
  c.scale(1, 0.38);
  const light = c.createRadialGradient(0, 0, 3, 0, 0, radius);
  light.addColorStop(0, rgba(kind, .19));
  light.addColorStop(.42, rgba(kind, .10));
  light.addColorStop(1, rgba(kind, 0));
  c.globalAlpha = questSignMotion(now, calm).light;
  c.fillStyle = light;
  c.fillRect(-radius, -radius, radius * 2, radius * 2);
  c.restore();
}
