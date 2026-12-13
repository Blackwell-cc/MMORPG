import { paintPortrait } from './paint-portrait.mjs';
const { css, section, routes, meta } = /*CONFIG*/ null;

export async function initPanel({ actors, markers, words, cast, images, visit, redraw }) {
  const modal = document.querySelector('#speech');
  const root = document.querySelector('#mount').attachShadow({ mode: 'open' });
  root.innerHTML =
    '<style>' +
    css +
    `
 :host{display:block;background:transparent} #tools{height:48px;bottom:clamp(10px,3.6vh,36px)}
 #tools output{font:600 14px Prompt;color:#f5db9f;min-width:78px;text-align:center}
 #tools button{color:#fff2cf}#tools button:hover{background:#375648}
 #tools button:focus-visible{outline-offset:0}
 #message{align-items:safe center}
 @media(max-height:550px){#tools{height:39px;bottom:8px}}
 </style>` +
    section +
    `
 <nav id="tools" aria-label="เลือกจุดคุยสำหรับตรวจภาพ">
 <button id="previous" title="ลูกศรซ้าย">‹ คนก่อน</button>
 <output aria-live="polite"></output>
 <button id="advance" title="ลูกศรขวา">คนถัดไป ›</button>
 </nav>`;
  const $ = (s) => root.querySelector(s);
  const all = (s) => [...root.querySelectorAll(s)];
  const tex = {};
  await Promise.all(
    ['dialog', 'next', 'next-hover', 'next-pressed', 'close', 'guild-crest'].map(async (id) => {
      const im = new Image();
      im.src = '/ui/' + id + '.png';
      await im.decode();
      tex[id] = im;
    }),
  );
  for (const e of all('[data-art]')) e.src = tex[e.dataset.art].src;
  /*PAINT*/
  const obs = new ResizeObserver((entries) => entries.forEach((e) => paint(e.target)));
  for (const el of all('[data-skin]')) {
    el.prepend(document.createElement('canvas'));
    obs.observe(el);
  }
  await document.fonts.load('500 17px Prompt', 'ยินดีต้อนรับ');
  const portrait = $('#portrait canvas');
  /*LINES*/
  const matches = (a, b) => a.x === b.x && a.y === b.y;
  const castAt = routes.map((r) => {
    const actor = actors.find((a) => a.role === 'talk' && matches(a, r));
    const mark = markers.find((m) => m.kind === 'talk' && matches(m, r));
    if (!actor || !mark || actor.sprite !== mark.id || actor.flip !== r.flip || mark.label !== r.label)
      throw Error('No matching speaker for ' + r.label);
    return { actor, mark };
  });
  let n = 0,
    page = 0,
    pages = [];
  function display() {
    const last = page === pages.length - 1;
    $('#message').textContent = pages[page];
    $('#message').scrollTop = 0;
    $('#next span').textContent = last ? 'ปิด' : 'ต่อไป  ▸';
    $('#page').textContent = page + 1 + ' / ' + pages.length;
    $('.hint').textContent = last ? 'E หรือ Esc ปิด' : 'E ต่อไป　·　Esc ปิด';
    $('output').textContent = 'จุด ' + (n + 1) + ' / ' + routes.length;
    all('[data-skin]').forEach(paint);
  }
  function show(m) {
    n = castAt.findIndex(({ mark }) => matches(m, mark));
    if (n < 0) throw Error('Missing speaker');
    const { actor, mark } = castAt[n];
    const id = actor.sprite;
    const image = images[cast[id].file];
    if (
      !paintPortrait(portrait.getContext('2d', { willReadFrequently: true }), {
        id,
        image,
        flip: actor.flip,
        width: portrait.width,
        height: portrait.height,
      })
    )
      throw Error('Missing portrait ' + id);
    modal.dataset.actor = id;
    modal.dataset.x = String(actor.x);
    redraw();
    modal.dataset.flip = String(actor.flip);
    modal.dataset.route = String(n);
    modal.setAttribute('aria-label', 'คุยกับ' + mark.label);
    $('#clerkName').textContent = mark.label;
    $('#dialog').hidden = false;
    page = 0;
    pages = id === 'guild-clerk' ? lines : [words[mark.label]];
    if (!modal.open) modal.showModal();
    display();
    $('#next').focus({ preventScroll: true });
  }
  function go(index) {
    const i = (index + routes.length) % routes.length;
    const r = routes[i];
    visit(r.standX, r.standY, r.x > r.standX ? 1 : -1);
    show(castAt[i].mark);
  }
  function next() {
    if (page + 1 < pages.length) {
      page++;
      display();
    } else modal.close();
  }
  $('#previous').onclick = () => go(n - 1);
  $('#advance').onclick = () => go(n + 1);
  $('#next').onclick = next;
  $('.close').onclick = () => modal.close();
  for (const [event, skin] of Object.entries({
    pointerenter: 'next-hover',
    pointerdown: 'next-pressed',
    pointerup: 'next-hover',
    pointerleave: 'next',
    pointercancel: 'next',
  })) {
    $('#next').addEventListener(event, () => {
      $('#next').dataset.skin = skin;
      paint($('#next'));
    });
  }
  modal.addEventListener('close', redraw);
  modal.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const command = { KeyE: next, ArrowLeft: () => go(n - 1), ArrowRight: () => go(n + 1) }[e.code];
    if (command) {
      e.preventDefault();
      e.stopPropagation();
      if (!e.repeat) command();
    }
  });
  return { show, visit: go };
}
