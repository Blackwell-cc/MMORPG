/**
 * Advance after moving the actor. For the approved profile, release the
 * direction to reset the cycle and enter idle on this same update.
 * Pass a positive actual travel distance while input remains active.
 */
export function locomotion(previousPhase, moving, distance, run) {
  if (!moving || distance <= 0) return { mode: 'idle', phase: 0, frame: 0 };

  const phase = (previousPhase + distance / run.cycleDistance) % 1;
  return { mode: 'run', phase, frame: Math.floor(phase * run.frames) };
}

export function breathOffset(seconds, idle) {
  const [minimum, maximum] = idle.upperOffsetRange.toSorted((a, b) => a - b);
  const amount = .5 - .5 * Math.cos(2 * Math.PI * seconds / idle.cycleSeconds);
  return maximum + (minimum - maximum) * amount;
}

/**
 * Canvas example. Apply actor scale/facing to the context before calling.
 * groundX and groundY are the stand sprite's floor anchor in that space.
 */
export function drawIdle(ctx, image, idle, groundX, groundY, seconds) {
  const [width] = idle.size;
  const [anchorX, anchorY] = idle.anchor;
  const [moveStart, moveEnd] = idle.deformation.moveRows;
  const [stretchStart, stretchEnd] = idle.deformation.stretchRows;
  const [fixedStart, fixedEnd] = idle.deformation.fixedRows;
  const offset = breathOffset(seconds, idle);
  const x = groundX - anchorX;
  const y = groundY - anchorY;

  ctx.drawImage(image, 0, moveStart, width, moveEnd - moveStart,
    x, y + moveStart + offset, width, moveEnd - moveStart);
  ctx.drawImage(image, 0, stretchStart, width, stretchEnd - stretchStart,
    x, y + stretchStart + offset, width, stretchEnd - stretchStart - offset);
  ctx.drawImage(image, 0, fixedStart, width, fixedEnd - fixedStart,
    x, y + fixedStart, width, fixedEnd - fixedStart);
}

export function drawShadow(ctx, image, shadow, groundX, groundY) {
  const [width, height] = shadow.referenceDrawSize;
  const [sourceWidth, sourceHeight] = shadow.size;
  const [anchorX, anchorY] = shadow.anchor;
  ctx.drawImage(image, groundX - anchorX / sourceWidth * width,
    groundY - anchorY / sourceHeight * height, width, height);
}
