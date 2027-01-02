// First use only. Reuse the prepared equipment layers per character, never per animation frame.
type Gear=Partial<Record<string,string>>;
/** (G7.219) The player's own hair, and the layers of gear shared by every class (art/world/soul-look.ts). */
export type Own={layers:object;customHead?:object};
type Painter={
  init(images:Record<string,string>):Promise<void>;
  paint(c:CanvasRenderingContext2D,p:unknown,t:number,calm:boolean,x:number,y:number):void;
  portrait(c:CanvasRenderingContext2D):void;
  select(gear:Gear,own?:Own):void;
  icon(id:string):string|undefined;
};
let rig:Painter|undefined, pending:Promise<Painter>|undefined;
function load(){
  return pending??=Promise.all([import("./rig/soul-binder-field/field.mjs"),import("./images.mjs")])
    .then(async ([body,{images}])=>{await body.init(images);return rig=body;})
    .catch(e=>{pending=undefined;throw e;});
}
export function warm(){if(!rig&&!pending)void load().catch(console.error);return !!rig;}
export function ready(){return load().then(()=>undefined);}
export function draw(c:CanvasRenderingContext2D,gear:Gear,p:unknown,now:number,calm:boolean,x:number,y:number,own?:Own){
 if(!rig){warm();return false}
 rig.select(gear,own);rig.paint(c,p,now,calm,x,y);return true;
}
export function portrait(c:CanvasRenderingContext2D,gear:Gear,own?:Own){
 if(!rig){warm();return false}
 rig.select(gear,own);rig.portrait(c);return true;
}
export function icon(node:HTMLImageElement,id:string){
 void load().then(v=>{const url=v.icon(id);if(url)node.src=url}).catch(console.error)
}
