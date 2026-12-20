export function spell(
  context: CanvasRenderingContext2D,
  skill: { element?: number; step?: number; light?: string; id: string },
  elapsed: number,
  rank: number,
  start: [number,number],
  target: [number,number],
): void;
