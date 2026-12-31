// Projected crest bound to the armor, in the same mirrored space as the knight.
const insignia=new Map()
function gild(c,path,fill,stroke,width=1.6){
 if(!insignia.has(path))insignia.set(path,new Path2D(path))
 const shape=insignia.get(path)
 if(fill){c.fillStyle=fill;c.fill(shape)}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(shape)}
}
function goldRamp(c,y1,y2,...stops){
 const g=c.createLinearGradient(0,y1,0,y2)
 stops.forEach((color,i)=>g.addColorStop(i/(stops.length-1),color))
 return g
}
function shieldCrown(c,hand,age,hot,calm){
 const alpha=clamp01((age+355)/140)*clamp01((-age+25)/140)
 if(!alpha)return
 c.save()
 c.globalAlpha*=alpha
 c.translate(hand.x,hand.y);c.rotate(hand.a*Math.PI/180);c.translate(18,-15)
 const blue=hot?'#73fcff':'#ffe293'
 c.globalCompositeOperation='lighter'
 gleam(c,0,0,110,hot?'55,121,221':'157,84,16')
 gild(c,'M0-82 Q34-59 69-54 Q72 35 0 98 Q-65 46-70-55 Q-29-62 0-82Z',null,blue,4)
 if(!calm){
  const p=clamp01((age+290)/230)
  flare(c,-22+p*48,23-64*p,20+27*Math.sin(p*Math.PI))
  c.rotate(age*.003)
  for(let i=0;i<8;i++){
   c.rotate(Math.PI/4);c.beginPath();c.arc(0,0,116-35*p,0,.55)
   c.strokeStyle=blue;c.lineWidth=3;c.stroke()
  }
 }
 c.restore()
}
function royalSpirit(c,age,hot,calm){
 if(age< -310||age>472)return
 const rise=clamp01((age+310)/232),roar=clamp01((age+105)/138),fade=clamp01((age-164)/300)
 const grow=1-(1-rise)**3
 const force=calm?0:Math.sin(roar*Math.PI/2)
 const size=(hot?.94:.84)*(.62+.38*grow+.09*force)
 c.save()
 c.scale(1/scale,1/scale)
 c.translate(-211+force*30+fade*24,-63-30*grow-9*force-25*fade)
 c.scale(size,size)
 c.globalAlpha*=rise*(1-fade)*(calm?.61:.88)
 c.lineJoin='round';c.lineCap='round'
 const rim=hot?'#b1fdff':'#fff1ac',light=hot?'#49e6ff':'#ffbb38'
 const gold=goldRamp(c,-88,86,'#fffbc7','#ffcf54','#ff8b0e','#bd4304','#ffbb17')
 const mane=goldRamp(c,-94,110,hot?'#008df8':'#f8a424','#633613','#202243',hot?'#1e6af2':'#b54709')
 const ink='#28162c'
 const ivory=goldRamp(c,-32,72,'#fffed2','#ffea90','#ffc033','#cf5e08')
 gleam(c,3,-8,163,hot?'21,119,250':'230,129,26')
 c.save();c.rotate(calm?0:age*.00073)
 c.globalAlpha*=.86
 for(let i=0;i<18;i++){
  c.rotate(tau/18)
  c.beginPath();c.arc(0,0,104,.016,.308)
  c.strokeStyle=light;c.lineWidth=1.8;c.stroke()
  c.beginPath();c.arc(0,0,109,.08,.27)
  c.strokeStyle=rim;c.lineWidth=1;c.stroke()
  gild(c,i%3?'M105 0L116 -2L110 3Z':'M99 0L110-6L137 0L110 6Z',i%3?light:gold,rim,1)
 }
 c.restore()
 // Mane locks lag behind the head as it roars.
 c.save();c.rotate(calm?0:Math.sin(age*.014)*.045)
 gild(c,'M46-42 Q15-98-85-101 L-60-84 Q-97-93-148-70 Q-115-73-94-53 Q-126-52-166-20 Q-127-31-113-15 Q-152 7-174 41 Q-130 17-102 22 Q-124 38-144 85 Q-103 57-77 61 Q-87 74-93 108 Q-53 87-32 87 L-40 112 Q2 96 25 71 L52 30Z',mane,light,3)
 for(const [i,d] of [
  'M31-49 Q-23-96-122-73 Q-86-71-68-53 Q-75-62-86-66 Q-22-68 31-49Z',
  'M-28-36 Q-84-61-149-27 Q-113-37-82-13 Q-88-24-103-30 Q-68-40-28-36Z',
  'M-47-4 Q-91-24-158 31 Q-104 6-83 21 L-98 8Z',
  'M-22 20 Q-96 14-131 73 Q-93 45-48 51 L-77 41Z',
  'M-10 32 Q-67 52-84 96 Q-51 77-20 73 L-40 66Z'
 ].entries()){
  c.save();c.translate(-fade*30,(calm?0:Math.sin(age*.018+i))*3)
  gild(c,d,hot&&i%2?'#329bfc':gold,rim,1.4);c.restore()
 }
 c.restore()
 // Ear, cheek, eye socket and brow.
 gild(c,'M-36-41 Q-66-82-79-64 Q-70-28-43-24Z',gold,rim,2)
 gild(c,'M-48-43 Q-58-58-69-58 Q-64-39-47-35Z',ink)
 gild(c,'M-45-48 Q-10-81 41-56 L57-44 L50-41 L69-18 L92-12 L87 5 Q71 12 46 12 Q20 0 18 28 Q15 48 42 65 L20 85 L-4 74 L-19 94 L-21 64 L-55 80 L-43 48 L-87 56 L-61 17 L-99 18 L-70-18 L-93-25 Q-67-46-45-48Z',gold,rim,2.6)
 gild(c,'M-36-33 Q-44-1-79 7 L-50 2 Q-49 26-70 44 L-31 23 Q-28 48-44 65 Q-4 48-2 22 L-17 28 L-6 6 L-30 7 L-9-18Z',mane)
 gild(c,'M-13-39 Q5-23 44-31 L55-17 L29-5 L-1-13 L14-13Z',ink)
 gild(c,'M8-28 Q28-24 46-28 L35-17 Q20-16 8-28Z','#fffef2',light,1.8)
 gild(c,'M-24-55 Q13-67 51-44 L45-34 Q15-42-6-33 L11-43Z',ivory)
 gild(c,'M47-27 Q54-14 73-12 L45-5 L37-10Z','#ffeb95')
 if(force>.35||calm)gild(c,'M12 6 Q49-8 71 10 L51 34 L24 30Z',ink)
 // Hinged jaw opens on the stroke, before the two long canines clear it.
 c.save();c.translate(13,13);c.rotate((calm?.36:.08+.49*force)*(1-.62*fade));c.translate(-13,-13)
 gild(c,'M3 2 Q44 4 81 18 L89 32 Q76 49 45 47 L48 56 L22 50 Q3 42-5 24Z',gold,rim,2.3)
 gild(c,'M6 3 Q35 15 83 14 L74 33 Q49 36 32 32Z',ink)
 gild(c,'M26 25 Q43 17 65 30 Q44 36 26 25Z','#e86137')
 gild(c,'M63 30 Q67 10 77 5 L74 27 L83 22 L78 32Z','#fffbc7',ink,1.2)
 gild(c,'M20 31 Q51 42 86 29 L78 40 L52 43 L53 49Z','#fff6c1')
 c.restore()
 gild(c,'M-9 7 Q5-15 33-9 Q54-1 74-10 L90-5 L90 9 L80 15 Q64 10 53 17 Q24 0-1 27Z',ivory,'#a5470c',1.7)
 gild(c,'M21 13 Q42 3 79 13 Q74 32 59 43 L60 20 L50 24 L46 16 L39 21 L35 14Z','#fffee1',ink,1.8)
 gild(c,'M56-6 Q75-20 96-13 L88 0 L79 6 L67-4Z',ink,rim,1.6)
 gild(c,'M66-9 Q75-15 91-12 L80-7Z',rim)
 gild(c,'M43 0 L17-4 M42 4 L8 9 M42 6 L23 16',null,'#b45315',1.5)
 gild(c,'M-52-45 L-69-87 L-36-67 L-21-104 L-4-73 L20-88 L12-57Z',gold,rim,2)
 gild(c,'M-34-63 L-22-86 L-9-65 L-19-51Z','#113571',rim,2)
 gild(c,'M-29-65 L-21-80 L-15-65 L-19-56Z',hot?'#bfffff':'#52dfff')
 c.globalCompositeOperation='lighter'
 gleam(c,30,-22,21,hot?'73,215,255':'248,145,16')
 flare(c,32,-23,calm?6:8+force*6)
 if(!calm){
  gleam(c,-22,-65,22,'38,143,255')
  for(let i=0;i<17;i++){
   const p=(age+310+i*49)%470/470
   flare(c,20-p*208,Math.sin(i*5)*108-32*p,(1-p)*(2+i%5))
  }
 }
 c.restore()
}
