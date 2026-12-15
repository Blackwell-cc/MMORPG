import { W, H, xy, random, blocksOf, gap } from './common.mjs';
import { protectedZones, paths } from './routes.mjs';

export function arrange(sprites,defs) {
  const props=[], obstacles=[];
  const rng=random(83971), pick=values=>values[Math.floor(rng()*values.length)];
  function put(id,x,y,flip=false) {
    const p={id,x:Math.round(x),y:Math.round(y),...(flip?{flip:true}:{})};
    props.push(p);
    obstacles.push(...blocksOf([p],defs));
  }
  const at=(id,x,y,flip)=>put(id,...xy(x,y),flip);

  // The light, ground decal and arch are deliberately independent of one another.
  at('root-arch',860,200);
  at('lantern',811,209);
  at('lantern',905,204);
  at('grotto',1554,242);
  at('woodcutters',1431,452);
  at('logs',1383,439,true);
  at('mushroom-stump',1495,455);
  at('stone-shrine',121,371);
  at('spring',280,718);
  at('jetty',332,768);
  at('trestle',895,318);
  for(const [x,y] of [[443,297],[1080,273],[1080,355]]) at('steps',x,y);
  for(const [i,[x,y]] of [[168,215],[253,240],[333,284],[541,309],[621,338],[704,368],[766,381],
      [1192,303],[1268,267],[1318,229],[967,271],[547,94]].entries()) at('ledge',x,y,i%2===1);

  at('slate',1117,369);
  at('slate',1136,373,true);
  at('bracken',1129,378);
  at('log',1399,458);
  const shelves=[[193,235],[285,267],[391,298],[494,309],[588,326],[665,353],[735,366],
    [787,361],[855,361],[921,361],[976,359],[1022,365],
    [1027,280],[1134,284],[1244,283],[1310,244]];
  for(const [i,[x,y]] of shelves.entries()){
    at('shelf',x,y,i%2===0);
    for(const [j,o] of [-26,-9,9,25].entries()){
      at(['fern','bracken','bush','buttercups'][(i+j)%4],x+o,y+5+(i+2*j)%7,!!(j%2));
    }
  }
  // Soft continuous border geometry follows the V64 convention, independent of canopy overlap.
  for(let x=60;x<W;x+=120) for(const side of ['north','south'])
    put('edge-'+side+(rng()<.5?0:1),x,side==='north'?64:H,rng()<.5);
  for(let y=70;y<H;y+=80) for(const side of ['west','east'])
    put('edge-'+side+(rng()<.5?0:1),side==='west'?32:W-32,y,rng()<.5);
  const rim=['old-oak','spruce','elm','spruce','cliff','old-oak','slate','cliff','spruce','silver-birch'];
  for(let x=47;x<W;x+=101+rng()*87){
    if(Math.abs(x-3950)>565) put(pick(rim),x,119+130*rng(),rng()<.5);
    put(pick(rim),x,H-95*rng(),rng()<.5);
  }
  for(let y=170;y<H;y+=102+rng()*85){
    put(pick(rim),34+85*rng(),y,rng()<.5);
    put(pick(rim),W-42-70*rng(),y,rng()<.5);
  }

  // Reserve sightlines over the paths, broad clearings and the arrival approach.
  const road=paths.flat().filter((_,i)=>i%3===0);
  function nearRoad(x,y,r) {
    return road.some(([u,v])=>Math.abs(x-u)<r && (x-u)**2+(y-v)**2<r*r);
  }
  function fits(id,x,y,space) {
    const h=sprites[id].worldHeight;
    const r=Math.max(0,...defs[id].colliders.map(b=>b.r??b.w/2));
    if(nearRoad(x,y,Math.max(72,66+r)) || (h>200 && nearRoad(x,y-h*.53,119))) return false;
    if(protectedZones.some(([u,v,z])=>Math.hypot(u-x,v-y)<r+z+12)) return false;
    if(obstacles.some(b=>gap(x,y,b)<space+r)) return false;
    return !props.some(p=>Math.abs(p.x-x)<space && Math.abs(p.y-y)<space*.64);
  }
  function detail(id,x,y,space=40,flip=false){
    if(fits(id,x,y,space)) put(id,x,y,flip);
  }
  // Recreate the concept's tree groupings rather than filling each open field with prop noise.
  const groups={
    'red-maple':[[465,99],[1053,174],[321,413],[484,527],[1104,609],[1096,810],[787,895],[101,741]],
    'gold-maple':[[823,469],[1186,432],[1313,384],[1617,525],[907,763],[600,653],[297,583],[581,243]],
    'silver-birch':[[197,137],[234,218],[673,128],[372,236],[620,426],[1162,206],[1391,343],
      [1547,477],[1230,753],[1312,803],[1150,579],[270,552],[459,732],[405,874],[732,683],[542,104]],
    'old-oak':[[114,214],[609,129],[539,353],[228,384],[948,555],[1287,506],[1483,392],[1564,804],[55,572]],
    'spruce':[[338,166],[386,148],[426,257],[567,421],[681,224],[573,297],[867,447],[887,259],
      [1141,184],[1201,134],[1312,114],[469,267],[414,513],[561,631],[568,695],[693,580],[847,751],
      [1026,528],[1191,831],[1468,695],[1518,357],[110,635],[391,889],[490,881],[727,918]],
    'fence':[[381,600],[689,454],[1246,461],[1337,447],[1002,640],[1282,791]],
    'slate':[[764,471],[990,618],[1547,593],[1305,540],[541,697],[783,756],[526,256],[292,337],[423,594],[361,735]],
    'mushroom-stump':[[194,508],[267,587],[1258,797],[976,523],[527,700]],
    'log':[[177,495],[1507,469],[772,294],[1374,434],[317,591],[693,460]],
  };
  for(const [id,points] of Object.entries(groups))
    for(const [x,y] of points) detail(id,...xy(x,y),44,rng()<.5);

  // The forest thickens towards the boundary. The lower clearings stay bright and open.
  for(let i=0;i<1800;i++){
    const x=rng()*W, y=rng()*H;
    if(Math.min(x,y,W-x,H-y)>449 || x<83 || y<90 || x>W-83 || y>H-55) continue;
    if(Math.abs(x-3950)<640 && y<530) continue;
    if(!props.some(p=>Math.hypot(p.x-x,p.y-y)<201))
      detail(pick(rim),x,y,96,rng()<.5);
  }
  for (const [id,x,y] of [
    ['gold-maple',617,235],['gold-maple',1193,437],['silver-birch',818,464],
    ['red-maple',1070,159],['red-maple',1099,632],['red-maple',1312,833],
    ['red-maple',729,893],['gold-maple',1333,358],['gold-maple',261,563],
    ['gold-maple',674,117],['spruce',552,621],['spruce',413,529],['spruce',1018,516],
    ['fence',375,594],['fence',691,452],['fence',1297,802],['fence',1360,424],
    ['silver-birch',1222,769],['silver-birch',1340,578],['old-oak',199,389],
    ['cliff',202,694],['slate',372,736],['slate',193,748],['cliff',352,704],
    ['bush',1439,458],['bracken',1355,456],['blossoms',132,391],['slate',1575,261],
  ]) {
    const [u,v]=xy(x,y);
    if(props.some(p=>p.id===id&&Math.hypot(p.x-u,p.y-v)<245))continue;
    const hits=blocksOf([{id,x:u,y:v}],defs);
    if(hits.every(b=>!road.some(([a,t])=>gap(a,t,b)<66) && !protectedZones.some(([a,t,r])=>gap(a,t,b)<r)))
      put(id,u,v);
  }
  const clusters=props.filter(p=>sprites[p.id].worldHeight>213 || p.id==='ledge');
  for(const p of clusters){
    if(['trestle','steps','jetty','spring'].includes(p.id)) continue;
    for(let n=0;n<8;n++){
      const a=rng()*Math.PI*2, rad=75+rng()*174;
      const x=p.x+Math.cos(a)*rad, y=p.y+Math.sin(a)*rad*.56;
      if(x<80||x>W-80||y<70||y>H-65) continue;
      const id=pick(['bracken','bush','rock','buttercups','blossoms','daisy','fern','leaves','slate']);
      detail(id,x,y,44,rng()<.5);
    }
  }
  for(let i=0;i<1100;i++){
    const x=120+rng()*(W-240),y=135+rng()*(H-270);
    const id=pick(['blossoms','buttercups','buttercups','leaves','daisy','fern','bracken']);
    detail(id,x,y,117,rng()<.5);
  }
  for(let i=0;i<46;i++){
    const x=3950+(rng()-.5)*1130,y=964+(rng()-.5)*200;
    if(!props.some(p=>Math.hypot(p.x-x,p.y-y)<81)) put('leaves',x,y,rng()<.5);
  }
  return props;
}
