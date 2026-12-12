// The walk preview owns positioning and progress. Only this module opens the quest modal.
const art = '/quest-art/';
const title = 'ก้าวแรกของนักผจญภัย';
const objective = 'คุยกับเจ้าหน้าที่กิลด์';

async function loadStyles() {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = new URL('./quest.css', import.meta.url);
  await new Promise((resolve, reject) => {
    link.onload = resolve;
    link.onerror = () => reject(new Error('Cannot load ' + link.href));
    document.head.append(link);
  });
}

// V71 draws at twice the CSS size. The corner rectangles stay at their original pixel size.
function paint(frame, image, { left, top, right, bottom }) {
  const canvas = frame.firstElementChild;
  const w = frame.clientWidth * 2, h = frame.clientHeight * 2;
  if (!w || !h || (canvas.width === w && canvas.height === h)) return;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const sx = [0, left, image.naturalWidth - right, image.naturalWidth];
  const sy = [0, top, image.naturalHeight - bottom, image.naturalHeight];
  const dx = [0, left, w - right, w], dy = [0, top, h - bottom, h];
  for (let y = 0; y < 3; y++) {
    for (let x = 0; x < 3; x++) {
      ctx.drawImage(image,
        sx[x], sy[y], sx[x + 1] - sx[x], sy[y + 1] - sy[y],
        dx[x], dy[y], dx[x + 1] - dx[x], dy[y + 1] - dy[y]);
    }
  }
}

export async function mountQuest({ host, onOpen, onClose }) {
  const response = await fetch(art + 'manifest.json');
  if (!response.ok) throw new Error('Quest manifest ' + response.status);
  const { sprites } = await response.json();
  const tracker = document.createElement('button');
  tracker.type = 'button';
  tracker.className = 'q73-frame q73-tracker';
  tracker.dataset.skin = 'tracker';
  tracker.setAttribute('aria-haspopup', 'dialog');
  tracker.setAttribute('aria-expanded', 'false');
  tracker.setAttribute('aria-label', 'เปิดกระดานภารกิจ');
  tracker.setAttribute('aria-describedby', 'q73-title q73-line');
  tracker.innerHTML = `
    <span id="q73-title"><img data-art="notice" alt="">${title}</span>
    <span id="q73-line"><span>${objective}</span>
      <span class="q73-status" aria-live="polite"><img data-art="check" alt=""><span></span></span>
    </span>`;

  const board = document.createElement('dialog');
  board.className = 'q73-frame q73-board';
  board.dataset.skin = 'quest-board';
  board.setAttribute('aria-labelledby', 'q73-board-name');
  board.innerHTML = `
    <div class="q73-heading">
      <img data-art="ledger" alt=""><span id="q73-board-name">กระดานภารกิจ</span>
      <button type="button" aria-label="ปิดกระดาน"><img data-art="close" alt=""></button>
    </div>
    <div class="q73-body">
      <h3>กิลด์นักผจญภัย</h3>
      <div class="q73-frame q73-row" data-skin="quest-row">
        <img data-art="notice" alt="">
        <div><b>${title}</b><span>${objective}</span></div>
        <strong class="q73-status" aria-live="polite"><img data-art="stamp" alt=""><span></span></strong>
      </div>
      <img class="q73-hall" src="/village/guild-hall.png" alt="">
    </div>
    <div class="q73-note"><span>ภารกิจใหม่จะติดประกาศที่นี่</span><span>Esc ปิด</span></div>`;

  const frames = [tracker, board, board.querySelector('.q73-row')];
  const textures = new Map();
  const redraw = (frame) => paint(frame, textures.get(frame), sprites[frame.dataset.skin].nineSlice);
  const icons = [...tracker.querySelectorAll('[data-art]'), ...board.querySelectorAll('[data-art]')];
  const hall = board.querySelector('.q73-hall');
  await Promise.all([
    loadStyles(),
    document.fonts.load('500 14px Prompt'),
    document.fonts.load('600 16px Prompt'),
    // The village preview already serves this decorative V69 watermark.
    hall.decode().catch(() => hall.remove()),
    ...icons.map((icon) => {
      icon.src = art + sprites[icon.dataset.art].file;
      return icon.decode();
    }),
    ...frames.map((frame) => {
      const canvas = document.createElement('canvas');
      canvas.setAttribute('aria-hidden', 'true');
      canvas.width = 0;
      frame.prepend(canvas);
      const image = new Image();
      image.src = art + sprites[frame.dataset.skin].file;
      textures.set(frame, image);
      return image.decode();
    }),
  ]);

  const states = [tracker, board].map((root) => root.querySelector('.q73-status'));
  function setDone(done) {
    for (const state of states) {
      state.querySelector('img').hidden = !done;
      state.querySelector('span').textContent = done ? 'สำเร็จ' : '0 / 1';
    }
  }

  let opener;
  function openBoard() {
    if (board.open) return;
    opener = document.activeElement;
    board.showModal();
    tracker.setAttribute('aria-expanded', 'true');
    frames.forEach(redraw);
    onOpen?.();
  }
  function close() {
    if (!opener) return;
    const previous = opener;
    opener = null;
    if (board.open) board.close();
    tracker.setAttribute('aria-expanded', 'false');
    onClose?.();
    // The walk preview may hide the entire HUD while a modal is open.
    if (document.activeElement === document.body || board.contains(document.activeElement)) {
      previous.focus({ preventScroll: true });
    }
  }

  tracker.addEventListener('click', openBoard);
  board.querySelector('button').addEventListener('click', close);
  board.addEventListener('cancel', (event) => {
    event.preventDefault();
    close();
  });
  board.addEventListener('close', () => {
    if (!board.open) close();
  });
  board.addEventListener('click', (event) => {
    if (event.target !== board) return;
    const r = board.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right ||
        event.clientY < r.top || event.clientY > r.bottom) close();
  });

  setDone(false);
  host.append(tracker);
  document.body.append(board);
  const resize = new ResizeObserver((entries) => entries.forEach(({ target }) => redraw(target)));
  frames.forEach((frame) => resize.observe(frame));
  redraw(tracker);
  return { setDone, openBoard, close };
}
