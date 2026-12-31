// Each cast owns one mark and a set of secondary victims, even across moving targets.
export const cost=rank=>13+Math.round((rank-1)*6/9)
export const crit=stacks=>[0,.03,.06,.1][stacks]
export function stacks(rt,m,now){
  const mark=rt.moons?.get(m.id)
  return mark && mark.spawn===m.spawnSeq && mark.until>now ? mark.count : 0
}
export function mark(rt,m,cast,now,primary,killed,near){
  const marks=rt.moons??=new Map()
  for(const [id,v] of marks)if(v.until<=now)marks.delete(id)
  let count=stacks(rt,m,now)
  if(primary&&!cast.marked){
    cast.marked=true
    if(count===3){
      marks.delete(m.id)
      return {burst:true,count:0}
    }
    count++
    marks.set(m.id,{spawn:m.spawnSeq,count,until:now+6000})
  }else if(!killed||!count)return
  if(!killed)return {count}
  marks.delete(m.id)
  const next=near()[0]
  if(!next)return {count:0}
  const total=Math.min(3,stacks(rt,next,now)+count)
  marks.set(next.id,{spawn:next.spawnSeq,count:total,until:now+6000})
  return {count:total,to:next.id}
}
export function split(cast,pack,beat){
  const used=cast.shadows??=new Set()
  const list=pack.filter(m=>!used.has(m.id)).slice(0,Math.min(beat===2?2:1,4-used.size))
  return list.map(m=>{used.add(m.id);return {m,index:used.size+2}})
}
