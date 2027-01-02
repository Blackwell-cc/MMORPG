import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {build}=require(process.env.UPCLASS_ESBUILD_MODULE||'esbuild');
const dir=fileURLToPath(new URL('.',import.meta.url));
const root=path.resolve(dir,'../../..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replaceAll('\r\n','\n');
const patch=(s,a,b)=>{if(!s.includes(a))throw new Error('Missing renderer anchor: '+a.slice(0,110));return s.replace(a,b)};
function lion(s){
 s=patch(s,'const hands={main:true,off:true};','const hands={main:true,off:true};\nconst fit={head:false,body:false,legs:false,main:false,off:false};');
 s=patch(s,'function part(i,name,...dst){c.drawImage(sheets[i],...atlas[i][name],...dst)}',`function part(i,name,...dst){
    const slot=({head:'head',body:'body',shoulder:'body',cape:'body',upper:'body',fore:'body',hand:'body',skirt:'body',thigh:'legs',shin:'legs',boot:'legs',sword:'main',shield:'off'})[name];
    if(id!==2||i!==1||!fit[slot]){c.drawImage(sheets[i],...atlas[i][name],...dst);return}
    if(name==='head'){
      const [x,y,w,h]=dst;
      c.drawImage(sheets[2],0,0,374,349,x-15*w/387,y-14*h/335,374*w/387,349*h/335);return;
    }
    if(name==='body'){c.drawImage(sheets[3],...dst);return}
    if(name==='hand'){c.drawImage(sheets[4],...dst);return}
    if(name==='skirt'){c.drawImage(sheets[2],1060,748,375,282,dst[0],dst[1],dst[2],dst[3]*1.22);return}
    c.drawImage(sheets[2],...atlas[i][name],...dst);
  }`);
 s=patch(s,'c.fillStyle=legs?"#46393a":"#472415";','c.fillStyle=id===2&&fit.legs?"#253e80":legs?"#46393a":"#472415";');
 s=patch(s,'return {paint,poseFor,advance,swap,hands,','return {paint,poseFor,advance,swap,hands,fit,');
 return s;
}
function drake(s){
 s=patch(s,'const sources={drake:drakeUrl},state={bare:false}',`import fitUrl from "./whitecrown-fit.png?url";
const sources={drake:drakeUrl,fit:fitUrl},state={bare:false};
let fitMask=0;
A.cloth.whitecrown=['#122033','#22435c','#37647c','#24475d','#102b42'];
A.leather.whitecrown=['#302332','#503346','#786054','#513a3e','#271c2a'];`);
 // Crop generated texture using explicit source coordinates, keeping original masks available.
 s=patch(s,'const cut = (box,outline) => {','const cut = (box,outline,source="drake") => {');
 s=patch(s,'ctx.drawImage(art.drake,0,0)','ctx.drawImage(art[source],0,0)');
 const extras=`
const fitBand=cut([418,278,398,141],'M418 347L463 294L540 280L589 316L613 294L650 335L796 335L809 400L657 399L617 416L579 394L535 408L481 409L430 385Z','fit')
const fitArrows=cut([278,471,188,266],'M279 520L312 490L376 475L424 471L455 550L438 591L460 620L431 681L398 730L363 677L334 614L279 585Z','fit')
const fitMantle=cut([490,531,318,170],'M494 548Q537 530 617 550Q698 571 750 548Q812 574 782 657L750 695L658 673L567 628Z','fit')
const fitVest=cut([425,549,446,455],'M532 551L754 582L796 616L773 672L772 716L815 829L852 882L862 971L820 957L769 998L704 938L660 947L614 1002L534 966L425 957L476 900L519 774L563 690L545 635Z','fit')
const fitPouch=cut([497,727,307,151],'M565 738L768 741L788 755L795 798L628 806L602 878L503 862L517 777L551 761Z','fit')
const fitShoulder=cut([388,544,242,189],'M390 690Q395 646 426 613L412 597L450 574L444 561Q510 530 572 563L612 605L618 638L565 689L536 729L500 701L449 727L411 729Z','fit')
const fitUpper=cut([850,315,218,410],'M858 315H1067V711L921 724L901 684L909 413L867 418L851 386Z','fit')
const fitLower=cut([845,811,223,340],'M904 848L922 818L964 816L1068 867V1149H894L886 1145L848 1119L851 1081L903 1053Z','fit')
const fitBootNear=cut([385,962,235,256],'M433 974L528 960L594 998L595 1052L565 1099Q609 1127 613 1188L613 1213H389V1170L410 1118L432 1075L430 1022Z','fit')
const fitBootFar=cut([628,962,250,256],'M652 976L744 964L809 994L810 1046L794 1100Q869 1124 872 1188L875 1213H630V1167L650 1108L671 1072L647 1022Z','fit')
`;
 s=patch(s,'const {joint,brush}=A',extras+'\nconst {joint,brush}=A');
 s=patch(s,'arrows(c,638,832)',';(fitMask&16?fitArrows:arrows)(c,638,832)');
 s=patch(s,"p(d,g(-129,0,-71,73,'#11173c','#3345af','#202e8b','#101332'),'#241922',4)","p(d,fitMask&2?g(-129,0,-71,73,'#10223b','#25618c','#284d83','#0c1f39'):g(-129,0,-71,73,'#11173c','#3345af','#202e8b','#101332'),'#241922',4)");
 s=patch(s,'vest(c,638,832)\n    pouch(c,638,832)\n    mantle(c,638,832)',`;(fitMask&2?fitVest:vest)(c,638,832);
    ;(fitMask&2?fitPouch:pouch)(c,638,832);
    ;(fitMask&2?fitMantle:mantle)(c,638,832)`);
 s=patch(s,"()=>skull(c,511,636)","()=>(fitMask&2?fitShoulder:skull)(c,511,636)");
 s=patch(s,"bowUpper(c,942,767,.373)",";(fitMask&8?fitUpper:bowUpper)(c,942,767,.373)");
 s=patch(s,"bowLower(c,942,767,.373)",";(fitMask&8?fitLower:bowLower)(c,942,767,.373)");
 s=patch(s,"p('M-13 -146V122',null,'#f4c571',1)","p('M-13 -146V122',null,fitMask&8?'#e1eeff':'#f4c571',1)");
 s=patch(s,"if(!drake)band(c,x,y,.365)","if(fitMask&1)fitBand(c,x,y);else if(!drake)band(c,x,y,.365)");
 s=patch(s,"A.trouser(c,b,'scaleMail')\n      A.boot(c,b,'scaleMail',b===r.near)",`A.trouser(c,b,fitMask&4?'whitecrown':'scaleMail');
      if(fitMask&4){const near=b===r.near;joint(c,b.ankle,()=> (near?fitBootNear:fitBootFar)(c,near?475:715,1156))}
      else A.boot(c,b,'scaleMail',b===r.near)`);
 // Hands stay on actual original procedural Archer hand art; select only worn gear.
 s+=`
export function fittingPose(){return A.rig(A.defaults.archer,{ms:0,walk:false,age:1000})}
export function fittingDraw(c,pose,mask,face=1,held=true){
  fitMask=mask;
  const r={...pose,clock:0,lean:0,gloves:'dragon',fold:0,cape:0,blink:0};
  const k={...A.defaults.archer,wrists:'dragon','left-hand':held?'bow':'none'};
  c.save();c.scale(face,1);c.lineCap=c.lineJoin='round';c.imageSmoothingQuality='high';
  cape(c,r);
  A.actor(c,layersFor(31,true,r),'archer',k,0,0,1,1,false,{pose:r});
  c.restore();
}
`;
 return s;
}
const data=(p)=>'data:image/'+(p.endsWith('.webp')?'webp':'png')+';base64,'+fs.readFileSync(p).toString('base64');
const result=await build({entryPoints:[path.join(dir,'preview.mjs')],bundle:true,write:false,format:'esm',target:'es2022',plugins:[{name:'whitecrown-fit-preview',setup(b){
 b.onResolve({filter:/\.png\?url$/},args=>({path:args.path.includes('whitecrown-fit')?path.join(dir,'drake-fitted-source.png'):path.resolve(args.resolveDir,args.path.replace('?url','')),namespace:'image'}));
 b.onLoad({filter:/.*/,namespace:'image'},args=>({contents:'export default '+JSON.stringify(data(args.path)),loader:'js'}));
 b.onLoad({filter:/warrior-ii[\\/]rig\.mjs$/},args=>({contents:lion(fs.readFileSync(args.path,'utf8').replaceAll('\r\n','\n')),loader:'js',resolveDir:path.dirname(args.path)}));
 b.onLoad({filter:/codex[\\/]drake[\\/]drake\.mjs$/},args=>({contents:drake(fs.readFileSync(args.path,'utf8').replaceAll('\r\n','\n')),loader:'js',resolveDir:path.dirname(args.path)}));
}}]});
const img=(id,p)=>`<img hidden id="${id}" src="${data(p)}">`;
const world=path.join(root,'packages/client/src/art/world');
const html=`<!doctype html><html lang="th"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Whitecrown Glacier · Equipment fitting</title><style>
*{box-sizing:border-box}body{margin:0;background:#101928;color:#e8f2fc;font:16px Tahoma,system-ui,sans-serif}main{max-width:1640px;margin:auto;padding:22px 28px}header{display:flex;justify-content:space-between;align-items:center;gap:20px;margin-bottom:14px}h1{font-size:29px;margin:3px 0}p{margin:4px 0;color:#b7c9db}.tag{color:#86cbe9;letter-spacing:1px;font-weight:bold;font-size:13px}nav,.controls{display:flex;gap:7px;flex-wrap:wrap}a,button{background:#22344d;border:1px solid #4b6985;border-radius:7px;color:#d6e9f8;padding:8px 12px;text-decoration:none;font:inherit;cursor:pointer}a:hover,button:hover,button.on{background:#365a78;color:white;border-color:#82cce8}.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.cell{border:1px solid #52708b;background:radial-gradient(ellipse at 50% 55%,#4a6c83,#26354b 70%);border-radius:12px;overflow:hidden;text-align:center}.cell h2{font-size:17px;color:#e0f4ff;margin:11px 6px 4px}.cell canvas{display:block;width:100%;height:auto}.pair{display:grid;grid-template-columns:1fr 1fr;gap:6px}.caption{font-size:13px;margin:3px 0 8px;color:#c0d1df}.controls{justify-content:center;margin:5px 12px 12px}.note{font-size:13px;margin:11px 0}#checks{display:none}@media(max-width:760px){main{padding:12px}header{display:block}nav{margin-top:9px}h1{font-size:23px}.grid{grid-template-columns:1fr}.cell h2{font-size:15px}button{font-size:13px}}
</style><main><header><div><p class="tag">UPCLASS ONLINE · N-03 · G6.228</p><h1>ธารน้ำแข็งมงกุฎขาว · ตรวจสวมอุปกรณ์</h1><p>โครงเดิมของ Lion Knight และ Drake Ranger · ภาพนิ่งเปรียบเทียบชุดเต็ม</p></div><nav><a href="?view=showcase">ภาพชุดเต็ม</a><a href="?view=party">เทียบชุดเดิม</a><a href="?view=detail">รายละเอียด</a><a href="?view=slots">แยกชิ้น</a><a href="?view=mix">สลับชุด</a></nav></header><div id="grid" class="grid"></div><p id="note" class="note"></p><pre id="checks"></pre></main>${img('lion',path.join(world,'warrior-ii/lion.webp'))}${img('wolf',path.join(world,'warrior-ii/wolf.webp'))}${img('lionfit',path.join(dir,'lion-fitted-atlas.png'))}<script type="module">${result.outputFiles[0].text}</script></html>`;
fs.writeFileSync(path.join(dir,'review.html'),html);
