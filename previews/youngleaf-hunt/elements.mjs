// Design data uses ธรรมดา. Keep that key intact in the affinity table.
const elements=new Map([
  ['ธรรมดา','normal'],['ไฟ','fire'],['น้ำ','water'],
  ['พืช','plant'],['ดิน','earth'],['ลม','wind']
]);
export function elementKey(value){
  if(value==null || value==='' || value==='ปกติ' || value==='Normal')return 'normal';
  if(!elements.has(value))throw Error('Unknown monster element '+value);
  return elements.get(value);
}
export function elementLabel(value){
  return elementKey(value)==='normal'?'ปกติ':value;
}
