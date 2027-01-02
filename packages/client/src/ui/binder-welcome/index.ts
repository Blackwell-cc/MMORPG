import type { GrandNotice } from "../grand-notice.ts";
import { LANGUAGE, type Language } from "../../logic/language.ts";
import hero from "./actor.png";
import scene from "./graveyard.png";
import "./welcome.css";

const copy = {
  th: {
    reveal: "เปิดตัวอาชีพที่ 6", title: "ผู้พันธนาวิญญาณ",
    lore: "ปลุกผู้เฝ้าสุสานให้ลุกขึ้นสู้เคียงข้างคุณ\nเก็บดวงวิญญาณไว้ในตะเกียง เสริมพลังคมเคียว",
    path: "วิธีเปลี่ยนอาชีพ", instruction: "คุยกับครูนาเดียที่ลานฝึกในเมือง\nแล้วเลือกผู้พันธนาวิญญาณ",
    play: "เข้าสู่การผจญภัย", close: "ปิด",
  },
  en: {
    reveal: "THE SIXTH CLASS", title: "Keeper of the departed",
    lore: "Call a grave guardian to fight by your side.\nGather souls in your lantern to empower your scythe.",
    path: "How to join", instruction: "Talk to Nadia at the training grounds in town\nand choose Soul Binder.",
    play: "Continue", close: "Close",
  },
};

// Load only when the server announces this class. A failed download must never block play.
export async function openBinderWelcome(closed: () => void, host: HTMLElement = document.body, lang: Language = LANGUAGE): Promise<GrandNotice> {
  const t = copy[lang];
  const art = [scene, hero].map((src) => {
    const img = new Image();
    img.alt = "";
    img.src = src;
    return img;
  });
  let timer: number | undefined;
  try {
    await Promise.race([
      Promise.all(art.map((img) => img.decode())),
      new Promise<never>((_, reject) => { timer = window.setTimeout(() => reject(new Error("Soul Binder art timeout")), 10000); }),
    ]);
  } finally {
    window.clearTimeout(timer);
  }

  // FieldScene treats dialog[open] as a different UI occupying the screen.
  // Keep this in the same overlay layer as the original grand notice.
  const veil = document.createElement("div");
  veil.className = "sb-veil";
  const root = document.createElement("div");
  veil.append(root);
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-modal", "true");
  root.className = "sb-welcome";
  root.lang = lang;
  root.setAttribute("aria-labelledby", "sb-welcome-title");
  // Only static, local copy is used here. Never insert text from a news packet.
  root.innerHTML = `
    <div class="sb-stage">
      <div class="sb-art" aria-hidden="true"><div class="sb-land"></div><div class="sb-stars"></div></div>
      <section class="sb-copy">
        <div class="sb-reveal">${t.reveal}</div>
        <h1 id="sb-welcome-title"><span lang="en">Soul Binder</span>${t.title}</h1>
        <p>${t.lore}</p>
        <div class="sb-unlock">
          <div><span>${t.path}</span><strong lang="en">Novice Lv. 10</strong></div>
          <p>${t.instruction}</p>
        </div>
        <button type="button" class="sb-go">${t.play}</button>
      </section>
      <button type="button" class="sb-exit" aria-label="${t.close}">×</button>
    </div>`;
  const stage = root.querySelector(".sb-stage")!;
  const [bg, actor] = art;
  bg!.className = "sb-scene";
  actor!.className = "sb-hero";
  root.querySelector(".sb-land")!.append(bg!, actor!);
  for (let i = 0; i < 22; i++) {
    const star = document.createElement("i");
    star.style.cssText = `left:${(i * 37 + 11) % 100}%;top:${(i * 53 + 17) % 100}%;animation-delay:-${i * 0.73}s`;
    root.querySelector(".sb-stars")!.append(star);
  }
  for (let i = 0; i < 4; i++) {
    stage.insertAdjacentHTML("beforeend", `<svg aria-hidden="true" viewBox="0 0 100 100" class="sb-corner">
      <path fill="none" stroke="currentColor" stroke-width="1.6" d="M2 95V48Q2 2 48 2H95M9 64Q9 9 64 9M2 46Q17 46 23 23Q46 17 46 2"/>
      <path fill="currentColor" d="M6 6L21 13 15 15 13 21Z M1 79L5 70 9 79 5 88Z M79 1L88 5 79 9 70 5Z"/>
      <path fill="#a0ffff" stroke="currentColor" d="M21 21L35 26 26 35Z"/></svg>`);
  }

  const play = root.querySelector<HTMLButtonElement>(".sb-go")!;
  const exit = root.querySelector<HTMLButtonElement>(".sb-exit")!;
  let previous: HTMLElement | null = null;
  let done = false;
  const destroy = () => {
    if (done) return;
    done = true;
    window.removeEventListener("keydown", keys, true);
    window.removeEventListener("keypress", keys, true);
    const restore = root.contains(document.activeElement);
    veil.remove();
    if (restore && previous?.isConnected) previous.focus({ preventScroll: true });
  };
  const dismiss = () => {
    if (done) return;
    destroy();
    closed();
  };
  const keys = (e: KeyboardEvent) => {
    e.stopImmediatePropagation();
    if (e.key === "Tab") {
      e.preventDefault();
      (document.activeElement === play ? exit : play).focus();
    }
    if (e.key === "Escape") { e.preventDefault(); dismiss(); }
  };
  play.onclick = exit.onclick = dismiss;
  return {
    show() {
      if (done || veil.isConnected) return;
      previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      host.append(veil);
      play.focus({ preventScroll: true });
      window.addEventListener("keydown", keys, true);
      window.addEventListener("keypress", keys, true);
    },
    destroy,
  };
}
