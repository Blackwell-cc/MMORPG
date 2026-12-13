// Same illustration as the NPC on the map. World coordinates and UI pixels are independent.
// [width, height] of the original v70 sprite. v71 adds 10 px on each side and 20 px above.
const cells = new Map([
  ['guild-clerk', [275, 474]],
  ['smith', [293, 474]],
  ['potion-seller', [290, 479]],
  ['gate-guard', [303, 472]],
  ['healer', [308, 473]],
  ['merchant', [285, 478]],
  ['traveler', [277, 481]],
  ['hunter', [315, 484]],
]);

/** Render the head and torso into a transparent dialogue canvas.
 *  Supply the same actor.sprite and actor.flip used by the map. The full idle sheet
 *  uses frame zero so a blink never obscures the face. No extra portrait file.
 */
export function paintPortrait(ctx, { image, id, flip = false, source = 'idle', width = 254, height = 292 }) {
  ctx.clearRect(0, 0, width, height);
  const still = source === 'still';
  const cell = cells.get(id);
  if (!cell || (!still && source !== 'idle') || !image) return false;
  const [w, h] = cell;
  const imgW = image.naturalWidth ?? image.width;
  const imgH = image.naturalHeight ?? image.height;
  if (imgW !== (still ? w : (w + 20) * 6) || imgH !== (still ? h : (h + 20) * 4)) return false;
  const scale = Math.min(width / 254, height / 292);
  const drawWidth = 250 * scale;
  const drawHeight = 280 * scale;
  const cropHeight = (drawHeight * w) / drawWidth;
  ctx.save();
  ctx.translate(width / 2, height - drawHeight);
  if (flip) ctx.scale(-1, 1);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(
    image,
    still ? 0 : 10,
    still ? 0 : 20,
    w,
    cropHeight,
    -drawWidth / 2,
    0,
    drawWidth,
    drawHeight,
  );
  ctx.restore();
  return true;
}
