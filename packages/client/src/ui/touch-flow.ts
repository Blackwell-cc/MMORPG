// (G15.51 แชมป์ ทีม C 28 ธ.ค. 2026 · เจ้าของสั่ง) จัดหน้าต่างที่วางพิกัดตายตัวใหม่ให้พอดีจอสัมผัส
// หน้าต่างเดิมวางทุกชิ้นด้วย place(x, y, w, h) แล้วย่อทั้งผังให้พอดีจอ ตัวหนังสือบนมือถือจึงเหลือ 4–8 px
// ตัวนี้ไม่ย่อ: หยิบชิ้นเดิม (ภาพเดิม ปุ่มเดิม ตัวฟังเดิม) มาเรียงเป็นคอลัมน์และแถวตามพิกัดเดิม
//   จอนอน = คอลัมน์ข้างกัน เลื่อนแยกกัน · จอตั้ง = ต่อกันลงล่าง เลื่อนทั้งหน้าต่าง · หัวหน้าต่างกับปุ่มปิดอยู่กับที่เสมอ
// ใช้เฉพาะ touchMode() · จอคอมไม่เรียก

export interface TouchFlowOptions {
  /** ช่วงแกนนอนของแต่ละคอลัมน์ในผังเดิม [ซ้าย, ขวา, กว้างน้อยสุดบนจอ (px)] */
  cols: ReadonlyArray<readonly [number, number, number]>;
  /** ชิ้นตกแต่งที่ไม่ใช้บนมือถือ (เส้นแบ่ง ขีดใต้แท็บ) */
  hide?: string;
  /** กลุ่มปุ่มที่ต่อเป็นแถบเดียว (หมวด) ตัวเลือกละหนึ่งแถบ */
  strips?: readonly string[];
  /** ชิ้นที่ข้างในวางพิกัดตายตัว: คงขนาดเดิม ย่อเฉพาะเมื่อกว้างเกินจอ */
  fixed?: string;
  /** รายการที่เคยเลื่อนในกรอบ: ปล่อยสูงตามเนื้อหา */
  lists?: string;
  /** แถวที่ติดล่างคอลัมน์เสมอ (ปุ่มยืนยัน) */
  sticky?: string;
  /** ชิ้นที่สูงตามผังเดิม (ที่เหลือสูงตามเนื้อหา) */
  keepHeight?: string;
}

interface Item {
  n: HTMLElement;
  x: number;
  y: number;
  w: number;
  h: number;
}

const box = (cls: string, parent: HTMLElement): HTMLDivElement => {
  const d = document.createElement("div");
  d.className = cls;
  parent.append(d);
  return d;
};

const px = (v: string): number => Number.parseFloat(v) || 0;

/** จัดเป็นแถว: ชิ้นที่กึ่งกลางอยู่ในช่วงสูงของแถวเดียวกันอยู่แถวเดียวกัน (แยกไว้ให้ทดสอบได้) */
export function flowRows<T extends { x: number; y: number; w: number; h: number }>(items: readonly T[]): T[][] {
  const rows: { top: number; bottom: number; items: T[] }[] = [];
  for (const it of [...items].sort((a, b) => a.y - b.y || a.x - b.x)) {
    const mid = it.y + it.h / 2;
    const row = rows.find((r) => mid > r.top && mid < r.bottom && Math.abs((r.bottom - r.top) - it.h) < Math.max(40, it.h * 1.6));
    if (row) {
      row.items.push(it);
      row.top = Math.min(row.top, it.y);
      row.bottom = Math.max(row.bottom, it.y + it.h);
    } else rows.push({ top: it.y, bottom: it.y + it.h, items: [it] });
  }
  return rows.map((r) => r.items.sort((a, b) => a.x - b.x));
}

export function touchFlow(panel: HTMLElement, head: HTMLElement | null, o: TouchFlowOptions): HTMLElement {
  panel.classList.add("tf-panel");
  head?.classList.add("tf-head");
  const items: Item[] = [];
  for (const n of [...panel.children] as HTMLElement[]) {
    if (n === head) continue;
    if (o.hide && n.matches(o.hide)) {
      n.classList.add("tf-hide");
      continue;
    }
    // ไม่มีพิกัด = ชั้นลอยของหน้าต่าง (กล่องยืนยัน ฉากมืด) ปล่อยไว้ที่เดิม
    if (n.style.left === "" || n.style.top === "") continue;
    items.push({ n, x: px(n.style.left), y: px(n.style.top), w: px(n.style.width) || 60, h: px(n.style.height) || 24 });
  }
  const body = box("tf-body", panel);
  o.cols.forEach(([x0, x1, min], ci) => {
    const col = box("tf-col", body);
    col.style.setProperty("--tf-grow", String(x1 - x0));
    col.style.setProperty("--tf-min", `${min}px`);
    col.dataset.min = String(min);
    const mine = items.filter((it) => {
      const mid = it.x + it.w / 2;
      return (mid >= x0 || ci === 0) && (mid < x1 || ci === o.cols.length - 1);
    });
    for (const it of mine) items.splice(items.indexOf(it), 1);
    // แถบปุ่ม: ใช้ตำแหน่งของปุ่มแรกแทนทั้งแถบ
    const strips = new Map<Item, Item[]>();
    let left = mine;
    for (const sel of o.strips ?? []) {
      const group = left.filter((it) => it.n.matches(sel));
      if (group.length < 2) continue;
      const first = group[0]!;
      strips.set(first, group);
      left = left.filter((it) => it === first || !group.includes(it));
      first.w = Math.max(...group.map((g) => g.x + g.w)) - first.x;
    }
    for (const r of flowRows(left)) {
      const row = box("tf-row", col);
      if (o.sticky && r.some((it) => it.n.matches(o.sticky!))) row.classList.add("tf-sticky");
      for (const it of r) {
        const group = strips.get(it);
        const host = group ? box("tf-strip", row) : row;
        for (const g of group ?? [it]) {
          host.append(g.n);
          g.n.classList.add("tf-item");
          g.n.style.setProperty("--tf-w", String(g.w));
          g.n.style.setProperty("--tf-h", `${g.h}px`);
          if (o.fixed && g.n.matches(o.fixed)) {
            g.n.classList.add("tf-fixed");
            g.n.dataset.tfw = String(g.w);
            g.n.style.setProperty("--tf-px", `${g.w}px`);
          }
          if (o.lists && g.n.matches(o.lists)) g.n.classList.add("tf-list");
          if (o.keepHeight && g.n.matches(o.keepHeight)) g.n.classList.add("tf-keep");
        }
      }
    }
  });
  const fit = (): void => {
    const w = body.clientWidth;
    if (!w) return;
    const need = o.cols.reduce((s, c) => s + c[2], 0) + (o.cols.length - 1) * 10;
    const side = o.cols.length > 1 && w >= need;
    panel.classList.toggle("tf-side", side);
    for (const n of body.querySelectorAll<HTMLElement>(".tf-fixed")) {
      const room = (n.closest(".tf-col") as HTMLElement).clientWidth - 4;
      n.style.setProperty("zoom", String(Math.min(1, room / Number(n.dataset.tfw))));
    }
  };
  new ResizeObserver(fit).observe(body);
  return body;
}
