import { SHADOW_OPEN, EMBER_OPEN, FROST_OPEN, SPIRIT_OPEN, IRON_OPEN } from "../../src/data/west-access.ts";
// ทดสอบกติกาการชนและผังทุ่งใบอ่อน v64 · เจ้าของไฟล์: หัวหน้า
import { test } from "node:test";
import assert from "node:assert/strict";
import { SHADOWVEIL_PAVILION, EMBERCLIFF_FLATS, FROSTGLASS_BASIN, SPIRIT_WRECK, IRONWHORL_QUARRY, THUNDER_PLATEAU, MOON_MIRROR, WIND_RISE, POLLEN, WILDWOOD, SUN_RUINS, PLUM_RIDGE, HOLLOWWOOD_01, BELL_PINES, MEADOW_01, PROP_DEFS, type MapLayout, type PropDef } from "../../src/data/maps.ts";
import { MEADOW_V64_CROSSINGS, MEADOW_V64_SOURCE } from "../../src/data/meadow-v64.generated.ts";
import { compileCollision, emptyCollisionWorld, isBlocked, moveBody, nearestFree, pushOut } from "../../src/rules/collision.ts";
import { PLAYER } from "../../src/data/player.ts";
import { FIRST_MAP } from "../../src/constants.ts";
import { HOLLOWWOOD_OPEN } from "../../src/data/meadow-gates.ts";
import { PLUM_OPEN, PINES_OPEN, CRYSTAL_OPEN } from "../../src/data/west-access.ts";

const R = PLAYER.bodyRadius;

/** ของทดสอบ: ต้นไม้วงกลมรัศมี 30 และเสารัศมี 16 (ไม่ผูกกับชุดภาพจริง) */
const TEST_DEFS: Readonly<Record<string, PropDef>> = {
  tree: { id: "tree", label: "ต้นไม้ทดสอบ", height: 230, colliders: [{ shape: "circle", dx: 0, dy: 0, r: 30 }] },
  post: { id: "post", label: "เสาทดสอบ", height: 70, colliders: [{ shape: "circle", dx: 0, dy: 0, r: 16 }] },
};

function oneProp(props: MapLayout["props"]): MapLayout {
  return { id: "t", width: 1000, height: 1000, spawn: { x: 500, y: 500, clearRadius: 0 }, paintedInGround: false, props };
}

test("วงกลมกีดขวาง: เดินเข้าหาแล้วหยุดที่ขอบ ไม่ทะลุ", () => {
  const w = compileCollision(oneProp([{ id: "tree", x: 500, y: 500 }]), TEST_DEFS);
  const p = moveBody(w, 400, 500, 300, 0, R);
  assert.ok(p.x <= 500 - 30 - R + 1e-6, `หยุดก่อนชน x=${p.x}`);
  assert.equal(isBlocked(w, p.x, p.y, R), false);
});

test("ชนเฉียงแล้วไถลไปตามขอบ ไม่ติดค้าง", () => {
  const w = compileCollision(oneProp([{ id: "tree", x: 500, y: 500 }]), TEST_DEFS);
  // เดินเฉียงขึ้นขวาจากด้านล่างซ้ายของต้นไม้ ต้องไปต่อได้ทางขวา
  let p = { x: 440, y: 520 };
  for (let i = 0; i < 40; i++) p = moveBody(w, p.x, p.y, 11, -2, R);
  assert.ok(p.x > 540, `ไถลผ่านไปได้ x=${p.x}`);
  assert.equal(isBlocked(w, p.x, p.y, R), false);
});

test("ก้าวยาวมาก (เฟรมกระตุก) ไม่ทะลุเสารั้ว", () => {
  const w = compileCollision(oneProp([{ id: "post", x: 500, y: 500 }]), TEST_DEFS);
  const p = moveBody(w, 440, 500, 200, 0, R);
  assert.ok(p.x < 500, `ยังอยู่ฝั่งเดิม x=${p.x}`);
  assert.ok(p.x <= 500 - 16 - R + 1e-6, `หยุดที่ขอบเสา x=${p.x}`);
});

