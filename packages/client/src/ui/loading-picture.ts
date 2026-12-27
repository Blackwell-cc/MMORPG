// The existing village artwork stays available while the optional destination image loads.
const loadingArt = `${import.meta.env?.BASE_URL ?? "/"}art/loading/`;
export const LOADING_PICTURE = `${loadingArt}village-clean.webp`;

// S24: only the five pictures accepted by the owner. No eager imports of map illustrations.
const sceneKeys = new Map([
  ["meadow-01", "youngleaf"],
  ["hollowwood-01", "hollowwood"],
  ["crystal-cavern-01", "crystal-cavern"],
  ["caravan-camp-01", "caravan-camp"],
  ["thunder-plateau-01", "thunder-plateau"],
]);

const optionalPicturePaths = [...sceneKeys.values()].map(key => `/art/loading/${key}.webp`);

/** Decor finishing must not reset the actual game load's stall timer. */
export function isOptionalLoadingResource(url: string): boolean {
  const path = url.split(/[?#]/, 1)[0] ?? "";
  return optionalPicturePaths.some(file => path.endsWith(file));
}

/** Optional loading art never participates in the map's readiness or progress calculation. */
export class LoadingPicture {
  private requested: string | undefined;
  private displayed: string | undefined;
  private pending: HTMLImageElement | undefined;
  private readonly fallbackPriority: HTMLImageElement["fetchPriority"];

  constructor(private readonly root: HTMLElement, private readonly scene: HTMLImageElement) {
    this.fallbackPriority = scene.fetchPriority;
  }

  setMap(mapId?: string): void {
    const key = mapId ? sceneKeys.get(mapId) : undefined;
    if (this.requested === key) return;
    this.requested = key;
    this.cancelPending();
    this.fallback();
    if (!key) return;

    const url = `${loadingArt}${key}.webp`;
    const pending = document.createElement("img");
    this.pending = pending;
    pending.fetchPriority = "low";
    pending.decoding = "async";
    pending.onload = () => {
      if (this.pending !== pending) return;
      this.pending = undefined;
      this.displayed = key;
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

  reset(): void {
    this.cancel();
    this.fallback();
  }

  /** Stop an obsolete request when a destination changes or the cover closes. */
  cancel(): void {
    this.requested = undefined;
    this.cancelPending();
  }

  private cancelPending(): void {
    if (!this.pending) return;
    this.pending.onload = null;
    this.pending.onerror = null;
    this.pending.removeAttribute("src");
    this.pending = undefined;
  }

  private fallback(): void {
    if (!this.displayed) return;
    this.displayed = undefined;
    this.scene.fetchPriority = this.fallbackPriority;
    this.scene.src = LOADING_PICTURE;
    this.root.setAttribute("data-loading-scene", "");
    this.root.style.setProperty("--loading-picture", `url("${LOADING_PICTURE}")`);
  }
}
