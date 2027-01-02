(() => {
  const panel=document.createElement("div");
  panel.style.cssText="display:none;position:fixed;bottom:18.5%;left:50%;transform:translateX(-50%);z-index:100;background:#092c28ed;color:#fff4ce;border:1px solid #edc579;border-radius:20px;padding:4px 5px 4px 13px;font:600 clamp(11px,1vw,16px) system-ui;white-space:nowrap;align-items:center;gap:9px;box-shadow:0 2px 10px #001c1a66";
  panel.innerHTML='<span style="font-size:1.3em;color:#9df4dd">➤</span><span></span><button style="cursor:pointer;font:inherit;border:0;border-radius:16px;padding:3px 11px;background:#f5d28d;color:#352419">เริ่มใหม่</button>';
  document.body.append(panel);
  const [arrow,label,btn]=panel.children;
  btn.onclick=async()=>{
    btn.disabled=true;
    try{
      const r=await fetch("/dew-reset",{method:"POST",headers:{"x-practice":"dew"}});
      if(r.ok)location.replace("/");
    }finally{btn.disabled=false}
  };
  async function tick(){
    try{
      const {boss:b,player:p,engaged,next,trial}=await (await fetch("/dew-state")).json();
      if(!p || document.getElementById("arrival")){panel.style.display="none";return;}
      panel.style.display="flex";
      const live=b?.hp>0;
      const name=trial==="pollen-lotus"?"คางคกเขี้ยวบัวหลวง":trial==="crystal-geode"?"ปูยักษ์ก้ามจีโอด":trial==="amber-cobra"?"พญางูเห่ารากชาด":trial==="mill-marshal"?"ขุนพลกังหันหมัดโม่":trial==="camp-bell"?"กระทิงระฆังผาแดง":trial==="tower-bastion"?"ตุ่นป้อมปราการ":trial==="stairs-twinpine"?"กระรอกสนเพลิงสองหาง":trial==="hollow-glasswing"?"แตนหอกปีกแก้ว":"อัศวินใบบัว";
      arrow.style.display=live && !engaged?"block":"none";
      if(live)arrow.style.transform="rotate("+Math.atan2(b.y-p.y,b.x-p.x)+"rad)";
      label.textContent=!live?(next?"ปราบสำเร็จ · เก็บของดรอปก่อนเริ่มใหม่":"รอบอสปรากฏตัว"):
        p.hp<=0?"ล้มแล้ว · เริ่มใหม่ได้ทันที":!engaged?name+" · คลิกที่ตัวบอสเพื่อโจมตี":
        b.mode==="stunned"?(b.shield===0?"โล่แตก · โจมตีตอนนี้":"ติดสตัน"):
        b.move==="lotus.tusk"?"เขี้ยวงัด · อ้อมข้าง":
        b.move==="lotus.jets"?"แก้มปืนธารา · หลบออกข้างทั้งสองแนว":
        b.move==="lotus.bloom"?"บัวถล่มบึง · ออกจากวงแล้วหลบระหว่างกลีบ":
        b.move==="geode.pinch"?"ก้ามเพลิงหนีบ · ถอยออก":
        b.move==="geode.crush"?"ก้ามผ่าจีโอด · อ้อมไปทางก้ามเล็ก":
        b.move==="geode.ridges"?"สันแร่ระเบิด · หลบเข้าช่องว่างข้างแนวผลึก":
        b.move==="cobra.bite"?"เขี้ยวเจาะแก่น · หลบด้านข้าง":
        b.move==="cobra.fan"?"พายุใบมีดชาด · หลบระหว่างแนว":
        b.move==="cobra.roots"?"พันธนาการรากหนาม · เข้าชิดหรือออกช่องเปิด":
        b.move==="marshal.jab"?"หมัดเฟืองไม้ · หลบข้าง":
        b.move==="marshal.left"?"หมัดวายุซ้าย · ออกจากแนวลม":
        b.move==="marshal.right"?"หมัดวายุขวา · หลบอีกครั้ง":
        b.move==="marshal.mill"?"พายุหินโม่ · เข้าชิดตัวหรือถอยพ้นวง":
        b.move==="bell.butt"?"โขกหน้าผา · หลบข้าง":
        b.move==="bell.sweep"?"เขากวาดผาแดง · ถอยหรืออ้อมหลัง":
        b.move==="bell.rift"?"กระทืบศิลาสามสาย · หลบระหว่างแนวหิน":
        b.move==="bastion.breach"?"มุดดินถล่มป้อม · ถอยออกจากวง":
        b.move==="bastion.tile"?"กระเบื้องถล่ม 1/2 · เดินออกด้านข้าง":
        b.move==="bastion.salvo"?"กระเบื้องถล่ม 2/2 · หลบอีกครั้ง":
        b.move==="bastion.rake"?"ตะปบหินผา · หลบข้าง":
        b.move==="twinpine.left"?"สะบัดหาง 1/2 · ออกจากพัดไฟ":
        b.move==="twinpine.right"?"สะบัดหาง 2/2 · หลบกลับอีกด้าน":
        b.move==="twinpine.seed"?"ลูกสน 1/2 · วิ่งออกจากวง":
        b.move==="twinpine.burst"?"ลูกสน 2/2 · ระวังวงที่สอง":
        b.move==="glasswing.cross"?"ปีกผ่าลม · หลบช่องระหว่างแนวลม":
        b.move==="glasswing.lance"?"หอกลมเจาะ 1/2 · หลบข้าง":
        b.move==="glasswing.return"?"หอกลมเจาะ 2/2 · หลบอีกครั้ง":b.move==="dew.dash"?"พุ่งหยดน้ำ · หลบไปด้านข้าง":
        b.move==="dew.ripple"?"บ่อวุ้นกระเพื่อม · ออกจากวง":name+" · HP "+b.hp.toLocaleString("en-US");
    }finally{setTimeout(tick,180)}
  }
  tick();
})();