test("กล่อง: ดันออกด้านที่ใกล้ที่สุด และกลับซ้ายขวาตาม flip", () => {
  const defs = { box: { id: "box", label: "กล่อง", height: 10, colliders: [{ shape: "rect", dx: 50, dy: 0, w: 100, h: 40 }] } } as const;
  const w = compileCollision(oneProp([{ id: "box", x: 500, y: 500 }]), defs);
  assert.deepEqual(w.rects[0], { x0: 500, y0: 480, x1: 600, y1: 520 });
  const p = pushOut(w, 550, 515, R);
  assert.equal(p.y, 520 + R, "ออกทางล่างเพราะใกล้สุด");
  const flipped = compileCollision(oneProp([{ id: "box", x: 500, y: 500, flip: true }]), defs);
  assert.deepEqual(flipped.rects[0], { x0: 400, y0: 480, x1: 500, y1: 520 });
});

test("ไม่มีของกีดขวาง: เดินได้เหมือนเดิม และยังบีบอยู่ในแมพ", () => {
  const w = emptyCollisionWorld(1000, 800);
  assert.deepEqual(moveBody(w, 10, 10, -50, 30, R), { x: 0, y: 40 });
});

test("หาจุดว่าง: จุดที่ทับต้นไม้ถูกเลื่อนออกมาที่ใกล้ที่สุดแบบตายตัว", () => {
  const w = compileCollision(oneProp([{ id: "tree", x: 500, y: 500 }]), TEST_DEFS);
  const a = nearestFree(w, 500, 500, 22);
  const b = nearestFree(w, 500, 500, 22);
  assert.deepEqual(a, b);
  assert.equal(isBlocked(w, a.x, a.y, 22), false);
  assert.ok(Math.hypot(a.x - 500, a.y - 500) <= 30 + 22 + 16);
});

const MEADOW = compileCollision(MEADOW_01);

test("ผังทุ่งใบอ่อน v64: รู้จักของทุกชิ้น ขนาดตรงแมพ จำนวนตรงที่ Codex ส่ง และจุดเกิดโล่งตามสัญญา", () => {
  assert.equal(MEADOW_V64_SOURCE, "a3c11436e563c12ce77e9c650dc4c25d20629d3d");
  assert.equal(MEADOW_01.id, FIRST_MAP.id);
  assert.equal(MEADOW_01.width, FIRST_MAP.width);
  assert.equal(MEADOW_01.height, FIRST_MAP.height);
  assert.deepEqual([MEADOW_01.width, MEADOW_01.height], [7680, 4320]);
  assert.equal(MEADOW_01.paintedInGround, false);
  assert.equal(MEADOW_01.props.length, 937);
  assert.equal(MEADOW.circles.length + MEADOW.rects.length, PINES_OPEN ? 1178 : 1177);
  for (const p of MEADOW_01.props) assert.ok(PROP_DEFS[p.id], `รู้จัก ${p.id}`);
  const { x, y, clearRadius } = MEADOW_01.spawn;
  assert.deepEqual([x, y], [3840, 2160]);
  assert.equal(isBlocked(MEADOW, x, y, clearRadius), false, "ไม่มีขอบชนในรัศมีจุดเกิด");
});

/** ตารางช่องเดินได้ของทุ่ง และพื้นที่ที่เดินต่อเนื่องจากจุดเกิดได้ (ไล่น้ำท่วม 4 ทิศ) */
function floodFromSpawn(cell: number, r: number, layout = MEADOW_01) {
  const world = compileCollision(layout);
  const cols = Math.floor(layout.width / cell);
  const rows = Math.floor(layout.height / cell);
  const free = new Uint8Array(cols * rows);
  let count = 0;
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const px = (i + 0.5) * cell;
      const py = (j + 0.5) * cell;
      const inside = px >= r && py >= r && px <= layout.width - r && py <= layout.height - r;
      if (inside && !isBlocked(world, px, py, r)) {
        free[j * cols + i] = 1;
        count += 1;
      }
    }
  const seen = new Uint8Array(free.length);
  const at = (x: number, y: number) => Math.floor(y / cell) * cols + Math.floor(x / cell);
  const start = at(layout.spawn.x, layout.spawn.y);
  const queue = [start];
  seen[start] = 1;
  let reached = 0;
  while (queue.length) {
    const k = queue.pop()!;
    reached += 1;
    const i = k % cols;
    const j = (k - i) / cols;
    for (const [ni, nj] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]] as const) {
      if (ni < 0 || nj < 0 || ni >= cols || nj >= rows) continue;
      const n = nj * cols + ni;
      if (!seen[n] && free[n]) {
        seen[n] = 1;
        queue.push(n);
      }
    }
  }
  /** จุดนี้ (หรือช่องข้าง ๆ ในรัศมี 1 ช่อง) เดินถึงจากจุดเกิดได้ไหม */
  const reachable = (x: number, y: number) => {
    for (let dj = -1; dj <= 1; dj++)
      for (let di = -1; di <= 1; di++) if (seen[at(x + di * cell, y + dj * cell)]) return true;
    return false;
  };
  return { total: cols * rows, count, reached, reachable };
}

