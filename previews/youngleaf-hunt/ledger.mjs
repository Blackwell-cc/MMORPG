import {pickItemIcon} from '../../packages/client/src/art/ui/item-art.ts';

export function openLedger(sell,brew){
  const panel=document.createElement('dialog');
  panel.id='meadow-ledger';
  panel.innerHTML=`<style>
  #meadow-ledger{box-sizing:border-box;background:#18352fee;color:#fff2c9;border:2px solid #dbae70;
    border-radius:18px;box-shadow:0 12px 50px #15130788;width:min(850px,94vw);max-height:90vh;
    padding:18px 22px;font:16px Tahoma,sans-serif;line-height:1.5}
  #meadow-ledger::backdrop{background:#0d1c1e66}
  #meadow-ledger header,#meadow-ledger footer,#meadow-ledger nav{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
  #meadow-ledger header,#meadow-ledger footer{justify-content:space-between}
  #meadow-ledger nav{margin:12px 0}
  #meadow-ledger button{border:1px solid #a29c6c;background:#244e45;color:#ffefcb;
    cursor:pointer;padding:6px 11px;font:inherit;font-size:14px;border-radius:8px}
  #meadow-ledger button:hover,#meadow-ledger button.active{background:#f7d38a;color:#432918}
  #meadow-ledger table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}
  #meadow-ledger td,#meadow-ledger th{border-bottom:1px solid #527060;padding:6px 4px;text-align:right}
  #meadow-ledger td:first-child,#meadow-ledger th:first-child{text-align:left}
  #meadow-ledger th,#meadow-ledger small{font-size:14px;color:#b9d8c5}
  #meadow-ledger img{vertical-align:middle;width:40px;height:40px;margin-right:8px}
  #meadow-ledger footer{margin:14px 0 8px;color:#ffde92}
  #meadow-ledger b{font-size:21px}
  #meadow-ledger .rare{color:#9be2ff}
  #meadow-ledger .tag{font-size:13px;color:#b7dbca;text-align:left}
  #meadow-ledger .herb{color:#aff5b6}
  #meadow-ledger .treasure{color:#ffd18a}
  #meadow-ledger .need{color:#ffb397}
  #meadow-ledger button:disabled{opacity:.48;cursor:default;background:#244e45;color:#ffefcb}
  #meadow-ledger .mix td{padding:15px 5px}
  #meadow-ledger .mix td:nth-child(2){text-align:left}
  #meadow-ledger .mix img{width:33px;height:33px}
  #meadow-ledger .mix span{display:block;font-size:14px}
  #meadow-ledger .mix b{font-size:15px}
  #meadow-ledger .mix small{display:block}
  </style><header><b>ทุ่งใบอ่อน · ของดรอป</b><span></span><button aria-label="ปิด">ปิด  ×</button></header>
  <nav></nav><section></section><footer></footer><small></small>`;
  document.body.append(panel);
  const $=s=>panel.querySelector(s);
  $('button').onclick=()=>panel.close();
  let catalog,ledger,index=0;
  const num=n=>Number(n.toFixed(2)).toLocaleString('th-TH');
  const item=d=>'<img alt="" src="'+pickItemIcon(d.itemTypeId,48).url+'">'+d.name;
  const names=['สไลม์','เห็ด','กระต่าย','ปู','ด้วง','กอบลิน','ปรุงยา','ขายของ'];
  names.forEach((label,i)=>{
    const b=document.createElement('button');b.textContent=label;
    b.onclick=()=>{index=i;draw()};$('nav').append(b);
  });
  const tags={herb:'ปรุงยา',trade:'ขายทั่วไป',collectible:'ขายราคาดี',treasure:'ของสะสม',equipment:'อุปกรณ์',mapRare:'แรร์ประจำแมพ',crafted:'ยาที่ปรุง'};
  const label=d=>tags[d.pool]??(catalog.recipes.some(r=>r.ingredients.some(x=>x.key===d.itemTypeId))?'ปรุงยา':'วัตถุดิบ');
  function draw(){
    if(!ledger||!catalog||!panel.open)return;
    [...$('nav').children].forEach((b,i)=>b.classList.toggle('active',index===i));
    const {goods,coins,kills}=ledger;
    $('header span').textContent='ล่า '+kills.reduce((a,b)=>a+b,0)+' ตัว  ·  '+num(coins)+' เหรียญ';
    if(index<6){
      const s=catalog.summary[index];
      $('section').innerHTML='<table><thead><tr><th>'+s.monster+' · ล่าแล้ว '+kills[index]+' ตัว</th><th class="tag">ประเภท</th><th>โอกาส / ตัว</th><th>จำนวน</th><th>เหรียญ / ชิ้น</th></tr></thead><tbody>'+
        catalog.tables[index].map(d=>'<tr class="'+(d.pool==='mapRare'?'rare':d.pool)+'"><td>'+item(d)+'</td><td class="tag">'+label(d)+'</td><td>'+num(100*d.chance)+'%</td><td>'+d.min+(d.max===d.min?'':'–'+d.max)+'</td><td>'+d.sellPrice+'</td></tr>').join('')+'</tbody></table>';
      $('footer').textContent='ล่า 100 ตัว เก็บและขายครบทุกชิ้น ได้เฉลี่ย '+num(s.per100)+' เหรียญ';
      $('footer + small').textContent='สุ่มแต่ละแถวแยกกัน · แหวนอำพันสุ่มหนึ่งครั้งต่อมอนที่ล้ม · ปิดหน้าต่างแล้วกด F ใกล้ของเพื่อเก็บ';
    }else if(index===6){
      const qty=id=>goods.reduce((n,g)=>n+(g.itemTypeId===id?g.qty:0),0);
      const have=r=>r.ingredients.every(x=>qty(x.key)>=x.qty);
      $('section').innerHTML='<table class="mix"><thead><tr><th>ได้ครั้งละ 1 ขวด</th><th class="tag">วัตถุดิบ · มี / ใช้</th><th>มูลค่าวัตถุดิบ</th><th>ผลลัพธ์</th></tr></thead><tbody>'+
        catalog.recipes.map(r=>'<tr><td>'+item({...r,itemTypeId:r.output})+'<small>'+r.effect+'</small></td><td>'+
          r.ingredients.map(x=>'<span>'+item({...x,itemTypeId:x.key})+' <b class="'+(qty(x.key)<x.qty?'need':'herb')+'">'+qty(x.key)+' / '+x.qty+'</b></span>').join('')+
          '</td><td>'+r.cost+' เหรียญ<small>ซื้อจากร้าน '+r.buy+'</small></td><td><button '+(have(r)?'':'disabled')+'>ปรุง 1 ขวด</button><small>ปรุงไว้ '+qty(r.output)+'</small></td></tr>').join('')+'</tbody></table>';
      $('section').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{
        b.disabled=true;
        brew({requestId:crypto.randomUUID(),output:catalog.recipes[i].output});
      });
      $('footer').textContent=ledger.message||'ใช้เฉพาะวัตถุดิบ ไม่มีค่าใช้จ่ายเพิ่ม · ขายวัตถุดิบแล้วจะนำมาปรุงไม่ได้';
      $('footer + small').textContent='กลีบชบาแดงจากสไลม์ กระต่าย ปู  ·  ดอกระฆังฟ้าจากเห็ด ด้วง กอบลิน';
    }else{
      $('section').innerHTML=goods.length?'<table><thead><tr><th>ของที่เก็บได้</th><th>จำนวน</th><th>ราคาต่อชิ้น</th><th>ขายให้ร้านทดลอง</th></tr></thead><tbody>'+
        goods.map(g=>'<tr><td>'+item(g)+' <small>'+label(g)+'</small></td><td>'+g.qty+'</td><td>'+g.price+'</td><td><button>ขายทั้งกอง · '+num(g.price*g.qty)+'</button></td></tr>').join('')+'</tbody></table>':
        '<p>ยังไม่มีของให้ขาย ลองเข้าไปใกล้ของที่ตกแล้วกด F</p>';
      $('section').querySelectorAll('button').forEach((b,i)=>{
        const {stackId,qty,name,price}=goods[i];
        b.onclick=()=>{
          if(!confirm('ขาย '+name+' × '+qty+' รับ '+num(price*qty)+' เหรียญในรอบทดลองนี้หรือไม่'))return;
          sell({stackId,qty,requestId:crypto.randomUUID()});
        };
      });
      $('footer').textContent='มูลค่าของที่ยังไม่ได้ขาย '+num(goods.reduce((n,g)=>n+g.qty*g.price,0))+' เหรียญ';
      $('footer + small').textContent='รับซื้อของที่เก็บและยาที่ปรุงในรอบนี้ · ไม่รวมยาตั้งต้น · เมื่อรีเฟรชจะเริ่มใหม่';
    }
  }
  window.addEventListener('keydown',e=>{
    if(e.code!=='KeyL'||e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.target.closest('input,textarea,[contenteditable=true]'))return;
    e.preventDefault();e.stopPropagation();
    if(panel.open)panel.close();else{panel.showModal();draw()}
  },true);
  for(const event of ['pointerdown','mousedown','click','wheel','contextmenu'])panel.addEventListener(event,e=>e.stopPropagation());
  return (kind,data)=>{if(kind==='catalog')catalog=data;else ledger=data;draw()};
}
