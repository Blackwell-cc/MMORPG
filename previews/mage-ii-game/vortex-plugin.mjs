// Same local Vite view as the approved dual-path trial, with additional
// field messages and drawing only in dedicated skill rooms.
export function plugin(path,complete,stone=false,learning=false,advancing=false){
 const view=JSON.stringify(path(advancing?'previews/mage-ii-game/advance-view.mjs':stone?'previews/mage-ii-game/stone-view.mjs':'previews/mage-ii-game/frost-view.mjs').replaceAll('\\','/'))
 return {name:'frostfire-room',enforce:'pre',
  transform(src,id){
   const file=id.split('?')[0]
   const edit=(find,change)=>{
    if(src.split(find).length!==2)throw Error('Check Frostfire adapter at '+find)
    src=src.replace(find,change)
   }
   if(learning&&file.endsWith('/scenes/FieldScene.ts')){
    if(advancing){
     edit('private toggleMage541(): void {','private toggleMage541(): void { if (frost.toggle(this)) return;')
     edit('jobLabel: mine.assassinTrial ?', 'jobLabel: frost.jobLabel() ?? (mine.assassinTrial ?')
     edit('this.noviceJobLabel, equipmentClass:', 'this.noviceJobLabel), equipmentClass:')
     src=src.replaceAll('\r\n','\n')
     edit('career:{\n        player:','career:{\n        ...frost.offer(this), player:')
     return 'import * as frost from '+view+';\n'+src
    }
    edit('private toggleMage541(): void {','private toggleMage541(): void { window.dispatchEvent(new Event("mage-plan-toggle")); return;')
    return src
   }
   if((stone||advancing)&&file.endsWith('/art/world/archer-roots.ts')){
    edit('bind(c,Math.max(0,hold+now-end),calm,front);','stoneHold(c,end-now,calm,front);')
    const sprites=JSON.stringify(path('previews/mage-ii-game/stone-sprites.mjs').replaceAll('\\','/'))
    return 'import {stoneHold} from '+sprites+';\n'+src
   }else if(file.endsWith('/art/world/codex/painters.js')){
    src=src.replaceAll('\r\n','\n')
    edit('const age=t-e.time,u=age/(e.broke?.91:.75);','const age=t-e.time,u=age/(e.frostPack ? .38 : e.broke ? .91 : .75);')
    edit('ctx.translate(x,y);\n    ctx.scale(pop,pop);','ctx.translate(x,y);\n    if(e.frostPack)ctx.scale(.72,.72);ctx.scale(pop,pop);')
    return src
   }else if(file.endsWith('/art/world/world.ts')){
    if(complete&&!stone&&!advancing)edit('this.roots.setShield(view,ms,amount,nowS())','view.isSelf ? undefined : this.roots.setShield(view,ms,amount,nowS())')
    edit('paintNumbers(ctx, numbers, now, CALM, NO_MOBS);','paintNumbers(ctx, frost.pack(numbers), now, CALM, NO_MOBS);')
   }else if(file.endsWith('/net/connection.ts')){
    edit('private attach(room: Room): void {','private attach(room: Room): void { frost.bind(room);')
   }else if(file.endsWith('/mage-ii-game/live.mjs')){
    edit('const alive=p.life.kind', 'if(p.isSelf)frost.animate(b,now); const alive=p.life.kind')
    edit('const side=Math.abs(dx)', 'const side=b.cast?.trialSide??(Math.abs(dx)')
    edit(':p.facing\n',':p.facing)\n')
    edit('b.tip=point(pose)','b.tip=point(pose);if(p.isSelf)frost.hero(p,b.tip,c,UNIT,calm)')
    edit('super.front(c,now,calm,monsters)','super.front(c,now,calm,monsters);frost.draw(c,calm,UNIT,monsters)')
   }else return
   return 'import * as frost from '+view+';\n'+src
  }
 }
}
