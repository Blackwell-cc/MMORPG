import {createRequire} from "node:module";
import {mkdirSync,readFileSync,writeFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
const root = fileURLToPath(new URL("../", import.meta.url));
const {chromium} = createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT || "playwright");
const source = readFileSync(root+"previews/hollowwood-guardian-fit/lineup-v2.png");
const target = root+"packages/client/public/art/guardian/worn/";
mkdirSync(target,{recursive:true});
// G6.4 · Articulated equipment from the approved V2 lineup. No head or body sprites.
// Source x/y, atlas x/y, width/height and mask in the coordinates of the approved sheet.
const frames = {
 "guardian-crown":[[90,35,0,0,284,116,
  'M97 124 Q109 130 126 112 L144 104 Q136 102 124 87 L131 90 Q123 76 128 68 L131 71 L134 60 L139 66 Q140 52 148 50 L149 51 Q165 41 179 49 L164 57 L175 59 L161 72 L168 76 L159 93 L170 110 Q194 90 219 105 L241 101 L269 73 L290 89 L302 84 Q304 72 312 71 L306 65 L315 61 L304 48 Q325 41 334 54 L336 53 Q344 59 348 67 L350 72 L353 79 L354 84 L355 94 L360 91 L354 102 L358 101 L354 114 Q354 123 366 130 Q354 135 340 120 Q319 107 297 118 L269 140 L243 118 Q214 108 178 131 Q152 145 139 135 L151 127 Q116 147 97 124Z']],
 "guardian-cuirass":[
  [1410,244,0,0,208,225,'M1458 268 L1460 256 L1470 257 Q1520 277 1562 265 Q1574 254 1576 275 L1568 316 L1571 343 L1565 367 L1576 380 L1580 399 L1567 399 Q1594 411 1593 424 L1584 420 L1598 444 L1573 448 L1551 457 L1524 440 L1510 457 L1492 441 L1462 457 L1458 438 L1419 439 Q1427 421 1457 407 L1429 419 L1450 399 L1440 397 L1447 382 L1458 377 L1461 362 L1444 341 L1449 324 L1475 309Z'],
  [1376,252,0,225,112,88,'M1380 305 L1406 293 L1399 281 L1403 274 L1428 266 Q1441 252 1465 269 L1485 302 L1476 311 L1465 303 Q1453 332 1422 328 Q1396 325 1380 305Z'],
  [1348,333,112,225,88,80,'M1351 392 Q1355 346 1380 336 Q1405 332 1427 352 L1393 404 Q1376 390 1351 392Z']
 ],
 "guardian-staff":[
  [425,64,0,0,176,576,'M530 326 Q530 309 515 288 Q507 273 518 247 L500 224 Q492 242 476 248 L471 239 L464 270 Q444 265 442 246 L437 248 Q439 206 476 200 Q429 166 429 133 L448 149 L451 130 L455 135 Q456 107 477 96 L472 106 Q496 80 529 92 L521 81 L539 82 L532 74 Q560 73 580 103 L582 113 L589 111 L590 123 L594 121 L585 142 L591 149 Q596 185 560 212 L558 225 Q565 241 550 258 Q540 270 550 290 L556 322 L568 335 L561 380 L555 392 Q566 427 565 463 L575 484 L575 558 Q585 572 576 580 Q583 602 566 629 Q539 616 540 602 L539 565 L540 529 Q528 477 538 442 L542 416 L536 388 L516 375 L520 333Z'],
  [506,316,176,0,88,82,'M518 337 Q527 328 552 327 Q568 315 578 343 Q582 367 563 373 Q559 392 533 385 Q511 382 518 337Z']
 ],
 "guardian-sword":[[52,370,0,0,330,190,'M58 408 Q57 381 86 390 L100 379 L128 387 L130 377 Q153 372 167 399 Q184 392 189 403 Q176 406 174 426 L313 506 L370 565 L298 560 L158 489 Q141 525 105 516 L128 506 L138 484 L116 486 Q102 492 94 464 Q101 471 117 463 L113 452 Q76 448 73 418Z']],
 "guardian-dagger":[
 [1315,379,0,0,115,100,'M1320 404 Q1326 382 1349 395 L1369 416 L1396 432 Q1417 426 1426 440 L1395 469 Q1376 474 1372 455 L1354 431 L1334 419 Q1317 417 1320 404Z'],
 ]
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
  for(const [name,png] of Object.entries(sheets)) writeFileSync(target+name+".png",Buffer.from(png,"base64"));
} finally {await browser.close()}
