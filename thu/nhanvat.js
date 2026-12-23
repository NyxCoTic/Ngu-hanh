// Màn chọn: nhân vật là ảnh render 5 góc, kéo ngang để xoay (3 góc còn lại lấy gương).
// Nhìn chính diện thì biết chớp mắt, mấp máy miệng; chạm vào thì cười và nhảy lên.
(() => {
  const stage = document.querySelector('#stage');
  const roster = document.querySelector('#roster');
  // thứ tự một vòng: [ảnh, lật gương]
  const RING = [[0], [1, 1], [2], [3], [4], [3, 1], [2, 1], [1]];
  const src = (id, i) => NVSRC(`${id}-${i}`);
  // hai ngọn lửa trên tay Viêm Bảo, vị trí theo % của ảnh 660x768
  const FLAMES = [['trai', 121, 401, 99, 104], ['phai', 442, 400, 97, 105]];
  // hiệu ứng quanh người theo hệ
  const AIR = { kim: 16, moc: 14, thuy: 16, hoa: 20, tho: 10 };

  const make = (tag, cls, parent) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    parent.appendChild(el);
    return el;
  };
  const air = make('div', '', stage);
  air.id = 'air';
  const base = make('div', '', stage);
  base.id = 'base';
  base.innerHTML = `<svg viewBox="0 0 300 100" aria-hidden="true">
    <defs>
      <linearGradient id="bSide" x1="0" x2="1"><stop offset="0" stop-color="#241650"/><stop offset=".35" stop-color="#6b52b8"/><stop offset="1" stop-color="#1c1040"/></linearGradient>
      <radialGradient id="bTop" cx=".5" cy=".4" r=".6"><stop offset="0" stop-color="#efe6ff"/><stop offset=".7" stop-color="#a892e0"/><stop offset="1" stop-color="#6d55b0"/></radialGradient>
      <linearGradient id="bGold" x1="0" x2="1"><stop offset="0" stop-color="#a9741c"/><stop offset=".35" stop-color="#ffe9a0"/><stop offset=".7" stop-color="#e0a93a"/><stop offset="1" stop-color="#8a5a12"/></linearGradient>
    </defs>
    <ellipse cx="150" cy="78" rx="146" ry="19" fill="#0006"/>
    <path d="M8 30V52A142 26 0 0 0 292 52V30Z" fill="url(#bSide)"/>
    <path d="M8 49A142 26 0 0 0 292 49V56A142 26 0 0 1 8 56Z" fill="url(#bGold)"/>
    <ellipse cx="150" cy="30" rx="142" ry="26" fill="url(#bGold)"/>
    <ellipse cx="150" cy="29" rx="132" ry="22" fill="url(#bTop)"/>
    <ellipse class="ring" cx="150" cy="29" rx="100" ry="15.5" fill="none" stroke-width="3"/>
    <ellipse cx="150" cy="31" rx="62" ry="9" fill="#2a125055"/>
    <path class="gem" d="M150 55L161 66L150 79L139 66Z" stroke="url(#bGold)" stroke-width="3"/>
    <path class="gem" d="M66 54L73 61L66 69L59 61Z" stroke="url(#bGold)" stroke-width="2"/>
    <path class="gem" d="M234 54L241 61L234 69L227 61Z" stroke="url(#bGold)" stroke-width="2"/>
  </svg>`;
  const box = make('div', '', stage);
  box.id = 'turn';
  const body = make('div', 'body', box);
  make('div', 'aura', body);
  const img = make('img', 'main', body);
  img.draggable = false;
  const flames = FLAMES.map(([side, x, y, w, h], i) => {
    const f = make('img', 'flame', body);
    f.src = NVSRC(`hoa-lua-${side}`);
    f.alt = '';
    f.draggable = false;
    Object.assign(f.style, { left: x / 6.6 + '%', top: y / 7.68 + '%', width: w / 6.6 + '%', height: h / 7.68 + '%', animationDelay: -i * 0.23 + 's' });
    return f;
  });

  let id = null, angle = 0, start = null, face = '', timers = [];
  const turned = () => ((angle % RING.length) + RING.length) % RING.length;

  function draw() {
    const [i, flip] = RING[turned()];
    img.src = i === 0 && face ? src(id, face) : src(id, i);
    // ảnh góc 3/4 của Lam Miên quay ngược so với bốn nhân vật kia nên phải lật đảo lại
    body.style.scale = !!flip !== (id === 'thuy' && i === 1) ? '-1 1' : '1';
    for (const f of flames) f.hidden = !(id === 'hoa' && turned() === 0);
  }
  function show(name, ms) {
    face = name;
    draw();
    timers.push(setTimeout(() => { if (face === name) { face = ''; draw(); } }, ms));
  }
  // chớp mắt đều, thỉnh thoảng mấp máy miệng
  const every = (min, max, job) => {
    const go = () => setTimeout(() => {
      if (id && !face && turned() === 0 && !document.hidden && !document.body.matches('.fighting, .stocking')) job();
      go();
    }, min + Math.random() * (max - min));
    go();
  };
  every(2200, 4600, () => {
    show('nham', 140);
    if (Math.random() < 0.3) timers.push(setTimeout(() => show('nham', 120), 280));
  });
  every(5200, 8500, () => {
    [0, 360, 720].forEach(t => timers.push(setTimeout(() => show('mieng', 180), t)));
  });

  function particles() {
    air.className = 'air-' + id;
    air.innerHTML = Array.from({ length: AIR[id] }, (_, k) =>
      `<i style="left:${(k * 41 + 7) % 94 + 2}%;top:${(k * 29 + 11) % 82 + 6}%;--d:${(2.6 + (k % 5) * 0.55).toFixed(2)}s;--w:${(-(k % 9) * 0.47).toFixed(2)}s;--s:${8 + (k % 4) * 4}px;--x:${(k % 2 ? 1 : -1) * (10 + (k % 3) * 9)}px"></i>`).join('');
  }
  function choose() {
    const now = roster.querySelector('[aria-pressed="true"]')?.dataset.id;
    if (!now || now === id) return;
    id = now;
    angle = 0;
    face = '';
    timers.forEach(clearTimeout);
    timers = [];
    for (const n of [0, 1, 2, 3, 4, 'nham', 'mieng', 'vui']) new Image().src = src(id, n);
    img.alt = roster.querySelector('[aria-pressed="true"] b')?.textContent || id;
    particles();
    draw();
    box.classList.remove('enter'); void box.offsetWidth; box.classList.add('enter');
  }

  box.addEventListener('pointerdown', e => {
    start = { x: e.clientX, angle, moved: false };
    box.setPointerCapture(e.pointerId);
  });
  box.addEventListener('pointermove', e => {
    if (!start) return;
    const next = start.angle + Math.round((e.clientX - start.x) / 34);
    if (next === angle) return;
    angle = next;
    start.moved = true;
    face = '';
    draw();
  });
  box.addEventListener('pointerup', () => {
    if (start && !start.moved && turned() === 0) {
      show('vui', 900);
      body.classList.remove('hop'); void body.offsetWidth; body.classList.add('hop');
    }
    start = null;
  });
  box.addEventListener('pointercancel', () => { start = null; });

  new MutationObserver(choose).observe(roster, { subtree: true, attributes: true, attributeFilter: ['aria-pressed'] });
  choose();

  // chân dung trong trận cũng chớp mắt
  setInterval(() => {
    document.querySelectorAll('.fighter .face img.art').forEach(a => {
      const open = a.getAttribute('src');
      const who = open.match(/(\w+)-thuong\.webp$/);
      if (!who || Math.random() > 0.55) return;
      const shut = NVSRC(who[1] + '-nhammat');
      a.setAttribute('src', shut);
      setTimeout(() => { if (a.getAttribute('src') === shut) a.setAttribute('src', open); }, 150);
    });
  }, 1700);
})();
