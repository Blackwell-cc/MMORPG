// Rasterize the nine sections onto one surface before the HUD's fractional scale.
// Native border-image can leave transparent seams at the joins in Chromium.
import { afterWindowPictures, laterPicture } from "../art/ui/board-picture.ts";

const textures = new Map<string, Promise<HTMLImageElement>>();
const surfaces = new Map<string, Promise<string>>();
function raster(src: string, w: number, h: number, slice: number[], edge: number[]) {
  const key = JSON.stringify([src,w,h,slice,edge]);
  const cached = surfaces.get(key);
  if (cached) return cached;
  if (!textures.has(src)) {
    const img = new Image();
    const load = (): Promise<HTMLImageElement> => {
      img.src = src;
      return img.decode().then(()=>img);
    };
    // (G9.85 · แชมป์ ทีม G 23 ธ.ค. 2026 · หัวหน้าสั่ง) กรอบกระดาน (BOARD_URL 1.14 MB) รอภาพเล็กกับไอคอนของหน้าต่างที่เพิ่งเปิดเหมือนสำเนาใน board-picture
    // วัดที่ 1.6 Mbps (5280435c): ตัวนี้ขอกรอบ 0.06 วินาทีหลังคลิกกระเป๋า นอกกติกา · ระหว่างรอ กรอบสำรองแสดงแทน (ยังไม่มี data-smooth)
    textures.set(src, laterPicture(src) ? new Promise<void>((go)=>afterWindowPictures(go)).then(load) : load());
  }
  const result = textures.get(src)!.then(img=>{
    const canvas = document.createElement("canvas");
    canvas.width = w * 2;
    canvas.height = h * 2;
    const ctx = canvas.getContext("2d")!;
    const axis = (size:number, start:number, end:number) => [0,start,size-end,size];
    const sx = axis(img.naturalWidth,slice[3]!,slice[1]!);
    const sy = axis(img.naturalHeight,slice[0]!,slice[2]!);
    const dx = axis(canvas.width,Math.round(edge[3]!*2),Math.round(edge[1]!*2));
    const dy = axis(canvas.height,Math.round(edge[0]!*2),Math.round(edge[2]!*2));
    for (let i=0;i<3;i++) for(let j=0;j<3;j++) {
      ctx.drawImage(img,sx[i]!,sy[j]!,sx[i+1]!-sx[i]!,sy[j+1]!-sy[j]!,
        dx[i]!,dy[j]!,dx[i+1]!-dx[i]!,dy[j+1]!-dy[j]!);
    }
    // WebP keeps the CSS value below Chromium's size limit for a full panel.
    return canvas.toDataURL("image/webp", .96);
  });
  // Bounded set of fixed HUD sprite sizes, shared by the two windows.
  surfaces.set(key,result);
  return result;
}

let users = 0;
export function smoothPanels(stage: HTMLElement) {
  users++;
  const selector = ".d2-panel,.v88-pop,.d2-skin";
  const last = new WeakMap<HTMLElement,string>();
  function render(node: HTMLElement) {
    const isSkin = node.classList.contains("d2-skin");
    const pad = isSkin ? 8 : 0;
    const w = node.offsetWidth + pad;
    const h = node.offsetHeight + pad;
    const prop = isSkin ? "--d2-skin" : node.classList.contains("v88-pop") ? "--v88-board" : "--d2-board";
    const value = node.style.getPropertyValue(prop);
    const key = w + "/" + h + value;
    if (last.get(node)===key) return;
    last.set(node,key);
    delete node.dataset.smooth;
    if (w<=pad || h<=pad) return;
    const parts = /^url\("([^"]+)"\) (.+) fill \/ (.+) stretch$/.exec(value);
    if (!parts) return;
    const slice = parts[2]!.split(" ").map(Number);
    if (!slice.some(Boolean)) return;
    const edge = parts[3]!.split(" ").map(parseFloat);
    if (edge[1]!+edge[3]!>w || edge[0]!+edge[2]!>h) return;
    raster(parts[1]!,w,h,slice,edge).then(url=>{
      if (last.get(node)!==key || !node.isConnected || stopped) return;
      node.style.setProperty("--panel-surface",'url("'+url+'")');
      node.dataset.smooth = "1";
    }).catch(()=>{ /* Keep the original border-image if a texture is unavailable. */ });
  }
  const resize = new ResizeObserver(rows=>rows.forEach(row=>render(row.target as HTMLElement)));
  function track(root:HTMLElement, on:boolean) {
    const apply = (n:HTMLElement) => { if(on) {resize.observe(n); render(n)} else {resize.unobserve(n); last.delete(n)} };
    if(root.matches(selector)) apply(root);
    root.querySelectorAll<HTMLElement>(selector).forEach(apply);
  }
  const changed = new MutationObserver(records=>{
    for(const r of records) {
      if(r.type==="attributes") {
        const node = r.target as HTMLElement;
        if(node === stage) stage.querySelectorAll<HTMLElement>(selector).forEach(render);
        else if(node.matches(selector)) render(node);
        else {last.delete(node);delete node.dataset.smooth;}
      } else {
        r.removedNodes.forEach(n=>{if(n instanceof HTMLElement) track(n,false)});
        r.addedNodes.forEach(n=>{if(n instanceof HTMLElement) track(n,true)});
      }
    }
  });
  changed.observe(stage,{childList:true,subtree:true,attributes:true,attributeFilter:["style","class"]});
  let stopped = false;
  track(stage,true);
  return ()=>{
    if (stopped) return;
    stopped = true;
    changed.disconnect();
    resize.disconnect();
    if (--users === 0) {
      surfaces.clear();
      textures.clear();
    }
  };
}
