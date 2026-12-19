// Render a proposal with the production portrait renderer, without changing live equipment.
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {createServer} from 'vite';
const {chromium}=createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT||'playwright');
const root=fileURLToPath(new URL('../../packages/client',import.meta.url));
const server=await createServer({root,server:{host:'127.0.0.1',port:18204,strictPort:true,hmr:false},logLevel:'error'});
await server.listen();
const browser=await chromium.launch(process.env.UPCLASS_PLAYWRIGHT?{channel:'msedge'}:{});
try{
 const page=await browser.newPage({viewport:{width:1320,height:804}});
 await page.route('**/wardrobe',route=>route.fulfill({contentType:'text/html',body:'<!DOCTYPE html><meta charset=utf-8><body></body>'}));
 await page.goto("http://127.0.0.1:18204/wardrobe");
 await page.evaluate(async()=>{
 const mod=f=>import('/src/art/world/'+f);
 const {outfitLayers,outfitReady}=await mod('outfit-layers.ts');
 const {warriorKit}=await mod('warrior-rig.ts');
 const {evaluate}=await mod('codex/warrior-v99g/warrior-rig-v99b/motion.mjs');
 const {draw}=await mod('codex/mage/mage.mjs');
 const {lookBits}=await import('/src/logic/warrior-look.ts');
 const {forestIcons}=await import('/src/art/ui/forest-icons.ts');
 async function image(url){const i=new Image();i.src=url;await i.decode();return i}
 const art={face:await image('/art/v62/warrior/idle.png'),parts:await image('/art/v99g/rig.png'),shield:await image('/art/v93-extra/azure-wolf-shield.png')};
 const config=[
 {lv:10,body:'hw-fin-collar',legs:'hw-burr-knees',sword:'hw-wasp-foil',shield:'hw-log-buckler',names:['ดาบเหล็กในปีกยาว','โล่วงปีตอยักษ์'],drops:['แตนปีกยาว','หนอนขอนไม้'],hilt:[96,280],tilt:47,scale:.544,shieldSize:183},
 {lv:15,body:'hw-scarlet-mantle',legs:'hw-silk-knot',sword:'hw-maple-saber',shield:'hw-shale-wall',names:['ดาบเขี้ยวเมเปิล','โล่เกล็ดผาซ้อน'],drops:['เขี้ยวเมเปิล','ตัวนิ่มเกล็ดหิน'],hilt:[84,275],tilt:44,scale:.553,shieldSize:171}
 ];
 document.head.insertAdjacentHTML('beforeend',`<style>
 @font-face{font-family:P;src:url('/art/v62/fonts/Prompt-SemiBold.ttf')}
 @font-face{font-family:T;src:url('/art/v62/fonts/Prompt-Medium.ttf')}
 *{box-sizing:border-box}body{margin:0;padding:30px 36px;color:#ffeecd;font:20px P;background:radial-gradient(ellipse at 65% -50%,#30564b,#112b28 74%);}
 header{display:flex;align-items:center;justify-content:space-between;height:84px;margin-bottom:20px}h1{font:35px P;line-height:1.45;margin:2px 0 0}small{font-size:14px;color:#efbd72;letter-spacing:3px}
 main{display:grid;grid-template-columns:1fr 1fr;gap:22px}article{border:1px solid #9c865e;border-radius:22px;overflow:hidden;background:#1d3d36}
 section{height:488px;position:relative;display:flex;justify-content:center;align-items:center;background:radial-gradient(#fffaeb,#f3dfb6);color:#442916}
 section:before{content:'';position:absolute;bottom:9px;width:270px;height:30px;background:radial-gradient(ellipse,#633c2260,transparent 70%)}
 canvas{position:relative}b{position:absolute;left:22px;top:20px;padding:3px 15px;background:#17453e;color:#fff0c9;border-radius:30px;font:22px P}
 article+article b{background:#85392a}
 footer{height:151px;display:grid;grid-template-columns:1fr 1fr;align-items:center;padding:0 19px;gap:10px}
 div.item{display:flex;align-items:center;gap:12px}img{width:94px;height:94px;padding:6px;object-fit:contain;background:radial-gradient(#416260,#122a26);border:1px solid #9d9167;border-radius:16px}
 strong{font:19px P}span{display:block;font:16px T;color:#b8d7c9;margin-top:5px}
 aside{text-align:right;font:18px T;color:#c9e0ce}
 </style>`);
 document.body.innerHTML='<header><div><small>UPCLASS ONLINE　 /　 HOLLOWWOOD</small><h1>ดาบและโล่ป่าโพรงไม้</h1></div><aside><small>WARRIOR</small><br>มือขวาถือดาบ　·　มือซ้ายถือโล่</aside></header><main></main>';
 for(const row of config){
  const block=document.createElement('article');
  block.innerHTML='<section><b>Lv.'+row.lv+'</b><canvas width="500" height="488"></canvas></section><footer></footer>';
  document.querySelector('main').append(block);
  const bits=lookBits({body:row.body,legs:row.legs,head:'hw-moss-crown','right-hand':row.sword,'left-hand':row.shield});
  const icons=[];
  for(const [i,k] of [row.sword,row.shield].entries()){
   const icon=await image(forestIcons[k]);icons.push(icon);
   const box=document.createElement('div');box.className='item';box.append(icon);
   box.insertAdjacentHTML('beforeend','<div><strong>'+row.names[i]+'</strong><span>'+row.drops[i]+'</span></div>');
   block.querySelector('footer').append(box);
  }
  for(let i=0;!outfitReady(bits);i++){if(i>200)throw Error('art missing');await new Promise(resolve=>setTimeout(resolve,30))}
  const layers=outfitLayers({},bits);
  const deg=Math.PI/180;
  layers.gripAngle=-7;
  layers.sword=(c,r)=>{
   const h=r.right.hand;
   c.save();c.translate(h.x,h.y);c.rotate((h.a+layers.gripAngle+row.tilt)*deg);c.scale(row.scale,row.scale);
   c.drawImage(icons[0],-row.hilt[0],-row.hilt[1]);c.restore();
  };
  layers.shield=(c,r)=>{
   const h=r.left.hand,w=row.shieldSize;
   c.save();c.translate(h.x,h.y);c.rotate(h.a*deg);c.translate(40,-8);c.scale(.81,1);
   c.filter='brightness(.45)';
   for(let x=-10;x<0;x+=2)c.drawImage(icons[1],x-w/2,-w/2,w,w);
   c.filter='none';c.drawImage(icons[1],-w/2,-w/2,w,w);c.restore();
  };
  const ctx=block.querySelector('canvas').getContext('2d');
  draw(ctx,{...art,outfit03:layers},'warrior',warriorKit(bits),evaluate('idle',0),239,451,.94,1);
 }
 await document.fonts.ready;
 });
 await page.screenshot({path:fileURLToPath(new URL('review.png',import.meta.url))});
}finally{await browser.close();await server.close()}
