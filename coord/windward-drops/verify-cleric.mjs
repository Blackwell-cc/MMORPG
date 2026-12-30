// From repository root: node --import tsx coord/windward-drops/verify-cleric.mjs
// Uses local Vite and Playwright with Chrome. Does not connect to a game room.
import {createServer} from "vite";
import {createRequire} from "node:module";
import {writeFileSync} from "node:fs";
import {EQUIPMENT,allowsEquipment} from "../../packages/shared/src/data/equipment.ts";
const {chromium}=createRequire(import.meta.url)("playwright");
const items=Object.values(EQUIPMENT).filter(i=>allowsEquipment(i,"cleric")&&!i.slot.startsWith("accessory"));
const cases=[
 ["Novice", ""],
 ["Novice B", "top.novice-b-shirt bottom.novice-b-pants"],
 ["Training","hat.training-cap top.training-shirt bottom.training-pants weapon.training-staff"],
 ["Traveler","hat.leather-cap top.traveler-outfit bottom.traveler-pants"],
 ["Tracker","top.tracker-outfit bottom.tracker-pants"],
 ["Azure Wolf","top.azure-wolf-outfit bottom.azure-wolf-pants"],
 ["Moon Alpha","top.moon-alpha-outfit bottom.moon-alpha-pants"],
 ["Oakheart","oakheart-crown oakheart-cuirass oakheart-breeches oakheart-staff offhand.puffcap-book"],
 ["Spore Sage","hat.spore-sage top.traveler-outfit bottom.traveler-pants weapon.leaf-staff offhand.puffcap-book"],
 ["Hollowwood","hw-moss-crown hw-fin-collar hw-burr-knees hw-gate-lantern hw-mossring-book"],
 ["Silk Knot","hw-moss-crown hw-fin-collar hw-silk-knot hw-fin-staff hw-mossring-book"],
 ["Scarlet Maple","hw-maple-hat hw-scarlet-mantle hw-maple-legs hw-maple-staff hw-maple-book"],
 ["Slate","hw-slate-hat hw-slate-body hw-slate-legs hw-slate-staff hw-slate-book"],
 ["Crystal Core","cv-warden-hat cv-warden-coat cv-warden-legs cv-warden-staff cv-warden-book"],
 ["Crystal Explorer","cv-prism-witch-hat cv-explorer-jacket cv-explorer-trousers cv-prism-staff cv-crystal-tome"],
 ["Ember","fs-ember-hat hw-scarlet-mantle fs-maple-legs fs-ember-staff fs-tide-book"],
 ["Solar","fs-solar-hat fs-slate-vest fs-slate-legs fs-solar-staff fs-tide-book"],
 ["Sun Band","fs-sun-band fs-slate-vest fs-slate-legs fs-solar-staff"],
 ["Maple Band","fs-maple-band hw-scarlet-mantle fs-maple-legs fs-ember-staff"],
 ["Golden Horn","fs-slate-helm fs-slate-vest fs-slate-legs fs-solar-staff"],
 ["Tower","wt-guard-hat wt-coat wt-legs wt-staff wt-book"],
 ["Tower • crest","wt-crest wt-coat wt-legs wt-staff wt-book"],
 ["Tower • diadem","wt-diadem wt-coat wt-legs wt-staff wt-book"],
 ["Caravan","cc-guard-hat cc-coat cc-legs cc-staff cc-book"],
 ["Caravan • crest","cc-crest cc-coat cc-legs cc-staff cc-book"],
 ["Caravan • diadem","cc-diadem cc-coat cc-legs cc-staff cc-book"],
 ["Windmill","wb-crest wb-coat wb-legs wb-staff wb-book"],
 ["Windmill • mask","wb-diadem wb-coat wb-legs wb-staff wb-book"],
 ["Amber Root","ag-crest ag-coat ag-legs ag-staff ag-book"],
 ["Amber • mask","ag-diadem ag-coat ag-legs ag-staff ag-book"],
 ["Guardian","guardian-crown guardian-cuirass guardian-legs guardian-staff"],
 ["Pollen Bell","pb-pollen-witch-hat pb-meadow-coat pb-meadow-trousers pb-bloom-staff pb-bloom-tome"],
 ["Wind Rise • Hymnal","wr-choral-cap wr-jacket-cleric wr-trousers-cleric wr-bell-scepter wr-hymnal"],
 ["Wind Rise • Atlas","wr-choral-cap wr-jacket-cleric wr-trousers-cleric wr-fin-staff wr-atlas"],
 ["Mixed • staff","hw-slate-hat wr-jacket-cleric hw-silk-knot cv-warden-staff"],
 ["Mixed • book","wr-choral-cap cv-warden-coat wr-trousers-cleric wr-hymnal"]
].map(([label,ids])=>{
 const gear={};
 for(const id of ids.split(" ").filter(Boolean)){
   const item=items.find(i=>i.itemTypeId===id);
   if(!item||gear[item.slot])throw Error(id);
   gear[item.slot]=id;
 }
 return {label,gear};
});
for(const i of items)if(!cases.some(c=>c.gear[i.slot]===i.itemTypeId))throw Error("missing "+i.itemTypeId);
const server=await createServer({root:"packages/client",define:{"process.env":"{}"},server:{host:"127.0.0.1",port:5187,open:false},logLevel:"error"});
await server.listen();
let browser;
try{
 browser=await chromium.launch({channel:"chrome"});
 const p=await browser.newPage();
 p.on("pageerror",e=>console.error(e.message));
 await p.route("**/cleric-test",r=>r.fulfill({contentType:"text/html",body:"<body></body>"}));
 await p.addInitScript(()=>window.process={env:{}});
 await p.goto(server.resolvedUrls.local[0]+"cleric-test");
 p.on("console",a=>{if(a.type()!=="warning")console.log(a.text().slice(0,155))});
 const data=await p.evaluate(async ({cases,items})=>{
  const {paintCharacter}=await import("/src/ui/character-painter.ts");
  const {lookBits}=await import("/src/logic/warrior-look.ts");
  const cleric=await import("/src/art/world/cleric-art.ts");
  const {sheet,Portrait}=await import("/src/ui/creator-art.ts");
  const {createFitting}=await import("/src/art/world/headwear.ts");
  const {MageArt}=await import("/src/art/world/mage-art.ts");
  function canvas(w,h){
   const c=document.createElement("canvas");c.width=w;c.height=h;
   return c.getContext("2d",{willReadFrequently:true});
  }
  // Run real player sprite callbacks with an isolated scene and a delayed load.
  const {ArtWorld}=await import("/src/art/world/world.ts");
  const scene=Object.assign(Object.create(ArtWorld.prototype),{
   players:new Map(),mage:new MageArt(),archer:{has:()=>false,set(){}},
   classFx:new Map(),dashFx:new Map(),ensureArt:()=>({}),gearReady:()=>false
  });
  const sprite=scene.createPlayer({id:"swap",isSelf:true});
  sprite.setAppearance("cleric.sun/F01:3:0");
  sprite.setMageTrial(true);
  sprite.setGear({});
  sprite.setGear(cases[32].gear);
  const view=scene.players.get("swap");
  if(view.rigBits!==0)throw Error("incomplete equipment applied");
  sprite.setGear({});
  scene.gearReady=()=>true;
  await new Promise(resolve=>setTimeout(resolve,150));
  if(view.rigBits!==0)throw Error("stale swap");
  const sheets=[];
  for(let i=0;i<3;i++){
   const ctx=canvas(1520,980);
   ctx.fillStyle="#0c2726";ctx.fillRect(0,0,1520,980);
   ctx.fillStyle="#ffda90";ctx.font="bold 24px Georgia";
   ctx.fillText("UPCLASS    /    CLERIC                                     WARDROBE     •     0"+(i+1)+"    /    03",30,43);
   sheets.push(ctx);
  }
  const review=canvas(1536,930);
  review.fillStyle="#102b28";review.fillRect(0,0,1536,930);
  review.fillStyle="#ffda90";review.font="bold 25px Georgia";
  review.fillText("UPCLASS    /    CLERIC",30,45);
  review.font="bold 16px Arial";review.fillText("EQUIPMENT FIT     /     06  –  09",1260,43);
  const heads=[];
  for(const [j,style] of ["M01","F01"].entries()){
   const portrait=new Portrait(style,await sheet(j===1,style));portrait.tint(3,0);
   const appearance=style+":3:0", head=await createFitting(appearance,portrait);
   heads.push(head);
   const actor={id:"test",life:{kind:"alive"},facing:1,wx:0,wy:0,x:0,y:0,look:{head},starterOutfit:true,moving:false};
   const mage=new MageArt();mage.set(actor.id,true,true);
   for(const [i,{label,gear}] of cases.entries()){
    const c=document.createElement("canvas");
    try{await paintCharacter(c,{job:"cleric",appearance,gear});}
    catch(e){throw Error(label+" "+e.message)}
    // Keep identical scale on both sides, including the two accepted controls.
    const slot=[2,5,6,7,8,11].indexOf(i);
    if(slot>=0){
     const x=18+slot%3*504,y=72+Math.floor(slot/3)*422;
     if(!j){
      review.fillStyle="#284641";review.fillRect(x,y,492,409);
      review.fillStyle="#f6dda4";review.font="bold 20px Georgia";review.textAlign="center";
      review.fillText(String(i+1).padStart(2,"0")+"    "+label,x+246,y+382);
     }
     const person=canvas(274,370);
     cleric.drawPortrait(person,lookBits(gear),head);
     review.drawImage(person.canvas,x-10+j*238,y-6);
    }
    const image=c.getContext("2d");
    if(image.getImageData(0,0,388,1).data.some((v,k)=>k%4===3&&v>120))throw Error("top clipped "+label);
    if(image.getImageData(0,0,1,524).data.some((v,k)=>k%4===3&&v>120))throw Error("left clipped "+label);
    actor.rigBits=lookBits(gear);
    const world=canvas(352,440);world.translate(176,413);world.scale(3.28,3.28);
    mage.draw(world,{},actor,1+i/30,true,new Map());
    if(!world.getImageData(0,0,352,440).data.some((v,k)=>k%4===3&&v===255))throw Error("blank "+label);
    const dest=sheets[Math.floor(i/12)], x=16+i%4*374,y=66+Math.floor(i%12/4)*301;
    if(!j){
     dest.fillStyle="#294944";dest.fillRect(x,y,365,290);
     dest.fillStyle="#f8dda5";dest.font="bold 17px Arial";dest.textAlign="center";
     dest.fillText(String(i+1).padStart(2,"0")+"    "+label,x+183,y+272);
    }
    dest.imageSmoothingQuality="high";
    if(j)dest.drawImage(world.canvas,x+182,y+3,192,243);
    else dest.drawImage(c,x+4,y+4,181,244);
   }
  }
  if(view.look.head?.key!=="F01:3:0")throw Error("saved head lost");
  const urls=new Set();
  for(const {gear} of cases){
   sprite.setGear(gear);
   const face=scene.outfitPortrait();
   if(!face || view.rigBits!==lookBits(gear) || face.url!==scene.rangedPortrait(false)?.url)throw Error("HUD stale");
   urls.add(face.url);
  }
  console.log("HUD variants",urls.size);
  if(urls.size<34)throw Error("missing HUD variants");
  sprite.setAppearance("cleric.sun");
  for(let n=0;n<100 && view.look.loading;n++)await new Promise(resolve=>setTimeout(resolve,25));
  if(view.look.head?.key!=="M01:3:0")throw Error("legacy Cleric head not fitted");
  sprite.destroy();
  const check=canvas(164,222);
  function snapshot(head,gear){
   if(!cleric.drawPortrait(check,lookBits(gear),head))throw Error("rig not ready");
   const pixels=check.getImageData(0,0,164,222).data;
   let opaque=0;
   for(let i=3;i<pixels.length;i+=4){
    if(pixels[i]>160)opaque++;
   }
   if(opaque<7000)throw Error("blank "+JSON.stringify(gear));
   return pixels;
  }
  function changed(a,b){
   let n=0;
   for(let i=0;i<a.length;i+=4){
    if(Math.abs(a[i+3]-b[i+3])>24 || (a[i+3]>100 &&
     Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>60))n++;
   }
   return n;
  }
  const bySlot=slot=>items.filter(i=>i.slot===slot).map(i=>i.itemTypeId);
  for(const head of heads){
   const base=snapshot(head,{});
   const expectedDefaults=["top.novice-b-shirt","bottom.novice-b-pants"];
   let maxResidual=0;
   for(const {slot,itemTypeId:id} of items){
    const delta=changed(base,snapshot(head,{[slot]:id}));
    if(delta<50&&!expectedDefaults.includes(id))throw Error("no visual change "+id+" "+delta);
    const residual=changed(base,snapshot(head,{}));
    maxResidual=Math.max(maxResidual,residual);
    if(residual>25)throw Error("leak "+id+" "+residual);
   }
   console.log("restore max changed pixels",maxResidual);
   let pairs=0;
   const lowers=new Map(bySlot("legs").map(legs=>[legs,snapshot(head,{legs})]));
   for(const body of bySlot("body")){
    const upper=snapshot(head,{body});
    for(const legs of bySlot("legs")){
     const both=snapshot(head,{body,legs});
     if(legs!=="bottom.novice-b-pants"&&changed(upper,both)<50) throw Error("legs lost "+legs+" "+body);
     if(body!=="top.novice-b-shirt"&&changed(lowers.get(legs),both)<50) throw Error("body lost "+body+" "+legs);
     pairs++;
    }
   }
   console.log("pairs",pairs);
  }
  function motionSheet(ids){
    const actions=canvas(1360,758);
    actions.fillStyle="#102b28";actions.fillRect(0,0,1360,758);
    actions.fillStyle="#ffdc99";actions.font="bold 21px Georgia";
    actions.fillText("UPCLASS    /    CLERIC                  WALK    •    CAST    •    RECOVERY",24,38);
    for(const [index,id] of ids.entries()){
     const {label,gear}=cases[id];
     for(const [j,t] of [0,160,275,360,520,730].entries()){
      const frame=canvas(540,540);
      frame.translate(270,500);frame.scale(3.35,3.35);
      const view={id:"action",look:{head:heads[index%2]},rigBits:lookBits(gear),wx:0,wy:0};
      const motion=t?{cast:{id:"test",launched:true},walked:0}:{walked:84,moveStart:0};
      cleric.paint(frame,view,motion,1,t,!t,j===0?-1:1,0,true);
      const x=j*224+8,y=index*232+54;
      actions.fillStyle="#294944";actions.fillRect(x,y,220,226);
      actions.imageSmoothingQuality="high";actions.drawImage(frame.canvas,x,y,220,220);
      actions.font="bold 12px Arial";actions.fillStyle="#f8dda5";actions.fillText(t?t+" ms":label,x+9,y+18);
     }
    }
    return actions;
  }
  sheets.push(motionSheet([11,32,35]),review,motionSheet([5,7,8]));
  return sheets.map(s=>s.canvas.toDataURL());
 },{cases,items});
 for(const [i,url] of data.entries())writeFileSync(new URL("cleric-fit-"+(i+1)+".png",import.meta.url),Buffer.from(url.split(",")[1],"base64"));
 console.log("items",items.length,"presets",cases.length);
}finally{await browser?.close();await server.close()}
