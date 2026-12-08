let rangeArt=null;
export function loadRangeArt(uris,onReady){
  Promise.all(Object.entries(uris).map(async ([id,src])=>{
    const image=new Image();
    image.src=src;
    await image.decode();
    return [id,image];
  })).then(rows=>{rangeArt=Object.fromEntries(rows);onReady();}).catch(onReady);
}

function oval(g,x,y,rx,ry){
  g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);
}

function zoneShape(g,kind,x,y){
  if(kind==='fan'||kind==='close'){
    const reach=kind==='fan'?175:102;
    g.save();
    g.translate(x,y);g.scale(1,.52);
    g.beginPath();g.moveTo(0,0);g.arc(0,0,reach,-.94,.65);g.closePath();
    g.fill();g.stroke();g.restore();
    return;
  }
  if(kind==='line'){
    g.beginPath();g.moveTo(x,y-8);g.lineTo(319,91);g.lineTo(324,124);g.lineTo(x,y+10);g.closePath();
  }else if(kind==='splash'){
    oval(g,226,119,59,36);
  }else if(kind==='ring'){
    oval(g,x,y,106,65);
  }else if(kind==='ward'){
    oval(g,x,y,81,42);
  }else if(kind==='guard'){
    g.beginPath();g.ellipse(x,y+2,44,37,0,-1.14,1.14);
    g.stroke();return;
  }else{
    oval(g,x,y,28,15);
  }
  g.fill();g.stroke();
}

export function paintRange(canvas,skill,color){
  const g=canvas.getContext('2d');
  const ring=skill.area==='ring'||skill.area==='ward';
  const actor={x:ring?171:91,y:ring?137:146};
  const monsters=ring?[[101,112],[211,91],[246,143],[304,125]]:
    skill.area==='line'?[[198,134],[246,121],[288,115],[347,160]]:
      skill.area==='fan'?[[216,118],[245,145],[225,167],[328,164]]:
        skill.area==='close'?[[178,135],[207,116],[240,151],[326,165]]:
          [[226,119],[266,132],[281,97],[342,164]];
  g.fillStyle='#213840';g.fillRect(0,0,396,204);
  if(rangeArt)g.drawImage(rangeArt.field,205,145,930,480,0,0,396,204);
  g.fillStyle='#0d161b61';g.fillRect(0,0,396,204);
  g.fillStyle=color+'4d';g.strokeStyle=color+'ee';g.lineWidth=1.5;
  if(skill.area==='ward'||skill.area==='self')g.setLineDash([4,3]);
  zoneShape(g,skill.area,actor.x,actor.y);
  g.setLineDash([]);

  function drawHero(){
    if(rangeArt)g.drawImage(rangeArt.hero,actor.x-44,actor.y-85,88,92);
    else{g.fillStyle=color;oval(g,actor.x,actor.y-16,12,16);g.fill();}
  }
  const isAttack=skill.kind==='active';
  const order=[{y:actor.y,hero:true},...monsters.map(([x,y],index)=>({x,y,index}))].sort((a,b)=>a.y-b.y);
  const hit=ring?[0,1,2]:skill.area==='fan'?[0,1,2]:
    skill.area==='line'?[0,1,2]:skill.area==='splash'?[0,1]:skill.area==='close'?[0]:[];
  for(const entry of order){
    if(entry.hero){drawHero();continue;}
    if(!isAttack&&(skill.area!=='guard'||entry.index>0))continue;
    g.save();
    const inArea=hit.includes(entry.index);
    g.globalAlpha=inArea?1:.50;
    if(inArea){
      g.fillStyle='#14242be8';g.strokeStyle=color;g.lineWidth=1.4;
      if(skill.area==='splash'&&entry.index>0)g.setLineDash([3,2]);
      oval(g,entry.x,entry.y,16,6);g.fill();g.stroke();g.setLineDash([]);
    }
    if(rangeArt)g.drawImage(rangeArt.slime,entry.x-23,entry.y-40,46,46);
    else{g.fillStyle='#7accc2';oval(g,entry.x,entry.y-8,10,9);g.fill();}
    g.restore();
  }
  if(skill.area==='splash'){
    g.fillStyle='#15242b';g.strokeStyle=color;g.lineWidth=1;
    oval(g,monsters[0][0],monsters[0][1]-32,4,4);g.fill();g.stroke();
  }
}
