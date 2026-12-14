import {pickItemIcon} from '../../packages/client/src/art/ui/item-art.ts';

export function openLedger(sell){
  const panel=document.createElement('dialog');
  panel.id='meadow-ledger';
  panel.innerHTML=`<style>
  #meadow-ledger{box-sizing:border-box;background:#18352fee;color:#fff2c9;border:2px solid #dbae70;
    border-radius:18px;box-shadow:0 12px 50px #15130788;width:min(780px,94vw);max-height:90vh;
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
  </style><header><b>ทุ่งใบอ่อน · ของดรอป</b><span></span><button aria-label="ปิด">ปิด  ×</button></header>
  <nav></nav><section></section><footer></footer><small></small>`;
  document.body.append(panel);
  const $=s=>panel.querySelector(s);
  $('button').onclick=()=>panel.close();
  let catalog,ledger,index=0;
  const num=n=>Number(n.toFixed(2)).toLocaleString('th-TH');
  const item=d=>'<img alt="" src="'+pickItemIcon(d.itemTypeId,48).url+'">'+d.name;
  const names=['สไลม์','เห็ด','กระต่าย','ปู','ด้วง','กอบลิน','ขายของ'];
  names.forEach((label,i)=>{
    const b=document.createElement('button');b.textContent=label;
    b.onclick=()=>{index=i;draw()};$('nav').append(b);
  });
  function draw(){
    if(!ledger||!catalog||!panel.open)return;
    [...$('nav').children].forEach((b,i)=>b.classList.toggle('active',index===i));
    const {goods,coins,kills}=ledger;
    $('header span').textContent='ล่า '+kills.reduce((a,b)=>a+b,0)+' ตัว  ·  '+num(coins)+' เหรียญ';
    if(index<6){
      const s=catalog.summary[index];
      $('section').innerHTML='<table><thead><tr><th>'+s.monster+' · ล่าแล้ว '+kills[index]+' ตัว</th><th>โอกาส / ตัว</th><th>จำนวน</th><th>เหรียญ / ชิ้น</th></tr></thead><tbody>'+
        catalog.tables[index].map(d=>'<tr class="'+(d.pool==='mapRare'?'rare':'')+'"><td>'+item(d)+'</td><td>'+num(100*d.chance)+'%</td><td>'+d.min+(d.max===d.min?'':'–'+d.max)+'</td><td>'+d.sellPrice+'</td></tr>').join('')+'</tbody></table>';
      $('footer').textContent='ล่า 100 ตัว เก็บและขายครบทุกชิ้น ได้เฉลี่ย '+num(s.per100)+' เหรียญ';
      $('small').textContent='สุ่มแต่ละแถวแยกกัน · แหวนอำพันสุ่มหนึ่งครั้งต่อมอนที่ล้ม · ปิดหน้าต่างแล้วกด F ใกล้ของเพื่อเก็บ';
    }else{
      $('section').innerHTML=goods.length?'<table><thead><tr><th>ของที่เก็บได้</th><th>จำนวน</th><th>ราคาต่อชิ้น</th><th>ขายให้ร้านทดลอง</th></tr></thead><tbody>'+
        goods.map(g=>'<tr><td>'+item(g)+'</td><td>'+g.qty+'</td><td>'+g.price+'</td><td><button>ขายทั้งกอง · '+num(g.price*g.qty)+'</button></td></tr>').join('')+'</tbody></table>':
        '<p>ยังไม่มีของให้ขาย ลองเข้าไปใกล้ของที่ตกแล้วกด F</p>';
      $('section').querySelectorAll('button').forEach((b,i)=>{
        const {stackId,qty,name,price}=goods[i];
        b.onclick=()=>{
          if(!confirm('ขาย '+name+' × '+qty+' รับ '+num(price*qty)+' เหรียญในรอบทดลองนี้หรือไม่'))return;
          sell({stackId,qty,requestId:crypto.randomUUID()});
        };
      });
      $('footer').textContent='มูลค่าของที่ยังไม่ได้ขาย '+num(goods.reduce((n,g)=>n+g.qty*g.price,0))+' เหรียญ';
      $('small').textContent='รับซื้อเฉพาะของที่เก็บในรอบนี้ · ไม่รวมยาตั้งต้น · เมื่อรีเฟรชจะเริ่มใหม่';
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
