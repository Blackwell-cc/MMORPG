// Shared S15 slots. The fit depends on the item and the joint, never on the wearer's class.
import {fit} from '../shared-shirt/fit.mjs'
import {joint,brush,ink} from '../mage-folio/brush.mjs'
import {RAD} from '../warrior-rig-v99/skeleton.mjs'
export function prepare(img,only){
 const result={}
 for(const [id,name,tones] of [
  ['forest','hunter',['#211d17','#9c9b57','#555d33','#263423']],
  ['robe','atlas-jacket',['#211d2c','#8178b5','#41407e','#17183e']]
 ]){
  if(only&&only!==id)continue
  const src=img[name],cv=document.createElement('canvas')
  cv.width=1435;cv.height=1096
  const ctx=cv.getContext('2d');ctx.imageSmoothingQuality='high'
  ctx.drawImage(src,0,0,cv.width,cv.height)
  const parts=id==='robe'?{
   chest:{cut:'M422 112 Q544 355 425 540 L411 570 L352 814 L288 1040 H1110 L1030 633 L994 530 Q1062 301 945 112 L914 40 H450Z'}
  }:{}
  result[id]=fit(cv,{key:name,parts,colors:{left:tones,right:tones,chest:tones}})
 }
 // Keep the face independent of how the worn chest is rasterized.
 if(img.scholar && img['atlas-sky'] && result.robe){
  for(const key of ['capped','bare']){
   const canvas=document.createElement('canvas')
   canvas.width=320;canvas.height=300
   const ctx=canvas.getContext('2d')
   ctx.translate(160,256)
   ctx.imageSmoothingQuality='high'
   if(key==='capped')cap(ctx,img,()=>scholar(ctx,img))
   else scholar(ctx,img)
   result[key]=canvas
  }
 }
 return result
}
export function mantle(c,img,r,key){
 joint(c,r.chest,()=>{
  if(key==='moss')c.drawImage(img.mantles,60,682,905,294,-89,-127,168,57)
  if(key==='indigo')c.drawImage(img['atlas-sky'],147,720,960,397,-94,-131,183,73)
 })
}
export function cloak(c,r){
 const {p,g,f}=brush(c)
 joint(c,r.neck,()=>{
  c.rotate((-r.neck.a+r.chest.a*.42)*RAD)
  p('M-30 11 L25 10 C65 56 53 107 107 181 Q105 202 87 218 Q16 185 -42 202 L-91 222 Q-112 205 -118 185 Q-66 118 -69 60Z',g(-112,141,96,162,'#514e87','#292949','#191630','#282449','#696599'))
  f('M-44 61 Q-49 175 -107 190 Q-77 196 -64 188 L-32 161Z M29 80 Q33 149 94 197 L57 183Z','#17162f73')
  p('M-110 188 L-90 212 L-64 198 M78 206 L86 209 L101 184',null,g(-107,198,94,198,'#bc8756','#fff7e1','#e8b467'),4.5)
 })
}
export function cap(c,img,draw){
 const brim=()=>c.drawImage(img['atlas-sky'],64,90,1140,554,-135,-243,274,139)
 brim()
 c.save()
 c.clip(new Path2D('M-123 -115 L-78 -156 L64 -183 L108 -158 L125 -112 L139 56 H-150Z'))
 draw();c.restore()
 c.save()
 c.clip(new Path2D('M-148 -265 H148 V-134 L114 -155 Q93 -165 62 -150 Q-18 -123 -102 -131 L-138 -119Z'))
 brim();c.restore()
 const {p}=brush(c)
 p('M-92 -132 Q-16 -123 66 -151 Q14 -127 -56 -126Z','#2c173951',null)
 p('M-102 -131 C-52 -125 -3 -130 66 -151',null,ink,1.9)
}
export function scholar(c,img){c.drawImage(img.scholar,-150,-202,296,236)}
// The far sleeve is seen edge-on. Keep its rolled cuff closed across the elbow.
export function farSleeve(c,b,forest){
 const {p,g,f}=brush(c)
 joint(c,b.shoulder,()=>{
  p('M-16 -3 Q-17 -19 1 -22 Q16 -23 35 -20 Q39 0 37 20 L-3 19Z',
   forest?g(13,-22,11,16,'#ac9f5d','#707239','#373c24','#1e2019'):g(13,-22,11,16,'#e6dff7','#a59ad4','#504e80','#262644'),ink,3.2)
  f('M-2 -19 L20 -18 L3 -16 L-8 -9Z','#fff8dd70')
  p('M29 -21 Q25 -3 29 18 L39 19 Q36 -5 40 -20Z',
   forest?g(29,-20,34,17,'#c98142','#884527','#452418'):g(29,-20,34,17,'#f8e0ca','#fffcf0','#b58864'),ink,2.6)
  p('M27 -19 Q24 -6 27 14',null,'#d19950',1.9)
 })
}
export function under(c,b,part='all'){
 const {p,g}=brush(c)
 if(part!=='lower')joint(c,b.shoulder,()=>{
  p('M-6 -17 H49 Q65 -14 62 1 Q61 17 48 17 L-6 17 Q-26 0 -6 -17Z',g(30,-17,30,17,'#a46849','#f5b786','#ffdcaf','#c07a54'),ink,3.2)
 })
 if(part!=='upper')joint(c,b.elbow,()=>{
  p('M-8 -15 Q-13 0 -8 16 L48 14 V-15Z',g(15,-16,15,16,'#b57549','#efbf95','#fdcea1','#c87552'),ink,2)
 })
}
export function belt(c,r,forest){
 joint(c,r.root,()=>{
  const {p,g,f,e,brass,hide}=brush(c)
  const tone=forest?['#1c251f','#455d41','#324933','#1d3021']:['#1c1c3d','#444885','#363470','#242144']
  const braid=g(-55,24,55,9,'#845237','#f6cf87','#fcf0c3','#945929')
  if(!forest){
   p('M-44 -17 L49 -18 L61 30 Q45 43 24 46 L14 27 L7 49 Q-33 47 -63 33Z',g(-60,15,57,25,'#b88673','#f6d7ba','#fff6e3','#ffe6c3','#b08a74'),ink,3.2)
   f('M-30 -7 L1 -3 L-18 36 L-31 34Z M19 -3 L35 40 L29 43Z','#bd856755')
  }
  p('M-47 -18 L46 -19 L63 24 Q48 34 29 37 L15 2 L6 39 Q-28 39 -64 26Z',g(-56,12,63,19,...tone),ink,3.6)
  f('M-44 -7 L12 -5 L6 25 L4 12 L-35 33 L-27 10 L-52 22Z M22 4 L55 20 L40 2Z','#07091e43')
  p('M-60 26 Q-32 36 4 36 L15 -3 L31 34 Q48 30 60 23',null,braid,3)
  p('M-46 -24 Q-13 -19 48 -23 L51 -4 Q-12 1 -51 -5Z',hide(-49,-14,46,-10),ink,3.4)
  p('M-17 -20 L-18 -4 M34 -21 L36 -6',null,'#57332a',2.2)
  if(forest){
   p('M-52 -13 Q-37 -9 -21 -11 L-28 17 Q-42 22 -62 12Z',hide(-52,-5,-36,14),ink,3.1)
   p('M-54 -15 Q-36 -12 -20 -13 L-24 -3 Q-45 7 -58 -5Z',hide(-54,-10,-31,-5),ink,2.6)
   e(-40,-4,3.5,3.5,braid,ink,1.4)
   p('M2 -24 Q2 -27 6 -27 H26 Q31 -27 31 -22 V-5 Q31 -1 26 -1 H5 Q2 -1 2 -6Z',brass(4,-26,31,-3),ink,2.9)
   p('M8 -20 H25 V-7 H8Z','#724029',ink,2)
   p('M4 -13 H14',null,'#edb859',3.5)
  }else{
   e(16,-12,12,12,brass(7,-24,21,0),ink,2.4)
   e(16,-12,8.5,8.5,'#282348','#8c532f',1.6)
   f('M16 -20 L19 -14 L24 -12 L19 -10 L16 -4 L13 -10 L8 -12 L13 -14Z','#ffd998')
  }
 })
}
export function book(c,img,b){
 joint(c,b.hand,()=>{
  c.rotate(.15)
  c.drawImage(img['atlas-focus'],515,521,400,537,-38,-65,61,83)
 })
}
export function staff(c,img,b,projection=1){
 joint(c,b.hand,()=>{
  c.scale(1,projection)
  c.drawImage(img['atlas-focus'],65,0,440,1536,-51,-165,101,355)
 })
}