test("ผังทุ่งใบอ่อน v64: พื้นเดินถึงได้จากจุดเกิดเกิน 70% และถึงจุดสำคัญครบ 11 จุดกับจุดเชื่อมแมพ", () => {
  const f = floodFromSpawn(16, R);
  const share = f.reached / f.total;
  assert.ok(share >= 0.7, `เดินถึงได้ ${(100 * share).toFixed(1)}% ของแมพ`);
  assert.equal(MEADOW_01.landmarks?.length, 11);
  for (const l of MEADOW_01.landmarks ?? []) assert.ok(f.reachable(l.x, l.y), `ถึง ${l.name} (${l.x},${l.y})`);
  for (const link of MEADOW_01.links ?? []) {
    // ประตูเมืองเปิดไปลานกิลด์แล้ว (v68) ถ้ำยังปิด · (แชมป์ G9.33) ทางป่าโพรงไม้เปิดเฉพาะเมื่อ UPCLASS_HOLLOWWOOD=1
    const to = link.id === "town-gate" ? "town-01" : link.id === "hollow-gate" && HOLLOWWOOD_OPEN ? "hollowwood-01"
      : link.id === "reserve-gate" && PINES_OPEN ? "bell-pines-01"
      : link.id === "crystal-gate" && CRYSTAL_OPEN ? "crystal-cavern-01" : null;
    assert.equal(link.to, to, `ปลายทางของ ${link.label}`);
    assert.equal(isBlocked(MEADOW, link.x, link.y, R), false, `กลางจุดเชื่อม ${link.label} ยืนได้`);
    assert.equal(isBlocked(MEADOW, link.arrive.x, link.arrive.y, R), false, `จุดกลับมาของ ${link.label} ยืนได้`);
    assert.ok(Math.hypot(link.arrive.x - link.x, link.arrive.y - link.y) > link.radius + R, "จุดกลับมาอยู่นอกวงจุดเชื่อม");
    assert.ok(f.reachable(link.x, link.y), `เดินถึง ${link.label}`);
  }
});

test("ผังทุ่งใบอ่อน v64: ข้ามสะพานทั้ง 3 แห่งได้ทั้งไปและกลับ และน้ำข้างสะพานเดินผ่านไม่ได้", () => {
  assert.equal(MEADOW_V64_CROSSINGS.length, 3);
  const walk = (x: number, y: number, tx: number) => {
    let p = { x, y };
    for (let i = 0; i < 200 && Math.abs(p.x - tx) > 6; i++) p = moveBody(MEADOW, p.x, p.y, Math.sign(tx - p.x) * 11, 0, R);
    return p;
  };
  for (const [cx, cy] of MEADOW_V64_CROSSINGS) {
    const west = cx - 300;
    const east = cx + 300;
    assert.equal(isBlocked(MEADOW, west, cy, R), false, `ฝั่งตะวันตกของสะพาน (${cx},${cy}) ยืนได้`);
    assert.equal(isBlocked(MEADOW, east, cy, R), false, `ฝั่งตะวันออกของสะพาน (${cx},${cy}) ยืนได้`);
    const there = walk(west, cy, east);
    assert.ok(Math.abs(there.x - east) <= 6, `ข้ามไปตะวันออกที่ (${cx},${cy}) ได้ หยุดที่ x=${there.x.toFixed(0)}`);
    const back = walk(east, cy, west);
    assert.ok(Math.abs(back.x - west) <= 6, `ข้ามกลับตะวันตกที่ (${cx},${cy}) ได้ หยุดที่ x=${back.x.toFixed(0)}`);
    // เดินตรงข้ามลำธารห่างสะพานลงไป 260 ต้องติดน้ำ
    const off = walk(west, cy + 260, east);
    assert.ok(off.x < east - 100, `ข้ามน้ำนอกสะพานไม่ได้ (${cx},${cy + 260}) หยุดที่ x=${off.x.toFixed(0)}`);
  }
});

