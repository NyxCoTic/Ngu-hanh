// Giao diện theo mẫu không khung: nhân vật bay ở màn chính, hai đối thủ đối đầu trong trận.
(() => {
  const $ = s => document.querySelector(s);
  const bay = id => `ui/moi/nv-${id}.webp`;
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
  const faces = () => {
    const G = window.battle?.G;
    if (!G?.me || !G?.foe) return;
    for (const [img, u] of [[mine, G.me], [foe, G.foe]]) if (img.getAttribute('src') !== bay(u.id)) img.src = bay(u.id);
  };
  new MutationObserver(faces).observe(battle.querySelector('.fighters'), { subtree: true, childList: true, attributes: true, attributeFilter: ['src'] });
})();
