// ให้ node เปิดไฟล์ฉากที่ import phaser / css / ภาพ ได้โดยไม่มีเบราว์เซอร์ · import ไฟล์นี้ก่อน แล้ว await import() ไฟล์ฉาก
import { registerHooks } from "node:module";

const code = (js: string) => "data:text/javascript," + encodeURIComponent(js);
const PHASER = code("const p=new Proxy(function(){},{get:(t,k)=>k==='prototype'?t.prototype:k===Symbol.toPrimitive?()=>'':p,apply:()=>p,construct:()=>({})});export default p;");
const ASSET = code("export default 'asset';");

registerHooks({
  resolve(spec, context, next) {
    if (spec === "phaser") return { url: PHASER, shortCircuit: true, format: "module" };
    if (/\.(css|webp|png|jpg|svg|mp3|ogg)(\?.*)?$/.test(spec)) return { url: ASSET, shortCircuit: true, format: "module" };
    return next(spec, context);
  },
  load(url, context, next) {
    const out = next(url, context);
    if (url.includes("/packages/client/src/") && out.source && String(out.source).includes("import.meta.env")) {
      out.source = 'import.meta.env ??= { BASE_URL: "/", DEV: false, PROD: true, MODE: "test" };\n' + String(out.source);
    }
    return out;
  },
});
(globalThis as any).localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
