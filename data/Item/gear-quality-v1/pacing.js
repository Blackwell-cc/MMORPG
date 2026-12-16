// G7.24 design calculator. Derive one fixed proposal from a reference route.
// A player's pace changes exposure, never the per-kill proposal itself.
(function(root){
 const seen=(p,n)=>-Math.expm1(n*Math.log1p(-p));
 const perKill=(target,n)=>-Math.expm1(Math.log1p(-target)/n);
 function derive(d){
  let earned=0;
  const route=d.rows.map((src,i)=>{
    const meadow=src.map==='meadow-01';
    const start=earned;
    const count=meadow?
      Math.max(src.required,Math.ceil((src.threshold-earned-src.reward)/src.xp)):
      Math.max(src.required,Math.floor(d.minutes[1]*60*d.huntShare/6/src.seconds));
    if(meadow)earned+=src.reward+src.xp*count;
    const main=src.gear.find(g=>g.key==='weapon.tracker-sword');
    const target=main ? .10:meadow ? .02:.05;
    const grades=main?[.55,.25,.20]:meadow?[.65,.25,.10]:[.60,.25,.15];
    const cap=main ? .05:meadow ? .025:.02;
    const chance=Math.min(cap,perKill(target,count)/grades[2]);
    const sum=src.gear.reduce((s,g)=>s+g.base,0);
    // Split the target between items on one monster, preserving drop ratios.
    const gear=src.gear.map(g=>{
      const base=Math.round(chance*g.base/sum*10000)/10000;
      return {...g,base,oldBase:g.base,blue:base*grades[2],oldBlue:g.base*(meadow ? .005:.02)};
    });
    return {...src,count,start,end:earned,grades,gear,target};
  });
  return route;
 }
 function evaluate(d,route,index,minutes,requiredOnly=false){
  let miss=1,oldMiss=1,extra=0,expected=0,total=0;
  const rows=route.filter(r=>r.map===d.maps[index]).map(r=>{
   const n=requiredOnly?r.required:Math.max(r.required,index===0?Math.round(r.count*minutes/d.minutes[0]):Math.floor(minutes*60*d.huntShare/6/r.seconds));
   total+=n;
   // Map-exclusive relics use a single independent shared roll, unchanged.
   const relicMiss=index===1?1-d.relicBlue:1;
   miss*=Math.pow(relicMiss,n);oldMiss*=Math.pow(relicMiss,n);
   const gear=r.gear.map(g=>{
     const before=seen(g.oldBlue,n),after=seen(g.blue,n);
     miss*=1-after;oldMiss*=1-before;
     extra+=(g.base-g.oldBase)*n*g.sell;
     expected+=g.blue*n;
     return {...g,before,after};
   });
   return {...r,n,gear};
  });
  return {rows,total,old:1-oldMiss,now:1-miss,extra,expected:expected+(index===1?total*d.relicBlue:0)};
 }
 root.Pacing={derive,evaluate,seen,perKill};
})(globalThis);
