// Shared local cutout contours for the original approved still. The art is
// sampled without changing the source file. Detached areas get drawn underlap.
import {RAD} from '../warrior-rig-v99/skeleton.mjs'
export function joint(c,j,paint,angle=0){
  c.save();c.translate(j.x,j.y);c.rotate((j.a+angle)*RAD);paint();c.restore()
}
export const ink='#352028'
export function shape(c,d,fill,edge=ink,w=3.3){
  const p=typeof d==='string'?new Path2D(d):d
  if(fill){c.fillStyle=fill;c.fill(p)}
  if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke(p)}
}
export function gradient(c,x,y,u,v,...cols){
  const g=c.createLinearGradient(x,y,u,v)
  cols.forEach((color,i)=>g.addColorStop(i/(cols.length-1),color));return g
}
export function sample(c,img,contour,ax,ay,k){
  c.save();c.scale(k,k);c.translate(-ax,-ay);c.clip(new Path2D(contour));c.drawImage(img,0,0);c.restore()
}
const band='M308 416 Q330 424 357 390 L393 366 Q566 274 647 271 Q725 264 771 307'
const hat=band+' L860 263 V4 H110 V405 L242 493 L341 470 L337 456 Q312 443 308 416Z'
const face=band+' Q817 332 850 285 V482 L766 581 L679 609 L612 610 Q568 610 528 588 L467 578 L410 584 L349 554 L354 508 L305 485 L336 459 Q313 444 308 416Z'
const cut=band+' Q804 324 851 276 Q849 316 818 320 Q867 377 928 405 V745 H216 V476 L308 466Z'
export function beret(c,img){
  sample(c,img,hat,552,591,.37)
}
// Hair hidden in the still: connected crown and three swept locks for hat-off.
function silver(c){
  c.save();c.scale(.37,.37);c.translate(-552,-591)
  const h=gradient(c,440,115,502,460,'#fff4ee','#f2e3e2','#d4bec3','#816b76')
  shape(c,'M313 447 Q281 399 294 346 L267 346 Q304 311 311 269 Q325 207 417 184 Q378 159 382 127 Q438 160 520 131 Q593 104 649 143 Q634 109 598 93 Q723 88 746 198 Q792 181 798 157 Q837 224 776 274 Q806 295 810 324 L777 407 L397 475Z',h,ink,10)
  shape(c,'M325 299 Q362 203 468 205 L433 228 Q542 165 625 184 Q586 131 488 166 Q413 190 395 160 Q403 190 446 195 Q339 207 325 299Z','#fffaf8',null)
  shape(c,'M296 358 Q353 371 397 296 L391 326 Q421 285 504 252 Q458 333 357 388 L330 429Z M647 141 Q728 166 733 245 L769 217 Q798 210 803 179 Q826 250 754 268 L685 305 L718 247 Q700 167 647 141Z','#b59da5',null)
  shape(c,'M307 350 Q351 357 392 303 M423 204 Q433 209 472 200 M623 156 Q716 183 707 266 M739 221 Q784 213 795 184',null,'#71555d',6)
  shape(c,'M451 321 Q522 244 656 202 Q624 253 571 279 Q534 309 451 321Z','#fff9f4',null)
  c.restore()
}
export function mageFace(c,img,worn){
  if(!worn)silver(c)
  sample(c,img,face,552,591,.37)
  if(!worn){
    c.save();c.scale(.37,.37);c.translate(-552,-591)
    shape(c,'M319 410 Q371 398 427 327 Q405 370 389 430 Q438 347 523 318 Q583 295 623 240 Q611 290 576 316 Q644 304 689 244 Q730 321 780 314 L773 286 Q717 228 717 205 Q608 175 540 243 L405 293Z',gradient(c,518,253,568,362,'#f2e3e2','#f9ebe8','#e5d2d4'),null)
    shape(c,'M322 413 Q372 395 427 327 Q397 391 389 430 Q437 353 508 329 M576 316 Q641 302 689 244 Q721 310 778 314',null,'#7d626a',6)
    shape(c,'M429 304 Q502 238 586 239 Q522 259 497 292 L510 270Z','#fff9f8',null)
    c.restore()
  }
}
export function underHat(c,head){
  c.save();c.scale(.37,.37);c.translate(-552,-591);c.clip(new Path2D(cut))
  c.translate(552,591);c.scale(1/.37,1/.37);head();c.restore()
}
export function staff(c,img){
  // shaft, crescent, orb and wrapped grip remain rigid in hand coordinates.
  sample(c,img,'M150 482 L245 480 L281 477 L310 486 L343 515 L349 631 L305 680 L306 726 Q328 734 331 765 Q343 823 322 852 L292 855 L301 1120 L305 1170 L318 1310 L323 1406 L254 1415 L239 894 L200 831Z',274,790,.3375)
}
export function book(c,img){
  sample(c,img,'M644 892 L651 829 L652 788 L661 780 L665 740 Q668 723 711 714 L759 697 Q786 693 803 712 L773 785 L748 836 Q797 850 792 892 Q788 932 736 953 L709 948 L686 930 L674 916 Q642 911 644 892Z',745,896,.345)
}
