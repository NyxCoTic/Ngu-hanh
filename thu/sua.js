/* Avatar trong khung: ảnh đầu và vai, đổi theo đau, giận, vui. */
(() => {
  const view = document.getElementById('battle');
  const MOOD = { dau: 'dau', gian: 'gian', cuoi: 'vui', vui: 'vui' };
  setInterval(() => {
    const G = window.battle?.G;
    if (view.hidden || !G?.me) return;
    for (const side of ['me', 'foe']) {
      const face = view.querySelector(`#f-${side} .face`);
      let img = face.querySelector('.tranh');
      if (!img) { img = new Image(); img.className = 'tranh'; face.append(img); }
      // khung trái luôn là của người đang cầm máy; máy khách (phe 'foe' của trận) thì hai phe đổi chỗ
      const u = G[G.my === 'foe' ? (side === 'me' ? 'foe' : 'me') : side];
      img.alt = u.name;
      const src = `ui/cd-${u.id}-${MOOD[face.dataset.mood] || 'thuong'}.webp?v=7`;
      if (img.getAttribute('src') !== src) img.setAttribute('src', src);
    }
  }, 120);
})();

/* Hiệu ứng chiêu nhỏ: đứng trong khoảng giữa hàng thông tin và bàn đá, lấy mép bàn làm mặt đất. */
(() => {
  const view = document.getElementById('battle');
  // màn ngang: chiêu đứng ở khoảng trống nửa dưới cột của người dùng, không lấn bàn đá
  const ngang = el => {
    const cot = [...view.querySelectorAll('.fighter')].map(f => f.getBoundingClientRect()).sort((a, b) => a.left - b.left);
    const tag = el.classList.contains('skilltag');
    const foe = tag ? parseFloat(el.style.left) > innerWidth / 2 : el.classList.contains('foe');
    const c = cot[foe ? 1 : 0];
    const board = view.querySelector('.board-wrap').getBoundingClientRect();
    const day = Math.min(innerHeight - 8, board.bottom + board.height * 0.06);
    const size = Math.round(Math.max(70, Math.min(day - c.bottom, c.width * 0.8)));
    el.style.left = (c.left + c.width / 2 - (tag ? 0 : size / 2)) + 'px';
    if (tag) { el.style.top = c.bottom + 4 + 'px'; return; }
    el.style.setProperty('--s', size + 'px');
    el.style.width = size + 'px';
    el.style.top = day - size + 'px';
  };

  new MutationObserver(list => {
    if (matchMedia('(orientation: landscape) and (min-aspect-ratio: 4/3) and (min-width: 560px)').matches) {
      for (const m of list) for (const el of m.addedNodes) {
        if (el.classList?.contains('skillcard') || el.classList?.contains('skilltag')) ngang(el);
      }
      return;
    }
    if (!matchMedia('(orientation: portrait)').matches) return;
    for (const m of list) for (const el of m.addedNodes) {
      if (!el.classList?.contains('skillcard')) continue;
      const board = view.querySelector('.board-wrap').getBoundingClientRect();
      const hud = view.querySelector('.fighters').getBoundingClientRect().bottom;
      const ground = board.top - 10;
      const size = Math.round(Math.max(86, Math.min(ground - hud - 8, board.width * 0.34)));
      const foe = el.classList.contains('foe');
      el.style.setProperty('--s', size + 'px');
      el.style.width = size + 'px';
      el.style.left = (foe ? board.right - size - 16 : board.left + 16) + 'px';
      el.style.top = ground - size + 'px';
    }
  }).observe(view, { childList: true });
})();

