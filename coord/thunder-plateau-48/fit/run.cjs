const fs=require("fs"),path=require("path"),{pathToFileURL}=require("url");
const read=f=>fs.readFileSync(path.resolve(__dirname,f),"utf8").replace(/\r/g,"");
const anchors=read("../../../skills/upclass-equipment-fit/scripts/anchors.mjs");
const probes=read("../../../skills/upclass-equipment-fit/scripts/probes.mjs");
const spec=JSON.parse(read("../drops.json")).gear;
// The temporary Wind Rise socket aliases stay inside the Vite preview.
const jobs=["warrior","mage","archer","assassin","cleric"];
const bindings=jobs.map((j,i)=>[
 ["wr-ram-helm","wr-oat-hat","wr-kite-hood","wr-wind-mask","wr-choral-cap"][i],
 "wr-jacket-"+j,"wr-trousers-"+j,
 ["wr-needle-sword","wr-fin-staff","wr-horn-bow","wind-compass-dagger","wr-bell-scepter"][i],
 ["wr-compass-shield","wr-atlas","wr-oat-quiver","wind-compass-dagger-off","wr-hymnal"][i]
]);
function transform(src,id){
 if(!id.includes("/src/art/world/"))return;
 const s=src.replace(/\r/g,"");
 if(id.endsWith("/headwear.ts"))return s.replace('const { a, b } = c.getTransform();',`const { a, b } = c.getTransform();
   if(window.headAudit && c.canvas.width===388){
     const t=c.getTransform();
     window.headAudit.push({scale:Math.hypot(t.a,t.b),x:t.e,y:t.f});
   }`);
 if(id.endsWith("/archer/archer.mjs"))return s.replace("const r = motion2?.pose ?? rig(k, motion2), top",`const pose0 = motion2?.pose ?? rig(k, motion2),r=img.outfit03?.stormBow?{...pose0,left:{...pose0.left,elbow:{...pose0.left.elbow,x:pose0.left.elbow.x+17},hand:{...pose0.left.hand,x:pose0.left.hand.x+30}}}:pose0, top`).replace('if (!layers?.chest && k.shoulders === "moss")', 'if(layers?.stormCape)joint(c,r.chest,()=>layers.stormCape(c));if (!layers?.chest && k.shoulders === "moss")');
 if(id.endsWith("/character-look.ts"))return s.replace("return { ...fitted, back(c: Context)",`return { ...fitted, front(c:Context) {
  if(id==="wr-choral-cap"){c.save();c.clip(new Path2D("M-165 -71 Q29 -166 159 -72 L158 80 H-160Z"));fitted.front(c);c.restore();return;}
  if(id==="wr-ram-helm"){
   c.save();c.clip(new Path2D("M-65 -70 Q-51 -138 7 -140 Q80 -140 74 -44 L66 -8 L21 10 L-47 -25 Z"));fitted.front(c);c.restore();return;
  }
  if(id!=="wr-kite-hood" && id!=="wr-oat-hat")return fitted.front(c);
  c.save();c.clip(new Path2D(id==="wr-kite-hood"?"M-53 -33 Q-27 -111 54 -116 Q94 -102 84 -23 L46 13 L-28 9Z":"M-94 -43 L26 -119 L78 -106 L108 -83 L97 12 L-126 13Z"));fitted.front(c);c.restore();
 }, back(c: Context)`).replace("rear(c); fitted.back(c);",`rear(c); if(id==="wr-ram-helm"){c.save();c.clip(new Path2D("M-59 -96 Q0 -175 65 -90 L67 -11 L-42 -20Z"));fitted.back(c);c.restore();}else fitted.back(c);`);
 // One camera for the comparison sheet. Preserve each rig's native proportions.
 if(id.endsWith("/assassin-art.ts"))return s.replace("w/2,h*.95,Math.min(w/335,h/496)","w/2,498,1");
 if(id.endsWith("/cleric-art.ts"))return s.replace("h*.958,scale,1","498,1,1");
 if(id.endsWith("/archer-art.ts"))return s.replace("kit,194,498,1,1,false","kit,174,498,1,1,false");
 if(id.endsWith("/codex/mage/mage.mjs"))return s.replace("const layers = img.outfit03;",`const layers = img.outfit03;
   if(layers?.stormRod){
     const a=r.right;
     r={...r,right:{...a,elbow:{...a.elbow,x:a.elbow.x-8},hand:{...a.hand,x:a.hand.x-19}}};
   }`);
 if(id.endsWith("/mage-art.ts"))return s.replace("233:wide?208:204,507,wide ? .94 : 1","233:225,498,1");
 if(id.endsWith("/hollowwood-fit.ts"))return s.replace("windJacket(top,base)","windJacket(top,base,tone)").replaceAll(' && crown.id!=="wr-ram-helm"','');
 if(id.endsWith("/assassin/assassin.mjs"))return s.replace("else c.drawImage(blade,-85,-171,256,256);","else if(Object.values(window.stormHands).includes(blade))c.drawImage(blade,-83,-181,256,256);else c.drawImage(blade,-85,-171,256,256);");
 if(id.endsWith("/cleric/cleric.mjs"))return s
 .replace('if (k.cape === "sun") mantle2(c, r, cut2, true, gear?.windClericBack ? 4 : 0);', '$&\n  if(gear?.stormMantle)mantle2(c,r,cut2,false,5);')
 .replace('if (k.cape === "sun") mantle2(c, r, cut2, false, gear?.windClericBack ? 4 : 0);','if (k.cape === "sun"){ if(!gear?.stormMantle)mantle2(c, r, cut2, false, gear?.windClericBack ? 4 : 0);else joint(c,r.chest,()=>{const z=brush(c);z.p("M-13 -80 Q-43 -106 -63 -89 L-82 -68 Q-53 -53 -26 -68Z","#ffe3b2","#3e2630",2.8);z.p("M-14 -82 Q-48 -101 -65 -83 L-74 -73 Q-53 -66 -26 -75Z","#fff9ea","#f1b847",2.4)}); }')
 .replace('const gear=img.wind;',`const gear=img.wind;
  if(gear?.stormStaff){
    const a=r.right;
    r={...r,right:{...a,elbow:{...a.elbow,x:a.elbow.x-10},hand:{...a.hand,x:a.hand.x-18}}};
  }`)
 .replace(/function windSleeve[\s\S]*?(?=function drawSleeve)/,`
 function windSleeve(c,b){
   const s=b.shoulder,e=b.elbow,h=b.hand;
   function panel(d,col,edge="#39202a",width=2.6){
     const shape=new Path2D(d); c.fillStyle=col;c.fill(shape);
     if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke(shape)}
   }
   c.save();c.translate(s.x,s.y);c.rotate(Math.atan2(e.y-s.y,e.x-s.x));
   c.lineJoin="round";c.scale(Math.hypot(e.y-s.y,e.x-s.x)/57,1);
   panel("M-6 -14 Q4 -24 32 -19 L64 -18 Q77 -4 65 15 L24 21 L4 16 Q-14 12 -6 -14Z","#d8ac89");
   panel("M-4 -13 Q12 -23 31 -17 L63 -16 L55 9 L26 13 L35 5 L2 9Z","#fff3dc",null);
   panel("M27 -19 Q22 -2 29 20 L20 18 Q11 3 18 -18Z","#f7b53e","#774125",2);
   panel("M20 -17 Q17 -7 20 5 L23 2 L23 -17Z","#fffcca",null);
   panel("M32 -18 L51 -12 L42 -8 L57 -4 L40 -3 L36 -8Z","#f0d7ba",null);
   c.restore();
   c.save();c.translate(h.x,h.y);c.rotate(Math.atan2(e.y-h.y,e.x-h.x));
   c.scale(Math.max(.9,Math.hypot(e.x-h.x,e.y-h.y)/62),1);
   panel("M9 -24 Q33 -23 60 -17 C69 -15 75 -9 74 1 Q72 14 56 15 Q30 20 12 35 Q4 15 9 -24Z","#ecd2b7");
   panel("M15 -22 Q42 -21 61 -14 Q67 -12 68 -6 L49 1 L56 1 Q31 12 21 22Z","#fff7df",null);
   panel("M7 -24 L25 -23 Q24 5 29 24 L12 36 Q4 5 7 -24Z","#097a87");
   panel("M25 -22 L31 -21 Q27 1 35 20 L28 25 Q21 3 25 -22Z","#fac156","#7b4416",1.7);
   panel("M6 -24 L12 -24 Q9 6 17 32 L11 37 Q3 5 6 -24Z","#ffe590","#854828",1.8);
   c.restore();
 }
 `);
 if(id.endsWith("/outfit-layers.ts"))return 'import {stormCape} from "./windward-fit.ts";\n'+s.replace('if(i.kind)selected.add(i.kind);','if(i.kind)selected.add(i.kind);if(i.id==="wr-horn-bow")result.stormBow=true;if(i.id==="wr-bell-scepter")result.stormStaff=true;if(i.id==="wr-fin-staff"||i.id==="wr-bell-scepter")result.stormRod=true;').replace("pineMage:worn",'stormMantle:worn.body?.id==="wr-jacket-cleric",stormCape:worn.body?.id==="wr-jacket-archer"?stormCape:undefined,pineMage:worn').replace('["#714017","#f8e6be","#c2905e"]','["#111436","#4e55a3","#292455"]').replace("let img=forestCache.get(cacheKey)","let img=window.stormHands[i.id]??forestCache.get(cacheKey)");
 if(id.endsWith("/meadow-hands.mjs"))return s.replace("const vy=1-.12*flex","const vy=(img.stormLength??1)*(1-.12*flex)").replace("c.lineTo(-depth+vibrate,-24)","c.lineTo(-Math.max(depth,-(img.nockX??-35))+vibrate,-24)");
 if(id.endsWith("/hollowwood-hands.ts"))return anchors+s
 .replace('case "staff": {',`case "staff": {
      if(fit===FOREST_HAND_FITS["wr-fin-staff"])return staffMount(image,{
        angle:-38.65,origin:[80,177],scale:.69,split:10,top:-68,bottom:98,
        colors:["#221b47","#6668b8","#302353","#151331"],jewel:[166,77]},at);
      if(fit===FOREST_HAND_FITS["wr-bell-scepter"])return staffMount(image,{
        angle:-38,origin:[79,177],scale:.69,split:10,top:-55,bottom:98,
        colors:["#935e41","#fff1d6","#fff6e6","#b79294"],jewel:[162,77]},at);`)
 .replace('"wr-compass-shield":{kind:"shield",size:183','"wr-compass-shield":{kind:"shield",size:166')
 .replace("c.rotate((h.a+gripAngle+fit.angle)*rad);","c.rotate((h.a+gripAngle)*rad);if(fit===FOREST_HAND_FITS['wr-needle-sword'])c.scale(1.12,.84);c.rotate(fit.angle*rad);")
 .replace("53,203],angle:45,scale:.86","59,198],angle:45,scale:.74");
 if(id.endsWith("/windward-fit.ts")){
   const sleeves=s.slice(s.indexOf("export function windClericBack"),s.indexOf("function tails("))
    .replace("stamp(c,p.image,jackets[role].pad);", 'if(near || role!=="warrior")stamp(c,gear,jackets[role].pad);else stamp(c,gear,[480,72,.85,"M450 51 L467 52 L510 66 L493 94 L460 86Z"]);')
    .replace("#132238","#171c47").replace("#287487","#5356bd").replace("#153452","#1c204d")
    .replace("#1b4655","#f6eada").replace("#ffe4a5","#454ab0").replace("#174856","#31314b").replace("#37747c","#9c95be")
    .replace("#855039","#736897").replace("#422722","#242137").replace("#492626","#373152")
    .replace('const dark=role==="warrior"?"#31314b":"#4a342e"', 'const dark=role==="archer"?"#603c2f":"#31314b"')
    .replace('short?"#916437":"#efb64f"','"#efb64f"');
   const cuff=sleeves.replace(/      fill\(c,"M6 -23[\s\S]*?(?=    }else\{)/,`
      fill(c,"M6 -21 Q18 -29 56 -18 L59 17 Q37 27 7 23Z","#1f2370");
      for(const x of [35,14]){
        c.save();c.translate(x,0);
        fill(c,"M-5 -20 C-10 -36 16 -29 20 -16 Q25 -4 18 18 C15 32 -8 34 -6 21 Q1 -1 -5 -20Z","#a299c4","#211d32",2);
        fill(c,"M-4 -21 Q0 -31 13 -21 Q22 -8 12 12 Q9 19 -2 19 Q3 3 -4 -21Z","#fff9f3","");
        c.restore()
      }
      fill(c,"M5 -19 Q13 0 6 22 L13 24 Q22 0 12 -20Z","#ffa918","#4e2f1b",2);
`);
   return probes+anchors+s.slice(0,s.indexOf("const mageFront:"))+read("layers.ts").replace("// @sleeves",cuff);
 }
}
(async()=>{
 process.chdir(process.argv[2]||"D:/upclass-work/bell-live");
 const {createServer}=await import(pathToFileURL(path.resolve("node_modules/vite/dist/node/index.js")).href);
 const v=await createServer({root:"packages/client",cacheDir:path.resolve(__dirname,"../local/storm-vite"),define:{"process.env":"{}"},logLevel:"error",server:{host:"127.0.0.1",port:5287,open:false},plugins:[{name:"storm-fitting",enforce:"pre",transform}]});
 let b;
 try{
  await v.listen();b=await require("playwright").chromium.launch({channel:"chrome"});
  const p=await b.newPage();
  p.on("pageerror",e=>console.error(e.message));
  p.on("console",m=>{if(m.type()!=="warning")console.log(m.text().slice(0,160))});
  await p.route("**/storm-probes.mjs",r=>r.fulfill({contentType:"application/javascript",body:probes}));
  await p.route("**/storm-test",r=>r.fulfill({contentType:"text/html",body:"<body></body>"}));
  await p.route("**/storm/gear.png",r=>r.fulfill({path:path.resolve(__dirname,"../drops-gear45.png")}));
  await p.addInitScript(()=>window.process={env:{}});
  await p.goto(v.resolvedUrls.local[0]+"storm-test");
  await p.exposeFunction("save",(file,url)=>fs.writeFileSync(path.resolve(__dirname,path.basename(file)),Buffer.from(url.split(",")[1],"base64")));
  const write=(name,data)=>fs.writeFileSync(path.resolve(__dirname,name),JSON.stringify(data,null,2)+"\n");
  await p.exposeFunction("record",({report,errors,old})=>{
   write("checks.json",{report,errors});
   if(errors.length||report.length!==10||report.reduce((sum,row)=>sum+row.frames,0)!==402||spec.length!==25)throw Error("Incomplete wardrobe");
   write("slots.json",spec.map(g=>{
     const [, , job,k]=g.id.split("-");
     const i=jobs.indexOf(job);
     if(g.slot!==["head","body","legs","right-hand","left-hand"][k])throw Error(g.id);
     return {id:g.id,name:g.name,slot:g.slot,roles:g.roles,socket:bindings[i][k],alternate:old[k][i]};
   }));
  });
  await p.evaluate(require("./render.cjs"),{jobs,bindings,spec,quick:process.argv.includes("--quick")});
 }finally{await b?.close();await v.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
