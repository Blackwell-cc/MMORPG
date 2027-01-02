
import type { FirstClass } from "@upclass/shared/data/novice.ts";

import { type CareerContext } from "../career-dialog.ts";
import { PortraitCareer } from "../portrait-career.ts";
import { el } from "../town-panels.ts";
import { CLASS_PROFILES } from "@upclass/shared/data/novice.ts";
const soulBinderProfile = CLASS_PROFILES["soul-binder"];
import gear from "./binder-gear.png";
import actor from "./actor.png";
import scene from "./graveyard.png";
import sheet from "./path.png";
import { marks } from "./crests.ts";
import { jobs } from "./jobs.ts";
import "./selection.css";

export const entry = {
  id: "soul-binder",
  name: jobs[0].name,
  english: soulBinderProfile.name,
  bonus: soulBinderProfile.bonus,
  text: "เก็บดวงวิญญาณในตะเกียง เรียกผู้เฝ้าสุสานมาช่วยสู้ แล้วเหวี่ยงเคียวกวาดศัตรูที่เข้ามาใกล้",
  role: "โจมตีเวท · ควบคุมฝูงศัตรู",
  weapon: "เคียวและตะเกียงวิญญาณ",
  strengths: ["ใช้มือจากสุสานชะลอศัตรูได้ถึง 4 ตัว", "ใช้ดวงวิญญาณเสริมพลังและกวาดศัตรูด้วยเคียว", "INT เพิ่มพลังเวท · VIT เพิ่ม HP และการป้องกัน"],
  crest: 7,
  actor, scene,
} as const;

export function crest(mark: HTMLElement, id: FirstClass | "soul-binder") {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 50 50");
  const path = document.createElementNS(svg.namespaceURI, "path");
  path.setAttribute("d", marks[id]);
  svg.append(path);
  mark.append(svg);
}

// Reuse the starting equipment atlas. The hood between the blade and the
// lantern must not appear inside either equipment icon.
export function equipment(parent: HTMLElement) {
  parent.classList.add("cp-binder-gear");
  for (const [name, frame, slot] of [
    ["เคียว", "0 0 1000 1090", "scythe"],
    ["ตะเกียงวิญญาณ", "130 983 455 486", "lantern"],
  ] as const) {
    const box = el("span", "ui-item cp-binder-item", parent);
    box.title = name;
    box.setAttribute("role", "img");
    box.setAttribute("aria-label", name);
    const ns = "http://www.w3.org/2000/svg";
    const icon = document.createElementNS(ns, "svg");
    icon.setAttribute("viewBox", frame);
    icon.dataset.item = slot;
    const sprite = document.createElementNS(ns, "image");
    sprite.setAttribute("href", gear);
    sprite.setAttribute("width", "1024");
    sprite.setAttribute("height", "1536");
    icon.append(sprite);
    box.append(icon);
  }
}

type Job = typeof jobs[number];
let serial = 0;

// Separate foreground and scenery on the original illustration. Reuse the same
// plate in thumbnails and enlarged portraits, with unique masks per instance.
function drawCover(scene: HTMLElement, job: Job) {
  const id = "plate-" + (++serial);
  const [x, y, w, h] = job.box;
  const region = `maskUnits="userSpaceOnUse" x="${x}" y="${y}" width="${w}" height="${h}"`;
  scene.classList.add("cp-plate");
  // Geometry is fixed local artwork. No player or server strings are interpolated.
  scene.innerHTML = `<svg viewBox="${job.box.join(" ")}" preserveAspectRatio="xMidYMax meet">
    <defs>
      <image id="${id}" width="1536" height="1024" href="${sheet}"/>
      <linearGradient id="${id}-wash" x2="0" y2="1">
        <stop stop-color="white" stop-opacity=".5"/><stop offset=".7" stop-color="white" stop-opacity="0"/>
        <stop offset=".94" stop-color="white" stop-opacity="0"/><stop offset="1" stop-color="white" stop-opacity=".35"/>
      </linearGradient>
      <mask id="${id}-bg" ${region}><path fill="url(#${id}-wash)" d="${job.clip}"/></mask>
      <filter id="${id}-soft"><feGaussianBlur stdDeviation="6"/></filter>
      <mask id="${id}-fg" ${region}><path fill="white" filter="url(#${id}-soft)" d="${job.outline}"/></mask>
    </defs>
    <use href="#${id}" mask="url(#${id}-bg)"/>
    <use href="#${id}" mask="url(#${id}-fg)"/>
  </svg>`;
}

export function create(host: HTMLElement, context: CareerContext) {
  return new PortraitCareer<Job>(host, context, {
    title: "เส้นทางอาชีพ" + entry.name, jobs, label: job => job.label, drawCover,
  });
}
