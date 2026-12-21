import type { MapLayout } from "./maps.ts";

// The eastern shoulder opens only together with the matching salt basin room.
export function frostRoad(base:MapLayout):MapLayout {
 const x=7240,y=2348;
 return {...base,props:[...base.props.filter(p=>p.x<6740 || Math.abs(p.y-y)>250),
   {id:"salt-track",x:7140,y},
   {id:"salt-lamp",x:x+55,y:y-213},{id:"salt-lamp",x:x+55,y:y+213,flip:true}],
 defs:{...base.defs,
   "salt-track":{id:"salt-track",label:"ทางสู่แอ่งเกลือ",height:120,colliders:[]},
   "salt-lamp":{id:"salt-lamp",label:"โคมชายแอ่งเกลือ",height:203,colliders:[{shape:"circle",dx:0,dy:0,r:26}]}
 },links:[...base.links!,{id:"salt-east",label:"แอ่งเกลือเหมันต์",x,y,radius:60,
   arrive:{x:6970,y},to:"frostglass-basin-01"}]};
}
