// Visual fixtures only. The 180 ms / 180 px reference is the team's draft in
// a70450d, packages/shared/src/data/dash.ts. Never use this file as game logic.
export const moveS = 0.18;
export const sets = {
  meadow: { area: 'meadow-01', label: 'ลานใบอ่อน', start: [3750, 2160], end: [3930, 2160] },
  town: { area: 'town-01', label: 'หน้ากิลด์', start: [3790, 1380], end: [3970, 1380] },
  bank: {
    area: 'meadow-01',
    label: 'หยุดริมธาร',
    start: [4380, 2070],
    end: [4468, 2070],
    reverse: [
      [4798, 2070],
      [4710, 2070],
    ],
  },
};
export function sample(name, face, t) {
  const shot = sets[name];
  const [a, b] = face > 0 ? [shot.start, shot.end] : (shot.reverse ?? [shot.end, shot.start]);
  const progress = Math.max(0, Math.min(1, t / moveS));
  const x = a[0] + Math.sign(b[0] - a[0]) * Math.min(Math.abs(b[0] - a[0]), 180 * progress);
  const y = a[1];
  const path = [
    { x: a[0], y: a[1] },
    { x, y },
  ];
  // Time on the planted pose follows this mock trace, including an early stop at the bank.
  const stop = (moveS * Math.abs(b[0] - a[0])) / 180;
  const frame = t < 0.001 || t >= stop + 0.052 ? null : t >= stop ? 4 : t < 0.036 ? 1 : t < 0.078 ? 2 : 3;
  return { x, y, frame, path, focus: { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 } };
}
