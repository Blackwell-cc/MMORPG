import {createRequire} from "node:module";
import {mkdirSync,readFileSync,writeFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
const root = fileURLToPath(new URL("../", import.meta.url));
const {chromium} = createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT || "playwright");
const source = readFileSync(root+"previews/forest-stairs-queen-fit/lineup-v1.png");
const target = root+"packages/client/public/art/queen-fit/";
mkdirSync(target,{recursive:true});
// G6.131 • Same socket layout as the approved Guardian V4 rig.
// Crown, chest and belt, pauldron, bracer, weapon and grip. Never bake a head into the suit.
const frames={
 "fsq-crown":[[132,57,0,0,284,116,
  'M156 139 L185 128 L164 120 L193 116 L168 97 Q209 99 230 112 L232 103 L229 82 L258 106 L280 81 L300 103 L318 80 L317 111 L334 94 L333 104 L353 96 L346 116 L357 114 L344 130 L355 133 Q345 142 322 137 L333 148 L298 142 L282 162 L261 142 L228 151 L236 141 L196 150 L202 143Z']],
 "fsq-cuirass":[
 [1411,244,0,0,208,225,'M1451 278 L1452 264 L1459 249 Q1486 262 1520 265 L1559 261 L1553 277 L1582 292 L1577 334 L1562 348 L1560 374 L1565 387 L1565 408 L1598 445 L1564 437 L1573 453 L1537 439 L1519 456 L1496 437 L1465 453 L1470 436 L1423 441 L1446 411 L1444 396 L1451 379 L1447 352 L1432 326 L1437 293Z'],
 [1367,259,0,225,112,88,'M1379 340 L1394 311 L1379 313 Q1403 283 1436 273 Q1457 264 1475 286 Q1463 291 1455 311 L1436 324 L1437 316 Q1414 338 1379 340Z'],
 [1349,329,112,225,88,80,'M1352 391 Q1359 368 1380 346 Q1399 347 1419 361 L1405 382 L1389 403 Q1372 389 1352 391Z']],
 "fsq-staff":[
 [418,64,0,0,176,576,'M511 330 L504 260 L496 242 L475 221 L485 212 L457 202 L466 197 Q424 184 420 146 L434 155 L434 129 L440 139 Q451 99 517 86 Q480 111 485 132 Q516 91 547 133 L548 124 L567 135 L566 143 L580 126 L578 154 L591 146 Q594 192 559 209 L570 203 L539 217 L530 230 L536 251 L527 259 L539 320 L546 355 L538 381 L561 580 L569 598 L550 628 L529 607 L533 583 L516 385 L505 371Z'],
 [489,316,176,0,88,82,'M505 342 L529 330 Q553 316 568 338 L572 370 Q558 391 532 386 Q503 390 505 342Z']],
 "fsq-sword":[[52,370,0,0,330,202,
 'M54 402 Q58 383 79 394 L84 396 Q99 376 130 392 L142 415 L144 431 Q158 397 195 401 L179 414 Q195 404 211 423 L189 429 L186 445 L234 478 L241 491 Q325 545 372 549 Q312 577 221 529 L191 499 L154 484 L146 506 L140 493 L118 506 L128 487 Q100 494 83 468 Q117 475 132 452 L115 443 Q84 456 69 421Z']]
};
const browser=await chromium.launch(process.env.UPCLASS_PLAYWRIGHT ? {channel:"chrome"} : {});
try {
  const page=await browser.newPage();
  const sheets=await page.evaluate(async ({image,frames})=>{
    const src=new Image();
    src.src=image;
    await src.decode();
    if(src.width!==2172 || src.height!==724) throw Error("Unexpected source dimensions");
    const files={};
    for(const [name,cuts] of Object.entries(frames)){
      const cv=document.createElement("canvas");
      cv.width=Math.max(...cuts.map(f=>f[2]+f[4]));
      cv.height=Math.max(...cuts.map(f=>f[3]+f[5]));
      const c=cv.getContext("2d");
      for(const [x,y,u,v,w,h,path] of cuts){
        c.save();
        c.beginPath();c.rect(u,v,w,h);c.clip();
        c.translate(u-x,v-y);
        c.clip(new Path2D(path));
        c.drawImage(src,0,0);
        c.lineJoin="round";c.lineWidth=4;
        c.strokeStyle="#3a1d15";c.stroke(new Path2D(path));
        c.restore();
      }
      files[name]=cv.toDataURL().split(",")[1];
    }
    return files;
  },{image:"data:image/png;base64,"+source.toString("base64"),frames});
  // Separate bag art already supplies the unobstructed leg panels and recurve.
  for(const key of ["legs","bow","dagger","dagger-off"]){
    sheets["fsq-"+key]=readFileSync(root+"previews/forest-stairs-loot/icons/"+key+".png").toString("base64");
  }
  for(const [name,png] of Object.entries(sheets)) writeFileSync(target+name+".png",Buffer.from(png,"base64"));
} finally {await browser.close()}
