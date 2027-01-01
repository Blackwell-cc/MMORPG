// Reuse the approved ring boundaries and labels. Only the dated snapshot supplies production status.
import fs from 'node:fs'
import assert from 'node:assert/strict'
const read=f=>fs.readFileSync(new URL(f,import.meta.url),'utf8')
const base=read('../ring-two-balance/review.html')
const data=JSON.parse(read('snapshot.json'))
const rows=JSON.parse(base.match(/const rows=(.*)/)[1])
const paths=base.match(/<g id="zones">(.*?)<\/g>/)[1]
const art=base.match(/href="(data:image\/webp;base64,[^"]+)"/)[1]
assert.equal(data.maps.length,16)
assert.equal(new Set(data.maps.map(m=>m.id)).size,16)
for(const r of rows){
 if(r.ring!==2) continue
 const map=data.maps.find(m=>m.id===r.id)
 assert.deepEqual(map.plan,r.plan)
 assert.equal(map.name,r.name)
 if(['live','held','adjust','review','balance','drops'].includes(map.state)) assert.equal(map.species.length,6)
 Object.assign(r,map)
}
assert.equal(rows.filter(r=>r.state).length,16)
const html=read('template.html').replace('%%ART%%',art).replace('%%PATHS%%',paths).replace('%%ROWS%%',JSON.stringify(rows)).replace('%%DATE%%',data.date).replace('%%REV%%',data.release)
fs.writeFileSync(new URL('review.html',import.meta.url),html)
