const fs=require("fs"),{chromium}=require("playwright");
const src=__dirname+"/",out="packages/client/public/art/pine-watch/";
const read=f=>fs.readFileSync(src+f,"utf8").replace(/\r/g,"");
const play=read("play.js"),fit=read("fit/render.cjs"),data=require("./drops.json"),species=require("./profiles.json");
for(const s of ["items","monsters","held"])fs.mkdirSync(out+s,{recursive:true});
(async()=>{
 const b=await chromium.launch({channel:"chrome"});
 try{
 const p=await b.newPage();
 await p.exposeFunction("save",(name,s)=>fs.writeFileSync(out+name,Buffer.from(s.split(",")[1],"base64")));
 await p.route("http://pine.local/**",r=>r.fulfill({path:src+r.request().url().split("/").pop()}));
 await p.goto("http://pine.local/gear.png");await p.addScriptTag({content:`
 const spots=Array.from({length:6},()=>[0,0,0,0,0,1]),heroHeight=1;
 const cv=(w,h)=>Object.assign(document.createElement("canvas"),{width:w,height:h});
 ${play.slice(play.indexOf("const frame="),play.indexOf("return {tile,"))}if(i===1)c.clearRect(260,477,90,13);return tile;}
 window.makeHands=async(bindings)=>{
 ${fit.slice(fit.indexOf("const mk="),fit.indexOf("const {paintCharacter}")).replaceAll('"/pine/', '"http://pine.local/')}
 };
 `});
 await p.evaluate(async({data,species})=>{
 const bindings=species.slice(0,5).map((_,i)=>data.gear.slice(5*i,5*i+5).map(a=>a.id));
 await makeHands(bindings);
 for(const [key,im] of Object.entries(pineHands))await save("held/"+key+".png",im.src);
 const load=async f=>{const im=new Image();im.crossOrigin="anonymous";im.src="http://pine.local/"+f+".png";await im.decode();return im};
 const mon=await load("monsters-v1"),loot=await load("loot"),heart=await load("heart");
 for(const [i,m] of species.entries())await save("monsters/bp-"+m.key+".png",atlas(mon,i).toDataURL());
 for(const [name,image,w,h] of [["heads",pineParty,2022,438],["clothes",pineGear,760,1254]]){
   const tile=cv(w,h);tile.getContext("2d").drawImage(image,0,0);
   await save(name+".webp",tile.toDataURL("image/webp",.975));
 }
 async function icon(item,source,x,y,w,h){
   const tile=cv(192,192),c=tile.getContext("2d"),k=184/Math.max(w,h);
   c.imageSmoothingQuality="high";c.drawImage(source,x,y,w,h,96-w*k/2,96-h*k/2,w*k,h*k);
   const pix=c.getImageData(0,0,192,192),d=pix.data;
   const q=[0],seen=new Set(q);
   for(let i=0;i<q.length;i++){
     const n=q[i],j=4*n;
     if(d[j+3]&&d[j]+d[j+1]+d[j+2]<518)continue;
     d[j+3]=0;
     for(const v of [n-192,n+192,n-1,n+1])if(v>=0&&v<36864&&!seen.has(v)){seen.add(v);q.push(v)}
   }
   c.putImageData(pix,0,0);
   await save("items/"+item.id+".webp",tile.toDataURL("image/webp",.955));
 }
 await icon(data.goods[0],heart,0,0,1254,1254);
 async function grid(items,source,xs,ys){
   for(const [n,it] of items.entries()){
     const i=n%(xs.length-1),j=Math.floor(n/(xs.length-1));
     await icon(it,source,xs[i],ys[j],xs[i+1]-xs[i],ys[j+1]-ys[j]);
   }
 }
 await grid(data.goods.slice(1),loot,[10,262,508,755,1017],[64,296,538,779,1009,1253,1532]);
 await grid(data.gear,pineGear,[0,280,532,755,1012,1254],[0,254,510,759,987,1254]);
 },{data,species});
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
