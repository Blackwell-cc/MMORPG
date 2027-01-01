// Indices are shared by the accepted sheet, HUD, server trial and icon atlas.
export const names=['ศรจันทร์ไล่วิญญาณ','เงาตามศร','จันทราพิฆาต','ศรเพลิงทมิฬ','เชื้อเพลิงมรณะ','รัตติกาลผลาญ','ศรหนามรัตติกาล','รากสูบชีพ','สวนสังหาร','เนตรรัตติกาล','ลมหายใจสังหาร','คืนไร้จันทร์']
export const ids=['Volley','Echo','Execution','Flame','Spark','Eclipse','Trap','Drain','Garden','Sight','Kill','Night'].map(k=>'archer.night'+k)
export const keys=[0,2,3,5,6,8,11]
export const caps=ids.map((_,i)=>[0,3,6].includes(i)?10:5)
export const cd=[1.5,.6,11,2.2,1,14,3,4,15,0,0,30]
export const gates=[[],[0],[0,1],[],[3],[3,4],[],[6],[6,7],[[0,3,6]],[9],[[1,4,7]]]
export const ready=(r,i)=>gates[i].every(n=>[n].flat().some(j=>r[j]>=5))
export const step=(r,a,b,n=5)=>a+(b-a)*(r-1)/(n-1)
export const mp=(i,r)=>Math.round(step(r,[13,0,32,16,0,36,15,0,34,0,0,25][i],[19,0,40,22,0,44,21,0,42,0,0,35][i],caps[i]))
export function change(r,i,value){
 if(!Number.isInteger(i)||!Number.isInteger(value)||i<0||i>=12||value<0||value>caps[i]||!ready(r,i))return r
 const next=r.slice();next[i]=value
 for(let j=0;j<12;j++)if(!ready(next,j))next[j]=0
 return next
}
