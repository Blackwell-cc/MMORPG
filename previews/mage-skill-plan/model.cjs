// G5.6 proposal only. Milliseconds. No imports from a live room or save.
const Plan = (() => {
  const spells = [
    // name, mastery, base, gain, MP, cooldown, cast, recovery, details, payoff
    ["เพลิงประทับ","เชี่ยวชาญไฟ",100,4,4,3600,450,240,
      "ตามเป้าล็อก ระเบิดใส่อีกไม่เกิน 2 ตัว", "เผาเป้าหลักซ้ำ 20% หลังโดน 1.5 วิ"],
    ["วงแหวนน้ำแข็ง","เชี่ยวชาญน้ำแข็ง",88,4,5,5500,550,260,
      "วงใต้เป้า สูงสุด 4 ตัว ลดความเร็วเดิน 30% นาน 2 วิ", "เพิ่มเวลาช้าเป็น 3 วิ"],
    ["อัสนีลูกโซ่","เชี่ยวชาญสายฟ้า",88,4,4,4000,260,240,
      "ชิ่งใส่เป้าใหม่ ไม่ย้อนซ้ำตัวเดิม", "ชิ่งถึงตัวที่ 4 ด้วยพลัง 60%"],
    ["หอกศิลา","เชี่ยวชาญดิน",112,4,6,6000,720,260,
      "แทงจากพื้นใต้เป้า 1 ตัว ลดหลอดโล่เพิ่ม 25%", "เพิ่มผลต่อหลอดโล่จาก 25% เป็น 50%"]
  ].map(([name,passive,base,step,mp,cd,cast,recovery,info,bonus]) =>
    ({name,passive,base,step,mp,cd,cast,recovery,info,bonus}));
  const builds = [
    ["ล่าตัวเดียว", [10,1,8,10,5,0,4,5,1,5,5]],
    ["ฟาร์มกลุ่ม", [6,10,10,1,2,5,5,0,5,5,5]],
    ["สี่ธาตุ", [9,7,8,8,4,3,4,4,1,4,2]],
    ["เริ่มล่า", [6,1,1,1,2,0,0,0,0,3,0]],
  ];
  const start = () => [1,1,1,1,0,0,0,0,0,1,0];
  const cost = r => r.reduce((a,b)=>a+b,0)-5;
  const valid = (r,job) => Number.isInteger(job) && job>=1 && job<=50 &&
    r.length===11 && cost(r)<=job-1 &&
    r.every((v,i)=>Number.isInteger(v) && v>=start()[i] &&
      v<=(i<4?10:i<8?Math.floor(r[i-4]/2):5));
  function mage(r,n) {
    return spells.map((s,i)=>{
      const k=r[i], p=r[i+4];
      const hit=k ? Math.round((s.base+s.step*(k-1))*(1+.03*p)) : 0;
      const mp=s.mp + [4,7,10].filter(v=>v<=k).length;
      const cast=Math.round(s.cast*(1-.03*r[10]));
      const t=cast+[320,100,0,160][i];
      const events=[[t,hit]];
      const splashPct=40+4*p, icePct=8*p, chainPct=[100,85+3*p,65+7*p,...(p===5?[60]:[])];
      if(i===0 && p===5) events.push([t+1500,Math.round(hit*.20)]);
      if(i===1) events[0][1]=Math.round(hit*((100+icePct*Math.min(n-1,2))/100))*Math.min(n,4);
      if(i===0 && n>1) events.push([t, Math.round(hit*splashPct/100)*(Math.min(n,3)-1)]);
      if(i===2) chainPct.slice(1,n)
        .forEach((factor,j)=>events.push([t+100*(j+1), Math.round(hit*factor/100)]));
      return {...s,splashPct,icePct,chainPct,hit,mp,cast,events,len:cast+s.recovery,rank:k};
    });
  }
  // One repeatable reference route, not an optimal Warrior build.
  // Starter sweep 2, thrust/bash/steadfast 1. Spend first on cleave path,
  // then take Storm and Thrust, Edge for packs, Bash to finish.
  function warrior(points,n) {
    const ranks={sweep:2,thrust:1,bash:1,steadfast:1,cleave:0,storm:0,edge:0,guard:0};
    for(const [id,goal] of [["sweep",3],["cleave",10],["storm",10],["thrust",10],["edge",10],["bash",10]]){
      const add=Math.min(points,goal-ranks[id]);
      ranks[id]+=add; points-=add;
    }
    const base=(id,first,step)=>Math.round(74*(first+step*(ranks[id]-1))/120);
    const center=base("cleave",210,25);
    const skills=[
      ["sweep",8,1280,583,[[258,74*n]]],
      ["cleave",16,7000,1239,[[696,center+Math.round(center*(ranks.cleave>=5 ? 0.7 : 0.5))*(n-1)]]],
      ["storm",24,14000,1343,(ranks.storm===10?[293,620,947,1274]:[293,620,947]).map(t=>[t,n*base("storm",65,8)])],
      ["thrust",12,5000,794,[[264,n*base("thrust",135,15)]]],
      ["bash",10,6000,784,[[302,n*base("bash",100,15)]]]
    ].map(([name,mp,cd,len,events])=>({name,mp,cd,len,events,rank:ranks[name]}));
    return {ranks, skills, edge:ranks.edge&&n>1?base("edge",30,5)*Math.min(n-1,ranks.edge>=5?2:1):0};
  }
  function run(r,n,seconds,isWarrior=false) {
    const w=warrior(cost(r),n);
    const skills=isWarrior?w.skills:mage(r,n);
    const basicDps=isWarrior?78/.93:17*1.2/1.25;
    const regen=isWarrior?2:2+.2*r[9];
    const end=seconds*1000,split=end/2;
    let mp=120,t=0,damage=0,first=0,combo=0,hits=0,spent=0;
    let shortAt=null,casts=0;
    const log=[];
    const record=(delay,d)=>{
      if(t+delay<end) {damage+=d;if(t+delay<split) first+=d;}
    };
    const scored=skills.filter(s=>s.rank>0).map(s=>({...s,ready:0,
      score:(s.events.reduce((sum,p)=>sum+p[1],0)-basicDps*s.len/1000)/s.mp}))
      .filter(s=>s.score>0).sort((a,b)=>b.score-a.score);
    while(t<end){
      let dt;
      const available=scored.filter(s=>t>=s.ready);
      const act=available.find(s=>mp+1e-9>=s.mp);
      if(act) {
        for(const [delay,amt] of act.events) record(delay,amt);
        act.ready=t+act.cd;mp-=act.mp;spent+=act.mp;casts++;
        if(isWarrior && act.name==="thrust" && n>=3 && act.rank===10 && t+264<end) mp+=4;
        combo=0;dt=act.len;
      } else {
        if(available.length && shortAt===null) shortAt=t/1000;
        if(isWarrior) {
          dt=[225,295,410][combo];
          record(105,[18,24,36][combo]+(++hits%(w.ranks.edge===10?2:3)===0?w.edge:0));
          combo=(combo+1)%3;
        } else {dt=1250/1.2; record(500/1.2+320,17);hits++;}
      }
      log.push({time:t/1000,move:act?.name||"ปกติ",mp});
      mp=Math.min(120,mp+Math.min(dt,end-t)*regen/1000);t+=dt;
    }
    return {dps:damage/seconds,early:2*first/seconds,late:2*(damage-first)/seconds,
      damage,mp,shortAt,casts,hits,spent,log};
  }
  return {spells,builds,start,cost,valid,mage,warrior,run};
})();
if (typeof module !== "undefined") module.exports=Plan;
