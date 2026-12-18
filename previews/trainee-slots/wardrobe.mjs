import {head} from '../../packages/client/src/art/world/codex/warrior-v99g/warrior-rig-v99b/wardrobe.mjs'
import {portrait} from '../../packages/client/src/art/world/codex/mage/mage.mjs'
import {tank} from '../shared-shirt/actor.mjs'
import items from '../../art/proposals/trainee-drop-icons/items.json'

// Rest pose coordinates in the original G7.50 03 atlas, shared between both classes.
const seam='M380 665 C428 686 528 701 643 690 Q750 680 788 659'
const leftBoot='M299 899 Q391 942 524 946 L556 946'
const rightBoot='M611 930 Q747 947 867 906 L900 907'
const chest='M198 80 H960 V407 L879 467 L840 448 Q780 448 751 480 L744 504 L759 549 L772 597 L809 651 L792 662 Q720 693 640 695 Q466 704 373 666 L355 648 L380 587 L390 544 L406 491 L394 462 L374 440 Q305 405 265 406 L208 450Z'
const neck='M486 178 L499 88 H660 L664 186 L634 223 L584 223Z'
const pants=seam+' L860 776 L899 874 L892 901 L860 911 Q747 947 607 937 L583 859 L556 950 L519 950 Q411 944 311 907 L307 819 L341 753 L364 703Z'
const boots=leftBoot+' V1304 H140 V955Z '+rightBoot+' L1080 1015 V1304 H595Z'
const arms='M167 539 L230 519 Q293 482 356 542 L363 610 L350 765 H100 V558Z M756 538 Q832 491 905 516 L1100 552 V763 H810 L805 628 L763 579Z'

function patch(c,src,d){
 c.save();c.clip(new Path2D(d));c.drawImage(src,0,0);c.restore()
}
function fill(c,d,color,stroke='#341d19',w=13){
 const p=new Path2D(d)
 c.fillStyle=color;c.fill(p)
 if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke(p)}
}
function ramp(c,x,w,colors){
 const g=c.createLinearGradient(x,0,x+w,0)
 colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
 return g
}
function waist(c){
 const fabric=['#4d4026','#85733e','#675631','#493d24']
 fill(c,'M374 684 L408 564 Q560 518 740 569 L788 674 L765 741 L616 733 L584 696 L565 735 L402 738Z',ramp(c,364,426,fabric))
 fill(c,'M414 586 Q580 622 739 583 L752 635 Q563 680 408 637Z','#36271480',null)
}
function legs(c,src){
 waist(c)
 // Infill ends behind the hem of the approved shirt. No belt on this part.
 patch(c,src,pants)
 c.beginPath();c.moveTo(383,666);c.bezierCurveTo(478,699,657,703,784,663)
 c.strokeStyle='#382314';c.lineWidth=9;c.stroke()
}
function baseLegs(c){
 const cloth=(x,w)=>ramp(c,x,w,['#986750','#d7ac88','#e2c09d','#b18066'])
 fill(c,'M405 575 Q567 538 747 575 L860 801 L866 951 L642 974 L587 701 L512 980 L328 925 L346 773Z',cloth(331,519))
 fill(c,'M359 759 Q430 812 501 802 L427 832 L531 887 L372 840 L350 824Z M620 787 L706 820 L664 781 L819 745 L837 789 L758 838 L635 855Z','#926650',null)
 fill(c,'M374 722 L492 774 L361 756Z M789 723 L836 790 L773 795Z','#f0d2b4',null)
 fill(c,'M406 591 Q580 629 746 587 L772 638 Q622 689 397 644Z','#8f604870',null)
 c.beginPath();c.moveTo(561,664);c.lineTo(588,689);c.lineTo(629,682);c.strokeStyle='#754632';c.lineWidth=12;c.stroke()
}
function undershirt(c,src){
 const skin=ramp(c,257,574,['#ffd6ae','#ed9e74','#d77b59','#d77b59','#de875e','#ffc393'])
 fill(c,'M498 183 L673 182 Q769 169 800 254 L849 478 L883 512 L785 589 L729 509 L674 358 L396 341 L361 478 L346 557 L222 539 Q224 492 262 414 L312 273 Q337 188 391 208Z',skin)
 fill(c,'M282 408 Q327 226 371 228 Q332 256 282 408Z M245 486 L274 429 L265 478 L242 501Z','#ffecd1',null)
 fill(c,'M367 375 L356 464 L347 448 L346 480 Q332 450 350 421Z M797 361 L839 471 L791 439Z','#c67455',null)
 fill(c,'M304 449 Q318 442 324 458 L319 467Z M822 475 Q836 475 843 497 Q828 492 822 475Z','#bb7256',null)
 fill(c,'M470 140 L670 145 L682 232 L649 290 L511 269 L472 181 Z',ramp(c,478,187,['#d98664','#fbb88b','#e69872']),null)
 patch(c,src,arms)
 c.save();c.translate(577,600);c.scale(3.76,4.06);tank(c);c.restore()
}
function shirt(c,src){
 c.save()
 c.clip(new Path2D(chest))
 c.clip(new Path2D('M0 0H1169V1345H0Z '+neck),'evenodd')
 c.drawImage(src,0,0);c.restore()
}
function wrap(c,b){
    c.save()
    c.translate(-1,-111);c.rotate(.035);c.scale(.219,.187);c.translate(-626,-600)
    const seam='M265 913 Q270 863 340 826 C452 756 513 681 694 689 C893 694 1033 717 1054 837'
    c.save()
    c.clip(new Path2D(seam+'L1254 800 V0 H0 V1254 H233 Z'))
    c.drawImage(b,0,0)
    c.restore()
    c.lineCap='round'
    const k=c.getTransform().a
    c.shadowColor='#44191488';c.shadowBlur=k*13;c.shadowOffsetY=k*10
    c.strokeStyle='#3a1d16';c.lineWidth=13;c.stroke(new Path2D(seam))
    c.restore()
  }

