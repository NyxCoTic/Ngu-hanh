// Giao diện theo mẫu không khung: nhân vật bay ở màn chính, hai đối thủ đối đầu trong trận.
(() => {
  const $ = s => document.querySelector(s);
  const bay = id => `ui/moi/nv-${id}.webp`;
  const dau = id => `ui/moi/${matchMedia('(orientation: portrait)').matches ? 'dau' : 'nv'}-${id}.webp`;
  const stage = $('#stage'), roster = $('#roster'), battle = $('#battle');

  const flyer = document.createElement('img');
  flyer.id = 'flyer';
  flyer.alt = '';
  stage.appendChild(flyer);
  const pick = () => {
    const id = roster.querySelector('button[aria-pressed="true"]')?.dataset.id;
    if (id) flyer.src = bay(id);
  };
  new MutationObserver(pick).observe(roster, { subtree: true, attributes: true, attributeFilter: ['aria-pressed'] });
  pick();

  // bỏ biểu tượng chữ ở đầu nút, thay bằng hình vẽ trong CSS
  for (const id of ['#fight', '#open-kho', '#open-rules']) {
    const b = $(id);
    if (b) b.textContent = b.textContent.replace(/^[^\p{L}]+/u, '').split(' · ')[0];
  }

  const duel = document.createElement('div');
  duel.id = 'duel';
  duel.innerHTML = '<img alt=""><img alt="">';
  battle.querySelector('.fighters').after(duel);
  const [mine, foe] = duel.children;
  // đúng cặp trong ảnh mẫu thì đứng yên bằng hình cắt từ mẫu; bị đánh, nổi giận, thắng thì đổi sang biểu cảm
  const TRONG_MAU = { me: 'kim', foe: 'tho' }, MOOD = { dau: 'dau', gian: 'gian', cuoi: 'vui' };
  const faces = () => {
    const G = window.battle?.G;
    if (!G?.me || !G?.foe) return;
    const doc = matchMedia('(orientation: portrait)').matches;
    for (const [img, u, cho] of [[mine, G.me, 'me'], [foe, G.foe, 'foe']]) {
      const card = $('#f-' + (cho === 'me' ? 'me' : 'foe')), face = card.querySelector('.face');
      const that = card.dataset.el || u.id;
      const mood = doc && MOOD[face.dataset.mood], mau = doc && !mood && TRONG_MAU[cho] === that;
      const src = mood ? `ui/moi/mat-${that}-${mood}.webp` : mau ? `ui/moi/mau-nv-${that}.webp?v=2` : dau(that);
      if (img.getAttribute('src') !== src) img.src = src;
      img.className = `${cho} ${mood ? 'mood ' + mood : mau ? 'mau' : 'nghi'}`;
      const anh = mood ? `url(ui/moi/mat-${that}-${mood}.webp)` : mau ? `url(ui/moi/mau-mat-${that}.webp?v=2)` : '';
      face.classList.toggle('mood', !!mood);
      face.classList.toggle('mau', mau);
      if (anh) face.style.setProperty('background-image', anh, 'important');
      else face.style.removeProperty('background-image');
    }
  };
  new MutationObserver(faces).observe(battle.querySelector('.fighters'), { subtree: true, childList: true, attributes: true, attributeFilter: ['src', 'data-mood', 'data-el'] });
  addEventListener('resize', faces);
  for (const m of ['dau', 'gian', 'vui']) for (const e of ['kim', 'moc', 'thuy', 'hoa', 'tho']) new Image().src = `ui/moi/mat-${e}-${m}.webp`;

  // toạ độ bức nền màn trận (942×1669): phủ kín màn hình nhưng không được xén vào bàn đá
  const khop = () => {
    const w = innerWidth, h = battle.clientHeight || innerHeight;
    // vừa khít cả bức mẫu, không phóng to quá để khỏi lệch bố cục
    const k = Math.min(w / 942, h / 1669);
    battle.style.setProperty('--s', `${k}px`);
    battle.style.setProperty('--ox', `${(w - 942 * k) / 2}px`);
    battle.style.setProperty('--oy', `${(h - 1669 * k) / 2}px`);
  };
  addEventListener('resize', khop);
  new MutationObserver(khop).observe(battle, { attributes: true, attributeFilter: ['hidden'] });
  khop();

  // màn dọc: các nút phụ nằm trong bảng tạm dừng để màn trận giống mẫu
  new MutationObserver(list => {
    for (const node of list.flatMap(r => [...r.addedNodes])) {
      if (node.id !== 'pause' || !matchMedia('(orientation: portrait)').matches) continue;
      const hop = node.firstElementChild, choi = hop.querySelector('button');
      for (const [nhan, id, dong] of [['Âm thanh', '#mute'], ['Toàn màn hình', '#full'], ['Luật chơi', '#help'], ['Rời trận', '#quit', true]]) {
        const that = $(id);
        if (!that || that.hidden) continue;
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = id === '#mute' ? `${nhan} ${that.textContent}` : nhan;
        b.onclick = () => { if (dong) choi.click(); that.click(); if (id === '#mute') b.textContent = `${nhan} ${that.textContent}`; };
        hop.appendChild(b);
      }
    }
  }).observe(battle, { childList: true });
})();
