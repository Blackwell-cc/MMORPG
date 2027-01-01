import Phaser from 'phaser'
import {MapArt} from '../../packages/client/src/art/world/map-art.ts'
import {CameraZoom} from '../../packages/client/src/scenes/camera-zoom.ts'
import {slots,styles,outfit,lockRange} from './motion.mjs'
import {MEADOW_01 as map} from '@upclass/shared/data/maps.ts'
import {MONSTER_TYPES} from '@upclass/shared/data/slime.ts'
import {ground,requirement} from './motion.mjs'
const names=Object.fromEntries(Object.values(MONSTER_TYPES).map(m=>[m.codexKey,m.name]))
import {loadImages,paint,portrait,pick} from './paint.mjs'

const el=id=>document.getElementById(id)
const qa=new URLSearchParams(location.search).has('qa')
class Meadow extends Phaser.Scene{
 constructor(){super('MageIIField')}
 create(){
   const cam=this.cameras.main,canvas=this.game.canvas
   const proxy=this.proxy=this.add.zone(map.spawn.x,map.spawn.y,1,1)
   cam.setBounds(0,0,map.width,map.height)
   this.zoom=new CameraZoom(this,{blocked:()=>false})
   cam.startFollow(proxy,false,.24,.24)
   this.dpr=Math.min(2,window.devicePixelRatio||1)
   this.art=new MapArt(map,()=>this.dpr*this.zoom.decodeScale())
   const layer=document.createElement('canvas')
   layer.className='art-world'
   canvas.parentElement.append(layer)
   this.ctx=layer.getContext('2d',{alpha:false})
   this.mini=el('mini').getContext('2d')
   const controller=new AbortController()
   const listen=(obj,type,fn)=>obj.addEventListener(type,fn,{signal:controller.signal})
   this.ui={fx:true,range:false,point:null}
   const ws=this.socket=new WebSocket('ws://'+location.host+'/hunt')
   if(new URLSearchParams(location.search).get('class')==='thunderstone')
     listen(ws,'open',()=>this.send('style',{value:'stone'}))
   listen(ws,'message',e=>{
     const s=JSON.parse(e.data)
     if(s.revision!==this.state?.revision||s.hero.hp&&!this.state?.hero.hp)cam.centerOn(s.hero.x,s.hero.y)
     this.state=s
     this.proxy.setPosition(s.hero.x,s.hero.y)
   })
   listen(ws,'close',()=>{
     el('loader').textContent='การเชื่อมต่อขาด · กดรีเฟรชเพื่อกลับเข้าห้อง'
     el('loader').hidden=false
   })
   this.bindControls(canvas,listen)
   this.game.events.on(Phaser.Core.Events.POST_RENDER,this.renderWorld,this)
   this.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>{
     this.game.events.off(Phaser.Core.Events.POST_RENDER,this.renderWorld,this)
     controller.abort();this.socket.close();clearTimeout(this.toastTimer)
     this.zoom.destroy();this.art.dispose();layer.remove()
     if(qa)delete window.fieldQA
   })
   if(qa)window.fieldQA=this
 }
 toast(msg){
   clearTimeout(this.toastTimer)
   el('notice').textContent=msg;el('notice').hidden=false
   this.toastTimer=setTimeout(()=>el('notice').hidden=true,1600)
 }
 worldPoint(){
   if(!this.cursor)return null
   const cam=this.cameras.main,v=cam.worldView
   return {x:v.x+this.cursor.x/cam.zoom,y:v.y+this.cursor.y/cam.zoom}
 }
 direction(){
   const has=(a,b)=>Number(this.keys.has(a)||this.keys.has(b))
   return {x:has('KeyD','ArrowRight')-has('KeyA','ArrowLeft'),y:has('KeyS','ArrowDown')-has('KeyW','ArrowUp')}
 }
 send(op,extra={}){
   if(this.socket.readyState===1)this.socket.send(JSON.stringify({op,...extra}))
 }
 bindControls(canvas,listen){
   const ui=this.ui,keys=this.keys=new Set()
   const click=(name,fn)=>listen(el(name),'click',fn)
   const setPanel=show=>{
     el('controls').hidden=!show;el('toggle').setAttribute('aria-expanded',String(show))
     if(show)this.cursor=null
   }
   const clear=()=>{keys.clear();this.cursor=null;this.send('clear')}
   const reset=()=>{keys.clear();this.send('reset');setPanel(false);this.toast('กลับจุดเริ่มต้น')}
   const switchTo=value=>{
     if(this.state?.style===value)return
     this.send('style',{value})
     this.toast(styles[value].name+' · '+(value==='fire'?'ไฟและน้ำแข็ง':'สายฟ้าและดิน'))
   }
   click('pickFire',()=>switchTo('fire'))
   click('pickStone',()=>switchTo('stone'))
   const wing=(point,op='wing')=>{
     if(!this.state?.wing)return
     this.send(op,point?{x:point.x,y:point.y,target:pick(this.state,point)?.id}:{})
   }
   click('ice',()=>wing(null,'ice'))
   click('iceLess',()=>this.send('rank',{skill:'ice',by:-1}))
   click('iceMore',()=>this.send('rank',{skill:'ice',by:1}))
   click('wing',()=>wing(null))
   click('more',()=>this.send('rank',{by:1}));click('less',()=>this.send('rank',{by:-1}))
   const nearest=()=>{
     const s=this.state
     if(!s)return
     if(requirement(s.kit,s.style))return this.toast(requirement(s.kit,s.style))
     if(!s.targets.some(t=>t.hp&&ground(t,s.hero)<=lockRange))return this.toast('เดินเข้าใกล้มอนอีกนิด')
     this.send('nearest')
   }
   const evade=()=>{
     const s=this.state
     if(!s||s.paused)return
     if(s.nextDash>s.time)return this.toast('พุ่งได้อีกใน '+((s.nextDash-s.time)/1000).toFixed(1)+' วินาที')
     this.send('dash')
   }
   el('gear').replaceChildren()
   Object.entries(slots).forEach(([key,[title,options]])=>{
     const label=document.createElement('label'),select=document.createElement('select')
     select.id=key
     for(const [value,label] of Object.entries(options))select.add(new Option(label,value))
     select.value=outfit('fire')[key];label.append(title,select);el('gear').append(label)
     listen(select,'change',()=>{this.send('gear',{slot:key,value:select.value})
       const message=requirement({...this.state.kit,[key]:select.value},this.state.style)
       if(message)this.toast(message)
       select.blur()})
   })
   click('default',()=>this.send('outfit'))
   click('toggle',()=>setPanel(true));click('close',()=>setPanel(false))
   click('reset',reset);click('pause',()=>this.send('pause'))
   click('step',()=>{if(!this.state?.paused)this.send('pause');this.send('step')})
   click('attack',()=>this.state?.lock?this.send('unlock'):nearest());click('dash',evade)
   click('near',()=>{nearest();setPanel(false)})
   click('free',()=>{this.send('unlock');setPanel(false)})
   for(const name of ['walk','slow'])listen(el(name),'change',e=>this.send(name,{on:e.target.checked}))
   for(const [name,key] of [['fx','fx'],['limit','range']])listen(el(name),'change',e=>ui[key]=e.target.checked)
   listen(window,'blur',clear)
   listen(document,'visibilitychange',()=>this.send('visibility',{hidden:document.hidden}))
   const moving=/^(Key[WASD]|Arrow(Left|Right|Down|Up))$/
   listen(window,'keydown',e=>{
     if(e.ctrlKey||e.metaKey||e.altKey||e.target.tagName==='SELECT'&&e.code!=='Escape')return
     if(this.state?.wing&&['KeyQ','Digit1','Digit2','KeyE'].includes(e.code)){
       e.preventDefault()
       const ice=e.code==='KeyE'||e.code==='Digit2'
       if(!e.repeat&&(!ice||this.state.wing.ice))wing(this.worldPoint(),ice?'ice':'wing')
       return
     }
     if(e.code==='Digit1'||e.code==='Digit2'){
       if(!e.repeat)switchTo(e.code==='Digit1'?'fire':'stone')
       return
     }
     if(e.code==='Escape'){setPanel(false);clear();return}
     if(!moving.test(e.code)&&!['KeyR','KeyJ','KeyQ','KeyP','ShiftLeft','ShiftRight'].includes(e.code))return
     e.preventDefault();if(e.repeat)return
     keys.add(e.code)
     if(moving.test(e.code))this.send('dir',this.direction())
     if(e.code==='KeyR')reset()
     if(e.code==='KeyQ'||e.code==='KeyJ')nearest()
     if(e.code==='KeyP')this.send('pause')
     if(e.code.startsWith('Shift'))evade()
   })
   listen(window,'keyup',e=>{keys.delete(e.code);if(moving.test(e.code))this.send('dir',this.direction())})
   listen(canvas,'contextmenu',e=>e.preventDefault())
   const aim=e=>{this.cursor={x:e.clientX,y:e.clientY}}
   listen(canvas,'pointermove',e=>{
     aim(e)
     const s=this.state
     if(!s||e.pointerType==='touch'||s.paused||s.lock||s.moving||s.goal)return
     const dx=this.worldPoint().x-s.hero.x
     if(Math.abs(dx)>24&&s.hero.side!==Math.sign(dx))this.send('face',{side:Math.sign(dx)})
   })
   listen(canvas,'pointerleave',()=>this.cursor=null)
   listen(canvas,'pointerdown',e=>{
     if(!e.isPrimary||!this.state)return
     document.activeElement?.blur();aim(e)
     if(innerWidth<700)setPanel(false)
     const point=this.worldPoint(),mob=pick(this.state,point)
     if(e.button===2||e.pointerType==='touch'&&!mob)this.send('walkTo',point)
     else if(e.button===0){
       if(!mob){this.send('unlock');return}
       if(requirement(this.state.kit,this.state.style))this.toast(requirement(this.state.kit,this.state.style))
       else if(ground(mob,this.state.hero)>lockRange)this.toast('เดินเข้าใกล้มอนอีกนิด')
       else this.send('lock',{id:mob.id})
     }
   })
 }
 update(){
   const s=this.state
   if(!s)return
   this.ui.point=this.worldPoint()
   if(this.previous===s)return
   this.previous=s
   const set=(key,value)=>{if(el(key).textContent!==value)el(key).textContent=value}
   const bar=(id,p)=>el(id).style.transform='scaleX('+Math.max(0,Math.min(1,p))+')'
   const h=s.hero,t=s.targets.find(v=>v.id===s.lock)
   if(s.wing){
     const w=s.wing
     if(el('phoenix').hidden){
       el('phoenix').hidden=false;el('styles').hidden=true;document.body.classList.add('training')
       document.title='เพลิงวิหค · Frostfire Mage · ทุ่งใบอ่อน'
       el('hint').innerHTML='<kbd>Q / 1</kbd> ยิงตามเมาส์หรือเป้าล็อก'
       if(w.ice){
         el('frostbar').hidden=false;document.body.classList.add('duo')
         document.title='เขี้ยวเหมันต์ · Frostfire Mage · ทุ่งใบอ่อน'
         el('hint').innerHTML='<kbd>Q → E</kbd> หรือ <kbd>E → Q</kbd> คอมโบเป้าเดียวกัน'
       }
     }
     const cd=Math.max(0,w.ready-s.time)
     set('cd',cd?(cd/1000).toFixed(1):'')
     el('wing').disabled=!!cd||!h.hp||s.paused||w.mp<18
     el('more').disabled=w.rank>=10;el('less').disabled=w.rank<=1
     set('rank','Lv. '+w.rank);set('power',w.percent+'% MATK')
     set('wingCount',w.lastCount?'โดน '+w.lastCount+' / 7':'ทะลุ 7 ตัว')
     if(w.ice){
       const {iceRank,iceReady,icePercent,zone,stacks,queue}=w.ice
       const wait=Math.max(0,iceReady-s.time),beat=zone?.beat||0
       set('iceCd',wait?(Math.ceil(wait/100)/10).toFixed(1):'')
       el('ice').disabled=!!wait||!h.hp||s.paused||w.mp<20
       el('iceLess').disabled=iceRank<=1;el('iceMore').disabled=iceRank>=10
       set('iceRank','Lv. '+iceRank);set('icePower',icePercent+'% × 3 MATK')
       set('beats',queue==='ice'?'รอร่าย':beat?beat+' / 3':'3 ครั้ง')
       if(queue==='fire')set('wingCount','รอร่าย')
       for(let i=0;i<3;i++)el('pulses').children[i].classList.toggle('lit',beat>i)
       el('reaction').hidden=!stacks
       el('reaction').title='ปฏิกิริยาเหมันต์ · '+stacks+'/5 ขั้น · พลังเวทสกิล +'+stacks*2+'%'
       set('stacks','×'+stacks)
     }
     set('mp','MP '+w.mp+' / 180');bar('mana',w.mp/180)
     if(w.serial!==this.lastNotice&&w.notice)this.toast(w.notice)
     this.lastNotice=w.serial
   }
   const {name,period,range}=styles[s.style]
   if(this.currentStyle!==s.style){
     this.currentStyle=s.style;set('heroName',name)
     el('pickFire').setAttribute('aria-pressed',s.style==='fire')
     el('pickStone').setAttribute('aria-pressed',s.style==='stone')
   }
   const status=s.paused?'หยุดภาพ':!h.hp?'เกิดใหม่ '+Math.ceil((h.down-s.time)/1000)+' วิ':
     requirement(s.kit,s.style)?'เช็กอุปกรณ์':s.cast?(s.cast.sent?'ปล่อยเวท':'ร่ายเวท'):
     !t?'เลือกเป้า':s.reason==='far'?'ไกลเกินไป':s.reason==='blocked'?'มีสิ่งกีดขวาง':'ล็อกเป้า'
   set('status',s.cast?.ice?'เขี้ยวเหมันต์':s.cast?.wing?'เพลิงวิหค':status);set('hits','ล่าได้ '+s.kills);set('health','HP '+Math.ceil(h.hp)+' / '+h.maxHp)
   el('slow').checked=s.slow;el('walk').checked=s.gait==='walk'
   set('pause',s.paused?'เล่นต่อ':'หยุดภาพ');set('attack',t?'ปลด':'ยิง')
   bar('fill',1-(s.readyAt-s.time)/period);bar('life',h.hp/h.maxHp)
   el('target').hidden=!t
   if(t){
     set('mob',names[t.kind]);set('mobhp','HP '+t.hp+' / '+t.maxHp)
     set('mode',t.stunUntil>s.time?'เกราะแตก':t.mode==='windup'?'กำลังโจมตี':t.mode==='chase'?'กำลังไล่ตาม':'ล็อกเป้า')
     set('dist','ระยะ '+Math.round(ground(h,t))+' / '+range)
     bar('enemy',t.hp/t.maxHp);bar('guard',t.shield/(t.shieldMax||1))
   }
   const kit=s.style+JSON.stringify(s.kit)
   if(kit!==this.kit){
     this.kit=kit;portrait(el('portrait').getContext('2d'),images,s.style)
     for(const key of Object.keys(slots))el(key).value=s.kit[key]
   }
 }
 renderWorld(){
   if(!this.state)return
   const c=this.ctx,cam=this.cameras.main
   const w=Math.round(cam.width*this.dpr),h=Math.round(cam.height*this.dpr)
   if(c.canvas.width!==w||c.canvas.height!==h){c.canvas.width=w;c.canvas.height=h}
   paint(c,this.mini,this.art,images,cam,this.state,this.ui,this.dpr)
   if(!this.loaded&&this.art.ready){
     const stats=this.art.stats()
     if(stats.tilesShown&&stats.tilesFallback===0){
       this.loaded=true;el('loader').hidden=true
     }else if(stats.failures)el('loader').textContent='โหลดแผนที่ไม่สำเร็จ กรุณารีเฟรชหน้า'
   }
 }
}
let images
loadImages().then(img=>{
 images=img
 new Phaser.Game({
   type:Phaser.CANVAS,parent:'game',banner:false,audio:{noAudio:true},
   scale:{mode:Phaser.Scale.RESIZE,width:1280,height:720},
   scene:[Meadow],input:{keyboard:false,mouse:false,touch:false}
 })
}).catch(err=>{
 el('loader').textContent='เปิดสนามทดลองไม่ได้ กรุณารีเฟรชหน้า'
 console.error(err)
})
