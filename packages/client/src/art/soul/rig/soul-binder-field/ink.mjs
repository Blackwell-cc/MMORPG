// The parchment and the light fabric overlap in colour. Keep enclosed
// fabric and enamel, but leave the paper outside and the metal loops open.
// Shared by the field sprite sampler and the small PNG exporter.
export function keepInterior(pixels, width, height, queue, length, slot) {
  let paper = 0;
  for (let i = 0; i < length; i++) {
    const at = queue[i], x = at % width;
    if (x === 0 || x === width - 1 || at < width || at >= width * (height - 1)) return false;
    const offset = 4 * at;
    const r = pixels[offset], g = pixels[offset+1], b = pixels[offset+2];
    if (r >= 244 && g >= 225 && b >= 195 && r >= g && g >= b && r - b < 63) paper++;
  }
  // The cut between the boots touches the border. A closed island on
  // the trousers is always cloth. Preserve the scythe and lantern rings.
  return slot === "legs" || length < 440 || paper / length < (slot === "body" ? 0.94 : 0.78);
}
