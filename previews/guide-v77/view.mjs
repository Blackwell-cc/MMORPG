// World artwork uses the camera scale. HUD and pointer coordinates stay in CSS pixels.
export const zoom = 0.7;
export const slimeScale = 0.8;

// Snap in screen space so a walking hero and the terrain use the same pixel grid.
// A 960 × 720 ground tile spans exactly 672 × 504 screen pixels at this zoom.
export const snap = (position) => Math.round(position * zoom) / zoom;
