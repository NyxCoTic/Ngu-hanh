// Màn chính gói trong một trang: phần thông tin chiến binh chuyển vào bảng 3 tab, mở bằng nút "Thông tin".
(() => {
  const $ = s => document.querySelector(s);
  const panel = $('#panel'), main = $('main');
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };

  const bar = el('div', 'menubar');
  const open = el('button', '', '📖 Thông tin');
  open.id = 'open-info';
  const kho = $('#open-kho');
  kho.textContent = '🎒 Kho đồ';
  const law = el('button', '', '📜 Luật chơi');
  law.id = 'open-rules';
  law.onclick = () => window.battle.rules();
  bar.append(law, open, kho);
  main.append(bar);

  const shade = el('div', 'info-shade');
  const tabs = el('div', 'tabs');
  const pages = [el('section'), el('section'), el('section')];
  const close = el('button', 'close', 'Đóng');
  const [who, clash, moves] = pages;
  who.append(panel.querySelector('.namecard'), $('#bio'), $('#vrm-bar'));
  const counter = panel.querySelector('.counter'); // ui.js vẫn ghi vào đây nên giữ lại, chỉ ẩn
  counter.hidden = true;
  const ring = el('div');
  clash.append(ring, el('p', 'note', 'Đá khắc hệ đối thủ sẽ khoá một thứ của họ; kiếm khắc hệ đánh mạnh hơn.'), counter);
  panel.textContent = '';
  panel.append(tabs, ...pages, close);
  main.append(shade);

  const pick = n => {
    [...tabs.children].forEach((b, i) => b.setAttribute('aria-selected', i === n));
    pages.forEach((p, i) => p.hidden = i !== n);
  };
  ['Nhân vật', 'Tương khắc', 'Chiêu thức'].forEach((name, n) => {
    const b = el('button', '', name);
    b.onclick = () => pick(n);
    tabs.append(b);
  });

  // vòng ngũ hành: 5 viên ngọc trên hình ngũ giác, mũi tên chỉ hệ bị khắc
  function drawRing(id) {
    const order = ['kim', 'moc', 'tho', 'thuy', 'hoa'];
    const at = (deg, r = 36) => [50 + r * Math.sin(deg * Math.PI / 180), 52 - r * Math.cos(deg * Math.PI / 180)];
    const by = k => HEROES.find(h => h.id === k);
    const me = by(id), prey = by(me.beats), foe = HEROES.find(h => h.beats === id);
    const arcs = order.map((k, i) => {
      const [x0, y0] = at(i * 72 + 20), [x1, y1] = at(i * 72 + 52), [ax, ay] = at(i * 72 + 45, 39.4), [bx, by_] = at(i * 72 + 45, 32.6);
      return `<path class="${k === id ? 'on' : ''}" d="M${x0} ${y0} A36 36 0 0 1 ${x1} ${y1} M${ax} ${ay} L${x1} ${y1} L${bx} ${by_}"/>`;
    }).join('');
    const gems = order.map((k, i) => {
      const [x, y] = at(i * 72);
      return `<span class="e-${k}${k === id ? ' on' : ''}" style="left:${x}%;top:${y}%"><b>${by(k).element}</b></span>`;
    }).join('');
    const card = (label, h) => `<div>${label}<i class="e-${h.id}"></i><b style="color:${h.color}">${h.element}</b></div>`;
    ring.innerHTML = `<div class="wheel5"><svg viewBox="0 0 100 100" preserveAspectRatio="none">${arcs}</svg>${gems}</div>
      <div class="vs">${card('Khắc chế', prey)}${card('Bị khắc bởi', foe)}</div>`;
  }

  function fill() {
    const id = $('#roster button[aria-pressed="true"]')?.dataset.id;
    const B = window.battle;
    if (!id || !B?.SKILLS) return;
    panel.dataset.el = id;
    drawRing(id);
    const s = B.SKILLS[id], h = B.HERO[id], t = B.TUNE;
    const row = (art, name, cost, text) => `<div class="move"><i style="background-image:var(--${art})"></i><p><b>${name}</b><em>${cost}</em><small>${text}</small></p></div>`;
    moves.innerHTML = row(`a-e-${id}`, 'Nội tại', 'luôn bật', B.PASSIVE[id])
      + row(`s-${id}-skill`, s.name, `${s.cost} mana`, s.desc)
      + row(`s-${id}-ult`, h.ult, `${t.nuFull} nộ`, `Lấy ${Math.round(t.ultFull * 100)}% máu, ${h.extra}. Đủ ${t.nuHalf} nộ tung được bản non ${Math.round(t.ultHalf * 100)}% máu.`)
      + row(`s-${id}-guard`, 'Đón chiêu', `${t.guardCost} mana`, `Đoán đúng lúc địch tung chiêu thì chỉ chịu ${Math.round(t.guardCut * 100)}% và dội lại.`);
  }

  const show = on => { document.body.classList.toggle('info', on); if (on) { fill(); pick(0); } };
  open.onclick = () => show(true);
  close.onclick = shade.onclick = () => show(false);
  pick(0);
})();
