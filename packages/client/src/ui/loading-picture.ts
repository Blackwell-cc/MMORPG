// A small, always-available fallback protects the real loading path from art failures.
const loadingArt = `${import.meta.env?.BASE_URL ?? "/"}art/loading/`;
export const LOADING_PICTURE = `${loadingArt}village-clean.webp`;

// G9.131: all six owner-approved class-one illustrations, each with a portrait companion.
export const LOADING_SCENES = [
  "class1-first-hunt", "class1-sun-ruins", "class1-bell-pines",
  "class1-moon-mirror", "class1-windmill-bluff", "class1-wildwood",
] as const;
type LoadingScene = typeof LOADING_SCENES[number];
let previousScene: LoadingScene | undefined;

const optionalPicturePaths = [
  ...LOADING_SCENES.flatMap(key => [`/art/loading/${key}.webp`, `/art/loading/${key}-mobile.webp`]),
  ...["youngleaf", "hollowwood", "crystal-cavern", "caravan-camp", "thunder-plateau"].map(key => `/art/loading/${key}.webp`),
];

/** Decor finishing must not reset the actual game load's stall timer. */
export function isOptionalLoadingResource(url: string): boolean {
  const path = url.split(/[?#]/, 1)[0] ?? "";
  return optionalPicturePaths.some(file => path.endsWith(file));
}

/** Optional loading art never participates in the map's readiness or progress calculation. */
export class LoadingPicture {
  private displayed = false;
  private pending: HTMLImageElement | undefined;
  private readonly fallbackPriority: HTMLImageElement["fetchPriority"];

  constructor(private readonly root: HTMLElement, private readonly scene: HTMLImageElement) {
    this.fallbackPriority = scene.fetchPriority;
  }

  /** Pick once per opening, keeping the same art through destination redirects and progress updates. */
  show(): void {
    this.cancel();
    this.fallback();
    const choices = LOADING_SCENES.filter(key => key !== previousScene);
    const key = choices[Math.floor(Math.random() * choices.length)]!;
    previousScene = key;
    const portrait = matchMedia("(orientation: portrait)").matches;
    const url = `${loadingArt}${key}${portrait ? "-mobile" : ""}.webp`;
    const pending = document.createElement("img");
    this.pending = pending;
    pending.fetchPriority = "low";
    pending.decoding = "async";
    pending.onload = () => {
      if (this.pending !== pending) return;
      this.pending = undefined;
      this.displayed = true;
      this.scene.fetchPriority = "low";
      this.scene.src = url;
      this.root.setAttribute("data-loading-scene", key);
      this.root.style.setProperty("--loading-picture", `url("${url}")`);
    };
    pending.onerror = () => {
      if (this.pending === pending) this.pending = undefined;
    };
    pending.src = url;
  }

  /** Stop an obsolete request when the cover closes or opens again. */
  cancel(): void {
    if (!this.pending) return;
    this.pending.onload = null;
    this.pending.onerror = null;
    this.pending.removeAttribute("src");
    this.pending = undefined;
  }

  private fallback(): void {
    if (!this.displayed) return;
    this.displayed = false;
    this.scene.fetchPriority = this.fallbackPriority;
    this.scene.src = LOADING_PICTURE;
    this.root.setAttribute("data-loading-scene", "");
    this.root.style.setProperty("--loading-picture", `url("${LOADING_PICTURE}")`);
  }
}
