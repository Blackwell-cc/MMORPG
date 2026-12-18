import {mod,createCanvas,save} from './io.mjs'
import {W,H,cv,c,letter,img,header,movie} from './review-film.mjs'
const {render,finish}=await mod('white-arrow')
const {free,ranges,impact}=await mod('shot')
function paint(s){
 const mode={near:'เป้าใกล้',far:'เป้าไกล',field:'กล้อง 100%'}[s.view??'far']
 const time=Math.max(0,Math.min(finish,s.time))
 const title=s.mode==='miss'?'ยิงพลาด':s.mode==='cancel'?'ยกเลิกก่อนปล่อย':
  s.light==='off'?'ปิดแสง':s.reduced?'ลดการเคลื่อนไหว':'ลูกศรแสงขาว'
 header(c,W,'ยิงปกติ   /   '+title,mode+'     ·     '+(s.rate===.25?'¼×':'1×'))
 c.save();c.translate(0,64)
 const f=render(c,img,{...s,time})
 c.restore()
 if(s.rate===.25){
  c.fillStyle='#112f2bea';c.beginPath();c.roundRect(555,85,240,45,9);c.fill()
  letter(c,f.label+'   ·   '+(time/1000).toFixed(3)+' s',675,115,19,'#ffeac3')
  c.fillStyle='#64837d';c.fillRect(466,147,418,3)
  c.fillStyle='#e7ae55';c.fillRect(466,147,418*time/finish,3)
  c.fillStyle='#fff1c2'
  for(const mark of [free,f.arrival])c.fillRect(466+418*mark/finish-1,142,3,13)
 }
}
const hit=impact(ranges.far)
const grid=createCanvas(1800,1176),g=grid.getContext('2d')
header(g,1800,'ลูกศรแสงขาว   /   จากสายธนูถึงเป้าฝึก','ขั้น 5     ·     ระยะไกล')
for(const [i,[name,time,left]] of [
 ['ก่อนหลุดสาย',free-1,0],['หลุดสาย',free,0],['แสงตามลูกศร',free+25,84],
 ['ก่อนโดน',hit-33,750],['หัวลูกศรแตะเป้า',hit,750],['ประกายกระจาย',hit+46,750]
].entries()){
 paint({time})
 const x=i%3*600,y=64+Math.floor(i/3)*556
 g.drawImage(cv,left,100,600,500,x,y,600,500)
 g.fillStyle='#123b36';g.fillRect(x,y+500,600,56)
 letter(g,name,x+26,y+537,22,'#fff2d6','Prompt','left')
 letter(g,Number(time.toFixed(1))+' ms',x+570,y+537,19,'#f2c786','Prompt','right')
 if(i%3){g.fillStyle='#ddb87980';g.fillRect(x,y,1.5,556)}
}
save(grid,'release-impact-05')
paint({view:'field',side:-1,time:impact(ranges.field)+45})
save(cv,'field-hit-05')
if(process.argv.includes('--clip')){
 const standard={seconds:1.5}
 await movie(paint,'Archer-FX-05',[
  standard,{seconds:4.5,rate:.25,delay:200},
  {...standard,light:'off'},standard,
  {...standard,dark:false,view:'near',side:-1},
  {...standard,mode:'miss'},{...standard,mode:'cancel'},
  {...standard,reduced:true},
  {...standard,view:'field'},{...standard,view:'field',side:-1},
  standard
 ])
}
