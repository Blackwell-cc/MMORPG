const fs=require("fs"),path=require("path"),{pathToFileURL}=require("url");
const read=f=>fs.readFileSync(path.resolve(__dirname,f),"utf8").replace(/\r/g,"");
const spec=JSON.parse(read("../drops.json")).gear;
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
 // Keep the full profile of the legacy Maple staff in the portrait frame.
 if(id.endsWith("/archer/archer.mjs"))return s.replace("else fist(c, b, k.wrists, grip, mirror);",'else fist(c, b, layers?.pineMage ? "bark" : k.wrists, grip, mirror);');
 if(id.endsWith("/mage-art.ts"))return s.replace("233:204,507,1,1,false,motion","233:208,507,.94,1,false,motion");
 if(id.endsWith("/hollowwood-fit.ts"))return s.replaceAll(' && crown.id!=="wr-ram-helm"','');
 if(id.endsWith("/assassin/assassin.mjs"))return s.replace("c.drawImage(blade,-85,-171,256,256);",`
   const pine=Object.values(window.pineHands).includes(blade);
   if(pine)c.drawImage(blade,-53,-203,256,256);
   else c.drawImage(blade,-85,-171,256,256);`);
 if(id.endsWith("/cleric/cleric.mjs"))return s.replace(/function windSleeve[\s\S]*?(?=function drawSleeve)/,`
 function windSleeve(c,b){
   c.save();
   const s=b.shoulder,e=b.elbow,h=b.hand;
   c.lineCap="round";c.lineJoin="round";c.beginPath();c.moveTo(s.x,s.y);c.lineTo(e.x,e.y);c.lineTo(h.x,h.y);
   for(const [col,w] of [["#301918",40],["#b78459",35],["#ffeacc",30]]){c.lineWidth=w;c.strokeStyle=col;c.stroke()}
   c.translate(h.x,h.y);c.rotate(Math.atan2(e.y-h.y,e.x-h.x));
   for(const [col,x,w] of [["#36211b",10,33],["#29442b",13,27],["#ffc766",14,5],["#ffc766",36,4]]){c.fillStyle=col;c.fillRect(x,-18,w,36)}
   c.restore();
 }
 `);
 if(id.endsWith("/outfit-layers.ts"))return s.replace("guardianCoat:worn.body?",'pineMage:worn.body?.id==="wr-jacket-mage",guardianCoat:worn.body?').replace('["#714017","#f8e6be","#c2905e"]','["#462028","#903f62","#5c2739"]').replace("let img=forestCache.get(cacheKey)","let img=window.pineHands[i.id]??forestCache.get(cacheKey)");
 if(id.endsWith("/hollowwood-hands.ts"))return s
 .replace("53,203],angle:45,scale:.86","60,197],angle:45,scale:.74")
 .replace("91,158],jewel:[189,54],angle:-43,width:.92,length:1.22","108,140],jewel:[207,29],angle:-40,width:.94,length:1.17")
 .replace("91,166],jewel:[190,61],angle:-45,width:.92,length:1.20","109,144],jewel:[183,59],angle:-44,width:.93,length:1.16")
 .replace("fit===FOREST_HAND_FITS[\"wr-horn-bow\"]?makeBow(windBow(),true):","")
 .replace(/grip:\[113,114\].+/, 'grip:[155,151],top:[213,29],bottom:[41,222],offset:60,clip:"M0 0H256V256H0Z"},');
 if(id.endsWith("/windward-fit.ts")){
   const part=(a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)+1));
   const sleeves=part("export function windClericBack","function tails(")
    .replace("stamp(c,p.image", 'if(role==="warrior")fill(c,"M-18 -12 L25 -13 L18 19 L-17 37 Z","#573823");stamp(c,gear')
    .replace("#132238","#2c1325").replace("#287487","#8b425a").replace("#153452","#492036")
    .replace("#1b4655","#632744").replace("#174856","#413420").replace("#37747c","#89663b");
   const legs=part("export function windLegs","// Fit the two horns")
    .replace(/if\(steel\)\{[\s\S]*?\n      c.restore\(\);/,read("knees.txt").trim()+"\n      c.restore();")
    .replace(/if\(!top\)stamp.+/,'if(!top)stamp(c,gear,[645,49,.86,"M593 37 Q644 27 700 36 L703 58 Q654 71 586 59Z"]);');
   return s.slice(0,s.indexOf("const mageFront:"))+read("layers.ts").replace("// @sleeves",sleeves)+legs+"\nexport function windBow(){}";
 }
}
(async()=>{
 process.chdir(process.argv[2]||"C:/upclass-wardrobe-next");
 const {createServer}=await import(pathToFileURL(path.resolve("node_modules/vite/dist/node/index.js")).href);
 const v=await createServer({root:"packages/client",define:{"process.env":"{}"},logLevel:"error",server:{host:"127.0.0.1",port:5197,open:false},plugins:[{name:"bell-pines",enforce:"pre",transform}]});
 let b;
 try{
  await v.listen();b=await require("playwright").chromium.launch({channel:"chrome"});
  const p=await b.newPage();
  p.on("pageerror",e=>console.error(e.message));
  p.on("console",m=>{if(m.type()!=="warning")console.log(m.text().slice(0,160))});
  await p.route("**/pine-test",r=>r.fulfill({contentType:"text/html",body:"<body></body>"}));
  for(const file of ["gear.png","keepers.png"])await p.route("**/pine/"+file,r=>r.fulfill({path:path.resolve(__dirname,"..",file)}));
  await p.addInitScript(()=>window.process={env:{}});
  await p.goto(v.resolvedUrls.local[0]+"pine-test");
  await p.exposeFunction("save",(file,url)=>fs.writeFileSync(path.resolve(__dirname,path.basename(file)),Buffer.from(url.split(",")[1],"base64")));
  const all={};
  const write=(name,data)=>fs.writeFileSync(path.resolve(__dirname,name),data);
  await p.exposeFunction("collect",(actor,frames)=>{all[actor]=frames;});
  await p.exposeFunction("record",data=>{
   const {report,errors,old,bindings,labels}=data;
   write("checks.json",JSON.stringify({report,errors},null,2)+"\n");
   if(!process.argv.includes("--quick")){
    const manifest=spec.map(g=>{
     const [,job,k]=g.id.split("-");
     const i=jobs.indexOf(job);
     if(g.slot!==["head","body","legs","right-hand","left-hand"][k])throw Error(g.id);
     return {id:g.id,name:g.name,slot:g.slot,roles:g.roles,socket:bindings[i][k],alternate:old[k][i]};
    });
    write("slots.json",JSON.stringify(manifest,null,2)+"\n");
    write("wardrobe.html",read("viewer.html").replace("/*DATA*/",()=>JSON.stringify({labels,manifest,all})));
   }
  });
  await p.evaluate(require("./render.cjs"),{jobs,bindings,spec,quick:process.argv.includes("--quick")});
 }finally{await b?.close();await v.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
