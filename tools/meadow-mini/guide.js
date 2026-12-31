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
      const {boss:b,player:p,engaged,next}=await (await fetch("/dew-state")).json();
      if(!p || document.getElementById("arrival")){panel.style.display="none";return;}
      panel.style.display="flex";
      const live=b?.hp>0;
      arrow.style.display=live && !engaged?"block":"none";
      if(live)arrow.style.transform="rotate("+Math.atan2(b.y-p.y,b.x-p.x)+"rad)";
      label.textContent=!live?(next?"ปราบสำเร็จ · เก็บของดรอปก่อนเริ่มใหม่":"รอบอสปรากฏตัว"):
        p.hp<=0?"ล้มแล้ว · เริ่มใหม่ได้ทันที":!engaged?"อัศวินใบบัว · คลิกที่ตัวบอสเพื่อโจมตี":
        b.mode==="stunned"?"โล่แตก · โจมตีตอนนี้":b.move==="dew.dash"?"พุ่งหยดน้ำ · หลบไปด้านข้าง":
        b.move==="dew.ripple"?"บ่อวุ้นกระเพื่อม · ออกจากวง":"อัศวินใบบัว · HP "+b.hp.toLocaleString("en-US");
    }finally{setTimeout(tick,180)}
  }
  tick();
})();
