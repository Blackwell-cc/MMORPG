export const THROW=420,CHANT=720,PULSE=2000
export const lockMs=[390,187,THROW,PULSE,0,0,0,CHANT]
export const point=p=>({x:p.x,y:p.y})
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export function lineDistance(p,a,b){
 const x=b.x-a.x,y=b.y-a.y
 const t=Math.max(0,Math.min(1,((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1)))
 return Math.hypot(p.x-a.x-x*t,p.y-a.y-y*t)
}
export function triangle(p,angle){
 return [0,1,2].map(i=>({x:p.x+Math.cos(angle+i*2*Math.PI/3)*188,y:p.y+Math.sin(angle+i*2*Math.PI/3)*188}))
}
export function inside(p,poly,r){
 const edges=poly.map((a,i)=>[a,poly[(i+1)%3]])
 return edges.every(([a,b])=>(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x)>=0)||
   edges.some(([a,b])=>lineDistance(p,a,b)<=r)
}
export const value=(rank,start,end,max=5)=>Math.round(start+(end-start)*(rank-1)/(max-1))
export const wingId=i=>i===0||i===1||i===2||i===7
export function dash(p,m,angle,blocked){
 const n=Math.hypot(m.x,m.y),a=n>.05?Math.atan2(m.y,m.x):angle
 let end=point(p)
 for(let t=3;t<=186;t+=3){
   const q={x:p.x+Math.cos(a)*t,y:p.y+Math.sin(a)*t}
   if(blocked(q))break
   end=q
 }
 return dist(p,end)>28?end:null
}
export function hitPlan(i,r,bonus){
 const v=(a,b)=>value(r,a,b,i===1?10:5)
 if(i===1)return [[300,v(160,280)],...bonus?[[610,110]]:[]]
 if(i===7)return [[CHANT+240,v(120,200)],[CHANT+800,v(380,620)],...bonus?[[CHANT+950,180]]:[]]
}
export function canThread(t,id,now,burst){
 const count=t.count.get(id)??0
 if(!count&&t.count.size>=8)return false
 if(!burst&&(count>=2||now<(t.next.get(id)??0)))return false
 t.count.set(id,count+1);t.next.set(id,now+690)
 return true
}
