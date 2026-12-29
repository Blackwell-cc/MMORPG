// (G9.114) ทางเดินผ่านประตูน้อยที่สุด · หลายทางเท่ากัน = ทางที่มอนเลเวลสูงสุดบนทางต่ำกว่า · ยังเท่ากัน = ทางที่เจอก่อน (ลำดับของ next)
/** แมพบนทางเรียงจาก from ถึง to (รวมสองปลาย) · ไปไม่ได้ = [] */
export function calmRoute<K extends string>(from: K, to: K, next: (at: K) => readonly K[], topLevel: (map: K) => number): K[] {
  /** ก่อนถึงแมพนี้มาจากแมพไหน ผ่านกี่ประตู และมอนเลเวลสูงสุดที่ผ่านมา (ไม่นับแมพต้นทาง) */
  const best = new Map<K, { from?: K; gates: number; top: number }>([[from, { gates: 0, top: 0 }]]);
  for (const at of best.keys()) {
    if (at === to) break;
    const here = best.get(at)!;
    for (const map of next(at)) {
      const step = { from: at, gates: here.gates + 1, top: Math.max(here.top, topLevel(map)) };
      const had = best.get(map);
      if (!had) best.set(map, step);
      else if (had.gates === step.gates && best.get(had.from!)!.top > here.top) best.set(map, step);
    }
  }
  if (!best.has(to)) return [];
  const path: K[] = [];
  for (let at: K | undefined = to; at !== undefined; at = best.get(at)!.from) path.unshift(at);
  return path;
}
