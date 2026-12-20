import assert from 'node:assert/strict'
// Read the same slot painters as Mage Folio. Only expose additional entry points in memory.
// Split at the existing joint call to let cuffs move between classes independently of sleeves.
function split(src,fn,end,args,marker,upper,lower){
 const start=src.indexOf('function '+fn+'('),finish=src.indexOf(end,start)
 const code=src.slice(start,finish),at=code.indexOf(marker),shoulder=code.search(/(?:pivot|joint)\(c,b\.shoulder/)
 assert(start>=0&&finish>start&&at>shoulder&&shoulder>0,'slot source changed: '+fn)
 const upperBody=code.slice(shoulder,at),lowerBody=code.slice(at,code.lastIndexOf('}'))
 return '\nexport function '+upper+'('+args+'){'+code.slice(code.indexOf('{')+1,shoulder)+upperBody+'}\nexport function '+lower+'('+args+'){'+code.slice(code.indexOf('{')+1,shoulder)+lowerBody+'}\n'
}
export function adaptWardrobe(code){
  const s=code.replaceAll('\r\n','\n')
  // Break out the shared trouser and move the glove draw to the active wrist slot.
  const thigh=s.slice(s.indexOf('function leg('),s.indexOf('  boot(c,b,wolf,near);',s.indexOf('function leg('))).replace('function leg(','export function thigh(')+'}\n'
  assert(thigh.includes('pivot(c,b.hip') && !thigh.includes('boot('))
  const handLine=/^  (?:glove|drawHand)\(c\);\n/gm
  assert.equal([...s.matchAll(handLine)].length,2,'expected one hand at each weapon grip')
  const weapons=s.replace(handLine,'')
  return weapons+'\nexport {head,torso,boot,sword,shield,glove};\n'+thigh+split(s,'armParts','function glove','c,b,wolf','pivot(c,b.elbow','upperArm','lowerArm')
}
