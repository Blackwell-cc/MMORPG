module.exports=function(get,data){
 const {css,mobs,face}=require('./render.cjs')
 const style=css.replace(/url\(([^)]+)\)/g,(_,p)=>'url('+data(p==='terrain.png'?'../../maps/area/terrain.png':p)+')')+get('../../maps/area/live.css')
 const faces=mobs.map((_,i)=>face(i).replace('../../../art/final/warrior-preview/slime.png','SLIME'))
 const js=get('../../inventory/art.mjs').replace('export function','function')
 return 'const areaMap=(()=>{const mapStyle='+JSON.stringify(style)+',mapAtlas='+JSON.stringify(data('../../field-hud/icons.png'))+',mobs='+JSON.stringify(mobs)+',faces='+JSON.stringify(faces)+'.map(s=>s.replace("SLIME",art.slime))\n'+js+'\n'+get('../../maps/area/live.js')+'\nreturn areaMap})()'
}

