import type { MapLayout } from "./maps.ts";

// Extend each approach only when both neighbouring maps and the mine are enabled.
export function ironRoad(base: MapLayout, side: "south" | "east"): MapLayout {
  const south = side === "south";
  const x = south ? base.width / 2 : 6850;
  const y = south ? 4317 : 1834;
  const arrival = south ? {x, y:y-267} : {x:x-260, y};
  const props = base.props.filter(p => south
    ? p.y < 3900 || Math.abs(p.x-x) > 295
    : p.x < 6400 || Math.abs(p.y-y) > 228);
  // Pull back only the two overhanging canopy pieces. Keep the bordering forest.
  if(south) for (let i=0;i<props.length;i++){
    const tree=props[i]!;
    if(tree.id.startsWith("rim-") && tree.y>4400 && Math.abs(tree.x-x)<500)
      props[i]={...tree,x:tree.x+Math.sign(tree.x-x)*215};
  }
  const defs = {...base.defs};
  if (south) {
    props.push({id:"iron-trail",x:x+32,y:4110});
    defs["iron-trail"] = {id:"iron-trail",label:"ทางเข้าเหมือง",height:1120,colliders:[]};
    defs["iron-banner"] = {id:"iron-banner",label:"ด่านเกวียน",height:214,
      colliders:[{shape:"circle",dx:0,dy:0,r:26}]};
  }
  for (const sign of [-1,1]) {
    props.push(south ? {id:"iron-banner",x:x+sign*176,y:y+64,flip:sign===1}
      : {id:"flag-52",x:x+45,y:y+sign*196});
  }
  return {...base,props,defs,links:[...base.links!,{
    id:south?"mine-descent":"mine-east",label:"เหมืองเกลียวเหล็ก",x,y,radius:60,
    arrive:arrival,to:"ironwhorl-quarry-01"
  }]};
}
