
const fs=require('fs'), path=require('path');
const root=process.cwd(), dir=path.join(root,'coord/class2-weapons/fit');
const mage=process.env.UPCLASS_MAGE_II_CHECKOUT||'C:/upclass-mage-ii-advance';
const mageCommit=require('child_process').execFileSync('git',['-C',mage,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
if(mageCommit!=='6db8b930e664d99adae8f37e3913a2778df10910')throw Error('Use the approved Mage II checkout at 6db8b930e');
const esbuild=require('esbuild');
const assetPaths={
 source:'coord/class2-weapons/fit/fitted-source.png', fist:'coord/class2-weapons/fit/thunder-fist-v3.png', icons:'coord/class2-weapons/drops/equipment-v1.png',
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

   // Keep the original Mage II geometry, wrist and finger-opening timing.
   ['function stormGlove(c,hand,spread){','function stormGlove(c,hand,spread,cloudwing=false){'],
   ['const rock=grad(c,0,-23,0,23,"#997e87","#4b3541","#302331","#1e1422")','const rock=cloudwing?grad(c,0,-23,0,23,"#967eaa","#5c3b78","#342442","#211727"):grad(c,0,-23,0,23,"#997e87","#4b3541","#302331","#1e1422")'],
   ['const leather=grad(c,0,-21,0,23,"#87533c","#50302a","#241521")','const leather=cloudwing?grad(c,0,-21,0,23,"#65516f","#36263d","#241521"):grad(c,0,-21,0,23,"#87533c","#50302a","#241521")'],
   ['ink(c,"M-12 -12L0 -19L14 -16L5 -12L-8 -7Z","#a2868d",dark,0)','ink(c,"M-12 -12L0 -19L14 -16L5 -12L-8 -7Z",cloudwing?"#b19ac6":"#a2868d",dark,0)'],
   ['ink(c,"M-14 4L-4 1L3 -12L6 -2L18 -8L6 5L4 1L-3 9Z","#ac5eff","#581880",1.5)','ink(c,cloudwing?"M-12 -8L2 -13L10 -6L1 -2L-3 -6L2 -8L5 -5L-2 1L12 -2L-3 12L2 3L-13 6Z":"M-14 4L-4 1L3 -12L6 -2L18 -8L6 5L4 1L-3 9Z","#ac5eff","#581880",1.5)'],
   ['ink(c,"M-10 4L-3 1L3 -8L5 1L15 -6L5 3L3 -3L-2 4Z","#fcefff",dark,0)','ink(c,cloudwing?"M-10 -7L2 -11L7 -6L1 -4L-1 -6L2 -7L3 -5L-5 2L6 1L-3 9L0 3L-10 5Z":"M-10 4L-3 1L3 -8L5 1L15 -6L5 3L3 -3L-2 4Z","#fcefff",dark,0)'],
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
   ['if(weapon&&i&&r.cast?.guard>=.5)','if(custom?.main){if(i&&r.cast?.guard>=.5)stormGlove(c,right.hand,r.cast.spread,true);else custom.mainPaint(c,right.hand,r);}else if(weapon&&i&&r.cast?.guard>=.5)'],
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
