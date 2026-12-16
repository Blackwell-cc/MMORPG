// G9.49 prop placement. Numbers in the recipe refer to the original surveyed
// contact points (see art/final). Multiple contacts on ONE sprite move together.
import {root,source,read,bases} from "./common.mjs";
const catalog=read(root+"props/catalog.json");
export function plan(n){
  const old=source(n),{id,width,height}=old,sw=n===0?1670:1672;
  const original=read("art/final/"+bases[n]+"/manifest.json");
  const sx=width/sw,sy=height/941;
  const X=x=>Math.round(sx*x),Y=y=>Math.round(sy*y);
  const layout={...old,paintedInGround:false,props:[],defs:{}};
  const sprites={},used=new Set();
  let state=907+n;
  const rnd=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const pick=a=>a[Math.floor(rnd()*a.length)];
  function place(name,asset,x,y,h,options={},colliders=[],label=asset){
    const {cell,file,anchor}=catalog[asset];
    const {ax=anchor?anchor[0]/cell[0]:.5,ay=anchor?anchor[1]/cell[1]:.9,
      flip=false,layer="depth",shadow=layer==="depth",spin=false}=options;
    const H=Math.round(h*sy),W=H*cell[0]/cell[1];
    if(!sprites[name]){
      layout.defs[name]={id:name,label,height:H,colliders};
      sprites[name]={id:name,file:"../six-fields/"+file,cell,anchor:[Math.round(ax*cell[0]),Math.round(ay*cell[1])],
        worldWidth:W,worldHeight:H,layer,shadow:shadow?[Math.round(W*.35),Math.round(W*.083)]:null,
        ...(spin?{spin:true}:{})};
    }
    layout.props.push({id:name,x,y,...(flip?{flip:true}:{})});
  }
  function bind(keys,asset,h,options={}){
    const indices=[keys].flat(),p=old.props[indices[0]],D=old.defs[p.id];
    const x=p.x+X(options.moveX??0),y=p.y+Y(options.moveY??0);
    const contacts=indices.flatMap(i=>{
      if(used.has(i))throw Error(id+" duplicate "+i);used.add(i);
      const b=old.props[i];
      return old.defs[b.id].colliders.map(c=>({...c,dx:(b.x+c.dx-x)*(options.flip?-1:1),dy:b.y+c.dy-y}));
    });
    place(asset+"-"+indices[0],asset,x,y,h,options,contacts,D.label);
  }
  function prop(name,key,x,y,h,opt={}){place(name,key,X(x),Y(y),h,opt)}
  const deck={layer:"deck",shadow:false},water={layer:"water",shadow:false};
  const edges=[19,12,23,30,29,45][n];
  // Subdivide each contiguous rim into short independently movable segments.
  // Keep the surveyed union exactly intact. No global invisible collision strip.
  for(let i=0;i<edges;i++){
    const p=old.props[i],d=old.defs[p.id],rect=d.colliders[0];used.add(i);
    const rock=(n===2&&i>=16)||(n===3&&[3,4,6,9,10,11,12,13,14,15,16,17,18,19,21].includes(i));
    const cave=n===5;
    const w=rect.w,h=rect.h,across=w>h;
    const count=Math.max(1,Math.ceil(Math.max(w,h)/X(cave||rock?107:81)));
    for(let j=0;j<count;j++){
      const lo=Math.round((across?w:h)*j/count),hi=Math.round((across?w:h)*(j+1)/count);
      const a=p.x-w/2+(across?lo:0),b=p.y-h/2+(across?0:lo);
      const W=across?hi-lo:w,H=across?h:hi-lo;
      const u=(a+W/2)/sx,v=(b+H/2)/sy;
      const portal=(n===0&&[3,5,9,10].includes(i))||(n===2&&[4,5,6,12,13,14].includes(i)&&Math.abs(v-467)<156)||(n===3&&i===7&&v<570)||(n===4&&i===7&&v<585)||old.links.find(g=>Math.abs(g.x/sx-u)<(n===5?65:47)+W/sx/2&&Math.abs(g.y/sy-v)<(n===3?136:95)+H/sy/2);
      const key=cave?pick(["basalt","ridge","crag","wall","wall"]):rock?pick(["ledge","shelf","bluff","terrace"]):
        pick(n===4?["elm","bush","fir","old-oak","gold-maple","fir","red-maple"]:["elm","old-oak","bush","elm","bush","old-oak"]);
      const size=Math.max(cave?102:rock?76:96,Math.max(W/sx,H/sy)*(cave?1.03:rock?.87:1.38));
      const flip=rnd()<.5;
      const x=Math.round(a+W/2),y=Math.round(b+H*.82);
      const layer=portal?"water":"depth";
      const k=portal?(cave?"rubble":rock?"bluff":"moss"):key;
      const low=["basalt","ridge","crag","ledge","terrace","shelf"].includes(k);
      const scale=portal?(cave?.29:rock?.79:.34):(low?.65:1)*(.86+rnd()*.28);
      place("rim-"+i+"-"+j,k,x,y,size*scale,{layer,ax:.5,ay:.72,flip,shadow:false},
        [{shape:"rect",w:W,h:H,dx:(a+W/2-x)*(flip?-1:1),dy:b+H/2-y}],d.label);
    }
  }
  // Small understory pieces break up the edges without adding barriers.
  for(let j=0;j<156;j++){
    const edge=j%4;
    const x=edge<2?rnd()*sw:edge===2?24+rnd()*60:sw-18-rnd()*57;
    const y=edge>=2?rnd()*941:edge===0?25+rnd()*71:907-rnd()*63;
    if(old.links.some(g=>Math.hypot(g.x/sx-x,g.y/sy-y)<160))continue;
    const k=n===5?pick(["rubble","crystal","fern","caps"]):pick(["moss","blossoms","fern","bush","bracken"]);
    const size=17+(j%4)*7;
    prop("edge-"+k+"-"+size,k,x,y,size,{flip:rnd()<.5,shadow:false});
  }
  const trees=[
    "silver-birch spruce elm elm elm pear pear silver-birch pear red-maple spruce elm lean",
    "cypress cypress silver-birch elm elm lean lean red-maple elm elm lean",
    "silver-birch silver-birch elm elm silver-birch silver-birch elm silver-birch old-oak elm silver-birch elm elm elm lean elm lean elm red-maple elm elm elm elm elm elm elm elm elm lean",
    "silver-birch elm red-maple elm elm elm elm red-maple lean red-maple elm elm elm elm lean",
    "gold-maple red-maple fir gold-maple gold-maple fir fir gold-maple red-maple fir red-maple gold-maple fir fir red-maple gold-maple fir fir silver-birch silver-birch fir fir elm fir gold-maple red-maple fir fir gold-maple red-maple fir red-maple fir fir fir gold-maple fir fir fir fir",
    ""
  ][n].split(" ");
  if(n!==5)original.canopies.forEach(([x,y,half,h],j)=>{
    const key=trees[j];if(!key)throw Error(id+" tree "+j);
    bind(edges+j,key,h/sy*(key==="lean"?.96:1.08),key==="lean"?{ax:.24,ay:.91}:key==="pear"?{ay:.91}:{});
  });
  if(n===0){
    bind(32,"spring",166,{ay:.64});bind(33,"rock",33);bind(34,"mushroom-stump",79);
    bind(35,"rock",30);bind(36,"arrow",58);bind(37,"basket",46);bind(38,"rock",26);
    bind(39,"sundial",98,{ay:.72});bind(40,"columns",84,{ax:.72});bind(41,"rock",36);
    bind(42,"chop",49);bind(43,"rock",31);
    prop("north-steps","north-steps",650,105,92,{...deck,ay:1});
    prop("village-steps","east-steps",1613,414,140,{...deck,ay:.57});
    prop("bridge","footbridge",865,831,167,{...deck,ay:0});
  }else if(n===1){
    bind(23,"tower",403,{ay:.87});bind(24,"shed",136,{ay:.72});bind(25,"logs",52);
    bind(26,"trough",78,{ay:.72});bind(31,"wagon",132,{ay:.75});
    bind(32,"flag",87,{ax:.11,ay:1});bind(33,"flag",87,{ax:.11,ay:1});
    bind(34,"brazier",88);bind(36,"mushroom-stump",101);bind(37,"hay",73,{ay:.71});
    bind(39,"straw",76,{ax:.32});prop("straw-b","straw",1480,759,72);
    prop("bridge","footbridge",848,174,216,{...deck,ay:1});
  }else if(n===2){
    bind(52,"banner",83,{ax:.42});bind(53,"banner",83,{ax:.42,flip:true});
    bind(54,"broken",25);bind(55,"flag",53,{ax:.1});bind(56,"flag",53,{ax:.1});
    bind(57,"wagon",52);bind(58,"supplies",26);bind(59,"trough",36);bind(60,"broken",49);
    bind(61,"arrow",51,{flip:true});bind(62,"cairn",36);bind(63,"sheaf",42);bind(64,"straw",37);
    bind(65,"mushroom-stump",54);bind(66,"supplies",23);bind(67,"supplies",29);
    bind(68,"pavilion",101,{ay:.81});bind(69,"tent",46);bind(70,"tent",59);bind(71,"tent",55);
    bind(72,"stall",54);bind(73,"barrel",22);bind(74,"kettle",48);bind(75,"cart",34);
  }else if(n===3){
    bind(45,"arrow",54,{flip:true});bind(46,"cairn",42);
    bind([47,48],"bridge",211,{...deck,moveX:49,moveY:14,ay:1});
    bind([49,50],"mill",215,{ay:.88});
    // Keep the sails in tower depth order. The pivot is above the foot anchor.
    prop("sails","rotor",996,463,195,{ay:.5+(215*(.88-.34))/195,shadow:false,spin:true});
    bind(51,"sacks",39);bind(52,"sheaf",52);bind(53,"sheaf",50);bind(54,"sheaf",52);
    bind(55,"grain",56);bind(56,"mushroom-stump",63);
  }else if(n===4){
    bind([69,70,71],"heart",174,{ay:.86});
    bind([72,73,74],"arch",136,{ax:.5,ay:.8});
    bind([75,76],"bridge",136,{...deck,moveX:19,moveY:-16,ay:0});
    bind([77,78],"cave",140,{moveX:72,ay:.97});
    bind([81,79,80],"deer",93);bind(82,"hollow",55);bind(83,"chop",36);
    bind(84,"snag",40);bind(85,"rock",29);bind(86,"rock",29);
    bind(87,"cabin",74);bind(88,"fence",39);bind(89,"logcart",36);
    bind(90,"barrel",32);bind(91,"logs",23);bind(92,"chop",22);
    bind([93,94,95],"seam",121,{ay:.79});bind([96,97,98,99],"pond",146,{ay:.57});
    bind(100,"barrel",24);
  }else{
    bind([46,45,47,48,49],"mine-pool",225,{ay:.77});
    bind([50,51,52,53],"geode",256,{ay:.86});
    bind(54,"minecart",59);bind(55,"lamp",93,{ax:.84});bind(56,"canopy",132);
    bind(57,"supplies",33);bind(58,"supplies",32);bind(59,"column",123);bind(60,"column",83);
    bind(61,"slate",41);bind([62,63,64],"amber-rock",197,{ay:.92});bind(65,"caps",48);
    for(const j of [66,67,68])bind(j,"rubble",j===66?51:33);
    for(const [j,h] of [72,48,60,80,40,54].entries())bind(69+j,"crystal",h);
    prop("mosaic","mosaic",324,696,116,{...deck,ay:.5});
    prop("pass","pass",68,512,187);
    for(const x of [681,991])prop("arch-foot","arch-foot",x,929,168,{flip:x>830});
  }
  old.props.forEach((p,i)=>{
    if(used.has(i))return;
    const d=old.defs[p.id];
    if(!["หิน","โขดหิน"].includes(d.label))throw Error(id+" missing "+p.id+" "+d.label);
    bind(i,"rock",Math.max(22,(d.colliders[0].r||60)*1.6/sx));
  });

  // Decorative clusters carry no collision. The same prop can be removed or
  // relocated independently; each only references the shared sprite library.
  const wild=n===5?["caps","fern","moss","caps","rubble","blossoms"]:["buttercups","daisy","blossoms","fern","bracken","moss","buttercups"];
  if(n===5)prop("caps-ledge","caps",406,207,43);
  if(n===0||n===1||n===2||n===3){
    const [cx,cy]=[[282,644],[239,787],[194,689],[176,735]][n];
    for(let j=0;j<30;j++)prop("rust-"+j%3,"leaves",cx+rnd()*383-191,cy+rnd()*193-81,21+j%3*15,{...deck,flip:rnd()<.5});
  }
  for(let j=0;j<(n===5?134:n===4?410:310);j++){
    const x=58+rnd()*1558,y=80+rnd()*780;
    if(old.links.some(g=>Math.hypot(g.x/sx-x,g.y/sy-y)<79))continue;
    const key=((n===2||n===3||n===1)&&x>1120&&rnd()<.54)?"wheat":pick(wild);
    const size=10+Math.floor(rnd()*3)*6+(key==="wheat"||key==="caps"?7:0);
    prop("detail-"+key+"-"+size,key,x,y,size,{...deck,flip:rnd()<.5});
  }
  return {layout,sprites};
}