test("ช่องแคบกว่าตัว: เดินดันเข้าไปแล้วไม่จบในของกีดขวาง (ตัวอย่างจากลูกทีม ก หน้าประตูเมือง)", () => {
  const defs: Readonly<Record<string, PropDef>> = {
    sign: { id: "sign", label: "ป้าย", height: 1, colliders: [{ shape: "circle", dx: 0, dy: 0, r: 21 }] },
    flower: { id: "flower", label: "ดอกไม้", height: 1, colliders: [{ shape: "circle", dx: 0, dy: 0, r: 9 }] },
  };
  const layout: MapLayout = {
    id: "gap",
    width: 7680,
    height: 4320,
    spawn: { x: 0, y: 0, clearRadius: 0 },
    paintedInGround: false,
    props: [
      { id: "sign", x: 6770, y: 702 },
      { id: "flower", x: 6820, y: 652 },
    ],
  };
  const w = compileCollision(layout, defs);
  // pushOut อย่างเดียวยังจบในของได้ (รู้ข้อจำกัด) แต่ moveBody ต้องไม่จบในของ
  assert.equal(isBlocked(w, pushOut(w, 6795, 668, 22).x, pushOut(w, 6795, 668, 22).y, 22), true);
  let p = { x: 6791.6995, y: 664.6524 };
  const ux = 6809.634 - p.x;
  const uy = 683.858 - p.y;
  const ul = Math.hypot(ux, uy);
  for (let i = 0; i < 40; i++) {
    p = moveBody(w, p.x, p.y, (ux / ul) * 1.5, (uy / ul) * 1.5, 22);
    assert.equal(isBlocked(w, p.x, p.y, 22), false, `ก้าว ${i} ไม่ซ้อน (${p.x.toFixed(2)}, ${p.y.toFixed(2)})`);
  }
});

for(const [map,w,h,marks] of [[SHADOWVEIL_PAVILION,8960,5040,6],[EMBERCLIFF_FLATS,7680,4320,6],[FROSTGLASS_BASIN,7840,4410,6],[SPIRIT_WRECK,7568,4257,6],[IRONWHORL_QUARRY,7584,4266,6],[THUNDER_PLATEAU,7136,4014,6],[MOON_MIRROR,7680,4320,5],[WIND_RISE,6528,3672,5],[POLLEN,6208,3492,5],[BELL_PINES,7680,4320,4],[PLUM_RIDGE,7904,4446,5],[SUN_RUINS,7104,3996,5],[WILDWOOD,10080,5670,5]] as const)
test(map.id+" · landmarks, exits and arrivals are connected", () => {
  const world = compileCollision(map);
  const f = floodFromSpawn(16,R,map);
  assert.deepEqual([map.width,map.height,map.paintedInGround],[w,h,false]);
  assert(!isBlocked(world,map.spawn.x,map.spawn.y,map.spawn.clearRadius));
  assert.equal(map.landmarks!.length,marks);
  assert.equal(map.links!.length,map.id===THUNDER_PLATEAU.id ? (1+Number(IRON_OPEN)+Number(EMBER_OPEN)) : map.id===IRONWHORL_QUARRY.id ? (SPIRIT_OPEN?3:2) : map.id===SPIRIT_WRECK.id ? (FROST_OPEN?3:2) : map.id===FROSTGLASS_BASIN.id ? 1+Number(SHADOW_OPEN) : map.id===MOON_MIRROR.id ? 2 : map.id===WILDWOOD.id || map.id===POLLEN.id || map.id===WIND_RISE.id ? 3 : 4);
  assert(f.reached/f.total > .70);
  console.log(map.id+" reachable", (100*f.reached/f.total).toFixed(2)+"% of total");
  for(const p of [...map.landmarks!,...map.links!,...map.links!.map(g=>g.arrive)]){
    assert(!isBlocked(world,p.x,p.y,"radius" in p && typeof p.radius === "number" ? p.radius : R),JSON.stringify(p));
    assert(f.reachable(p.x,p.y),JSON.stringify(p));
  }
  for(const g of map.links!)assert(Math.hypot(g.x-g.arrive.x,g.y-g.arrive.y)>g.radius+R);
  assert(map.props.every(p=>map.defs?.[p.id]));
});

