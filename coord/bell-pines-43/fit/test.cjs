const {chromium}=require("playwright"),{pathToFileURL}=require("url"),fs=require("fs");
(async()=>{
 const b=await chromium.launch({channel:"chrome"});
 try{
  const page=await b.newPage();
  page.on("pageerror",console.error);
  await page.goto(pathToFileURL(__dirname+"/wardrobe.html").href);
  const ret=await page.evaluate(async()=>{
    const out=document.createElement("canvas");out.width=1800;out.height=610;
    const c=out.getContext("2d");c.fillStyle="#112e2c";c.fillRect(0,0,1800,610);
    let images=0;
    for(let j=0;j<5;j++){
      document.querySelectorAll("#jobs button")[j].click();
      document.querySelector("#sets button").click();
      const both=[...document.images];
      await Promise.all(both.map(im=>im.decode()));
      both.forEach((im,f)=>{
        const x=j*360,y=f*305;
        c.fillStyle="#38534b";c.fillRect(x+3,y+3,354,299);
        c.drawImage(im,17,162,354,266,x+3,y+4,354,266);
        c.textAlign="center";c.font="bold 17px Georgia";c.fillStyle="#ffe4a0";c.fillText(labels[j],x+180,y+289);
      });
      for(let k=0;k<5;k++){
        const old=both.map(im=>im.src);
        document.querySelectorAll(".slot")[k].click();
        await Promise.all(both.map(im=>im.decode()));
        if(both.some((im,f)=>im.src===old[f]))throw Error("no swap");
      }
      if(key!==0)throw Error("mask");
      for(const frames of Object.values(all).slice(j*2,j*2+2)){
        for(const url of Object.values(frames)){const img=new Image();img.src=url;await img.decode();if(img.naturalWidth!==388)throw Error("width");images++}
      }
    }
    return {images,canvas:out.toDataURL("image/jpeg",.96)};
  });
  fs.writeFileSync(__dirname+"/sleeves.jpg",Buffer.from(ret.canvas.split(",")[1],"base64"));
  console.log("decoded",ret.images);
  for(const width of [375,1366]){
   await page.setViewportSize({width,height:860});
   console.log(width,await page.evaluate(()=>document.documentElement.scrollWidth));
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
