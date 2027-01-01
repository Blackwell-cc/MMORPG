import { V97_GLADE } from "../art/ui/v97-art.ts";

export interface PortraitFoot {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The portrait has a transparent margin. Locate the soles within the central
 * ground band, excluding the outer ends of weapons and isolated stray pixels. */
export function portraitFoot(pixels: Uint8ClampedArray, width: number, height: number): PortraitFoot {
  const start = Math.floor(width * .18);
  const end = Math.ceil(width * .82);
  const minimum = Math.max(2, Math.ceil(width * .015));
  let bottom = -1;
  let left = width;
  let right = -1;
  for (let y = height - 1; y >= Math.floor(height * .72); y--) {
    let count = 0;
    let rowLeft = width;
    let rowRight = -1;
    for (let x = start; x < end; x++) {
      if (pixels[(y * width + x) * 4 + 3]! < 128) continue;
      count++;
      rowLeft = Math.min(rowLeft, x);
      rowRight = x;
    }
    if (count < minimum) continue;
    if (bottom < 0) bottom = y;
    if (bottom - y > height * .06) break;
    left = Math.min(left, rowLeft);
    right = Math.max(right, rowRight);
  }
  if (bottom < 0) return {x:width / 2,y:height * .95,width,height};
  return {x:(left + right + 1) / 2,y:bottom + 1,width,height};
}

/** Background-size: cover centers the V97 glade in the preview. Match its
 * actual foot anchor after cropping and retain the previous portrait scale. */
export function fashionPreviewPlacement(width: number, height: number, foot: PortraitFoot) {
  const [bgWidth,bgHeight] = V97_GLADE.size;
  const [bgFootX,bgFootY] = V97_GLADE.foot;
  const cover = Math.max(width / bgWidth,height / bgHeight);
  const x = (width - bgWidth * cover) / 2 + bgFootX * cover;
  const y = (height - bgHeight * cover) / 2 + bgFootY * cover;
  const scale = Math.min(width * .70 / foot.width,height * .66 / foot.height);
  return {left:x-foot.x*scale,top:y-foot.y*scale,width:foot.width*scale,height:foot.height*scale};
}
