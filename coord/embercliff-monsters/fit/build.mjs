import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const dir=fileURLToPath(new URL('.',import.meta.url));
const root=path.resolve(dir,'../../..');
const relative=f=>path.join(root,f);
function patch(src,from,to){if(!src.includes(from))throw Error('Missing rig anchor: '+from.slice(0,100));return src.replace(from,to);}
function transform(src){
 let s=src.replaceAll('\r\n','\n');
 const anchors=fs.readFileSync(relative('skills/upclass-equipment-fit/scripts/anchors.mjs'),'utf8');
 s=`import {insetNeck} from '../outfit03.mjs';\n${anchors}\n`+s;
 s=patch(s,'const hands={main:true,off:true};','const hands={main:true,off:true};\nconst fit={head:false,body:false,legs:false,main:false,off:false};');
 s=patch(s,'function part(i,name,...dst){c.drawImage(sheets[i],...atlas[i][name],...dst)}',`function part(i,name,...dst){
    const isHead=name==='head'&&fit.head;
    const isBody=['body','shoulder','upper','fore','hand'].includes(name)&&fit.body;
    const isLeg=['thigh','shin','boot'].includes(name)&&fit.legs;
    if(id!==1||!(isHead||isBody||isLeg)){c.drawImage(sheets[i],...atlas[i][name],...dst);return;}
    if(name==='hand'){c.drawImage(sheets[3],...dst);return;}
    const local={head:[22,6,440,401],body:[484,24,312,385],shoulder:[864,106,326,258],upper:[109,428,203,350],fore:[515,448,195,282],thigh:[89,815,218,402],shin:[470,814,240,286],boot:[481,1062,245,158]};
    if(isHead)dst=[dst[0],dst[1],dst[2]*440/421,dst[3]];
    c.drawImage(sheets[2],...local[name],...dst);
  }`);
 s=patch(s,'c.fillStyle=legs?"#46393a":"#472415";','c.fillStyle=fit.legs?"#4e2720":legs?"#46393a":"#472415";');
 // Retain the original grip silhouette and position, tinting only the material.
 s=patch(s,'if(!armor&&!back)cloth(c,"M-23 -12 Q-13 -27 4 -19 L18 -10 L15 12 L-16 14Z","#c67146");','if(!armor&&!back)cloth(c,"M-23 -12 Q-13 -27 4 -19 L18 -10 L15 12 L-16 14Z",fit.body?"#783529":"#c67146");');
 s=patch(s,'c.drawImage(sheets[0],781,851,260,316,-56,-114,102,218);\n      c.drawImage(sheets[0],1036,851,215,316,43,-114,144,218);',`if(fit[far?'off':'main']){
        // Align the shaft to the actual original wrist; keep proportions constant between hands.
        c.drawImage(sheets[2],774,851,462,315,-76,-112,244,218);
      }else{
        c.drawImage(sheets[0],781,851,260,316,-56,-114,102,218);
        c.drawImage(sheets[0],1036,851,215,316,43,-114,144,218);
      }`);
 s=patch(s,'const tone=fade(c,-4,-21,2,20,["#ffe2b4","#ffbd84","#ec915d","#ae5438"]);','const tone=fade(c,-4,-21,2,20,fit.body?["#d9956e","#b86549","#91422f","#5d2923"]:["#ffe2b4","#ffbd84","#ec915d","#ae5438"]);');
 s=patch(s,'const skin=fade(c,0,-18,0,21,["#ffe4b5","#ffbd87","#e38959","#ab5135"]);','const skin=fade(c,0,-18,0,21,fit.body?["#d9956e","#b86549","#91422f","#5d2923"]:["#ffe4b5","#ffbd87","#e38959","#ab5135"]);');
 for(const [from,to] of [[`"#ffd2a0",null,0);`,`fit.body?"#e2a17c":"#ffd2a0",null,0);`],[`null,"#8d412c",1.8);`,`null,fit.body?"#512720":"#8d412c",1.8);`],[`null,"#f8b87f",1.9);`,`null,fit.body?"#c68061":"#f8b87f",1.9);`],[`null,"#a55138",1.7);`,`null,fit.body?"#512720":"#a55138",1.7);`],[`"#ffe3af",null,0);`,`fit.body?"#e2a17c":"#ffe3af",null,0);`]])s=patch(s,from,to);
 s=patch(s,'part(armor,"fore",-27,-14,54,71);',`if(fit.body){
        // The original shoulder/elbow/hand joints are untouched. Bridge the cuff to the existing wrist.
        cloth(c,"M-14 34 Q0 30 14 34 L15 54 Q0 61 -14 54Z",fade(c,-13,37,14,55,["#55261e","#974936","#51251f"]),"#351b1b",2.2);
        part(armor,"fore",-27,-14,54,65);
      }else part(armor,"fore",-27,-14,54,71);`);
 s=patch(s,'else pivot(c,r.chest,r.chest.a+weight*19+trail+','else if(!fit.body) pivot(c,r.chest,r.chest.a+weight*19+trail+');
 s=patch(s,'if(armor)pivot(c,r.left.shoulder,0,()=>{c.scale(-1,1);part(1,"shoulder",-44,-28,82,65)});','if(fit.body)pivot(c,r.left.shoulder,r.chest.a*.5,()=>{c.scale(-1,1);part(0,"shoulder",-42,-35,85,63)});\n  else if(armor)pivot(c,r.left.shoulder,0,()=>{c.scale(-1,1);part(1,"shoulder",-44,-28,82,65)});');
 // Keep the Berserker's original hanging fabric, reusing its hip-relative cut and movement.
 s=patch(s,'fade(c,-21,8,21,30,["#6a1c25","#db4831","#992424","#681323"])','fade(c,-21,8,21,30,fit.body?["#4e211e","#c65232","#8e3023","#411c20"]:["#6a1c25","#db4831","#992424","#681323"])');
 s=patch(s,'cloth(c,"M-11 1 L10 5 L-5 61Z","#e15635",null,0);','cloth(c,"M-11 1 L10 5 L-5 61Z",fit.body?"#dd7547":"#e15635",null,0);');
 s=patch(s,'cloth(c,"M7 24 L20 4 L0 72Z","#671c22",null,0);','cloth(c,"M7 24 L20 4 L0 72Z",fit.body?"#62251e":"#671c22",null,0);\n      if(fit.body){\n        cloth(c,"M-16 -9 Q-9 32 -23 78 M10 -8 Q17 35 -5 84",null,"#c68b4d",2.8);\n      }');
 s=patch(s,'part(armor,"body",-72,-135,151,155);','part(armor,"body",-72,-135,151,155);\n    if(fit.body) fittedNeck(c,r,insetNeck,0,{fabric:"#6b2e23",trim:"#dba35d",depth:-1});');
 s=patch(s,'else part(0,"shoulder",-112,-72,153,98);','else if(fit.body)part(0,"shoulder",-75,-44,110,78);\n    else part(0,"shoulder",-112,-72,153,98);');
 s=patch(s,'return {paint,poseFor,advance,swap,hands,','return {paint,poseFor,advance,swap,hands,fit,');
 return s;
}
const result=await build({entryPoints:[path.join(dir,'preview.mjs')],bundle:true,write:false,format:'iife',target:'es2022',plugins:[{name:'local-ember-fit',setup(b){b.onLoad({filter:/warrior-ii[\\/]rig\.mjs$/},args=>({contents:transform(fs.readFileSync(args.path,'utf8')),loader:'js',resolveDir:path.dirname(args.path)}));}}]});
const img=(id,p,ext)=>`<img hidden id="${id}" src="data:image/${ext};base64,${fs.readFileSync(p).toString('base64')}">`;
const html=`<!doctype html><html lang="th"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Embercliff Berserker fitting</title><style>*{box-sizing:border-box}body{margin:0;background:#171c23;color:#ffefdc;font:16px Tahoma,system-ui,sans-serif}main{max-width:1600px;margin:auto;padding:22px}header{display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;gap:15px}h1{margin:0;font-size:31px}p{margin:3px 0;color:#d5c6b5}.tag{color:#edaa6c;font-weight:bold;letter-spacing:1px}nav{display:flex;flex-wrap:wrap;gap:6px}a,button{border:1px solid #836443;background:#342b2d;color:#ffda9f;border-radius:7px;padding:8px 12px;text-decoration:none;font:inherit;cursor:pointer}button.on{background:#af4a27;color:white}.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}.cell{border:1px solid #785d45;background:radial-gradient(ellipse at 50% 46%,#564139,#292630);border-radius:12px;overflow:hidden;text-align:center}.cell h2{font-size:18px;margin:10px 0;color:#ffdda8}.cell canvas{display:block;width:100%;height:auto}.cell p{font-size:14px;margin:0 0 9px}.scale{display:flex;gap:16px;align-items:center;margin-top:15px;color:#d8c3a8}.scale canvas{width:202px;height:157px;background:#394a42;border-radius:9px}.controls{margin-top:12px;display:flex;gap:8px;flex-wrap:wrap}.note{margin-top:11px;font-size:14px}#checks{display:none}@media(max-width:760px){main{padding:10px}header{display:block}h1{font-size:23px}.grid{grid-template-columns:1fr 1fr}.cell h2{font-size:15px}nav{margin-top:8px}}</style><main><header><div><p class="tag">UPCLASS ONLINE · S-01 · G6.225</p><h1>เพลิงคลั่งบะซอลต์ · Berserker Lv.50</h1><p>จำลองบนโครง Warrior II ที่ผ่าน · สเกลร่างและตำแหน่งข้อต่อเดิม</p></div><nav><a href="?view=party">ชุดเต็ม</a><a href="?view=detail">ซูมรายละเอียด</a><a href="?view=slots">แยกชิ้น</a><a href="?view=hands">ของถือ</a><a href="?view=mix">สลับชุด</a></nav></header><div id="grid" class="grid"></div><div id="scale" class="scale"></div><div id="controls" class="controls"></div><p class="note" id="note"></p><pre id="checks"></pre></main>${img('old',relative('packages/client/src/art/world/warrior-ii/wolf.webp'),'webp')}${img('fitted',path.join(dir,'fitted-atlas-v1.png'),'png')}${img('bracelet',relative('art/final/accessories-v1/icons/acc-ember-core.png'),'png')}<script>${result.outputFiles[0].text}</script></html>`;
fs.writeFileSync(path.join(dir,'review.html'),html);