test("Hollowwood · only the matching root arch opens a northern passage",()=>{
  const map=HOLLOWWOOD_01, f=floodFromSpawn(16,R,map);
  const entry=map.links!.find(g=>g.id==="plum-pass");
  assert.equal(!!entry,PLUM_OPEN);
  const world=compileCollision(map);
  assert.equal(isBlocked(world,3020,180,R),!PLUM_OPEN);
  assert(isBlocked(world,2350,180,R));
  if(entry){
    assert(f.reachable(entry.x,entry.y));
    assert(f.reachable(entry.arrive.x,entry.arrive.y));
    for(let y=120;y<entry.y;y+=8)assert(!isBlocked(world,entry.x,y,R));
  }
});

test("Sun Ruins · the mosaic and sanctuary aisle can be crossed in both directions",()=>{
  const map=SUN_RUINS,world=compileCollision(map);
  const plaza=map.landmarks!.find(p=>p.id==="plaza")!;
  const mosaic=map.props.find(p=>p.id.startsWith("mosaic-"))!;
  assert.deepEqual(map.defs![mosaic.id]!.colliders,[]);
  assert.equal(mosaic.x,plaza.x);
  assert.equal(mosaic.y,plaza.y);
  for(const dx of [-48,0,48]){
    for(let y=plaza.y-585;y<=plaza.y+300;y+=6)
      assert(!isBlocked(world,plaza.x+dx,y,R),"blocked aisle at "+y);
  }
  for(let x=plaza.x-675;x<=plaza.x+675;x+=6)assert(!isBlocked(world,x,plaza.y,R));
  for(const dx of [-340,340])assert(isBlocked(world,plaza.x+dx,Math.round(map.height*391/941),R));
});

test("Wildwood · roots block the trunk only, the canopy and eastern approach stay walkable", () => {
  const map=WILDWOOD,world=compileCollision(map);
  const tree=map.props.find(p=>p.id.startsWith("elder-"))!;
  assert(isBlocked(world,tree.x,tree.y,R));
  for(let dx=-650;dx<=650;dx+=10){
    assert(!isBlocked(world,tree.x+dx,tree.y-480,R));
    assert(!isBlocked(world,tree.x+dx,tree.y+375,R));
  }
  const gate=map.links!.find(g=>g.id==="sun-arch")!;
  for(let x=gate.arrive.x;x<=gate.x;x+=5) assert(!isBlocked(world,x,gate.y,R));
});

test("Hollowwood · opening the west road cuts only the post corridor",()=>{
  const map=HOLLOWWOOD_01, world=compileCollision(map);
  const gate=map.links!.find(g=>g.id==="wind-lamps");
  assert(isBlocked(world,150,1920,R));
  assert(isBlocked(world,150,2260,R));
  if(!gate){assert(isBlocked(world,150,2090,R));return;}
  for(let x=120;x<=gate.arrive.x;x+=8)assert(!isBlocked(world,x,gate.y,R));
});

test("Moon Mirror · moon reflection is deep but shallows and springs are walkable",()=>{
  const world=compileCollision(MOON_MIRROR);
  const blocked=(x:number,y:number)=>isBlocked(world,x*7680/1672,y*4320/941,R);
  assert(blocked(395,253));
  assert(!blocked(817,328));
  assert(!blocked(1360,699));
});

test("Thunder Plateau · ridge blocks a straight run, both passes and the hollow remain accessible",()=>{
  const world=compileCollision(THUNDER_PLATEAU);
  const blocked=(x:number,y:number)=>isBlocked(world,x*7136/1672,y*4014/941,R);
  for(const [x,y] of [[835,433],[688,317],[1320,370],[444,605]])assert(blocked(x!,y!),[x,y].join(","));
  for(const [x,y] of [[865,300],[508,324],[1148,344],[839,557]])assert(!blocked(x!,y!),[x,y].join(","));
});

test("Spirit Wreck · the hull blocks passage, overhead rigging and the memorial paths do not",()=>{
  const map=SPIRIT_WRECK, world=compileCollision(map);
  const blocked=(x:number,y:number)=>isBlocked(world,map.width*x/1672,map.height*y/941,R);
  for(const [x,y] of [[884,448],[990,431],[1180,400],[1260,366]] as const)assert(blocked(x,y),[x,y].join(","));
  for(const [x,y] of [[1050,225],[1040,299],[1070,520],[761,416],[340,682],[597,525]] as const)assert(!blocked(x,y),[x,y].join(","));
});
