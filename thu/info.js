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
  bar.append(law, kho); // không còn nút Thông tin: nội dung đã hiện sẵn trên màn chính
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
      + row(`s-${id}-ult`, h.ult, `${t.nuFull} nộ`, `Lấy ${Math.round(t.ultFull * (t.ultScale[id] ?? 1) * 100)}% máu, ${h.extra}. Đủ ${t.nuHalf} nộ tung được bản non ${Math.round(t.ultHalf * (t.ultScale[id] ?? 1) * 100)}% máu.`)
      + row(`s-${id}-guard`, 'Dựng khiên', `${t.guardCost} mana`, `Tới lượt sau, mọi đòn chỉ còn ${Math.round(t.guardCut * 100)}% và dội lại một phần. Ghép 4 kiếm phá được.`);
  }

  const show = on => { document.body.classList.toggle('info', on); if (on) { fill(); pick(0); } };
  open.onclick = () => show(true);
  close.onclick = shade.onclick = () => show(false);
  pick(0);
})();

// thông tin và chỉ số lúc vào trận, hiện sẵn dưới chân nhân vật để không che mặt
(() => {
  const stage = document.getElementById('stage'), roster = document.getElementById('roster'), B = window.battle;
  if (!stage || !roster || !B?.TUNE) return;
  const t = B.TUNE, box = document.createElement('div');
  box.id = 'stats';
  stage.appendChild(box);
  // chiêu thức: hai nút tròn mỗi bên khung, chạm để đọc công dụng ngay trong dải dưới chân
  const sides = ['left', 'right'].map(side => {
    const col = document.createElement('div');
    col.className = `moves-side ${side}`;
    col.addEventListener('pointerdown', e => e.stopPropagation()); // chạm vào chiêu không làm xoay nhân vật
    stage.appendChild(col);
    return col;
  });
  let moves = [], picked = -1, bio = '';
  const say = () => {
    const m = moves[picked];
    box.querySelector('em').innerHTML = m ? `<b>${m.name}</b> (${m.cost}): ${m.text}` : bio;
    box.classList.toggle('say', !!m);
    stage.querySelectorAll('.moves-side button').forEach(b => b.setAttribute('aria-pressed', Number(b.dataset.k) === picked));
  };
  const top = Math.max(...Object.values(t.hp));
  const row = (cls, label, text, part) => `<p class="${cls}"><span>${label}</span><b>${text}</b><i style="--v:${Math.round(part * 100)}%"></i></p>`;
  function draw() {
    const id = roster.querySelector('button[aria-pressed="true"]')?.dataset.id;
    const h = HEROES.find(x => x.id === id);
    if (!h) return;
    // giáp và mana khởi đầu theo nội tại của từng hệ, giống lúc dựng trận trong battle.js
    const armor = id === 'tho' ? t.earthStart : 0;
    const cap = id === 'thuy' ? t.deepMana : t.manaCap, mana = id === 'thuy' ? t.deepStart : 0;
    box.style.setProperty('--e', h.color);
    const prey = HEROES.find(x => x.id === h.beats), foe = HEROES.find(x => x.beats === id);
    box.innerHTML = `<h4>${h.name}<small>${h.title} · ${h.role}</small></h4>`
      + `<h5>Hệ ${h.element} · khắc <b style="color:${prey.color}">${prey.element}</b> · sợ <b style="color:${foe.color}">${foe.element}</b></h5>`
      + row('st-hp', '<u>❤ </u>Máu', t.hp[id], t.hp[id] / top)
      + row('st-ar', '<u>🛡 </u>Giáp', `${armor}/${t.armorMax}`, armor / t.armorMax)
      + row('st-mp', '<u>💧 </u>Mana', `${mana}/${cap}`, mana / cap)
      + row('st-nu', '<u>⚡ </u>Nộ', `0/${t.nuFull}`, 0)
      + `<em></em>`;
    const sk = B.SKILLS[id], ult = B.HERO[id], passive = B.PASSIVE[id].split(': ');
    moves = [
      { art: `a-e-${id}`, label: 'Nội tại', name: passive[0], cost: 'luôn bật', text: passive.slice(1).join(': ') },
      { art: `s-${id}-skill`, label: sk.name, name: sk.name, cost: `${sk.cost} mana`, text: sk.desc },
      { art: `s-${id}-ult`, label: ult.ult, name: ult.ult, cost: `${t.nuFull} nộ`, text: `lấy ${Math.round(t.ultFull * (t.ultScale[id] ?? 1) * 100)}% máu, ${ult.extra}; đủ ${t.nuHalf} nộ tung được bản non ${Math.round(t.ultHalf * (t.ultScale[id] ?? 1) * 100)}% máu` },
      { art: `s-${id}-guard`, label: 'Dựng khiên', name: 'Dựng khiên', cost: `${t.guardCost} mana`, text: `tới lượt sau, mọi đòn chỉ còn ${Math.round(t.guardCut * 100)}% và dội lại một phần; ghép 4 kiếm phá được` },
    ];
    bio = h.bio;
    picked = -1;
    sides.forEach((col, i) => {
      col.innerHTML = moves.slice(i * 2, i * 2 + 2).map((m, k) =>
        `<button type="button" data-k="${i * 2 + k}" aria-label="${m.name}"><i style="background-image:var(--${m.art})"></i><span>${m.label}</span></button>`).join('');
      col.querySelectorAll('button').forEach(btn => {
        btn.onclick = () => { picked = picked === Number(btn.dataset.k) ? -1 : Number(btn.dataset.k); say(); };
      });
    });
    say();
  }
  new MutationObserver(draw).observe(roster, { subtree: true, attributes: true, attributeFilter: ['aria-pressed'] });
  draw();
})();
