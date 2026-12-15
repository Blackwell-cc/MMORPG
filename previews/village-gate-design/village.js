// Paths are in the concept illustration's coordinate system, independent of runtime doors.
const routes = [
  {
    side: "เหนือ", symbol: "↑", photo: "0% 0%", label: [65,10],
    path: "M836 483 Q819 412 819 304 Q819 272 858 271 C1030 280 1065 231 1190 213 Q1316 203 1316 111",
    approach: "เดินขึ้นไปหน้ากิลด์ เลี้ยวขวาตรงบันไดกิลด์ แล้วตามธงใบไม้สีเขียวไปยังหอยามคู่",
    beyond: "ผ่านซุ้มไม้ลายใบไม้เหมือนกัน แล้วเดินขึ้นสู่ทุ่ง มองเห็นต้นไม้ใหญ่จากแนวถนน",
    state: "เปิดแล้ว · เสนอย้ายจุดรับฝั่งทุ่ง"
  },
  {
    side: "ตะวันออก", symbol: "→", photo: "100% 0%", label: [91.5,31],
    path: "M836 483 Q819 412 819 304 Q819 272 858 271 Q1006 275 1113 235 Q1152 220 1158 284 L1168 361 Q1172 393 1237 387 C1363 365 1300 540 1508 512 Q1555 507 1555 461",
    approach: "เลี้ยวขวาหน้ากิลด์แล้วลัดเข้าตลาด เดินผ่านแผงผลไม้จนถึงโคมหินคู่ใต้ซุ้มรากไม้",
    beyond: "ออกใต้รากไม้ที่มีโคมหินคู่รับกัน แล้วเดินต่อไปทางขวาโดยมีใบไม้สีอำพันนำทาง"
  },
  {
    side: "ใต้", symbol: "↓", photo: "0% 100%", label: [63,89],
    path: "M836 483 C846 541 804 545 807 601 S832 689 836 794",
    approach: "เดินลงจากลานน้ำพุ ผ่านคอกม้าทางขวามือ ลอดระหว่างเสาธงแดงสลับครีม เกวียนจอดชิดข้างทาง",
    beyond: "พ้นด่านธงลายเดียวกันแล้วตามรอยล้อเกวียนลงใต้สู่ลานกระโจม เว้นกลางทางไว้ให้ขบวนสวนกัน"
  },
  {
    side: "ตะวันตก", symbol: "←", photo: "100% 100%", label: [8.2,32],
    path: "M836 483 C805 438 799 409 712 409 C554 409 504 425 408 418 S294 391 230 446 Q194 486 106 474",
    approach: "อ้อมเหนือน้ำพุไปตามถนนระหว่างโรงตีเหล็กกับโรงเตี๊ยม ผ่านเสาหินลายใบไม้แล้วขึ้นบันได",
    beyond: "ถึงชานหินบนสุดระหว่างเสาคู่เดิม เดินต่อไปทางซ้ายเข้าป่า เมื่อย้อนกลับจะลงบันไดกลับหมู่บ้าน"
  }
];

const $ = selector => document.querySelector(selector);
const {matrix, links, names} = globalThis.gatePlan;
const town = matrix[1][1];
const neighbours = [matrix[0][1], matrix[1][2], matrix[2][1], matrix[1][0]];
const scene = $(".scene");
const detail = $("dialog");
let selected = 0;
function trace(i) {
  $("#track").setAttribute("d",routes[i].path);
  scene.classList.add("tracing");
}
function clearPath() {
  scene.classList.remove("tracing");
}
function showGate(i) {
  selected = (i + routes.length) % routes.length;
  const r = routes[selected];
  const opposite = routes[(selected + 2) % routes.length].side;
  $("dialog .picture").style.backgroundPosition = r.photo;
  $("#side").textContent = "ทิศ" + r.side + "   ·   " + (r.state || "เสนอเพิ่ม");
  $("#destination").textContent = r.from + "  →  " + r.name;
  $("#approach").textContent = r.approach;
  $("#landing").textContent = r.to + "  ·  ขอบ" + opposite + "ของ" + r.name;
  $("#beyond").textContent = r.beyond;
  if (!detail.open) detail.showModal();
  detail.scrollTop = 0;
}
routes.forEach((r,i) => {
  const destination = neighbours[i];
  const [,a,,,start,end] = links.find(([,from,to]) =>
    (from === town && to === destination) || (to === town && from === destination));
  r.name = names[destination];
  [r.from,r.to] = a === town ? [start,end] : [end,start];
  const label = document.createElement("button");
  const card = document.createElement("button");
  label.className = "label";
  label.style.left = r.label[0]+"%";
  label.style.top = r.label[1]+"%";
  label.innerHTML = '<i>'+r.symbol+'</i>'+r.name;
  scene.append(label);
  // Match the drawn opening as well as the offset label.
  const hit = document.createElement("button");
  hit.className = "hit";
  const line = $("#track");
  line.setAttribute("d",r.path);
  const endPoint = line.getPointAtLength(line.getTotalLength());
  const view = line.ownerSVGElement.viewBox.baseVal;
  hit.style.left = (100*endPoint.x/view.width)+"%";
  hit.style.top = (100*endPoint.y/view.height)+"%";
  hit.tabIndex = -1;
  scene.append(hit);
  card.innerHTML = '<span class="picture"></span><span><small>ทิศ'+r.side+' · '+r.name+'</small><b>'+r.from+'</b></span><i>›</i>';
  card.firstElementChild.style.backgroundPosition = r.photo;
  $(".choices").append(card);
  for (const button of [label,hit,card]) {
    button.setAttribute("aria-label","ทิศ"+r.side+" "+r.from+" ไป"+r.name);
    button.setAttribute("aria-haspopup","dialog");
    button.onclick = () => showGate(i);
    button.onpointerenter = button.onfocus = () => trace(i);
    button.onpointerleave = button.onblur = clearPath;
  }
});
$("#labels").onclick = e => {
  const hide = scene.classList.toggle("plain");
  e.currentTarget.setAttribute("aria-pressed",String(!hide));
  e.currentTarget.textContent = hide ? "แสดงป้าย" : "ซ่อนป้าย";
};
$("#previous").onclick = () => showGate(selected-1);
$("#next").onclick = () => showGate(selected+1);
$("#close").onclick = $("#back").onclick = () => detail.close();
detail.onkeydown = e => {
  if (e.key === "ArrowLeft") showGate(selected-1);
  if (e.key === "ArrowRight") showGate(selected+1);
};
