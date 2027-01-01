// Build-time local gate only. The regular client has no unlock via location or save.
export const galeTrial = import.meta.env?.DEV === true &&
  import.meta.env.VITE_UPCLASS_ASSASSIN_PATH === "gale-dancer";
export const galeControls = { walk:false, swap:false };
export function trialDirection(dir:{x:number;y:number}) {
  const len=Math.hypot(dir.x,dir.y);
  if(!galeTrial || !galeControls.walk || !len)return dir;
  return {x:dir.x*.38/len,y:dir.y*.38/len};
}
if (galeTrial && typeof window !== "undefined") {
  const onKey=(e:KeyboardEvent)=>{
    if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||
       (e.target instanceof Element && e.target.closest("input,textarea,select,[contenteditable]")))return;
    if(e.code==="KeyV")galeControls.walk=!galeControls.walk;
    else if(e.code==="KeyO")galeControls.swap=!galeControls.swap;
    else return;
    e.preventDefault();
    const el=document.getElementById("gale07")??document.createElement("div");
    el.id="gale07";
    el.textContent="Gale Dancer  ·  "+(galeControls.walk?"เดิน":"วิ่ง")+"  ·  "+(galeControls.swap?"ชุด Assassin":"ชุดวายุ");
    el.style.cssText="position:fixed;top:18%;left:50%;transform:translateX(-50%);padding:6px 14px;border-radius:18px;color:#ffedc2;background:#103d39ed;border:1px solid #c7a55c;z-index:99;pointer-events:none;font:15px Tahoma";
    document.body.append(el);
    clearTimeout(timer);
    timer=window.setTimeout(()=>el.remove(),1200);
  };
  let timer=0;
  window.addEventListener("keydown",onKey);
  import.meta.hot?.dispose(()=>window.removeEventListener("keydown",onKey));
}
