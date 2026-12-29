(()=>{
const rules=createLoot(boss.reward,options,Math.random,caps), gear=rules.items.filter(d=>d.slot);
const roles={all:"ทุกอาชีพ",warrior:"Warrior",mage:"Mage",archer:"Archer"};
const {grades}=boss.reward;
const note={berry:"ใช้ 1 ผล ปรุงยา HP +100",bell:"ใช้ 1 ดอก ปรุงยา MP +80",fragment:"ใช้ 6–10 ชิ้น เลือกแลกอุปกรณ์"};
const plus=o=>Object.entries(o).map(([k,v])=>k.toUpperCase()+" +"+v).join("　");
const icon=d=>'<img src="'+files[d.key]+'" alt="">';
const detail=d=>d.slot?plus(d.stats)+"<br>"+plus(d.bonus):note[d.key];
$("collection").innerHTML=rules.items.filter(d=>d.icon&&!d.dropOnly).map(d=>`<article title="${d.info}">${icon(d)}<div>
<span class="scope">${d.slot?"Lv."+d.itemLevel+"　·　"+roles[d.role]:"วัตถุดิบ　·　×"+d.qty}</span>
<h3>${d.name}</h3>
<p>${detail(d)}</p>
<div class="price"><strong>${d.chancePct}%</strong>　ขาย ${d.sell} ${d.slot?" · แลก "+d.exchangeCost+" แกน":""}</div></div></article>`).join("");
$("extra").innerHTML=rules.items.filter(d=>!d.icon).map(d=>`<div class="row" title="${d.info}">${icon(d)}<div>${d.name} ×${d.qty}<br><small>ขาย ${d.sell}</small></div><b>${d.chancePct}%</b></div>`).join("");
$("trade").innerHTML=gear.filter(d=>d.exchangeCost).map(d=>'<option value="'+d.key+'">'+d.name+" · "+d.exchangeCost+" แกน</option>").join("");
const ring=rules.byKey.ring;
$("feature").innerHTML=`<div class="gem">${icon(ring)}<div><div class="brand">BOSS EXCLUSIVE　 /　 Lv.${ring.itemLevel}</div>
<h2>${ring.name}　<strong>${ring.chancePct}%</strong></h2>
<div class="benefit">${plus(ring.stats)}　${plus(ring.bonus)}</div>
<div>${ring.passive.name} · ลดโล่มอนสเตอร์เพิ่ม ${ring.passive.bonus.break/100}%</div>
<small>ทุกอาชีพ · ดรอปเท่านั้น · ขาย ${rate(ring.sell)} เหรียญ</small></div></div>
<div class="tier"><h3>เซ็ต${boss.reward.set.name}</h3>
${boss.reward.set.tiers.map(t=>'<div><strong>'+t.count+' ชิ้น</strong>　'+Object.entries(t.bonus).map(([id,value])=>affix({id,value})).join(" · ")+'</div>').join("")}
<small>โบนัสสะสมจากชุด 3 ชิ้นและอาวุธ 1 ชิ้น · แหวนแยกอิสระ</small></div>`;
let bag=[],worn={},stock={},runs=0,seqNo=0;
const job=()=>$("role").value;
function add(line){
 if(line.quality)bag.push(line);
 else stock[line.key]=(stock[line.key]||0)+line.qty
}
function affix(o){
 const opt=options[o.id];
 return opt.name+" +"+(opt.unit==="bp"?o.value/100+"%":o.value)
}
function update(message){
 const totals=rules.totals(worn),stats=statsFor(20,job(),{},totals),n=stock.fragment||0;
 $("activeSet").textContent="เซ็ต "+rules.setCount(worn)+"/4 ชิ้น　·　เครื่องประดับทดลอง　"+(worn.accessory?ring.name+"  ✓  "+ring.passive.name:"ว่าง");
 $("count").textContent="ชนะ "+runs+" ครั้ง · เศษแกน "+n+" ชิ้น";
 $("stats").textContent=["ATK "+stats.atk,"MATK "+stats.matk,"DEF "+stats.def,"HP "+stats.maxHp,"MP "+stats.maxMp,"คริติคอล "+stats.critPct+"%","ความเร็วโจมตี "+stats.attackSpeedPct+"%",...Object.entries(totals.bonus).filter(([id])=>id!=="crit").map(([id,value])=>affix({id,value}))].join("　");
 $("report").textContent=message;
 $("stock").textContent="ยา HP "+(stock["potion.hp-m"]||0)+" ขวด　ยา MP "+(stock["potion.mp-m"]||0)+" ขวด";
 $("materials").textContent=rules.items.filter(d=>!d.slot&&d.key!=="fragment"&&stock[d.key]).map(d=>d.name+" ×"+stock[d.key]).join("　");
 $("sack").replaceChildren();
 for(const line of bag){
  const d=rules.byKey[line.key],g=grades.findIndex(x=>x.id===line.quality.grade);
  const b=document.createElement("button"),equipped=worn[d.slot]===line;
  b.classList.toggle("on",equipped);b.style.borderColor=["#c5cdd6","#72df94","#69baff"][g];
  b.innerHTML=`<span class="bag-icon" style="--grade:${b.style.borderColor}">${icon(d)}<em>${["I","II","III"][g]}</em><span>Lv.${d.itemLevel}</span></span>`+"<div>"+(equipped?"✓ ":"")+d.name+" · "+grades[g].name+"<br><small>"+(line.quality.options.map(affix).join(" · ")||"ค่าพื้นฐาน")+"</small></div>";
  b.onclick=()=>{
    if(!rules.canEquip(d.key,job(),20)){ $("report").textContent="ชิ้นนี้สำหรับ "+roles[d.role]+" เท่านั้น";return }
    if(equipped) delete worn[d.slot];else worn[d.slot]=line;
    update((equipped?"ถอด":"สวม")+d.name+" แล้ว")
  };
  $("sack").append(b)
 }
 if(!bag.length)$("sack").textContent="ยังไม่มีอุปกรณ์ ล่าบอสหรือกดลองของครบ 7 ชิ้น";
}
function hunt(n){
 const found={};
 for(let i=0;i<n;i++){
   runs++;
   for(const line of rules.roll("trial"+(++seqNo))){add(line);found[line.key]=(found[line.key]||0)+line.qty}
 }
 update("ได้รับ "+Object.entries(found).map(([key,qty])=>rules.byKey[key].name+" ×"+qty).join(" · "))
}
$("roll").onclick=()=>hunt(1);$("ten").onclick=()=>hunt(10);
$("role").onchange=()=>{delete worn["right-hand"];update("เปลี่ยนเป็น "+roles[job()])};
$("exchange").onclick=()=>{
 const key=$("trade").value, result=rules.exchange(key,stock.fragment||0,"trade"+(++seqNo));
 if(!result)return update("ต้องใช้เศษแกน "+rules.byKey[key].exchangeCost+" ชิ้น");
 stock.fragment=result.remaining;add(result.line);update("แลก "+rules.byKey[key].name+" แล้ว")
};
$("sample").onclick=()=>{
 for(const d of gear)if(!bag.some(item=>item.key===d.key))add(rules.sample(d.key));
 update("เพิ่มของตัวอย่างที่ยังขาด เลือกชิ้นที่อยากลองได้เลย ไม่ใช่ผลจากการล่า")
};
for(const [button,material] of [["red","berry"],["blue","bell"]]){
 $(button).onclick=()=>{
   const r=rules.brew(material,stock[material]||0);
   if(!r)return update("ต้องมี"+rules.byKey[material].name+" 1 ชิ้น");
   stock[material]=r.remaining;stock[r.output]=(stock[r.output]||0)+1;
   const potion=potions[r.output];
   update("ปรุงยาขวดกลางแล้ว 1 ขวด · ฟื้น "+(potion.mp?"MP "+potion.mp:"HP "+potion.heal))
 }
}
$("reset").onclick=()=>{worn={};stock={};runs=0;bag=[];update("เริ่มใหม่แล้ว")};
update("อุปกรณ์แต่ละชนิดสุ่มแยกกัน หนึ่งรอบได้หลายชิ้น");
})();
