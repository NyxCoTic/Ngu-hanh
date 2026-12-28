// Hướng dẫn trận đầu, lời nhắc khi gặp cơ chế mới, và Tháp Ngũ Hành (5 tháp × 20 màn).
window.LEO = (() => {
  const $ = s => document.querySelector(s);
  const B = () => window.battle;
  const load = (key, or) => { try { return JSON.parse(localStorage.getItem(key)) ?? or; } catch { return or; } };
  const store = (key, v) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* không lưu được */ } };
  // qua màn thì xen quảng cáo nếu đang chạy trên cổng game
  const after = fn => (window.CG?.ad ?? (f => f()))(fn);

  /* ---------- lời chỉ dẫn: chữ nổi ngay trên bàn đá ---------- */
  let note = null, hand = null, noteTimer = 0;
  function show(html, buttons = [], ms = 0) {
    hide();
    note = document.createElement('div');
    note.id = 'leo-note';
    note.innerHTML = `<p>${html}</p>`;
    for (const [label, fn] of buttons) {
      const b = document.createElement('button');
      b.textContent = label;
      b.onclick = fn;
      note.appendChild(b);
    }
    $('#battle').appendChild(note);
    // bảng tóm tắt đầu màn đã ghi số lượt nên được đè lên chỗ dòng đếm lượt (tạm ẩn)
    const dem = !note.querySelector('.man') && $('#leo-left')?.getBoundingClientRect().top;
    const top = Math.min($('.board-wrap').getBoundingClientRect().top, dem || 9999);
    note.style.top = Math.max(4, top - note.offsetHeight - 4) + 'px';
    if (ms) noteTimer = setTimeout(hide, ms);
  }
  function hide() {
    clearTimeout(noteTimer);
    note?.remove();
    note = null;
  }
  // bàn tay chỉ: kéo từ `a` sang `b`, hoặc nhấp tại chỗ
  function point(a, b) {
    unpoint();
    const mid = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
    const [x, y] = mid(a), [x2, y2] = b ? mid(b) : [x, y - 10];
    hand = document.createElement('div');
    hand.id = 'leo-hand';
    hand.textContent = '👆';
    hand.style.left = x + 'px';
    hand.style.top = y + 'px';
    $('#battle').appendChild(hand);
    hand.animate([{ translate: '0 0' }, { translate: `${x2 - x}px ${y2 - y}px` }], { duration: 900, iterations: Infinity, easing: 'ease-in-out' });
    a.classList.add('leo-glow');
    b?.classList.add('leo-glow');
  }
  function unpoint() {
    hand?.remove();
    hand = null;
    document.querySelectorAll('.leo-glow').forEach(el => el.classList.remove('leo-glow'));
  }

  /* ---------- hướng dẫn trận đầu ---------- */
  let tut = null;
  const SPOT = [[3, 0], [3, 1], [3, 2], [4, 2]]; // đổi (4,2) lên (3,2) thì thành 3 viên loại `t`
  function rig(t) {
    const b = B(), G = b.G, types = ['kim', 'moc', 'thuy', 'hoa', 'tho'].filter(x => x !== t);
    const other = () => types[Math.floor(Math.random() * types.length)];
    const set = (x, type) => { x.t = type; x.fire = x.rock = null; b.paint(x); };
    const fixed = new Set([...SPOT, [3, 3]].map(([r, c]) => G.grid[r][c]));
    set(G.grid[3][0], t); set(G.grid[3][1], t); set(G.grid[4][2], t); set(G.grid[3][2], other()); set(G.grid[3][3], other()); // ô bên cạnh khác loại: đúng 3 viên, không thành 4
    for (let tries = 0; tries < 60; tries++) {
      const runs = b.findRuns();
      if (!runs.length) break;
      for (const run of runs) { const x = run.find(y => !fixed.has(y)); if (x) set(x, other()); }
    }
  }
  const isSpot = (a, b) => [a, b].every(x => x.c === 2 && (x.r === 3 || x.r === 4));
  const me = () => B().G[B().G.my];
  const STEPS = [
    { say: () => 'Kéo viên <b>kiếm</b> lên để xếp 3 viên. Kiếm là đòn đánh.',
      setup: () => rig('kiem'), target: () => [B().G.grid[4][2].el, B().G.grid[3][2].el],
      allow: (kind, a, b) => kind === 'move' && isSpot(a, b), done: s => s.moved },
    { say: () => 'Ghép đá <b>đúng hệ của bạn</b> để tích <b>Nộ</b>.',
      setup: () => rig(me().el), target: () => [B().G.grid[4][2].el, B().G.grid[3][2].el],
      allow: (kind, a, b) => kind === 'move' && isSpot(a, b), done: s => s.moved },
    { say: () => 'Đủ mana rồi. Bấm <b>chiêu nhỏ</b> bên trái.',
      setup: s => { me().mana = B().SKILLS[me().el].cost; me().sealed = me().daze = 0; s.mana = me().mana; }, target: () => [$('#skill')],
      allow: kind => kind === 'skill', done: s => me().mana < s.mana },
    { say: () => 'Nộ đã đầy. Bấm <b>tuyệt chiêu</b> ở giữa, rồi làm theo chỉ dẫn trên cùng.',
      setup: () => { me().nu = B().TUNE.nuFull; me().daze = 0; }, target: () => [$('#ult')],
      allow: kind => kind === 'ult', done: () => me().nu < B().TUNE.nuFull },
  ];
  const idle = G => !G.busy && !G.aiming && !G.duel && !G.pending && G.turn === G.my && $('#modal').hidden;
  function teach(heroId) {
    const b = B(), hero = byId(heroId);
    const foe = HEROES.find(h => h.id === hero.beats);
    b.start(heroId, foe.id, { levels: { me: 'easy', foe: 'easy' } });
    const G = b.G;
    const t = tut = { round: G.round, i: 0, step: null, aimMs: b.TUNE.aimMs };
    G.tut = true;
    b.TUNE.aimMs = 30000; // đang học thì cho nhiều giờ chọn chỗ
    G.gate = (kind, a, c) => {
      const ok = !!t.step && STEPS[t.i].allow(kind, a, c);
      if (ok && kind === 'move') t.step.moved = true;
      return ok;
    };
    const skip = document.createElement('button');
    skip.id = 'leo-skip';
    skip.textContent = 'Bỏ qua ⏭';
    skip.onclick = () => { finishTeach(); b.leave(); b.chooseFoe(heroId); };
    $('#battle').appendChild(skip);
    t.timer = setInterval(tickTeach, 200);
  }
  function tickTeach() {
    const t = tut, G = B().G;
    if (!t) return;
    if (G.round !== t.round || G.over) return finishTeach(); // rời trận giữa chừng
    $('#leo-skip').hidden = !!G.aiming; // đang chọn chỗ đánh thì nhường chỗ cho bảng chỉ dẫn
    if (G.aiming) { unpoint(); hide(); if (t.step) t.step.aimed = true; return; }
    if (!idle(G)) { if (hand) unpoint(); return; }
    const step = STEPS[t.i];
    if (t.step && step.done(t.step)) { t.step = null; t.i++; unpoint(); hide(); t.wait = Date.now() + 700; return; }
    if (t.wait > Date.now()) return;
    // trong lúc học, đối thủ không tung chiêu, không có rương và tranh đoạt chen vào
    const foe = G[G.my === 'me' ? 'foe' : 'me'];
    foe.nu = foe.mana = foe.mom = 0;
    me().mom = 0;
    G.chestAt = G.clock + 99;
    if (!STEPS[t.i]) return finishTeach(true);
    if (!t.step) {
      t.step = {};
      STEPS[t.i].setup(t.step);
      B().hud();
      show(STEPS[t.i].say());
      point(...STEPS[t.i].target());
    } else if (!hand || t.step.aimed) {
      t.step.aimed = false;
      show(STEPS[t.i].say());
      point(...STEPS[t.i].target());
    }
  }
  function finishTeach(passed) {
    const t = tut;
    if (!t) return;
    tut = null;
    clearInterval(t.timer);
    const b = B();
    b.TUNE.aimMs = t.aimMs;
    b.G.tut = false;
    b.G.gate = null;
    b.G.chestAt = b.G.clock + b.TUNE.chestFirst;
    $('#leo-skip')?.remove();
    unpoint();
    hide();
    store('nguhanh.daHoc', 1);
    if (passed) graduate(b);
  }
  // học xong: cho lối ra đi tạo phòng chơi với bạn, hoặc đánh nốt trận này
  function graduate(b) {
    const hero = b.G[b.G.my].id, round = b.G.round;
    show('Bạn đã nắm cách chơi!', [
      ['🤝 Chơi với bạn', () => { hide(); b.leave(); b.roomMenu(hero); }],
      ['⚔ Đánh tiếp', hide],
    ]);
    const watch = setInterval(() => {
      if (b.G.round !== round || b.G.over || !note) { clearInterval(watch); if (b.G.round !== round || b.G.over) hide(); }
    }, 300);
  }
  // bấm "Vào trận" lần đầu thì vào thẳng bài học
  function first(heroId) {
    if (load('nguhanh.daHoc', 0)) return false;
    teach(heroId);
    return true;
  }

  /* ---------- nhắc khi lần đầu gặp một cơ chế ---------- */
  const TIPS = {
    chest: '🎁 <b>Rương báu</b>: lượt sau, ghép đá ngay cạnh rương để mở.',
    duel: '⚡ <b>Tranh đoạt</b>: ghép thật nhanh, ai nhiều kiếm hơn thì chém.',
    guard: '🛡️ Đối thủ <b>dựng khiên</b>: ghép 4 kiếm trở lên để phá.',
  };
  const seen = load('nguhanh.nhac', {});
  function tip(key) {
    const G = B()?.G;
    if (!G || tut || G.watch || !G.speed || seen[key]) return;
    seen[key] = 1;
    store('nguhanh.nhac', seen);
    show(TIPS[key], [], 5000);
  }

  /* ---------- Tháp Ngũ Hành: 5 tháp, mỗi tháp 20 màn ---------- */
  // Thứ tự theo vòng tương sinh, bắt đầu từ Kim. `add` là luật có từ màn đầu, `deep` thêm vào nửa trên.
  const TOWERS = [
    { el: 'kim', name: 'Tháp Kim', tint: '#4a5578', title: 'Kim Kiếm Khách', add: ['giap'], deep: [] },
    { el: 'thuy', name: 'Tháp Thủy', tint: '#1f4f7a', title: 'Thủy Long Sứ', add: ['gap'], deep: ['giap'] },
    { el: 'moc', name: 'Tháp Mộc', tint: '#1f6a3a', title: 'Thanh Mộc Hiền Giả', add: ['hoi'], deep: ['gap'] },
    { el: 'hoa', name: 'Tháp Hỏa', tint: '#7a2f1f', title: 'Liệt Hỏa Chiến Thần', add: ['lua'], deep: ['hoi'] },
    { el: 'tho', name: 'Tháp Thổ', tint: '#7a5a24', title: 'Đại Địa Tôn Giả', add: ['da'], deep: ['giap', 'phong'] },
  ];
  const PER = 20, COUNT = TOWERS.length * PER, CHESTS = [30, 45, 60];
  const SUPREME = 'Ngũ Hành Chí Tôn', PERFECT = 'Thiên Hạ Đệ Nhất', CHAMPION = 'Vô Địch Thiên Hạ'; // Vô Địch: thắng màn 100, được đánh thẳng
  const RULES = {
    giap: '🛡️ Địch giáp dày, mỗi lượt đắp thêm',
    hoi: '🌿 Địch tự hồi máu',
    lua: '🔥 Bàn gài lửa, ghép trúng mất máu',
    da: '🗿 Đá hoá cứng, không đổi chỗ được',
    gap: '⏳ Mỗi lượt ít giây hơn',
    phong: '🔒 Chiêu nhỏ của bạn bị phong',
    qua: '🎁 Hộp quà: ghép cạnh hộp để mở, coi chừng bẫy',
    bang: '🧊 Ô băng: không kéo được, ghép trúng để phá',
    bom: '💣 Bom: phá trong 3 lượt, không thì nổ',
  };
  // bản rút gọn cho lời chỉ dẫn đầu màn: xếp ngang một hai dòng, không trèo lên khung avatar
  const NGAN = { giap: '🛡️ Giáp dày', hoi: '🌿 Hồi máu', lua: '🔥 Bàn gài lửa', da: '🗿 Đá khoá cứng', gap: '⏳ Ít giây',
    phong: '🔒 Phong chiêu nhỏ', qua: '🎁 Hộp quà', bang: '🧊 Ô băng', bom: '💣 Bom nổ chậm' };
  // Cân bằng nằm cả ở đây: máu địch, độ tinh khôn và số lượt đổi dần qua 100 màn.
  const CLIMB = {
    hp: 0.6, hpUp: 0.45, hpBoss: 0.08, hpBossUp: 0.015, hpCuoi: 0.66, // máu địch so với máu gốc; `Cuoi` là phần thêm riêng cho màn 100
    armor: 2, armorUp: 14, // giáp tối đa cộng thêm
    mana: 2, manaUp: 10,   // mana tối đa cộng thêm, vào trận đầy
    nuMul: 0.25,           // ghép đá hệ mình được nhiều nộ hơn, tới +25% ở màn cuối
    smart: 0.08, smartStep: 0.0095, limit: 31, limitStep: 0.08,
    giua: 0.45, // máu địch cộng thêm cho đoạn giữa tháp (từ màn 10), tắt dần tới màn 65
    khon: 0.3, // máy đoạn giữa tháp khôn thêm, cùng nhịp với `giua`
  };
  // 0 ở 9 màn đầu, đủ 1 từ khoảng màn 20 tới 50, rồi tắt ở màn 65: các màn cuối giữ nguyên
  const doanGiua = i => i < 9 ? 0 : i <= 49 ? Math.min(1, (i - 5) / 14) : Math.max(0, (64 - i) / 15);
  const ELS = ['kim', 'moc', 'thuy', 'hoa', 'tho'];
  // Dạng bàn: 1 là ô chơi được, 0 là ô khoét
  const SHAPES = {
    thap: ['Bàn chữ thập', '0011100 0011100 1111111 1111111 1111111 0011100 0011100'],
    cuong: ['Bàn kim cương', '0001000 0011100 0111110 1111111 0111110 0011100 0001000'],
    dao: ['Bàn hai đảo', '1110111 1110111 1110111 1110111 1110111 1110111 1110111'],
    vong: ['Bàn vòng tròn', '0111110 1111111 1100011 1100011 1100011 1111111 0111110'],
  };
  const holesOf = key => key ? [...SHAPES[key][1].replace(/ /g, '')].flatMap((v, n) => v === '0' ? [n] : []) : [];
  // Tháp Kim chơi thử: mỗi màn [dạng bàn, cơ chế: q = hộp quà, b = ô băng, m = bom]
  const KIM = [[], [], [], [], [], [], [], [], [], ['cuong', 'qb'],
    ['dao', 'm'], ['dao', 'b'], ['dao', 'q'], ['', 'bm'], ['vong', 'qbm'], ['vong', 'm'], ['vong', 'qb'], ['thap', 'bm'], ['cuong', 'qm'], ['vong', 'qbm']];
  // Chiêu khủng của địch, mỗi tháp 4 trùm (màn 5, 10, 15, 20), mạnh dần từ tháp đầu tới tháp cuối.
  const TRUM = [
    ['vankiem', 'songthan', 'diachan', 'phuong'],
    ['songthan', 'diachan', 'bangphong', 'runggai'],
    ['diachan', 'bangphong', 'saobang', 'hoden'],
    ['bangphong', 'phuong', 'saobang', 'thienloi'],
    ['hoden', 'thienloi', 'saobang', 'rong'],
  ];
  // Màn thường cũng có chiêu từ tháp 3 (nửa trên): mượn chiêu của trùm đầu tháp.
  const megaAt = (c, k) => k % 5 === 4 ? TRUM[c][(k - 4) / 5] : c >= 2 && k >= 10 ? TRUM[c][0] : null;
  const tenChieu = id => { const m = window.MANH.CHIEU.find(s => s.id === id); return `${m.icon} ${m.name}`; };
  // Mở dần: màn đầu chỉ ghép đá và tuyệt chiêu, mỗi vài màn mở thêm một thứ. Ai bấm "Đã biết chơi" thì mở hết.
  const MO = [[2, ['giap', 'mana', 'chieu'], '🛡️ Mới: <b>giáp</b>, <b>mana</b> và <b>chiêu nhỏ</b> bên trái.'],
    [4, ['duel'], '⚡ Mới: thanh <b>Khí thế</b> đầy thì hai bên tranh đoạt.'],
    [6, ['don'], '✋ Mới: <b>Dựng khiên</b> để đỡ đòn mạnh.'],
    [9, ['ruong'], '🎁 Mới: <b>rương báu</b> và các bàn đá đặc biệt.']];
  const quen = () => load('nguhanh.quen', 0);
  const khoaAt = i => quen() ? {} : Object.fromEntries(MO.filter(([tu]) => i < tu).flatMap(([, keys]) => keys).map(k => [k, true]));
  function stageAt(i) {
    const c = Math.floor(i / PER), k = i % PER, boss = k % 5 === 4, t = TOWERS[c];
    // tháp đầu cho làm quen 3 màn chưa có luật riêng
    const has = new Set(c === 0 && k < 3 ? [] : [...t.add, ...(k >= 10 ? t.deep : [])]);
    const deep = k / (PER - 1); // càng lên cao luật càng gắt
    const cao = i / (COUNT - 1), cuoi = i === COUNT - 1; // 0 ở màn đầu tiên, 1 ở màn 100
    const [shape = '', extra = ''] = c === 0 ? KIM[k] : [];
    const khoa = khoaAt(i);
    if (khoa.giap) has.delete('giap');
    const f = {
      i, c, k, boss, rules: [...has, ...[['q', 'qua'], ['b', 'bang'], ['m', 'bom']].filter(([x]) => extra.includes(x)).map(x => x[1])],
      shape: shape ? SHAPES[shape][0] : '', dang: shape, holes: holesOf(shape),
      gift: extra.includes('q') ? (boss ? 2 : 1) : 0, ice: extra.includes('b') ? (boss ? 4 : 3) : 0, bomb: extra.includes('m') ? (boss ? 2 : 1) : 0,
      el: !boss && k % 4 === 2 ? ELS[(c + 1 + Math.floor(k / 4)) % 5] : t.el, // thỉnh thoảng có khách hệ khác
      hp: CLIMB.hp + cao * CLIMB.hpUp + (boss ? CLIMB.hpBoss + c * CLIMB.hpBossUp : 0) + (cuoi ? CLIMB.hpCuoi : 0)
        + CLIMB.giua * doanGiua(i),
      lv: { smart: Math.min(1, CLIMB.smart + i * CLIMB.smartStep + CLIMB.khon * doanGiua(i)), skill: Math.min(0.9, 0.1 + i * 0.008 + CLIMB.khon * doanGiua(i)),
        guard: Math.min(0.55, 0.02 + i * 0.005 + CLIMB.khon * doanGiua(i) / 2), duel: 1.5 + i * 0.025 + 2 * CLIMB.khon * doanGiua(i) },
      limit: Math.round(CLIMB.limit - i * CLIMB.limitStep) - (boss ? 1 : 0),
      turnMs: has.has('gap') ? Math.round(20000 - deep * 9000) : 30000,
      sockets: i < 20 ? 0 : Math.min(3, Math.floor(i / 25)), gem: 1 + Math.floor(i / 30),
      armor: Math.round(CLIMB.armor + cao * CLIMB.armorUp) + (has.has('giap') ? Math.round(12 + deep * 18) : 0) + (cuoi ? 4 : 0),
      armorUp: Math.floor(c / 2) + (has.has('giap') ? (boss ? 4 : 2) : 0) , // giáp đắp lại mỗi lượt
      mana: Math.round(CLIMB.mana + cao * CLIMB.manaUp) + (cuoi ? 2 : 0),
      nuMul: 1 + CLIMB.nuMul * cao,
      nuUp: [0, 0, 0, 0, 1][c], // nộ tự tích mỗi lượt
      regen: has.has('hoi') ? Math.round(3 + deep * 3) : 0,
      fire: has.has('lua') ? 3 : 0, fireMore: has.has('lua') ? (boss ? 3 : 2) : 0,
      rock: has.has('da') ? 2 + Math.round(deep * 2) : 0,
      noSkill: has.has('phong'),
      mega: i < 9 ? null : megaAt(c, k),
      khoa,
      megaNu: boss ? 2 + c : 0, // nộ có sẵn khi vào trận
      megaHam: cuoi ? 1 : 0.4 + 0.5 * cao, // đầy nộ thì bao nhiêu phần trăm tung ngay
      megaLuc: 0.35 + 0.25 * cao, // sát thương chiêu của địch: khoảng 1/3 sức ở màn đầu, 60% ở màn cuối
    };
    if (khoa.giap) f.armor = f.armorUp = 0;
    if (khoa.mana) f.mana = 0;
    return f;
  }
  const progress = () => load('nguhanh.nguthap', {});
  const starsIn = (p, c) => Array.from({ length: PER }, (_, k) => p[c * PER + k] || 0).reduce((a, n) => a + n, 0);
  const cleared = (p, c) => Array.from({ length: PER }, (_, k) => p[c * PER + k]).filter(Boolean).length;
  const open = (p, c) => c === 0 || !!p[c * PER - 1];
  const stars = n => '★'.repeat(n) + '☆'.repeat(3 - n);
  // danh hiệu cao nhất đang có
  function title(p = progress()) {
    if (TOWERS.every((_, c) => starsIn(p, c) === PER * 3)) return PERFECT;
    const done = TOWERS.filter((_, c) => p[c * PER + PER - 1]);
    return done.length === TOWERS.length ? SUPREME : p[COUNT - 1] ? CHAMPION : done.at(-1)?.title || '';
  }
  const sow = (key, n) => {
    const b = B(), pool = b.G.grid.flat().filter(x => x && !x.fire && !x.rock && !x.ice && !x.bomb && x.t !== 'ruong' && x.t !== 'qua');
    for (let k = 0; k < n && pool.length; k++) {
      const x = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
      x[key] = 'foe';
      b.mark(x);
    }
  };
  // rải thêm cơ chế lên đá thường cho đủ số lượng của màn
  const plain = x => x && !x.fire && !x.rock && !x.ice && !x.bomb && x.t !== 'ruong' && x.t !== 'qua';
  function fill(kind, max, most = max) {
    const b = B(), all = b.G.grid.flat().filter(Boolean);
    const have = all.filter(x => kind === 'qua' ? x.t === 'qua' : x[kind]).length;
    const pool = all.filter(x => plain(x) && (kind !== 'qua' || (x.r >= 1 && x.r <= 5)));
    for (let k = 0; k < Math.min(most, max - have) && pool.length; k++) {
      const x = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
      if (kind === 'qua') { x.t = 'qua'; b.paint(x); continue; }
      x[kind] = kind === 'bomb' ? 3 : true;
      b.mark(x);
    }
  }
  // sau khi bày bàn
  function setup(f) {
    const G = B().G, v = G.foe;
    v.armorCap += f.armor; v.armor = v.armorCap; // càng lên cao địch càng dày giáp, nhiều mana
    v.manaCap += f.mana; v.mana = v.manaCap;
    if (f.fire) sow('fire', f.fire);
    G.floorTurns = 0;
    if (f.mega) v.nu = f.megaNu;
    if (f.gift) fill('qua', f.gift);
    if (f.ice) fill('ice', f.ice);
    if (f.bomb) fill('bomb', f.bomb);
    B().ensureMove();
    left(f);
    B().hud();
  }
  // số lượt còn lại, chữ nhỏ ngay trên bàn
  function left(f) {
    $('#leo-left')?.remove();
    if (!f.limit) return;
    const el = document.createElement('div');
    el.id = 'leo-left';
    const n = Math.max(0, f.limit - B().G.floorTurns);
    el.textContent = `⌛ Còn ${n} lượt${f.mega ? ` · ⚠️ ${tenChieu(f.mega)}` : ''}`;
    el.classList.toggle('low', n <= 3);
    $('.board-wrap').appendChild(el);
  }
  // đầu mỗi lượt
  function turn(side, f) {
    const G = B().G, v = G.foe;
    if (side === 'foe') {
      if (f.armorUp) v.armor = Math.min(v.armorCap, v.armor + f.armorUp);
      if (f.nuUp) v.nu = Math.min(B().TUNE.nuFull, v.nu + f.nuUp);
      if (f.regen && !v.noheal) v.hp = Math.min(v.max, v.hp + f.regen);
      return;
    }
    G.floorTurns++;
    left(f);
    if (f.limit && G.floorTurns >= f.limit) { G.outOfTurns = true; G.me.hp = 0; return; }
    if (f.fireMore && G.floorTurns % 3 === 0) sow('fire', f.fireMore);
    if (f.rock) sow('rock', f.rock);
    if (f.gift && G.floorTurns % 4 === 2) fill('qua', f.gift, 1);
    if (f.ice && G.floorTurns % 4 === 0) fill('ice', f.ice, 2);
    if (f.bomb && G.floorTurns % 4 === 1) fill('bomb', f.bomb, 1);
  }
  // kết trận: trả về nội dung và nút cho bảng kết quả
  function result(win, f, heroId) {
    const b = B(), G = b.G, p = progress(), t = TOWERS[f.c], par = Math.round(f.limit * 0.6), n = f.k + 1;
    let body = '';
    if (win) {
      const earned = 1 + (G.me.hp * 2 >= G.me.max ? 1 : 0) + (G.floorTurns < par ? 1 : 0);
      const first = !p[f.i], was = starsIn(p, f.c), had = title(p);
      if (earned > (p[f.i] || 0)) { p[f.i] = earned; store('nguhanh.nguthap', p); }
      body += `<p class="leo-stars">${stars(earned)}</p><img class="cut mung" src="ui/moi/nv-${heroId}.webp" alt=""><p><small>★ Thắng · ★ Còn từ nửa máu · ★ Xong trong ${par} lượt</small></p>`;
      // quà: qua màn lần đầu, trùm gấp đôi, đỉnh tháp gấp ba; thêm rương khi đủ mốc sao
      const chests = CHESTS.filter(m => was < m && starsIn(p, f.c) >= m).length;
      const count = (first ? (f.k === PER - 1 ? 3 : f.boss ? 2 : 1) : 0) + chests * 2;
      if (chests) body += `<p>🎁 <b>Mở rương sao của ${t.name}!</b></p>`;
      if (count) {
        const loot = Array.from({ length: count * (window.TROLUC?.x2() ? 2 : 1) }, () => Kho.reward(true)).flat();
        body += `<p><b>Phần thưởng:</b></p><div class="gear leo-loot">${loot.map(d => `<div>${Kho.orb(d.kind, d.level)}<small>${Kho.GEMS[d.kind].name}</small></div>`).join('')}</div>`;
      }
      if (title(p) !== had) body += `<p class="leo-title">Danh hiệu mới<b class="hieu">${title(p)}</b></p>`;
    } else body += `<p>${G.outOfTurns ? 'Hết lượt mà địch vẫn còn đứng. ' : ''}Chưa qua được. Thử đổi nhân vật khắc hệ địch và tính kỹ từng nước.</p>`;
    const again = () => after(() => conquer(heroId, f.i));
    const next = () => after(() => conquer(heroId, f.i + 1));
    const ic = (n, text) => `<img src="ui/moi/ic-${n}.webp" alt=""><span>${text}</span>`;
    const buttons = [
      win && f.k < PER - 1 ? [ic('kiem', `Lên màn ${n + 1} ›`), next, 'go'] : win ? [ic('thap', 'Sang tháp khác ›'), () => after(() => towers(heroId)), 'go'] : [ic('kiem', 'Đánh lại'), again, 'go'],
      [ic('thap', 'Về tháp'), () => after(() => open(progress(), f.c) ? tower(heroId, f.c) : towers(heroId)), 'go'],
      [ic('tuong', 'Chọn nhân vật'), b.leave, 'go'],
    ];
    return { title: win ? `Qua màn ${n}!` : 'Thất bại', body, buttons };
  }

  /* ---------- các màn hình chọn tháp, chọn màn ---------- */
  const unworld = () => $('#leo-map')?.remove();
  function screen(head, got, inner, back, scene = 'chon') {
    unworld();
    const map = document.createElement('div');
    map.id = 'leo-map';
    map.style.backgroundImage = `url(${scene === 'chon' ? 'ui/moi/nen-chinh' : `ui/thap/nen-${scene}`}.webp)`;
    map.innerHTML = `<header><button type="button" class="back">‹ Về</button><h3>${head}</h3><span>${got} ★</span></header><div class="scroll">${inner}</div>`;
    map.querySelector('.back').onclick = () => { unworld(); back(); };
    document.body.appendChild(map);
    return map;
  }
  function towers(heroId) {
    const b = B(), p = progress(), mine = title(p);
    // 5 tháp đứng giữa cảnh, chạm vào tháp để leo
    const isles = TOWERS.map((t, c) => {
      const got = !!p[c * PER + PER - 1], shut = !open(p, c);
      return `<button type="button" class="isle i-${t.el}${shut ? ' shut' : ''}" data-c="${c}">
        <img src="ui/thap/cum-${t.el}.webp" alt=""><b>${shut ? '🔒 ' : got ? '🏅 ' : ''}${t.name}</b><small>${starsIn(p, c)}/${PER * 3} ★ · ${cleared(p, c)}/${PER} màn</small></button>`;
    }).join('');
    const all = TOWERS.reduce((sum, _, c) => sum + starsIn(p, c), 0);
    const map = screen('Tháp Ngũ Hành', `${all}/${COUNT * 3}`, `<div class="isles">
      <p class="leo-title">${mine ? `Danh hiệu của bạn<b>${mine}</b>` : 'Chinh phục đỉnh tháp để nhận danh hiệu'}</p><div class="sea">${isles}</div>
      <button type="button" class="thach">👑 ${p[COUNT - 1] ? 'Đấu lại màn 100' : `Thách đấu ngay màn 100<small>Thắng là nhận danh hiệu ${CHAMPION}</small>`}</button>
      <button type="button" class="thach troluc">🎁 Quà & Trợ lực</button>
      <p class="goal">Qua cả 5 tháp: <b>${SUPREME}</b><br>Đủ ${COUNT * 3} ★: <b>${PERFECT}</b></p></div>`, () => b.chooseFoe(heroId));
    map.querySelector('.thach').onclick = () => conquer(heroId, COUNT - 1);
    map.querySelector('.troluc').onclick = () => window.TROLUC.open();
    // mỗi ngày tự mở bảng quà một lần
    const hom = new Date().toLocaleDateString('sv');
    if (window.NGAY?.cho() && load('nguhanh.daHien', '') !== hom) { store('nguhanh.daHien', hom); window.TROLUC.open(); }
    map.querySelector('.isles').onclick = e => {
      const isle = e.target.closest('.isle');
      if (isle && !isle.classList.contains('shut')) tower(heroId, +isle.dataset.c);
    };
  }
  function tower(heroId, c) {
    const p = progress(), t = TOWERS[c], STEP = 74, height = PER * STEP + 130;
    let top = 0;
    while (top < PER - 1 && p[c * PER + top]) top++;
    const xOf = k => 50 + Math.sin(k * 0.9) * 30, yOf = k => height - 70 - k * STEP; // đi từ dưới lên
    const road = Array.from({ length: PER }, (_, k) => `${k ? 'L' : 'M'}${xOf(k).toFixed(1)} ${yOf(k)}`).join(' ');
    const nodes = Array.from({ length: PER }, (_, k) => {
      const got = p[c * PER + k], boss = k % 5 === 4;
      return `<button type="button" data-i="${c * PER + k}" class="node${got ? ' done' : ''}${k === top ? ' next' : ''}${k > top ? ' shut' : ''}${boss ? ' boss' : ''}" style="left:${xOf(k)}%;top:${yOf(k)}px" aria-label="Màn ${k + 1}"><b>${k + 1}</b><small>${got ? stars(got) : k > top ? '🔒' : ''}</small></button>`;
    }).join('');
    const got = starsIn(p, c);
    const chest = CHESTS.find(m => got < m);
    const map = screen(t.name, `${got}/${PER * 3}`, `<div class="sky" style="height:${height}px"><svg viewBox="0 0 100 ${height}" preserveAspectRatio="none"><path d="${road}"/></svg>${nodes}</div>`, () => towers(heroId), t.el);
    if (chest) map.querySelector('header').insertAdjacentHTML('afterend', `<p class="chest">🎁 Còn ${chest - got} ★ nữa để mở rương</p>`);
    map.querySelector('.sky').onclick = e => {
      const node = e.target.closest('.node');
      if (node && !node.classList.contains('shut')) conquer(heroId, +node.dataset.i);
    };
    const scroller = map.querySelector('.scroll');
    scroller.scrollTop = yOf(top) - scroller.clientHeight * 0.6;
  }
  function conquer(heroId, i) {
    const b = B(), f = stageAt(i), t = TOWERS[f.c];
    unworld();
    Object.assign(b.LEVELS.tower, { name: `Màn ${f.k + 1}`, icon: '🗼', note: t.name }, f.lv);
    b.start(heroId, f.el, { floor: f });
    // không còn bảng trước trận: luật của màn hiện ngay trên bàn
    const moi = quen() ? '' : i === 0 ? '<br>Ghép đá để hạ địch. Đầy nộ thì bấm <b>tuyệt chiêu</b>.' : MO.find(([tu]) => tu === i) ? `<br>${MO.find(([tu]) => tu === i)[2]}` : '';
    const boQua = !quen() && i < 9 ? [['Đã biết chơi · mở hết', () => { store('nguhanh.quen', 1); b.leave(); conquer(heroId, i); }]] : [];
    const the = [f.mega && `<b>⚠️ ${tenChieu(f.mega)}</b>`, f.shape && `🧩 ${f.shape}`, ...(moi ? [] : f.rules.map(r => NGAN[r]))].filter(Boolean);
    // màn vừa mở cơ chế mới thì chỉ nói cơ chế đó (số lượt đã có ở dòng đếm lượt)
    const dau = `<b>Màn ${f.k + 1}${f.boss ? ' · Trùm' : ''}</b> · hạ địch trong <b>${f.limit} lượt</b>`;
    const than = moi ? moi.replace('<br>', '') : `${dau}${the.length ? `<span class="the">${the.map(x => `<i>${x}</i>`).join('')}</span>` : ''}`;
    show(`<span class="man">${than}</span>`, boQua, moi ? 9000 : 5000);
  }

  return { count: () => { const f = B().G.floor; if (f) left(f); }, first, teach, tip, towers, tower, conquer, stageAt, title, setup, turn, result, hide, CLIMB };
})();
