// Capture the actual equipment renderer using local Vite. No player save is read.
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
const { chromium } = createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT || "playwright");
const destination = resolve(process.argv[2] || "coord/mixed-clothing-797");
const phase = process.argv[3] || "after";
mkdirSync(destination, { recursive: true });
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1240, height: 630 } });
  await page.addInitScript(() => { window.process = { env: {} }; });
  await page.route("**/fit-review", route => route.fulfill({ contentType: "text/html", body: "<html><body style='margin:0;background:#fbf1dc'></body></html>" }));
  await page.goto("http://127.0.0.1:18217/fit-review");
  const matrix = phase === "matrix";
  const images = await page.evaluate(async ({matrix,gearIds,appearance}) => {
    const load = f => import("/src/art/world/" + f + ".ts");
    const [{ MageArt }, { ArcherArt }, { CharacterLook }, { lookBits }, { outfitReady }] = await Promise.all([
      load("mage-art"), load("archer-art"), load("character-look"), import("/src/logic/warrior-look.ts"), load("outfit-layers")
    ]);
    const img = {};
    for (const [k, v] of Object.entries({ idle: "v62/warrior/idle.png", rig: "v99g/rig.png", wolfShield: "v93-extra/azure-wolf-shield.png", travelerShield: "v93-extra/traveler-shield.png" })) {
      const image = new Image();
      image.src = "/art/" + v;
      await image.decode();
      img[k] = image;
    }
    const mage = new MageArt(), archer = new ArcherArt(), look = new CharacterLook();
    mage.set("mage", true); archer.set("archer", true); look.set(appearance);
    const cases = [
      { role: "warrior", head: "hat.leather-cap", body: "cc-coat", legs: "fs-slate-legs", "right-hand": "wb-saber", "left-hand": "fs-tide-wall" },
      { role: "mage", head: "cc-guard-hat", body: "wt-coat", legs: "hw-silk-knot", "right-hand": "cc-staff", "left-hand": "hw-mossring-book" },
      { role: "mage", head: "cc-guard-hat", body: "wb-coat", legs: "bottom.traveler-pants", "right-hand": "cc-staff", "left-hand": "offhand.puffcap-book" },
    ];
    if (matrix) {
      const { noviceReady } = await import("/src/art/world/novice-outfit.mjs");
      const tops=["top.novice-b-shirt","top.traveler-outfit","top.training-shirt",...gearIds.body];
      const pants=["bottom.novice-b-pants","bottom.traveler-pants","bottom.training-pants",...gearIds.legs];
      const sheets = {}, reports = [];
      const proof=document.createElement("canvas");proof.width=1384;proof.height=562;
      const p=proof.getContext("2d");p.fillStyle="#102f2a";p.fillRect(0,0,1384,562);
      const title=(s,x,y,sz,color)=>{p.fillStyle=color;p.font="bold "+sz+"px Tahoma";p.fillText(s,x,y);};
      title("UPCLASS ONLINE    /    ชุดผสมข้ามเซ็ต",25,41,23,"#ffda99");
      title("เสื้อ 11 แบบ   ×   กางเกง 13 แบบ   ×   4 อาชีพ",945,41,18,"#bfdac7");
      const samples={
        warrior:[5,5,"Warrior","เกล็ดผา × ใบเมเปิล"],
        mage:[10,4,"Mage","ผู้เฝ้ารากแก้ว × ไหมขอนไม้"],
        archer:[4,6,"Archer","เมเปิลชาด × เกล็ดผา"],
        novice:[1,10,"Novice","นักเดินทาง × ขบวนล้อทอง"]
      };
      for(const role of ["warrior","mage","archer","novice"]){
        const gear = role==="mage" ? {"right-hand":"cc-staff","left-hand":"hw-mossring-book"}
          : role==="archer" ? {"right-hand":"weapon.acorn-bow","left-hand":"offhand.oakwing-quiver"}
          : role==="warrior" ? {"right-hand":"wb-saber","left-hand":"fs-tide-wall"} : {};
        const starter=role==="novice";
        const codes=tops.flatMap(body=>pants.map(legs=>lookBits({body,legs,...gear})));
        const cv=document.createElement("canvas");cv.width=388;cv.height=524;
        const c=cv.getContext("2d",{willReadFrequently:true});
        const paint=bits=>role==="archer"?archer.drawPortrait(c,img,bits,look.head,starter):mage.drawPortrait(c,img,bits,role==="mage",look.head,starter);
        let ready=false;
        for(let n=0;n<120;n++){
          const status=codes.map(b=>outfitReady(b)&&noviceReady(b,starter));
          if(look.head&&status.every(Boolean)&&paint(codes[0])){ready=true;break;}
          await new Promise(r=>setTimeout(r,50));
        }
        if(!ready)throw Error("Missing assets for "+role);
        // Warm all field layers through the portrait module as well as
        // the independently imported readiness helper on Vite hot reload.
        for(const bits of codes)paint(bits);
        await new Promise(r=>setTimeout(r,350));
        const grid=document.createElement("canvas");grid.width=pants.length*120;grid.height=tops.length*135;
        const g=grid.getContext("2d");g.fillStyle="#f9efd9";g.fillRect(0,0,grid.width,grid.height);
        const detail=document.createElement("canvas");detail.width=1200;detail.height=Math.ceil(tops.length/4)*276;
        const d=detail.getContext("2d");d.fillStyle="#f9efd9";d.fillRect(0,0,detail.width,detail.height);
        const seen=new Set(), fail=[];
        codes.forEach((bits,i)=>{
          const row=Math.floor(i/pants.length),col=i%pants.length;
          c.clearRect(0,0,388,524);
          if(!paint(bits))throw Error("render failed");
          const [a,b,name,caption]=samples[role];
          if(row===a&&col===b){
            const sx=20+338*Object.keys(samples).indexOf(role);
            p.fillStyle="#fff0d7";p.beginPath();p.roundRect(sx,64,328,418,14);p.fill();
            p.drawImage(cv,sx+9,62,310,419);
            title(name,sx+6,512,20,"#ffe2a3");title(caption,sx+6,541,17,"#c1dcca");
          }
          const data=c.getImageData(109,202,180,245).data;
          let hash=2166136261;
          for(let k=0;k<data.length;k++)hash=Math.imul(hash^data[k],16777619);
          if(seen.has(hash))fail.push("duplicate "+row+"/"+col);
          seen.add(hash);
          // Central silhouette should stay opaque from cheek to pelvis.
          for(let y=25;y<166;y++){
            let solid=0;
            for(let x=79;x<=101;x++)if(data[(y*180+x)*4+3]>220)solid++;
            if(solid<18){fail.push("gap "+row+"/"+col+" y="+(y+202));break;}
          }
          const x=col*120,y=row*135;
          g.drawImage(cv,85,216,237,265,x,y,118,132);
          if(col===(row+4)%pants.length){
            const dx=(row%4)*300,dy=Math.floor(row/4)*276;
            d.drawImage(cv,54,190,300,248,dx,dy,300,248);
            d.fillStyle="#503122";d.font="bold 15px Arial";d.fillText(tops[row]+" / "+pants[col],dx+9,dy+266);
          }
        });
        reports.push({role,count:codes.length,unique:seen.size,issues:fail});
        for(const [suffix,sheet] of [["grid",grid],["detail",detail]])sheets[role+"-"+suffix]=sheet.toDataURL("image/png").split(",")[1];
      }
      sheets.preview=proof.toDataURL("image/png").split(",")[1];
      return {sheets,reports,tops,pants,appearance};
    }
    const results = [];
    for (const { role, ...gear } of cases) {
      const cv = document.createElement("canvas"); cv.width = 388; cv.height = 524;
      const ctx = cv.getContext("2d");
      const bits = lookBits(gear);
      let ok = false, readyFrames = 0;
      for (let n = 0; n < 200; n++) {
        if (look.head && outfitReady(bits)) {
          ctx.clearRect(0, 0, 388, 524);
          ok = role === "archer" ? archer.drawPortrait(ctx, img, bits, look.head) : mage.drawPortrait(ctx, img, bits, role === "mage", look.head);
          // The portrait module and Vite's hot-reloaded readiness module may
          // have independent image caches. Give the drawing path time to load.
          if (ok && ++readyFrames >= 30) break;
        }
        await new Promise(r => setTimeout(r, 40));
      }
      if (!ok) throw new Error("Could not draw " + JSON.stringify(gear));
      results.push(cv.toDataURL("image/png").split(",")[1]);
    }
    return results;
  },{matrix,appearance:process.argv[4]||"M01:3:0",gearIds:await import("../../packages/shared/src/data/field-catalog.ts").then(({FOREST_GEAR})=>Object.fromEntries(["body","legs"].map(slot=>[slot,FOREST_GEAR.filter(i=>i.slot===slot).map(i=>i.id)])))});
  if(matrix){
    const {sheets,...summary}=images;
    for(const [name,data] of Object.entries(sheets))writeFileSync(resolve(destination,name+".png"),Buffer.from(data,"base64"));
    writeFileSync(resolve(destination,"matrix.json"),JSON.stringify(summary,null,2)+"\n");
    console.log(summary.reports.map(({role,count,unique,issues})=>({role,count,unique,issues:issues.slice(0,4)})));
    if(summary.reports.some(r=>r.issues.length))process.exitCode=1;
  } else {
  images.forEach((image, i) => writeFileSync(resolve(destination, phase + "-" + (i + 1) + ".png"), Buffer.from(image, "base64")));
  if (phase === "after" && existsSync(resolve(destination,"before-1.png"))) {
    const cells=["before","after"].flatMap(label=>[1,2,3].map(i=>readFileSync(resolve(destination,label+"-"+i+".png")).toString("base64")));
    const sheet=await page.evaluate(async cells=>{
      const canvas=document.createElement("canvas");canvas.width=1320;canvas.height=1262;
      const c=canvas.getContext("2d");c.fillStyle="#102f2a";c.fillRect(0,0,1320,1262);
      const text=(str,x,y,size,color="#fff0d3",bold=false)=>{c.fillStyle=color;c.font=(bold?"bold ":"")+size+"px Tahoma";c.fillText(str,x,y);};
      text("UPCLASS ONLINE   /   ทดลองปรับชุดผสม R1",30,45,25,"#f5d298",true);
      text("ภาพจากตัววาดเกม • ท่ายืนและของถือเดียวกัน",30,78,17,"#b8cfbf");
      const headings=["Warrior   Lv.30 + Lv.20","Mage   Lv.25 + Lv.15","Mage   Lv.35 + Lv.5"];
      const details=["ขบวนล้อทอง × เกล็ดศิลา","ยามปีกชาด × ไหมขอนไม้","ผู้พิทักษ์ช่องผา × นักเดินทาง"];
      for(let i=0;i<3;i++){
        const x=24+i*432;
        text(headings[i],x+12,119,20,"#fff0d3",true);text(details[i],x+12,148,16,"#b8cfbf");
        for(let row=0;row<2;row++){
          const y=164+row*542;
          c.fillStyle=row?"#f8edd7":"#e7dcc6";c.beginPath();c.roundRect(x,y,408,526,14);c.fill();
          const img=new Image();img.src="data:image/png;base64,"+cells[row*3+i];await img.decode();
          c.drawImage(img,x+10,y+2,388,524);
          c.fillStyle=row?"#255b46":"#87674b";c.beginPath();c.roundRect(x+12,y+12,74,29,6);c.fill();
          text(row?"หลังแก้":"ก่อนแก้",x+21,y+33,15,"#fff2d8",true);
        }
      }
      text("ตรวจรอยต่อคอ · แขน · เอว · สัดส่วนกางเกง",36,1248,17,"#f5d298");
      return canvas.toDataURL("image/png").split(",")[1];
    },cells);
    writeFileSync(resolve(destination,"comparison.png"),Buffer.from(sheet,"base64"));
  }
  if (phase === "r2") {
    const cells = ["after", "r2"].flatMap(label => [1, 2, 3].map(i =>
      readFileSync(resolve(destination, label + "-" + i + ".png")).toString("base64")));
    const sheet = await page.evaluate(async cells => {
      const board = document.createElement("canvas");
      board.width = 1320; board.height = 994;
      const ctx = board.getContext("2d");
      ctx.fillStyle = "#102f2a"; ctx.fillRect(0, 0, board.width, board.height);
      const text = (str, x, y, size, color = "#fff1cd") => {
        ctx.fillStyle = color; ctx.font = "bold " + size + "px Tahoma"; ctx.fillText(str, x, y);
      };
      text("UPCLASS ONLINE    /    ชุดผสม R2", 28, 45, 27, "#ffcf82");
      text("รอยต่อใต้คางและปกเสื้อ   •   ภาพจากตัวเกมในเครื่อง", 825, 43, 17, "#c2dbd0");
      const titles = ["Warrior    ขบวนล้อทอง", "Mage    ยามปีกชาด", "Mage    ผู้พิทักษ์ช่องผา"];
      const gear = ["เสื้อ Lv.30  ×  กางเกงเกล็ดศิลา Lv.20", "เสื้อ Lv.25  ×  กางเกงไหมขอนไม้ Lv.15", "เสื้อ Lv.35  ×  กางเกงนักเดินทาง Lv.5"];
      for (let i = 0; i < 3; i++) {
        const x = 24 + 432 * i;
        text(titles[i], x + 5, 90, 21);
        text(gear[i], x + 5, 118, 16, "#b4cebe");
        const draw = async j => {
          const img = new Image(); img.src = "data:image/png;base64," + cells[3*j+i]; await img.decode();
          if (j === 1) {
            ctx.fillStyle = "#fff2db"; ctx.beginPath(); ctx.roundRect(x, 138, 408, 530, 14);ctx.fill();
            ctx.drawImage(img, x + 10, 140);
            ctx.fillStyle = "#1b5a46";ctx.beginPath();ctx.roundRect(x+12,150,49,30,6);ctx.fill();
            text("R2",x+25,171,16);
          }
          const y = 687 + j * 149;
          ctx.save();ctx.beginPath();ctx.roundRect(x,y,408,138,12);ctx.clip();
          ctx.fillStyle = j ? "#fff2db" : "#efe4d1"; ctx.fillRect(x,y,408,138);
          ctx.drawImage(img,103,i===0?210:219,204,69,x,y,408,138);
          ctx.fillStyle = j ? "#1b5a46" : "#785e46";ctx.beginPath();ctx.roundRect(x+9,y+9,48,30,6);ctx.fill();
          text(j?"R2":"R1",x+21,y+30,16);
          ctx.restore();
        };
        await draw(0); await draw(1);
      }
      return board.toDataURL("image/png").split(",")[1];
    },cells);
    writeFileSync(resolve(destination,"comparison-r2.png"),Buffer.from(sheet,"base64"));
  }
  console.log("Rendered", images.length, phase, "portraits");
  }
} finally { await browser.close(); }
