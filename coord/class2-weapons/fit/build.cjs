
const fs=require('fs'), path=require('path');
const root=process.cwd(), dir=path.join(root,'coord/class2-weapons/fit');
const mage=process.env.UPCLASS_MAGE_II_CHECKOUT||'C:/upclass-mage-ii-advance';
const mageCommit=require('child_process').execFileSync('git',['-C',mage,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
if(mageCommit!=='6db8b930e664d99adae8f37e3913a2778df10910')throw Error('Use the approved Mage II checkout at 6db8b930e');
const esbuild=require('esbuild');
const assetPaths={
 source:'coord/class2-weapons/fit/fitted-source.png', fist:'coord/class2-weapons/fit/thunder-fist.png', icons:'coord/class2-weapons/drops/equipment-v1.png',
 earring:'art/final/accessories-v1/icons/acc-cloudwing.png', field:'coord/class2-weapons/motion/assets/field-3.jpg',
 gale:'packages/client/src/art/world/codex/assassin-ii/idle-01.png',
 approved:'previews/assassin-concept/02-A-intermediate.png',partsAtlas:'previews/assassin-rig/parts.png',
 shadow:'art/final/warrior-v8/shadow.png',face:'art/final/warrior-v8/idle.png',parts:'art/raw/warrior-v2/rig.png',
 archer:'previews/archer-stills-v1/a.png',hunter:'previews/archer-a-rig/hunter.png',mantles:'previews/archer-a-rig/mantles.png',
 scholar:'previews/archer-a-rig/scholar.png',
 fire:mage+'/packages/client/public/art/mage-career/frostfire.webp',stone:mage+'/packages/client/public/art/mage-career/thunderstone.webp',
 mageGrip:mage+'/packages/client/src/art/world/codex/mage/mage-a.webp',mageFace:mage+'/packages/client/public/art/v62/warrior/idle.png',
 mageParts:mage+'/packages/client/public/art/v99g/rig.png'
};
function replace(source, before, after) {
 if(!source.includes(before)) throw Error('Pinned rig anchor changed: '+before);
 return source.replace(before,after);
}
const patchRig={
 name:'fitting-sockets',
 setup(build){
  build.onResolve({filter:/^mage-ii-rig$/},()=>({path:mage+'/previews/mage-ii-motion/rig.mjs'}));
  build.onLoad({filter:/[\\/]mage-ii-motion[\\/]rig\.mjs$/},args=>{
   let s=fs.readFileSync(args.path,'utf8').replace(/\r\n/g,'\n');
   const changes=[
   ['if(id===0)return common.paint(c,0,r)','if(id===0)return common.paint(c,0,r)\n  const custom=id===2?globalThis.cwMageFit:null;'],
   ['pivot(c,chest,r.cast?tails*.30:tails,()=>{','pivot(c,chest,r.cast?tails*.30:tails,()=>{\n   if(custom?.body)return;'],
   ['function legPart(b,far){','function legPart(b,far){\n   if(custom?.legs){custom.leg(c,b,far,r);return;}'],
   ['cut(i,"hair",tie,','if(!custom?.head)cut(i,"hair",tie,'],
   ['pivot(c,hip,chest.a,()=>{','if(!custom?.body)pivot(c,hip,chest.a,()=>{'],
   ['torso("panel",','if(!custom?.body)torso("panel",'],
   ['torso("flap",','if(!custom?.body)torso("flap",'],
   ['function sleeve(b,far){','function sleeve(b,far){\n   if(custom?.body){custom.arm(c,b,far,r);return;}'],
   ['  torso("coat")','  if(custom?.body)custom.chest(c,r);else torso("coat")'],
   ['if(shirt)torso("sash")','if(shirt&&!custom?.body)torso("sash")'],
   ['if(i)pivot(c,headAnchor,','if(i&&!custom?.head)pivot(c,headAnchor,'],
   ['top("head",headAnchor,head.a)','if(custom?.head)custom.headPaint(c,r,headAnchor);else top("head",headAnchor,head.a)'],
   ['if(shirt){\n   pivot(c,chest,chest.a,()=>{','if(shirt&&!custom?.body){\n   pivot(c,chest,chest.a,()=>{'],
   ['if(weapon&&i&&r.cast?.guard>=.5)','if(custom?.main)custom.mainPaint(c,right.hand,r);else if(weapon&&i&&r.cast?.guard>=.5)'],
   ['if(focus)cut(1,key,p,489,101,.81,2*drift+sway*.25+roll)','if(custom?.off)custom.offPaint(c,p,r,2*drift+sway*.25+roll);else if(focus)cut(1,key,p,489,101,.81,2*drift+sway*.25+roll)']
   ];
   for(const [a,b] of changes)s=replace(s,a,b);
   return {contents:s,loader:'js',resolveDir:path.dirname(args.path)};
  });
  build.onLoad({filter:/[\\/]assassin-ii[\\/]gale\.mjs$/},args=>{
   let s=fs.readFileSync(args.path,'utf8');
   s=replace(s,'if (img.layers?.guardianKnife && (near || !img.layers.offDagger))','if (img.layers?.guardianKnife && (near ? img.layers.dagger : img.layers.offDagger))');
   s=replace(s,'else if (blade || layers?.guardianKnife) k[key] = "equipped";','else if (blade) k[key] = "equipped";');
   return {contents:s,loader:'js',resolveDir:path.dirname(args.path)};
  });
 }
};
async function main(){
 const assets={};
 for(const [key,name] of Object.entries(assetPaths)){
  const mime=name.endsWith('.jpg')?'jpeg':name.endsWith('.webp')?'webp':'png';
  assets[key]='data:image/'+mime+';base64,'+fs.readFileSync(path.resolve(root,name)).toString('base64');
 }
 const b=await esbuild.build({entryPoints:[path.join(dir,'viewer.mjs')],bundle:true,write:false,format:'iife',plugins:[patchRig]});
 const html=fs.readFileSync(path.join(dir,'template.html'),'utf8').replace('/*ASSETS*/',JSON.stringify(assets)).replace('/*BUNDLE*/',()=>b.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'));
 fs.writeFileSync(path.join(dir,'review.html'),html);
 console.log('Review HTML',html.length);
}
main().catch(e=>{console.error(e);process.exit(1)});
