import {root,read,url,save,write,render,decode} from "./common.mjs";
const grids=[
 "pear sundial columns north-steps east-steps basket spring arrow footbridge",
 "tower shed wagon trough hay flag brazier straw cypress",
 "pavilion tent stall kettle cart banner supplies broken cairn",
 "mill rotor grain sheaf bluff wheat bridge lean sacks",
 "heart cave arch deer yard seam pond hollow fir",
 "geode amber-rock pit mine-pool pass arch-foot crystal wall caps",
 null,
 "cabin logcart barrel chop column mosaic canopy minecart lamp",
 "basalt ridge crag rubble moss snag ledge shelf terrace"
];
const dir=root+"props/";
const meta={};
await render(async page=>{
 for(const [i,list] of grids.entries()){
  if(!list)continue;
  const cells=await page.evaluate(async ({sheet,i})=>{
    const image=new Image();image.src=sheet;await image.decode();
    const n=Math.ceil(image.width/3),step=image.height/3,canvas=document.createElement("canvas");
    canvas.width=n;canvas.height=n;
    const ctx=canvas.getContext("2d",{willReadFrequently:true});
    return Array.from({length:9},(_,j)=>{
      ctx.clearRect(0,0,n,n);
      ctx.drawImage(image,-n*(j%3),-step*Math.floor(j/3));
      ctx.clearRect(0,step,n,n-step);
      const img=ctx.getImageData(0,0,n,n),p=img.data;
      const white=p[3]>200 && p[0]>225;
      // Some sheets arrive with a very light checker matte despite RGBA.
      // Lift that neutral background, preserving the warm whites of the sails.
      let l=n,r=0,t=n,b=0;
      for(let y=0;y<n;y++)for(let x=0;x<n;x++){
        const k=4*(y*n+x);
        if(white){
          const d=255-Math.min(p[k],p[k+1],p[k+2]);
          let a=Math.min(1,Math.max(0,(d-14)/30));
          if(i===3 && j===0 && y>150 && y<354 && Math.abs(x-209)<67)a=1;
          if(a>0)for(let c=0;c<3;c++)p[k+c]=(p[k+c]-252*(1-a))/a;
          p[k+3]*=a;
        }
        if(p[k+3]<10)p[k+3]=0;
        if(p[k+3]<58)continue;
        l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
      }
      if(r<=l||b<=t)throw Error("Empty cell "+i+" "+j);
      const out=document.createElement("canvas");out.width=r-l+5;out.height=b-t+5;
      out.getContext("2d").putImageData(img,2-l,2-t);
      return {cell:[out.width,out.height],bounds:[l,t,r,b],white,data:out.toDataURL("image/webp",.96)};
    });
  },{sheet:url(root+"sources/"+i+".png"),i});
  list.split(" ").forEach((key,j)=>{
    const {data,cell,bounds,white}=cells[j];
    console.log(key,cell.join("x"),bounds.join(","),white?"key":"alpha");
    if(["yard","pit"].includes(key))return; // combined samples replaced by sheet 7
    const file=key+".webp";write(dir+file,decode(data));meta[key]={file,cell};
  });
 }
});
for(const key of ["silver-birch","red-maple","gold-maple","old-oak","elm","spruce","rock","bush","fern","buttercups","blossoms","daisy","leaves","bracken","logs","mushroom-stump","log","slate","fence","lantern"]){
  const {cell,anchor,file}=read("art/final/amber-root-v103/manifest.json").sprites[key];
  meta[key]={cell,anchor,file};
  write(dir+file,decode(url("art/final/amber-root-v103/"+file)));
}
save(dir+"catalog.json",meta);
