// G6.39 · Pack the approved illustration as articulated rig pieces (no character pixels).
// Run node tools/hollowwood-fit.mjs with UPCLASS_PLAYWRIGHT pointing at Playwright.
import {createRequire} from "node:module";
import {mkdirSync,readFileSync,writeFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
const root = fileURLToPath(new URL("../", import.meta.url));
const {chromium} = createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT || "playwright");
const source = readFileSync(root+"art/final/hollowwood-fit-v2/warrior.png");
const target = root+"packages/client/public/art/hollowwood-fit-v2/";
mkdirSync(target,{recursive:true});
// Each frame has an upper-left source origin, its destination rectangle, and a cut path.
// Body layout: jacket (256x304), right and left sleeves (128x160),
// right and left shoulder caps (160x128). Bootless trouser frames 160x176 per side.
const frames = {
  "hw-fin-collar":[
    [622,301,0,0,256,304,`M622 346 Q634 343 639 330 L653 332 L663 317 L681 329 L688 324 L706 334 L716 331 L738 350 L768 360 L772 369 L791 368 L792 352 L820 354 L856 343 L870 354 Q845 357 821 381 L835 432 L829 474 L837 486 L833 493 L842 513 L836 518 Q868 549 882 587 L855 584 L832 601 L826 582 L768 592 L761 560 L751 593 Q695 586 666 569 Q673 551 696 520 L701 489 L706 482 L694 445 L686 393 Q670 363 622 346Z`],
    [585,352,0,304,128,160,'M598 449 L623 411 L670 372 L707 404 L709 439 L684 487 L674 485 Q644 457 597 453Z'],
    [777,352,128,304,128,160,'M794 424 L813 388 L855 398 L892 463 Q857 465 833 489Z'],
    [598,333,0,464,160,128,`M614 425 Q613 411 634 399 Q625 395 646 384 L644 379 Q690 352 731 377 Q746 386 731 409 Q720 421 718 409 Q705 430 693 423 Q670 443 661 434 Q632 448 639 420 Q615 427 614 425Z`],
    [796,337,160,464,160,128,`M809 380 L821 369 Q843 371 862 393 L854 392 Q878 401 876 418 L869 418 Q886 430 882 441 Q869 444 857 429 L857 436 Q844 437 838 417 Q817 414 809 380Z`],
  ],
  "hw-scarlet-mantle":[
    [1123,327,0,0,256,304,`M1188 338 L1217 333 L1218 347 L1260 361 L1272 364 L1274 348 L1287 361 L1314 352 L1337 409 L1326 484 L1333 502 L1326 509 Q1352 524 1357 559 L1375 608 L1307 628 L1300 592 L1290 593 L1290 599 L1238 596 L1228 628 L1130 605 L1186 518 L1193 484 L1176 443 L1195 385Z`],
    [1064,390,0,304,128,160,'M1073 506 L1121 445 L1175 397 L1184 457 L1154 536 Q1122 497 1073 506Z'],
    [1290,385,128,304,128,160,'M1304 455 L1337 406 L1389 497 Q1361 497 1333 527Z'],
    [1073,340,0,464,160,128,`M1075 446 Q1087 420 1104 411 L1082 395 L1125 381 L1110 367 L1143 368 L1137 359 L1157 360 L1152 347 L1177 355 L1176 347 L1198 363 L1232 387 L1232 425 L1220 414 L1191 459 L1186 430 L1165 448 L1168 430 L1106 462 L1111 438Z`],
    [1262,344,160,464,160,128,`M1294 395 L1317 364 L1342 356 L1338 368 L1373 373 L1361 386 L1397 403 L1382 415 L1398 452 L1375 444 L1378 465 L1353 445 L1351 456 L1334 436 L1320 455 L1311 428 L1293 445 L1301 418 L1287 412Z`],
  ],
  "hw-burr-knees":[
    [612,558,0,0,160,176,'M674 577 L749 593 L765 583 L759 596 L768 622 L759 661 L759 689 L744 699 L746 708 L738 710 L735 721 L724 720 L716 728 L706 725 L700 730 L692 724 L680 728 L675 721 L660 721 L660 713 L650 710 L651 699 Q632 690 625 659Z'],
    [759,554,160,0,160,176,'M764 591 L826 582 L831 603 L855 584 L878 586 L910 661 L903 682 L892 694 L897 703 L886 708 L883 718 L870 720 L860 727 L850 723 L842 726 L836 720 L822 721 L821 714 L810 714 L810 706 L796 703 Q772 696 772 678 L778 663Z'],
  ],
  "hw-silk-knot":[
    [1099,553,0,0,160,176,'M1145 610 L1229 630 L1239 598 L1255 600 L1237 706 Q1220 729 1157 721 Q1114 713 1108 669Z'],
    [1246,552,160,0,160,176,'M1258 599 L1298 598 L1307 629 L1364 614 L1393 668 Q1383 724 1337 721 Q1270 720 1253 692 L1262 659Z'],
  ],
  "hw-moss-crown":[
    [1115,133,0,0,298,94,`M1124 182 Q1133 168 1154 176 L1170 166 L1187 170 L1207 165 L1225 168 L1264 162 L1285 140 L1303 162 L1335 166 L1354 165 L1374 178 Q1398 172 1404 183 L1390 193 L1399 202 L1389 207 L1376 204 L1368 190 L1340 185 L1329 190 L1303 184 L1285 215 L1263 184 L1218 181 L1190 184 L1161 201 L1150 208 L1132 204 L1143 195Z`],
  ],
};
const browser=await chromium.launch(process.env.UPCLASS_PLAYWRIGHT ? {channel:"msedge"} : {});
try {
  const page=await browser.newPage();
  const sheets=await page.evaluate(async ({image,frames})=>{
    const src=new Image();
    src.src=image;
    await src.decode();
    if(src.width!==1536 || src.height!==1024) throw Error("Unexpected source dimensions");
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
        if (name==="hw-moss-crown" || v===464) {
          c.lineJoin="round";c.lineWidth=name==="hw-moss-crown"?6:4;
          c.strokeStyle="#3a1d15";c.stroke(new Path2D(path));
        }
        c.restore();
      }
      files[name]=cv.toDataURL().split(",")[1];
    }
    return files;
  },{image:"data:image/png;base64,"+source.toString("base64"),frames});
  for(const [name,png] of Object.entries(sheets)) writeFileSync(target+name+".png",Buffer.from(png,"base64"));
} finally {await browser.close()}
