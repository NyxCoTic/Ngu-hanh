// Kho đồ cá nhân: ngọc châu báu, khảm vào từng nhân vật, ép lên từng cấp. Lưu trong trình duyệt.
window.Kho = (() => {
  const KEY = 'nguhanh.kho', SOCKETS = 3, MAX = 9, NEED = 3;
  const RATE = [100, 90, 80, 70, 60, 50, 40, 30]; // tỉ lệ ép từ cấp 1..8 lên cấp kế
  const GEMS = {
    power: { name: 'Hút Giáp', icon: '🧲', color: '#ff7a2f', base: 8, step: 2, text: v => `mỗi nhát kiếm rút ${v}% giáp địch về mình` },
    crit: { name: 'Bạo Kích', icon: '💥', color: '#ffd23f', base: 8, step: 2, text: v => `+${v}% sát thương kiếm` },
    pierce: { name: 'Xuyên Giáp', icon: '🗡️', color: '#c9d6ff', base: 8, step: 2, text: v => `đòn đánh bỏ qua ${v}% giáp địch` },
    immune: { name: 'Miễn Kháng', icon: '🛡️', color: '#ffffff', base: 8, step: 2, text: v => `giảm ${v}% sát thương tuyệt chiêu và Thủy Tiễn` },
    reflect: { name: 'Phản Đòn', icon: '🔁', color: '#c58bff', base: 8, step: 2, text: v => `dội lại ${v}% sát thương` },
    absorb: { name: 'Phong Ấn', icon: '🔒', color: '#45d6c0', base: 8, step: 2, text: v => `mỗi nhát kiếm rút ${Math.round(v / 10)} mana địch` },
    hp: { name: 'Sinh Lực', icon: '❤️', color: '#ff6fb0', base: 8, step: 2, text: v => `+${v}% máu tối đa` },
    armor: { name: 'Thiết Giáp', icon: '⛓️', color: '#cfd8e6', base: 8, step: 2, text: v => `+${v} giáp tối đa, vào trận đầy` },
  };
  const KINDS = Object.keys(GEMS);
  const stat = (kind, level) => Math.round(GEMS[kind].base + GEMS[kind].step * level);
  const id = (kind, level) => `${kind}:${level}`;
  const parse = key => { const [kind, level] = key.split(':'); return { kind, level: +level }; };
  const rand = n => Math.floor(Math.random() * n);

  /* ---------- dữ liệu ---------- */
  const fresh = () => ({ inv: Object.fromEntries(KINDS.filter(k => k !== 'hp' && k !== 'armor').map(k => [id(k, 1), 5])), worn: {} });
  let data = fresh();
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved?.inv && saved?.worn) data = saved;
  } catch { /* chưa lưu hoặc bị chặn */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* không lưu được */ } };

  const count = key => data.inv[key] || 0;
  function add(key, n = 1) {
    data.inv[key] = count(key) + n;
    if (data.inv[key] <= 0) delete data.inv[key];
  }
  const worn = hero => data.worn[hero] ||= [];
  function socket(hero, key) {
    if (!count(key) || worn(hero).length >= SOCKETS) return false;
    add(key, -1); worn(hero).push(key); save();
    return true;
  }
  function unsocket(hero, i) {
    const [key] = worn(hero).splice(i, 1);
    if (key) add(key);
    save();
  }
  // Ép 3 viên cùng loại cùng cấp. Xịt thì mất 2, giữ lại 1.
  function forge(key, roll = Math.random() * 100) {
    const { kind, level } = parse(key);
    if (count(key) < NEED || level >= MAX) return null;
    const ok = roll < RATE[level - 1];
    if (ok) { add(key, -NEED); add(id(kind, level + 1)); }
    else add(key, -(NEED - 1));
    save();
    return { ok, kind, level: ok ? level + 1 : level };
  }
  // Tự khảm: trả ngọc đang đeo về kho rồi chọn lại. Ưu tiên cấp cao, mỗi loại một viên trước khi lấy trùng.
  const ORDER = ['crit', 'hp', 'pierce', 'armor', 'immune', 'reflect', 'power', 'absorb'];
  function autoSocket(hero) {
    const list = worn(hero);
    while (list.length) add(list.pop());
    const pool = Object.keys(data.inv).filter(count)
      .sort((a, b) => parse(b).level - parse(a).level || ORDER.indexOf(parse(a).kind) - ORDER.indexOf(parse(b).kind));
    const used = new Set();
    for (const distinct of [true, false])
      for (const key of pool)
        while (list.length < SOCKETS && count(key) && !(distinct && used.has(parse(key).kind))) {
          add(key, -1); list.push(key); used.add(parse(key).kind);
        }
    save();
    return list.length;
  }
  // Tự ép: ép hết mọi bộ 3 trong kho, từ cấp thấp lên. Không đụng ngọc đang khảm.
  function autoForge() {
    let win = 0, fail = 0;
    for (let level = 1; level < MAX; level++)
      for (const kind of KINDS)
        while (count(id(kind, level)) >= NEED) forge(id(kind, level)).ok ? win++ : fail++;
    return { win, fail };
  }
  const canForge = () => Object.keys(data.inv).some(k => count(k) >= NEED && parse(k).level < MAX);

  // Ngọc rơi sau trận: thắng được 3 viên, thua được 1.
  function reward(win) {
    const drops = Array.from({ length: win ? 3 : 1 }, () => ({ kind: KINDS[rand(KINDS.length)], level: win && Math.random() < 0.15 ? 2 : 1 }));
    drops.forEach(d => add(id(d.kind, d.level)));
    save();
    return drops;
  }

  // Rương xem quảng cáo: 6 viên cấp 2, chắc chắn có Sinh Lực và Thiết Giáp.
  function ruong() {
    const drops = ['hp', 'hp', 'armor', 'armor', KINDS[rand(KINDS.length)], KINDS[rand(KINDS.length)]].map(kind => ({ kind, level: 2 }));
    drops.forEach(d => add(id(d.kind, d.level)));
    save();
    return drops;
  }

  // Quà đăng nhập, nhiệm vụ ngày: `n` viên ngẫu nhiên cùng cấp.
  function tang(n, level) {
    const drops = Array.from({ length: n }, () => ({ kind: KINDS[rand(KINDS.length)], level }));
    drops.forEach(d => add(id(d.kind, d.level)));
    save();
    return drops;
  }

  /* ---------- giao diện ---------- */
  const $k = s => document.querySelector(s);
  const orb = (kind, level, extra = '') =>
    `<span class="orb" data-k="${kind}" style="--g:${GEMS[kind].color}">${GEMS[kind].icon}<em>${level}</em>${extra}</span>`;
  const info = (kind, level) => GEMS[kind].text(stat(kind, level));
  const stacks = () => Object.keys(data.inv).sort((a, b) => {
    const x = parse(a), y = parse(b);
    return KINDS.indexOf(x.kind) - KINDS.indexOf(y.kind) || y.level - x.level;
  });

  let tab = 'socket', hero = 'kim', picked = null, busy = false, note = '', trang = 0;

  function grid(action) {
    const list = stacks();
    if (!list.length) return '<p class="empty">Kho trống. Đánh trận để kiếm thêm ngọc.</p>';
    return `<div class="bag">` + list.map(key => {
      const { kind, level } = parse(key);
      return `<button data-${action}="${key}" style="--g:${GEMS[kind].color}" aria-pressed="${picked === key}">
        ${orb(kind, level)}<b>${GEMS[kind].name}</b><small>x${count(key)}</small></button>`;
    }).join('') + '</div>';
  }

  const TEN = { kim: 'Ngân Linh', moc: 'Diệp Nhi', thuy: 'Lam Miên', hoa: 'Viêm Bảo', tho: 'Nham Đôn' };
  function socketView() {
    const list = worn(hero);
    return `<div class="who">${HEROES.map(h => `<button data-hero="${h.id}" style="--e:${h.color}" aria-pressed="${h.id === hero}">
        <span class="face" style='background-image:${getComputedStyle($k(`#roster [data-id="${h.id}"] .ava`)).backgroundImage}'></span></button>`).join('')}</div>
      <p class="dang-kham">Đang khảm cho <b style="color:${HEROES.find(h => h.id === hero).color}">${TEN[hero]}</b></p>
      <div class="worn">${Array.from({ length: SOCKETS }, (_, i) => {
        if (!list[i]) return '<div class="hole"><span>+</span><small>Ô trống</small></div>';
        const { kind, level } = parse(list[i]);
        return `<button class="hole" data-off="${i}">${orb(kind, level)}<small>${info(kind, level)}</small></button>`;
      }).join('')}</div>
      <button class="big auto" data-autosocket>✨ Tự khảm ngọc tốt nhất</button>
      <p class="hint">${note || 'Bấm ngọc trong kho để khảm, bấm ngọc đang khảm để gỡ.'}</p>
      ${grid('on')}`;
  }

  function forgeView() {
    let bench = '<p class="hint">Chọn một loại ngọc trong kho. Cần 3 viên cùng loại, cùng cấp.</p>';
    if (picked && count(picked)) {
      const { kind, level } = parse(picked);
      const top = level >= MAX, enough = count(picked) >= NEED;
      bench = `<div class="bench">${[0, 1, 2].map(i => `<div>${i < count(picked) ? orb(kind, level) : ''}</div>`).join('')}</div>
        <p class="hint">${top ? 'Ngọc đã đạt cấp tối đa.'
          : `Cấp ${level} → ${level + 1}: ${info(kind, level)} → <b>${info(kind, level + 1)}</b><br>Tỉ lệ thành công <b>${RATE[level - 1]}%</b>. Xịt mất 2 viên, giữ 1.`}</p>
        <button class="big" data-forge ${top || !enough || busy ? 'disabled' : ''}>${enough ? '⚒ Ép ngọc' : `Còn thiếu ${NEED - count(picked)} viên`}</button>`;
    }
    return `<div id="anvil">${bench}</div>
      <button class="big auto" data-autoforge ${!canForge() || busy ? 'disabled' : ''}>⚒ Tự ép tất cả (xịt mất 2 viên)</button>
      <p class="result">${note}</p>${grid('pick')}`;
  }

  function draw() {
    const root = $k('#kho');
    root.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tab === tab));
    $k('#kho-body').innerHTML = tab === 'socket' ? socketView() : forgeView();
    chiaTrang();
  }
  // màn dọc: chỉ bày số ngọc vừa khung, còn lại lật trang
  function chiaTrang() {
    const bag = $k('#kho-body > .bag');
    $k('#kho-body > .pager')?.remove();
    if (!bag || !matchMedia('(orientation: portrait)').matches) return;
    const o = [...bag.children];
    o.forEach(b => { b.hidden = false; });
    if (bag.scrollHeight <= bag.clientHeight + 2) return;
    const pager = document.createElement('div');
    pager.className = 'pager';
    pager.innerHTML = '<button type="button" data-trang="-1">‹ Trước</button><span></span><button type="button" data-trang="1">Sau ›</button>';
    bag.after(pager);
    const cot = getComputedStyle(bag).gridTemplateColumns.split(' ').length;
    const hang = o[cot] ? o[cot].offsetTop - o[0].offsetTop : o[0].offsetHeight;
    const moi = cot * Math.max(1, Math.floor((bag.clientHeight - o[0].offsetHeight) / hang) + 1);
    const so = Math.ceil(o.length / moi);
    trang = Math.min(Math.max(0, trang), so - 1);
    o.forEach((b, i) => { b.hidden = Math.floor(i / moi) !== trang; });
    pager.querySelector('span').textContent = `${trang + 1}/${so}`;
    pager.firstChild.disabled = !trang;
    pager.lastChild.disabled = trang === so - 1;
  }
  addEventListener('resize', () => { if (!$k('#kho').hidden) chiaTrang(); });

  async function doForge() {
    if (busy || !picked) return;
    busy = true; note = '';
    $k('#anvil [data-forge]').disabled = true;
    $k('#anvil .bench').classList.add('spin');
    await new Promise(r => setTimeout(r, 1100));
    const done = forge(picked);
    busy = false;
    if (done) {
      note = done.ok
        ? `<span class="win">✨ Thành công! ${GEMS[done.kind].name} cấp ${done.level}: ${info(done.kind, done.level)}</span>`
        : '<span class="fail">💔 Xịt rồi! Mất 2 viên.</span>';
      if (done.ok) picked = id(done.kind, done.level);
      $k('#kho').classList.remove('ok', 'ko'); void $k('#kho').offsetWidth;
      $k('#kho').classList.add(done.ok ? 'ok' : 'ko');
    }
    draw();
  }

  function open(who) {
    hero = who || HEROES[current].id;
    tab = 'socket'; picked = null; note = '';
    document.body.classList.add('stocking');
    $k('#kho').hidden = false;
    draw();
    scrollTo(0, 0);
  }
  let onClose = null;
  function close() {
    $k('#kho').hidden = true;
    $k('#kho').classList.remove('ok', 'ko');
    document.body.classList.remove('stocking');
    const next = onClose;
    onClose = null;
    next?.();
  }

  $k('#open-kho').onclick = () => open();
  $k('#kho').onclick = e => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    const d = b.dataset;
    if (d.close !== undefined) return close();
    if (busy) return;
    if (d.trang) trang += +d.trang;
    else if (d.tab) { tab = d.tab; picked = null; note = ''; trang = 0; }
    else if (d.hero) { hero = d.hero; note = ''; }
    else if (d.on) {
      const { kind, level } = parse(d.on);
      note = socket(hero, d.on) ? `Đã khảm ${GEMS[kind].name} cấp ${level}.` : 'Hết ô trống: gỡ một viên trước đã.';
    }
    else if (d.off !== undefined) { unsocket(hero, +d.off); note = 'Đã gỡ ngọc về kho.'; }
    else if (d.pick) { picked = d.pick; note = ''; }
    else if (d.forge !== undefined) return doForge();
    else if (d.autosocket !== undefined) note = autoSocket(hero) ? 'Đã khảm bộ ngọc tốt nhất đang có.' : 'Kho chưa có ngọc nào.';
    else if (d.autoforge !== undefined) {
      const r = autoForge();
      picked = null;
      note = `<span class="${r.win ? 'win' : 'fail'}">Đã ép ${r.win + r.fail} lượt: ${r.win} thành công, ${r.fail} xịt.</span>`;
    }
    draw();
  };

  return {
    GEMS, SOCKETS, stat, orb, info, forge, reward, ruong, tang, socket, unsocket, autoSocket, autoForge,
    equipped: who => worn(who).map(parse),
    open: (who, then) => { onClose = then || null; open(who); },
    peek: () => data,
  };
})();
