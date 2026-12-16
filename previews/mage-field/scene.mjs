import Phaser from 'phaser'
import {MapArt} from '../../packages/client/src/art/world/map-art.ts'
import {CameraZoom} from '../../packages/client/src/scenes/camera-zoom.ts'
import {slots,choices,sets} from '../mage-folio/motion.mjs'
import {Field,map,end,release} from './field.mjs'
import {loadImages,paint,portrait} from './paint.mjs'

const el=id=>document.getElementById(id)
const qa=new URLSearchParams(location.search).has('qa')
class Meadow extends Phaser.Scene{
 constructor(){super('MageField')}
 create(){
   const state=this.state=new Field(),cam=this.cameras.main,canvas=this.game.canvas
   const proxy=this.proxy=this.add.zone(state.hero.x,state.hero.y,1,1)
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
   this.ui={paused:false,fx:true,range:false,slow:false,point:null}
   this.bindControls(canvas,listen)
   this.game.events.on(Phaser.Core.Events.POST_RENDER,this.renderWorld,this)
   this.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>{
     this.game.events.off(Phaser.Core.Events.POST_RENDER,this.renderWorld,this)
     controller.abort();clearTimeout(this.toastTimer)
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
 bindControls(canvas,listen){
   const s=this.state,ui=this.ui,keys=this.keys=new Set()
   const click=(name,fn)=>listen(el(name),'click',fn)
   const setPanel=show=>{
     el('controls').hidden=!show;el('toggle').setAttribute('aria-expanded',String(show))
     if(show){this.hold=false;this.cursor=null}
   }
   const setPause=p=>{
     ui.paused=p;this.hold=false
     el('pause').textContent=p?'เล่นต่อ':'หยุดภาพ'
   }
   const clear=()=>{keys.clear();this.hold=false;this.cursor=null;s.stop()}
   const reset=()=>{
     clear();s.reset();this.place();this.cameras.main.centerOn(s.hero.x,s.hero.y)
     setPause(false);setPanel(false);this.toast('กลับสู่จุดเริ่มต้น')
   }
   const fire=point=>{
     if(!s.staff)return this.toast('ใส่คทาคริสตัลที่มือขวาเพื่อร่ายเวท')
     if(!point)return this.toast('ไม่มีเป้าในระยะ · กด R กลับจุดเริ่ม')
     s.attack(point)
   }
   const evade=()=>{
     if(ui.paused)return
     this.hold=false
     if(!s.evade(this.direction()))this.toast('พุ่งได้อีกใน '+((s.nextDash-s.time)/1000).toFixed(1)+' วินาที')
   }
   const redraw=()=>portrait(el('portrait').getContext('2d'),images,s.kit)
   const labels=['ศีรษะ','เสื้อ','ขา','มือขวา','มือซ้าย','แฟชั่น']
   el('gear').replaceChildren()
   slots.forEach((key,i)=>{
     const label=document.createElement('label'),select=document.createElement('select')
     select.id=key
     for(const [value,title] of Object.entries(choices[key]))select.add(new Option(title,value))
     select.value=s.kit[key];label.append(labels[i],select);el('gear').append(label)
     listen(select,'change',()=>{s.equip(key,select.value);redraw();select.blur()})
   })
   redraw()
   click('default',()=>{
     for(const [k,v] of Object.entries(sets().mage)){s.equip(k,v);el(k).value=v}
     redraw()
   })
   click('toggle',()=>setPanel(true));click('close',()=>setPanel(false))
   click('reset',reset);click('pause',()=>setPause(!ui.paused))
   click('step',()=>{setPause(true);s.advance(1000/60,this.direction());this.place()})
   click('shoot',()=>fire(s.nearest()));click('dash',evade)
   for(const name of ['near','far'])click(name,()=>{
     const cam=this.cameras.main,v=cam.worldView
     const placed=s.place(name==='far',t=>{
       const x=(t.x-v.x)*cam.zoom,y=(t.y-v.y)*cam.zoom
       return x>40&&x<innerWidth-40&&y>125&&y<innerHeight-92&&!(x>innerWidth-223&&y<255)
     })
     setPanel(false)
     this.toast(placed?'แตะหรือคลิกเป้าที่มีวงสีเขียว':'พื้นที่ไม่พอ ลองซูมออกหรือขยับไปที่โล่ง')
   })
   listen(el('walk'),'change',e=>s.gait=e.target.checked?'walk':'jog')
   for(const [name,key] of [['fx','fx'],['limit','range'],['slow','slow']])
     listen(el(name),'change',e=>ui[key]=e.target.checked)
   listen(window,'blur',clear)
   listen(window,'keydown',e=>{
     if(e.ctrlKey||e.metaKey||e.altKey||e.target.tagName==='SELECT'&&e.code!=='Escape')return
     if(e.code==='Escape'){
       if(!el('controls').hidden)setPanel(false)
       else{this.hold=false;s.cancel();setPause(false)}
       return
     }
     if(!/^(Key[WASDQRP]|Arrow(Left|Right|Down|Up)|Shift(Left|Right))$/.test(e.code))return
     e.preventDefault();if(e.repeat)return
     keys.add(e.code)
     if(e.code==='KeyR')reset()
     if(e.code==='KeyQ')fire(s.nearest())
     if(e.code==='KeyP')setPause(!ui.paused)
     if(e.code.startsWith('Shift'))evade()
   })
   listen(window,'keyup',e=>keys.delete(e.code))
   listen(canvas,'contextmenu',e=>e.preventDefault())
   const aim=e=>{this.cursor={x:e.clientX,y:e.clientY}}
   listen(canvas,'pointermove',e=>{
     aim(e)
     if(e.pointerType==='touch'||ui.paused||s.mode!=='idle'||s.goal||s.dash)return
     const dx=this.worldPoint().x-s.hero.x
     if(Math.abs(dx)>24)s.hero.side=Math.sign(dx)
   })
   listen(canvas,'pointerleave',()=>{this.cursor=null;this.hold=false})
   listen(canvas,'pointerdown',e=>{
     if(!e.isPrimary)return
     document.activeElement?.blur();aim(e)
     if(innerWidth<700)setPanel(false)
     const point=this.worldPoint(),touch=e.pointerType==='touch'
     if(e.button===2||touch&&!s.select(point)){
       this.hold=false;s.moveTo(point)
     }else if(e.button===0){
       fire(point);this.hold=!touch&&s.staff&&!ui.paused
     }
   })
   for(const type of ['pointerup','pointercancel'])listen(window,type,()=>this.hold=false)
 }
 place(){
   const h=this.state.hero
   this.proxy.setPosition(h.x,h.y)
 }
 update(_,delta){
   const s=this.state,ui=this.ui
   ui.point=this.worldPoint()
   if(!ui.paused&&this.loaded){
     if(this.hold&&ui.point)s.attack(ui.point)
     s.advance(Math.min(delta,100)*(ui.slow?.25:1),this.direction());this.place()
   }
   const wait=Math.max(0,s.nextCast-s.time)
   const status=ui.paused?'หยุดภาพ':!s.staff?'ถอดคทา':s.dash?'พุ่ง':s.cast&&s.pose.ms<release?'รวมพลัง':wait?'พักคทา':'พร้อมร่าย'
   if(this.status!==status)el('status').textContent=this.status=status
   if(this.hits!==s.hits){this.hits=s.hits;el('hits').textContent='ยิงโดน '+s.hits}
   el('fill').style.transform='scaleX('+(s.staff?1-wait/end:0)+')'
 }
 renderWorld(){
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
