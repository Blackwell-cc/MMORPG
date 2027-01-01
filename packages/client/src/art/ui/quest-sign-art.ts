// Shared ImageGen quest marker art. All scene and map consumers use the same source.
export type QuestSignKind = "accept" | "report" | "survey";
export const QUEST_WORLD_MARK_SIZE = 42;
export const QUEST_MAP_MARK_SIZE = 28;
export const QUEST_MINI_MARK_SIZE = 20;
export const QUEST_SURVEY_MARK_SIZE = 36;

const ENV = (import.meta as { env?: { BASE_URL?: string } }).env;
const ROOT = `${ENV?.BASE_URL ?? "/"}art/quest-signs-v1/`;
const COLORS: Record<QuestSignKind, { light: string; fill: string; r: number; g: number; b: number }> = {
  accept: { light: "#ffe8a4", fill: "#d99b24", r: 255, g: 204, b: 76 },
  report: { light: "#d2ffe4", fill: "#11985e", r: 111, g: 255, b: 172 },
  survey: { light: "#ddfbff", fill: "#1596bc", r: 102, g: 216, b: 255 },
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

/** Retain a clear glyph while the local image is loading or unavailable. */
export function setQuestSignImage(node: HTMLElement, kind: QuestSignKind): void {
  node.textContent = QUEST_SIGN_GLYPH[kind];
  const image = document.createElement("img");
  image.alt = "";
  image.draggable = false;
  image.className = "wmap-quest-img";
  image.onload = () => {
    node.classList.add("has-quest-art");
    node.replaceChildren(image);
  };
  image.src = questSignUrl(kind);
}

function rgba(kind: QuestSignKind, alpha: number): string {
  const { r, g, b } = COLORS[kind];
  return `rgba(${r},${g},${b},${alpha})`;
}
const pulseAt = (now: number, calm: boolean) => calm ? 0.55 : 0.55 + 0.18 * Math.sin(now * 2.8);

/** Art glow and icon are drawn in screen-pixel units. No position or hitbox change. */
export function paintQuestSign(
  c: CanvasRenderingContext2D, kind: QuestSignKind, x: number, y: number,
  size: number, now = 0, calm = true, halo = true,
): void {
  c.save();
  c.translate(x, y);
  if (halo) {
    const pulse = pulseAt(now, calm);
    const radius = size * 0.94;
    const light = c.createRadialGradient(0, 0, size * 0.14, 0, 0, radius);
    light.addColorStop(0, rgba(kind, .5 * pulse));
    light.addColorStop(.52, rgba(kind, .68 * pulse));
    light.addColorStop(1, rgba(kind, 0));
    c.fillStyle = light;
    c.beginPath();
    c.arc(0, 0, radius, 0, Math.PI * 2);
    c.fill();
  }
  const img = questImage(kind);
  if (img) {
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = "high";
    c.drawImage(img, -size / 2, -size / 2, size, size);
  } else {
    c.beginPath();
    c.arc(0, 0, size * .43, 0, Math.PI * 2);
    c.fillStyle = COLORS[kind].fill;
    c.fill();
    c.strokeStyle = "#f5d78a";
    c.lineWidth = Math.max(1, size * .065);
    c.stroke();
    c.font = `800 ${Math.round(size * .62)}px system-ui, sans-serif`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = COLORS[kind].light;
    c.fillText(QUEST_SIGN_GLYPH[kind], 0, 0);
  }
  c.restore();
}

/** Soft ground light for a quest contact or survey object; world-pixel units. */
export function paintQuestGroundGlow(
  c: CanvasRenderingContext2D, kind: QuestSignKind, x: number, y: number, now: number, calm: boolean,
): void {
  const radius = 92;
  c.save();
  c.translate(x, y);
  c.scale(1, 0.38);
  const light = c.createRadialGradient(0, 0, 3, 0, 0, radius);
  light.addColorStop(0, rgba(kind, 0.46));
  light.addColorStop(.42, rgba(kind, .33));
  light.addColorStop(1, rgba(kind, 0));
  c.globalAlpha = pulseAt(now, calm);
  c.fillStyle = light;
  c.beginPath();
  c.arc(0, 0, radius, 0, Math.PI * 2);
  c.fill();
  c.restore();
}