export async function wardrobe(){
 const src=async path=>{const i=new Image();i.src=path;await i.decode();return i}
 const [atlas,b,face,shade]=await Promise.all(['../meadow-trailwear/03.png','../../art/proposals/leaf-slime-hats/b-dew-wrap.png','../../art/final/warrior-v8/idle.png','../../art/final/warrior-v8/shadow.png'].map(src))
 if(atlas.width!==1169||atlas.height!==1345)throw Error('Unexpected G7.50 atlas')
 const layer=paint=>{
   const cv=document.createElement('canvas');cv.width=atlas.width;cv.height=atlas.height
   const c=cv.getContext('2d',{willReadFrequently:true});c.lineCap=c.lineJoin='round';paint(c,atlas)
   return cv
 }
 const slots={
   body:{empty:layer(undershirt),equipped:layer(shirt)},
   legs:{empty:layer(baseLegs),equipped:layer(legs)}
 }
 const neckBase=layer(c=>fill(c,'M463 128 L679 132 L683 224 L635 281 L530 251 L454 179Z',ramp(c,470,210,['#d78261','#fbb88b','#e69872']),null))
 const forearms=layer(c=>{
   patch(c,atlas,'M167 458 L258 406 Q334 407 391 444 L381 555 L371 616 L350 777 H100 V544Z M726 476 Q788 442 860 444 L1100 544 V766 H818 L813 639 L773 602 L752 535Z')
 })
 const shoes=layer(c=>patch(c,atlas,boots))
 const scale=276/(1255-120)
 const options=Object.fromEntries(items.map(t=>[t.slot,t.itemTypeId]))
 function draw(c,who,kit,band=true){
   c.save()
   c.imageSmoothingQuality='high'
   c.drawImage(shade,-168,-31,336,62)
   c.save()
   c.scale(scale,scale);c.translate(-584.5,-1255)
   if(kit.body)c.drawImage(forearms,0,0)
   for(const k of ['legs','body']){
     if(kit[k]&&kit[k]!==options[k])throw Error('Wrong item in '+k)
     c.drawImage(slots[k][kit[k]?'equipped':'empty'],0,0)
     if(k==='legs'){c.drawImage(shoes,0,0);if(kit.body)c.drawImage(neckBase,0,0)}
   }
   c.restore()
   c.translate(0,-270)
   if(who==='Mage')portrait(c,0,0)
   else head(c,{face})
   if(band)wrap(c,b)
   c.restore()
 }
 return {draw,slots,options}
}
