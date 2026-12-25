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
      if (!img) { img = new Image(); img.className = 'tranh'; img.alt = G[side].name; face.append(img); }
      const src = `ui/cd-${G[side].id}-${MOOD[face.dataset.mood] || 'thuong'}.webp?v=4`;
      if (img.getAttribute('src') !== src) img.setAttribute('src', src);
    }
  }, 120);
})();

/* Hiệu ứng chiêu nhỏ: đứng trong khoảng giữa hàng thông tin và bàn đá, lấy mép bàn làm mặt đất. */
(() => {
  const view = document.getElementById('battle');
  new MutationObserver(list => {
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

// chỗ đứng cho phép màu của chiêu nhỏ: hai khoảng trống ngay trên bàn đá
window.CHO_CHIEU = left => {
  if (!matchMedia('(orientation: portrait)').matches) return null;
  const b = document.querySelector('#battle .board-wrap').getBoundingClientRect();
  return { x: left ? b.left + 58 : b.right - 58, y: b.top - 46 };
};
