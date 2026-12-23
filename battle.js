// Trận đấu ghép 3 theo lượt: hai bên tranh đá trên cùng một bàn.
// Cơ chế: đầy mana thì tung tuyệt chiêu hoặc Đảo Hệ, ngọc ẩn biết chạy, ngọc khảm nội tại lấy từ kho đồ (kho.js), 10 giây tranh đoạt.
(() => {
  const N = 7, FULL = 10, SWAP_TURNS = 4, HOLD_BONUS = 1.3, DUEL_MS = 10000;
  const IDS = HEROES.map(h => h.id);
  const STATS = {
    kim: { hp: 115, atk: 14, ult: 'Thiên Lôi Phạt', desc: 'Sấm sét đánh nát 2 cột, 34 sát thương xuyên giáp', icon: '⚡' },
    moc: { hp: 101, atk: 12, ult: 'Vạn Mộc Giảo Sát', desc: 'Rễ cổ thụ siết địch: 22 sát thương, hồi 35 máu, hoá 9 đá thành Mộc', icon: '🌳' },
    thuy: { hp: 126, atk: 13, ult: 'Cuồng Phong Trận', desc: 'Lốc xoáy cuốn phăng 3 hàng đá, 24 sát thương, thổi sạch mana', icon: '🌪️' },
    hoa: { hp: 87, atk: 16, ult: 'Mưa Thiên Thạch', desc: 'Thiên thạch phá tan cả bàn đá, 44 sát thương', icon: '☄️' },
    tho: { hp: 123, atk: 11, ult: 'Thái Sơn Áp Đỉnh', desc: 'Núi đá đổ xuống nghiền cả bàn: 26 sát thương, 35 giáp', icon: '⛰️' },
  };
  const RELICS = Kho.GEMS; // ngọc khảm: định nghĩa và kho đồ nằm ở kho.js
  // Cân bằng ngũ hành: ra trận gặp đúng hệ khắc mình thì được nội tại bù lại.
  // hp: thêm % máu · charge: tích mana nhanh hơn · armor: giáp đầu trận · regen: hồi máu mỗi lượt · start: mana sẵn.
  // `power` là độ mạnh của cả gói, đã dò bằng cách cho máy tự đấu hàng nghìn trận.
  const COMEBACK = {
    hoa: { name: 'Lửa Không Tắt', icon: '🔥', power: 0.99, hp: 0.1, charge: 0.5 },
    kim: { name: 'Trăm Luyện', icon: '🛡️', power: 1.01, hp: 0.1, armor: 20 },
    moc: { name: 'Sinh Sôi', icon: '🌱', power: 2.89, hp: 0.05, regen: 4 },
    thuy: { name: 'Nước Chảy Đá Mòn', icon: '🌊', power: 0.43, hp: 0.1, start: 4, charge: 0.25 },
    tho: { name: 'Vững Như Núi', icon: '⛰️', power: 1.72, hp: 0.18 },
  };
  function comebackText(id) {
    const c = COMEBACK[id], n = v => Math.round(v * c.power);
    return [c.hp && `+${n(c.hp * 100)}% máu`, c.charge && `tích mana nhanh hơn ${n(c.charge * 100)}%`,
      c.armor && `${n(c.armor)} giáp đầu trận`, c.regen && `hồi ${n(c.regen)} máu mỗi lượt`, c.start && `có sẵn ${n(c.start)} mana`].filter(Boolean).join(', ');
  }
  function comeback(u) {
    const c = COMEBACK[u.id], k = c.power;
    u.comeback = true;
    u.max = u.hp = Math.round(u.max * (1 + (c.hp || 0) * k));
    u.charge = 1 + (c.charge || 0) * k;
    u.armor = Math.min(60, Math.round((c.armor || 0) * k));
    u.regen = Math.round((c.regen || 0) * k);
    u.energy = Math.min(FULL, Math.round((c.start || 0) * k));
  }

  // Cấp độ máy. smart: xác suất đi nước tốt nhất · ahead: có tính nước đáp trả · skill: xác suất dùng tiểu chiêu
  // flip: biết đảo hệ khi lép vế · pace: 
  const LEVELS = {
    easy: { name: 'Dễ', icon: '🐣', note: 'đi nước ngẫu hứng, chậm tay', smart: 0.1, ahead: false, skill: 0.15, flip: false, duel: 3 },
    normal: { name: 'Vừa', icon: '🦊', note: 'biết chọn nước hay', smart: 0.55, ahead: false, skill: 0.4, flip: true, duel: 4.5 },
    hard: { name: 'Khó', icon: '🐉', note: 'luôn tính trước nước đáp trả', smart: 1, ahead: true, skill: 0.85, flip: true, duel: 6.5 },
  };
  let level = 'normal';
  try { level = LEVELS[localStorage.getItem('nguhanh.level')] ? localStorage.getItem('nguhanh.level') : 'normal'; } catch { /* bị chặn thì thôi */ }

  // Cân nhịp trận. duelHit/duelCap: sát thương mỗi điểm hơn khi tranh đoạt, tối đa bấy nhiêu phần máu · secondHp/secondMana: phần bù cho người đi sau.
  const TUNE = { hpMul: 4.2, duelHit: 1.2, duelCap: 0.18, rageFull: 60, secondHp: 0.08, secondMana: 2 };

  // Ngọc dùng ngay khi lật trúng.
  const SECRETS = {
    drain: { name: 'Ngọc Hút Linh', icon: '🌀' },
    shatter: { name: 'Ngọc Phá Giáp', icon: '⛏️' },
  };
  const SOCKETS = Kho.SOCKETS, HIDDEN_ON_BOARD = 1;

  // Tiểu chiêu: tốn ít mana, dùng để gài thế.
  const SKILLS = {
    kim: { name: 'Ảnh Kiếm', icon: '⚔️', cost: 6, desc: '2 đòn kế tiếp gây gấp đôi sát thương' },
    moc: { name: 'Dây Leo Trói', icon: '🌿', cost: 8, desc: 'Trói đối thủ, khiến họ mất lượt kế tiếp' },
    thuy: { name: 'Phong Ấn Ngọc', icon: '🔒', cost: 5, desc: 'Khoá toàn bộ ngọc của địch trong 3 lượt và hút 3 mana' },
    hoa: { name: 'Hỏa Lôi', icon: '💣', cost: 6, desc: 'Gài 3 bom vào đá: ai ghép trúng thì đối phương lãnh đủ, sau 3 lượt tự nổ vào địch' },
    tho: { name: 'Kim Cang Thể', icon: '🗿', cost: 6, desc: '+25 giáp và dội lại 40% sát thương trong 3 lượt' },
  };
  // Thiên biến: chuyện trời giáng, cứ vài lượt lại xảy ra một lần.
  const EVENTS = {
    moon: { name: 'Huyết Nguyệt', icon: '🌕', desc: 'Trăng máu: sát thương x1.7 và hút máu' },
    hole: { name: 'Hố Đen', icon: '🌀', desc: 'Giữa bàn đá bị nuốt chửng' },
    shine: { name: 'Bảo Ngọc Bừng Sáng', icon: '💎', desc: 'Ngọc của cả hai bên mạnh gấp đôi' },
    fate: { name: 'Càn Khôn Đảo Lộn', icon: '🎲', desc: 'Hai bên tráo mana và ngọc khảm cho nhau' },
    dragon: { name: 'Thần Long Giáng Thế', icon: '🐉', desc: 'Rồng quét một hàng và cắn kẻ đang nhiều máu hơn' },
  };
  const EVENT_EVERY = 7, BOMB_DMG = 22;

  const view = $('#battle'), board = $('#board'), fx = $('#fx'), wrap = $('.board-wrap');
  // my: bên mà máy này điều khiển ('me' = chủ phòng hoặc chơi một mình, 'foe' = khách vào phòng).
  const G = { grid: [], score: { me: 0, foe: 0 }, busy: false, over: true, round: 0, sel: null, speed: 1, duel: false, duelMs: DUEL_MS, my: 'me', net: null, pending: false };

  const sleep = ms => G.speed ? new Promise(r => setTimeout(r, ms * G.speed * (G.duel ? 0.45 : 1))) : Promise.resolve(); // tốc độ 0 để chạy thử hàng loạt
  // Ngẫu nhiên của LUẬT CHƠI. Chơi hai máy thì cả hai dùng chung hạt giống để ra kết quả y hệt nhau;
  // hiệu ứng hình và lời thoại vẫn dùng Math.random riêng.
  let random = Math.random;
  const seeded = a => () => {
    a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  const rand = n => Math.floor(random() * n);
  const pick = list => list[rand(list.length)];
  const at = (r, c) => G.grid[r]?.[c] ?? null;
  const tiles = () => G.grid.flat().filter(Boolean);
  const foeOf = side => side === 'me' ? 'foe' : 'me';
  // Chỗ ngồi trên màn hình: người cầm máy luôn ở bên trái.
  const seat = side => G.my === 'me' ? side : foeOf(side);
  const xOf = side => seat(side) === 'me' ? 25 : 75;

  // Hệ số tương khắc khi đá hệ `a` đánh vào hệ `b`.
  const bonus = (a, b) => byId(a).beats === b ? 1.5 : byId(b).beats === a ? 0.6 : 1;

  /* ---------- avatar 3D (avatar3d.js) và hiệu ứng (fx.js) ---------- */
  let avatars = null, loading = null;
  function loadAvatars() {
    loading ||= Avatar3D().then(a => {
      avatars = a;
      view.classList.add('has3d');
      mountAvatars();
      tiles().forEach(paint); // đổi sang đá 3D
    }).catch(err => console.warn('Không bật được hình 3D:', err.message));
  }
  function mountAvatars() {
    if (!avatars || !G.me) return;
    for (const side of ['me', 'foe']) avatars.mount(seat(side), byId(G[side].id), faceBox(side));
  }
  const card = side => $('#f-' + seat(side));
  const faceBox = side => card(side).querySelector('.face');
  const tint = el => byId(el.tile.t).color;
  const feel = (side, mood, ms) => avatars?.feel(seat(side), mood, ms);

  /* ---------- âm thanh tự tổng hợp ---------- */
  let audio = null, muted = false;
  try { muted = localStorage.getItem('nguhanh.mute') === '1'; } catch { /* bị chặn thì thôi */ }
  function tone(from, to, dur, type = 'triangle', vol = 0.12, delay = 0) {
    if (muted || !G.speed) return;
    try {
      audio ||= new AudioContext();
      const t = audio.currentTime + delay, o = audio.createOscillator(), g = audio.createGain();
      o.type = type;
      o.frequency.setValueAtTime(from, t);
      o.frequency.exponentialRampToValueAtTime(to, t + dur);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g).connect(audio.destination);
      o.start(t); o.stop(t + dur);
    } catch { /* máy không phát được */ }
  }
  const SFX = {
    match: n => tone(380 + n * 90, 700 + n * 90, 0.12),
    hit: () => { tone(240, 60, 0.16, 'square', 0.12); tone(900, 200, 0.1, 'sawtooth', 0.06); },
    boom: () => { tone(160, 30, 0.6, 'sawtooth', 0.2); tone(90, 25, 0.8, 'square', 0.1); },
    gem: () => [660, 880, 1320].forEach((f, i) => tone(f, f, 0.14, 'sine', 0.12, i * 0.07)),
    cast: () => { tone(200, 900, 0.45, 'sawtooth', 0.09); tone(300, 1350, 0.45, 'triangle', 0.08); },
    omen: () => [220, 185, 147].forEach((f, i) => tone(f, f * 0.98, 0.5, 'square', 0.07, i * 0.22)),
  };

  // Cảnh cắt: chân dung và tên chiêu lướt ngang màn hình.
  function cutin(picture, title, note, color) {
    const el = document.createElement('div');
    el.className = 'cutin';
    el.style.setProperty('--e', color);
    el.innerHTML = `<div><span class="face">${picture}</span><p><b>${title}</b><small>${note}</small></p></div>`;
    view.appendChild(el);
    setTimeout(() => el.remove(), 1500);
  }

  /* ---------- ô đá ---------- */
  function paint(x) {
    const h = byId(x.t);
    x.el.className = 'tile' + (x.secret ? ' secret' : '') + (x.bomb ? ' bomb' : '');
    x.el.innerHTML = (avatars ? `<img src="${avatars.gems[x.t]}" alt="" draggable="false">` : gem(h)) + (x.bomb ? `<em>💣${x.bomb.fuse}</em>` : '');
    x.el.setAttribute('aria-label', h.stone);
  }
  function place(x, r, c) {
    x.r = r; x.c = c; G.grid[r][c] = x;
    x.el.style.left = c * 100 / N + '%';
    x.el.style.top = r * 100 / N + '%';
  }
  function makeTile(t, r, c, fromRow = r) {
    const x = { t, secret: null, bomb: null, el: document.createElement('div') };
    paint(x);
    x.el.tile = x;
    x.el.style.left = c * 100 / N + '%';
    x.el.style.top = fromRow * 100 / N + '%';
    board.appendChild(x.el);
    if (fromRow !== r) void x.el.offsetHeight; // để trình duyệt chạy hiệu ứng rơi
    place(x, r, c);
    return x;
  }
  function fillBoard() {
    do {
      board.innerHTML = '';
      G.sel = null;
      G.grid = Array.from({ length: N }, () => Array(N).fill(null));
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          let t;
          do { t = pick(IDS); }
          while ((at(r, c - 1)?.t === t && at(r, c - 2)?.t === t) ||
                 (at(r - 1, c)?.t === t && at(r - 2, c)?.t === t));
          makeTile(t, r, c);
        }
      }
    } while (!findMove());
    sprinkle();
  }
  // Giữ sẵn ngọc ẩn trên bàn.
  function sprinkle() {
    while (!G.duel && tiles().filter(x => x.secret).length < HIDDEN_ON_BOARD) {
      const x = pick(tiles().filter(y => !y.secret));
      x.secret = pick(Object.keys(SECRETS)); paint(x);
    }
  }

  // Ngọc ẩn không nằm yên: sau mỗi lượt có thể nhảy sang viên bên cạnh.
  function wander() {
    for (const x of tiles().filter(y => y.secret)) {
      if (!x.secret || random() < 0.5) continue;
      const near = [at(x.r + 1, x.c), at(x.r - 1, x.c), at(x.r, x.c + 1), at(x.r, x.c - 1)].filter(y => y && !y.secret);
      if (!near.length) continue;
      const to = pick(near);
      to.secret = x.secret; x.secret = null;
      paint(x); paint(to);
    }
  }

  /* ---------- tìm hàng ghép ---------- */
  function findRuns() {
    const runs = [];
    for (const row of [true, false]) {
      for (let i = 0; i < N; i++) {
        let run = [];
        for (let j = 0; j <= N; j++) {
          const x = j < N ? (row ? G.grid[i][j] : G.grid[j][i]) : null;
          if (x && run.length && run[0].t === x.t) { run.push(x); continue; }
          if (run.length >= 3) runs.push(run);
          run = x ? [x] : [];
        }
      }
    }
    return runs;
  }
  function swapCells(a, b) {
    const { r, c } = a;
    place(a, b.r, b.c);
    place(b, r, c);
  }
  function allMoves() {
    const out = [];
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        for (const [dr, dc] of [[0, 1], [1, 0]]) {
          const a = at(r, c), b = at(r + dr, c + dc);
          if (!a || !b) continue;
          swapCells(a, b);
          const runs = findRuns();
          swapCells(a, b);
          if (runs.length) out.push({ a, b, runs });
        }
      }
    }
    return out;
  }
  const findMove = () => { const m = allMoves()[0]; return m ? [m.a, m.b] : null; };

  // Tìm hàng ghép trên bản sao chỉ gồm hệ của từng ô (dùng để máy tính trước).
  function cellsMatched(grid) {
    const out = new Set();
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const t = grid[r][c];
        if (!t) continue;
        if (grid[r][c + 1] === t && grid[r][c + 2] === t) for (let k = 0; k < 3; k++) out.add(r * N + c + k);
        if (grid[r + 1]?.[c] === t && grid[r + 2]?.[c] === t) for (let k = 0; k < 3; k++) out.add((r + k) * N + c);
      }
    }
    return out;
  }
  // Nổ và rơi cho tới khi yên; ô mới từ trên xuống coi như chưa biết.
  function simulate(grid, worth) {
    let total = 0, biggest = 0;
    for (let cells = cellsMatched(grid); cells.size; cells = cellsMatched(grid)) {
      biggest = Math.max(biggest, cells.size);
      cells.forEach(i => { total += worth(grid[i / N | 0][i % N]); grid[i / N | 0][i % N] = null; });
      for (let c = 0; c < N; c++) {
        const left = grid.map(row => row[c]).filter(Boolean);
        for (let r = N - 1; r >= 0; r--) grid[r][c] = left.pop() || null;
      }
    }
    return { total, biggest };
  }
  // Nước đáp trả ngon nhất mà đối phương có thể đi trên bàn `grid`.
  function bestReply(grid, worth) {
    let best = 0;
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        for (const [dr, dc] of [[0, 1], [1, 0]]) {
          const a = grid[r][c], b = grid[r + dr]?.[c + dc];
          if (!a || !b || a === b) continue;
          grid[r][c] = b; grid[r + dr][c + dc] = a;
          const cells = cellsMatched(grid);
          let v = cells.size > 3 ? 4 : 0;
          cells.forEach(i => { v += worth(grid[i / N | 0][i % N]); });
          grid[r][c] = a; grid[r + dr][c + dc] = b;
          best = Math.max(best, v);
        }
      }
    }
    return best;
  }

  // Máy chấm điểm nước đi cho bên `side` (không nhìn thấy ngọc ẩn).
  function aiMove(side = 'foe') {
    const moves = allMoves();
    if (!moves.length) return null;
    const u = G[side], v = G[foeOf(side)], lv = LEVELS[G.lv[side]];
    if (Math.random() >= lv.smart) { const m = pick(moves); return [m.a, m.b]; }
    const worth = t => bonus(t, v.el) * (t === u.el ? 1.7 : 1);
    const quick = m => {
      let s = 0;
      new Set(m.runs.flat()).forEach(x => { s += worth(x.t); });
      return s + (m.runs.some(run => run.length >= 4) ? 5 : 0);
    };
    const theirs = t => bonus(t, u.el) * (t === v.el ? 1.7 : 1);
    const deep = m => {
      const grid = G.grid.map(row => row.map(x => x?.t ?? null));
      [grid[m.a.r][m.a.c], grid[m.b.r][m.b.c]] = [m.b.t, m.a.t];
      const { total, biggest } = simulate(grid, worth);
      // ghép từ 4 viên được đi tiếp: khỏi lo đáp trả, còn được cộng điểm
      return biggest >= 4 ? total + 6 + bestReply(grid, worth) * 0.5 : total - bestReply(grid, theirs) * 0.6;
    };
    const score = lv.ahead ? deep : quick;
    let best = moves[0], top = -Infinity;
    for (const m of moves) { const s = score(m); if (s > top) { top = s; best = m; } }
    return [best.a, best.b];
  }

  /* ---------- một nước đi ---------- */
  // Đổi chỗ rồi xử lý chuỗi nổ cho bên `side`. Trả về null nếu không ghép được.
  async function swapAndResolve(side, a, b) {
    const round = G.round;
    G.busy = true; hud();
    swapCells(a, b);
    await sleep(190);
    if (round !== G.round) return null;
    if (!findRuns().length) {
      swapCells(a, b);
      await sleep(190);
      return null;
    }
    const extra = await resolve(side, true);
    return round === G.round ? { extra } : null;
  }

  const adjacent = (a, b) => Math.abs(a.r - b.r) + Math.abs(a.c - b.c) === 1;
  async function tryMove(a, b) {
    if (!canPlay() || !adjacent(a, b)) return false;
    if (G.duel) return duelMove(a, b);
    if (G.net) return submit({ c: 'move', a: [a.r, a.c], b: [b.r, b.c] });
    return playMove('me', a, b);
  }
  // Chơi hai máy: chỉ gửi nước đi, khi chủ phòng xếp thứ tự xong mới đánh.
  function submit(cmd) {
    G.pending = true;
    G.net.submit(cmd);
    hud();
    return true;
  }
  async function playMove(side, a, b) {
    const round = G.round;
    const done = await swapAndResolve(side, a, b);
    if (round !== G.round) return false;
    if (G.over) return true;
    if (!done) {
      if (dead()) return true;
      ensureMove();
      G.busy = false; hud();
      return !!done;
    }
    if (side === 'me' && G.swap && --G.swap === 0) restoreElements();
    await nextTurn(done.extra ? side : foeOf(side), done.extra);
    return true;
  }

  async function nextTurn(side, extra) {
    const round = G.round;
    if (dead()) return;
    if (G.rage >= TUNE.rageFull) {
      const mover = G.turn; // tranh đoạt xong thì tới lượt bên chưa vừa đi
      await duel();
      if (round !== G.round || dead()) return;
      side = foeOf(mover); extra = false;
    }
    // ghép 4 được đi thêm, nhưng tối đa 1 lần liên tiếp để bên kia còn được đánh
    if (extra && G.streak >= 1) { side = foeOf(side); extra = false; }
    G.streak = extra ? G.streak + 1 : 0;
    await turnEvents(side);
    if (round !== G.round || dead()) return;
    if (G[side].bound) {
      G[side].bound = false;
      banner('🌿 BỊ TRÓI, MẤT LƯỢT!', '#9df27a');
      side = foeOf(side); extra = false;
      await sleep(700);
      if (round !== G.round) return;
    }
    wander();
    ensureMove();
    G.turn = side;
    if (G.net || (side === 'me' && !G.watch)) {
      if (extra) banner('THÊM LƯỢT!', '#9df27a');
      G.busy = false; hud();
      return;
    }
    hud();
    await botTurn(side, extra);
  }

  async function botTurn(side, extra) {
    const round = G.round, other = foeOf(side), u = G[side], v = G[other], lv = LEVELS[G.lv[side]];
    if (extra) say(`${u.name} được thêm lượt!`);
    await sleep(500);
    if (round !== G.round) return;
    const minor = SKILLS[u.id];
    if (u.energy >= minor.cost && u.energy < FULL && !(u.id === 'moc' && v.bound) && Math.random() < lv.skill) {
      if (!await castSkill(side)) return;
    }
    if (u.energy >= FULL) {
      // Đang lép vế (bị khắc hoặc đối phương giữ Đảo Hệ) thì giành lại, không thì ra đòn.
      const losing = G.holder === other || (!G.holder && (bonus(v.el, u.el) > 1 || bonus(u.el, v.el) < 1));
      if (lv.flip && losing && v.hp > 45) await castFlip(side);
      else await castUltimate(side);
      if (round !== G.round || dead()) return;
      ensureMove();
    }
    const [a, b] = aiMove(side);
    a.el.classList.add('aim'); b.el.classList.add('aim');
    await sleep(G.watch ? 1200 : 550); // lúc xem thì chậm lại cho dễ theo dõi
    if (round !== G.round) return;
    a.el.classList.remove('aim'); b.el.classList.remove('aim');
    const done = await swapAndResolve(side, a, b);
    if (round !== G.round) return;
    if (side === 'me' && G.swap && --G.swap === 0) restoreElements();
    await nextTurn(done?.extra ? side : other, !!done?.extra);
  }

  function dead() {
    if (G.over) return true;
    if (G.foe.hp > 0 && G.me.hp > 0) return false;
    // cả hai cùng gục thì bên đang ra tay thắng, không mặc định bên trái
    finish(G.foe.hp <= 0 && G.me.hp <= 0 ? G.turn === 'me' : G.foe.hp <= 0);
    return true;
  }

  function ensureMove() {
    if (findMove()) return;
    say('Hết nước đi, bày lại đá!');
    fillBoard();
  }

  // Xoá, rơi, lặp lại đến khi bàn ổn định. Trả về true nếu có hàng từ 4 viên.
  async function resolve(side, charge) {
    const round = G.round;
    let combo = 0, extra = false;
    for (;;) {
      const runs = findRuns();
      if (!runs.length) break;
      combo++;
      const big = runs.some(run => run.length >= 4);
      SFX.match(combo);
      if (big) { extra = true; G[side].armor = Math.min(60, G[side].armor + 12); float('+12 giáp', '#8fd0ff', xOf(side), 24); }
      const clear = new Set(runs.flat());
      const origin = [...clear].map(x => x.el);
      if (G.speed) specials(runs, clear);
      else specials(runs, clear, true);
      G.origin = origin.map(FX.mid); G.originSide = side;
      if (G.speed) {
        FX.pieces([...clear].map(x => x.el), tint);
        if (combo >= 2 || clear.size >= 5) FX.quake(wrap, Math.min(8, combo * 2 + clear.size * 0.4));
        if (combo >= 3 || clear.size >= 7) {
          const p = FX.mid(wrap);
          FX.words(['NGON!', 'TUYỆT!', 'ĐỈNH!', 'SIÊU CẤP!', 'BÙNG NỔ!'][Math.min(4, combo - 1 + (clear.size >= 7 ? 2 : 0))], p.x, p.y - p.h * 0.3, '#ffd23f', Math.min(46, 30 + combo * 4));
        }
      }
      strike(side, clear, combo, charge);
      await drop(clear, 'gone');
      if (round !== G.round || G.me.hp <= 0 || G.foe.hp <= 0) break;
    }
    return extra;
  }

  // Thêm vào `clear` những ô bị nổ lan.
  function specials(runs, clear, quiet) {
    for (const run of runs) {
      const mid = run[run.length >> 1], flat = run[0].r === run[1].r;
      if (run.length >= 5) {
        const same = tiles().filter(x => x.t === mid.t && !clear.has(x));
        if (!quiet) FX.chain(mid.el, same.map(x => x.el), byId(mid.t).color);
        same.forEach(x => clear.add(x));
      } else if (run.length === 4) {
        const line = tiles().filter(x => flat ? x.r === mid.r : x.c === mid.c);
        if (!quiet) FX.beam(mid.el, board, flat, byId(mid.t).color);
        line.forEach(x => clear.add(x));
      }
    }
    // hai hàng cắt nhau (chữ L, chữ T) thì nổ vùng 3x3 quanh điểm giao
    const seen = new Set();
    for (const x of runs.flat()) {
      if (!seen.has(x)) { seen.add(x); continue; }
      tiles().filter(y => Math.abs(y.r - x.r) <= 1 && Math.abs(y.c - x.c) <= 1).forEach(y => clear.add(y));
      if (!quiet) { const p = FX.mid(x.el); FX.burst(p.x, p.y, byId(x.t).color, p.w * 2.2); FX.ring(p.x, p.y, p.w * 3, '#ffffff', 0.5, 0, 12); }
    }
  }

  // Phá các ô rồi cho đá rơi xuống.
  async function drop(cells, cls) {
    const round = G.round;
    cells.forEach(x => x.el.classList.add(cls));
    await sleep(cls === 'gone' ? 210 : 420);
    if (round !== G.round) return;
    cells.forEach(x => { x.el.remove(); G.grid[x.r][x.c] = null; });
    for (let c = 0; c < N; c++) {
      let write = N - 1;
      for (let r = N - 1; r >= 0; r--) {
        const x = G.grid[r][c];
        if (!x) continue;
        G.grid[r][c] = null;
        place(x, write--, c);
      }
      const missing = write + 1;
      for (let r = write; r >= 0; r--) makeTile(pick(IDS), r, c, r - missing);
    }
    sprinkle();
    await sleep(230);
  }

  function strike(side, cells, combo, charge) {
    const u = G[side], v = G[foeOf(side)];
    const chain = 1 + 0.25 * (combo - 1);
    const per = STATS[u.id].atk / 4.5 * (G.holder === side ? HOLD_BONUS : 1);
    let total = 0, best = 1, worst = 1, own = 0;
    cells.forEach(x => {
      const k = bonus(x.t, v.el), mine = x.t === u.el;
      total += per * k * (mine ? 1.5 : 1) * chain;
      best = Math.max(best, k); worst = Math.min(worst, k);
      if (mine) own++;
    });
    if (charge) u.energy = Math.min(FULL, u.energy + Math.floor(own * u.charge + (u.charge > 1 ? random() : 0)));
    if (!G.duel) G.rage = Math.min(TUNE.rageFull, G.rage + cells.size);
    attack(side, Math.round(total), { tag: best > 1 ? ' Khắc!' : worst < 1 ? ' yếu' : '' });
    cells.forEach(x => {
      if (x.secret) reveal(side, x.secret);
      if (x.bomb) { x.bomb = null; SFX.boom(); banner('💣 BÙM!', '#ff8a3d'); attack(side, BOMB_DMG); }
    });
    hud();
  }

  /* ---------- ngọc khảm nội tại và ngọc ẩn ---------- */
  // Tổng chỉ số (dạng phân số) của một loại ngọc đang hoạt động; khảm trùng thì cộng dồn.
  const power = (u, kind, cap = 1) => Math.min(cap, (G.shine ? 2 : 1) *
    u.sockets.reduce((sum, g) => g.kind === kind && !g.sealed ? sum + Kho.stat(kind, g.level) : sum, 0) / 100);
  const sideOf = u => u === G.me ? 'me' : 'foe';

  // Ngọc phát huy: viên ngọc loé lên; đòn đáng chú ý thì bung biểu tượng to trên thẻ.
  function proc(u, kind, burst = true) {
    const box = card(sideOf(u)), relic = RELICS[kind];
    const dot = box.querySelector(`[data-kind="${kind}"]`);
    if (dot) { dot.classList.remove('proc'); void dot.offsetWidth; dot.classList.add('proc'); }
    if (burst && G.speed) {
      SFX.gem();
    }
  }
  // Miễn Kháng: chặn được thì trả về true.
  function resist(u) {
    if (random() >= power(u, 'immune', 0.75)) return false;
    proc(u, 'immune');
    if (G.speed) FX.shield(faceBox(sideOf(u)));
    feel(sideOf(u), 'happy', 900);
    float('MIỄN KHÁNG!', '#fff', xOf(sideOf(u)), 20);
    return true;
  }

  // `sure`: đòn đã qua lượt xét né (tuyệt chiêu), không xét lại.
  function attack(side, amount, { tag = '', pierce = false, sure = false } = {}) {
    const u = G[side], v = G[foeOf(side)];
    if (amount <= 0 || (!sure && resist(v))) return;
    const force = power(u, 'power');
    if (force) { amount *= 1 + force; proc(u, 'power', false); }
    if (random() < power(u, 'crit', 0.75)) { amount *= 2; tag = ' BẠO KÍCH!'; proc(u, 'crit'); }
    if (u.double > 0) { u.double--; amount *= 2; tag = ' ẢNH KIẾM!'; }
    if (G.moon) amount *= 1.7;
    amount = Math.round(amount);
    const eat = power(v, 'absorb', 0.7);
    if (eat) {
      const eaten = Math.round(amount * eat);
      amount -= eaten;
      heal(v, eaten, xOf(foeOf(side)));
      proc(v, 'absorb');
    }
    // phần giáp bị xuyên qua được cất sang một bên rồi trả lại
    let kept = 0;
    const through = pierce ? 1 : power(u, 'pierce');
    if (through && v.armor) { kept = Math.ceil(v.armor * through); if (!pierce) proc(u, 'pierce'); }
    v.armor -= kept;
    hurt(v, amount, tag);
    v.armor += kept;
    let back = power(v, 'reflect', 0.8);
    if (back) proc(v, 'reflect');
    if (v.guard) back += 0.4;
    if (back) hurt(u, Math.round(amount * back), ' phản!');
    if (G.moon) heal(u, Math.round(amount * 0.25), xOf(side));
    if (amount >= 40) { SFX.boom(); view.classList.remove('bigshake'); void view.offsetWidth; view.classList.add('bigshake'); }
  }

  function reveal(side, kind) {
    const u = G[side], v = G[foeOf(side)];
    banner(`${SECRETS[kind].icon} ${SECRETS[kind].name.toUpperCase()}!`, '#d9a6ff');
    if (resist(v)) { say(`${v.name} miễn kháng, ${SECRETS[kind].name} vô hiệu!`); return; }
    if (kind === 'drain') {
      const got = v.energy;
      v.energy = 0;
      u.energy = Math.min(FULL, u.energy + got + 2);
      say(`${u.name} hút cạn mana của ${v.name}!`);
    } else {
      const got = v.armor;
      v.armor = 0;
      u.armor = Math.min(60, u.armor + got);
      const open = v.sockets.filter(g => !g.sealed);
      const hit = open.length ? pick(open) : null;
      if (hit) hit.sealed = 4;
      say(`${u.name} cướp sạch giáp của ${v.name}` + (hit ? ` và khoá ngọc ${RELICS[hit.kind].name}!` : '!'));
    }
  }

  /* ---------- xem lại ngọc trước trận ---------- */
  function loadout(myId, foeId) {
    const list = Kho.equipped(myId);
    const cells = Array.from({ length: SOCKETS }, (_, i) => list[i]
      ? `<div>${Kho.orb(list[i].kind, list[i].level)}<small>${Kho.info(list[i].kind, list[i].level)}</small></div>`
      : '<div><i></i><small>Ô trống</small></div>').join('');
    modal(`${byId(myId).name} ra trận`, `<div class="gear">${cells}</div>
      <p>${list.length < SOCKETS ? '<b>Còn ô trống:</b> vào Kho đồ để khảm ngọc.' : 'Ngọc cấp càng cao càng dễ kích hoạt.'}</p>`, [
      ['⚔ Vào trận', () => start(myId, foeId)],
      ['🎒 Mở kho đồ', () => Kho.open(myId, () => loadout(myId, foeId))],
      ['Quay lại', () => chooseFoe(myId)],
    ]);
  }

  /* ---------- Đảo Hệ: tốn đầy mana, người tung giữ lợi thế ---------- */
  async function castFlip(side) {
    const u = G[side], round = G.round;
    G.busy = true; u.energy = 0;
    [G.me.el, G.foe.el] = [G.foe.el, G.me.el];
    G.swap = SWAP_TURNS; G.holder = side;
    cutin(face(u.id), '☯ ĐẢO HỆ', u.name, '#ffffff');
    SFX.cast();
    if (G.speed) FX.exchange(faceBox('me'), faceBox('foe'), byId(G.me.el).color, byId(G.foe.el).color);
    say(`${u.name} đảo hệ hai bên và được +30% sát thương trong ${SWAP_TURNS} lượt!`);
    view.classList.remove('flip'); void view.offsetWidth; view.classList.add('flip');
    elements(); hud();
    await sleep(900);
    return round === G.round;
  }
  // Người chơi bấm một chiêu: 'ult', 'flip' hoặc 'skill'.
  const ready = (side, kind) => kind === 'skill'
    ? G[side].energy >= SKILLS[G[side].id].cost && !(G[side].id === 'moc' && G[foeOf(side)].bound)
    : G[side].energy >= FULL;
  async function press(kind) {
    if (!canPlay() || G.duel || !ready(G.my, kind)) return;
    if (G.net) return submit({ c: kind });
    await act('me', kind);
  }
  async function act(side, kind) {
    const round = G.round;
    if (G.over || G.duel || G.turn !== side || !ready(side, kind)) return;
    if (kind === 'flip') { if (!await castFlip(side)) return; }
    else if (kind === 'skill') { if (!await castSkill(side)) return; }
    else {
      await castUltimate(side);
      if (round !== G.round || dead()) return;
      ensureMove();
    }
    G.busy = false; hud();
  }
  const flip = () => press('flip'), ultimate = () => press('ult'), skill = () => press('skill');
  function restoreElements() {
    G.me.el = G.me.id; G.foe.el = G.foe.id; G.holder = null;
    say('Hệ đã trở lại như cũ.');
    elements();
  }

  /* ---------- tranh đoạt 10 giây: mỗi người một bàn riêng, đua điểm ---------- */
  async function duel() {
    const round = G.round;
    G.busy = true; G.rage = 0; hud(); select(null);
    say('⚡ Tranh đoạt: mỗi người một bàn riêng trong 10 giây. Ai nhiều điểm hơn sẽ ra đòn!');
    const box = document.createElement('div');
    box.className = 'countdown';
    wrap.appendChild(box);
    for (const n of ['3', '2', '1', 'GHÉP!']) {
      box.innerHTML = `<small>⚡ TRANH ĐOẠT ⚡</small><b>${n}</b><small>Đá hệ bạn được gấp đôi điểm</small>`;
      SFX.match(n === 'GHÉP!' ? 6 : 1);
      await sleep(n === 'GHÉP!' ? 500 : 800);
      if (round !== G.round) break;
    }
    box.remove();
    FX.clear(); // dọn hiệu ứng còn sót của nước trước cho bàn đỡ rối
    if (round !== G.round) return;

    // bên do máy điều khiển thì định sẵn tổng điểm, rồi cho tăng dần
    const bots = G.net ? [] : G.watch || !G.speed ? ['me', 'foe'] : ['foe'];
    const goal = {};
    bots.forEach(side => { goal[side] = Math.round(LEVELS[G.lv[side]].duel * DUEL_MS / 1000 * (0.75 + Math.random() * 0.5)); });
    G.score = { me: 0, foe: 0 };
    G.duel = true; G.pending = false;
    view.classList.add('duel');
    // người cầm máy chơi trên bàn tạm; bàn chung cất đi, lát trả lại
    const playing = !bots.includes(G.my), shared = random, grid = G.grid, nodes = [...board.children];
    if (playing) { random = Math.random; fillBoard(); G.busy = false; }

    let left = G.duelMs, last = performance.now(), sent = 0;
    while (left > 0 && round === G.round) {
      await new Promise(r => setTimeout(r, 80));
      const now = performance.now(), dt = now - last;
      last = now;
      if (!G.net && !$('#modal').hidden) continue; // đang hỏi rời trận thì dừng đồng hồ
      left -= dt;
      bots.forEach(side => { G.score[side] = Math.round(goal[side] * Math.min(1, 1 - left / G.duelMs)); });
      countdown(left);
      if (G.net && now - sent > 500) { sent = now; G.net.live(G.score[G.my]); }
    }
    while (playing && G.busy && round === G.round) await new Promise(r => setTimeout(r, 40));
    if (round !== G.round) return;
    bots.forEach(side => { G.score[side] = goal[side]; });
    G.duel = false; G.busy = true;
    view.classList.remove('duel');
    select(null);
    if (playing) { board.replaceChildren(...nodes); G.grid = grid; random = shared; }
    if (G.net) {
      // trao đổi điểm chính thức; hai máy cùng tính đòn từ đúng hai con số này
      const net = G.net, got = {};
      say('Hết giờ! Chờ điểm của đối thủ...');
      net.submit({ c: 'score', n: G.score[G.my] });
      while (!('me' in got) || !('foe' in got)) {
        const cmd = await net.next();
        if (!cmd || round !== G.round) return;
        if (cmd.c === 'score') got[cmd.side] = cmd.n;
      }
      G.score = got;
    }
    await judge();
  }
  async function judge() {
    const round = G.round, mine = G.score[G.my], theirs = G.score[foeOf(G.my)];
    const diff = G.score.me - G.score.foe;
    if (diff) {
      const win = diff > 0 ? 'me' : 'foe', loser = G[foeOf(win)];
      const dmg = Math.min(Math.round(Math.abs(diff) * TUNE.duelHit), Math.round(loser.max * TUNE.duelCap));
      banner(G.watch ? `⚡ ${G[win].name} THẮNG!` : win === G.my ? '⚡ BẠN THẮNG!' : '⚡ ĐỐI THỦ THẮNG!', '#ffd23f');
      say(`Tranh đoạt ${mine} – ${theirs}: ${G[win].name} ra đòn.`);
      G.origin = null;
      attack(win, dmg, { tag: ' ⚡' });
    } else {
      banner('⚡ HOÀ!', '#fff');
      say(`Tranh đoạt hoà ${mine} – ${theirs}.`);
    }
    hud();
    await sleep(1000);
    if (round === G.round) countdown(0);
  }
  function countdown(left) {
    $('#timer i').style.width = Math.max(0, 100 * left / G.duelMs) + '%';
    const mine = G.score[G.my], theirs = G.score[foeOf(G.my)];
    $('#timer span').textContent = `⚡ ${Math.max(0, left / 1000).toFixed(1)}s · ${G.watch ? G.me.name : 'Bạn'} ${mine} – ${theirs} ${G.watch ? G.foe.name : 'Đối thủ'}`;
  }
  // Một nước trên bàn riêng: chỉ tính điểm, không đánh, không hiệu ứng bay.
  async function duelMove(a, b) {
    const round = G.round, alive = () => round === G.round && G.duel;
    G.busy = true;
    swapCells(a, b);
    await sleep(190);
    if (!alive()) { G.busy = false; return false; }
    if (!findRuns().length) {
      swapCells(a, b);
      await sleep(190);
      G.busy = false;
      return false;
    }
    let combo = 0;
    for (let runs = findRuns(); runs.length && alive(); runs = findRuns()) {
      combo++;
      const clear = new Set(runs.flat());
      specials(runs, clear, true);
      let points = 0;
      clear.forEach(x => { points += x.t === G[G.my].el ? 2 : 1; });
      points = Math.round(points * (1 + 0.5 * (combo - 1)));
      G.score[G.my] += points;
      SFX.match(combo);
      float(combo > 1 ? `+${points} x${combo}` : `+${points}`, '#ffd23f', 50, 46);
      await drop(clear, 'gone');
    }
    if (alive()) ensureMove();
    G.busy = false;
    return true;
  }

  /* ---------- tuyệt chiêu ---------- */
  async function castUltimate(side) {
    const u = G[side], foeSide = foeOf(side), v = G[foeSide];
    const round = G.round;
    const skill = STATS[u.id];
    G.busy = true; u.energy = 0; hud();
    cutin(face(u.id), `${skill.icon} ${skill.ult}`, u.name, byId(u.id).color);
    SFX.cast();
    feel(side, 'angry', 1600);
    if (G.speed) FX.sparkles(faceBox(side), byId(u.id).color);
    say(`${u.name} tung ${skill.ult}: ${skill.desc}.`);
    if (side === 'foe' && G.speed) Chat.react('ult', 0.9, true);
    await sleep(1350);
    if (round !== G.round) return;
    const col = rand(N - 1);
    G.origin = null;
    if (G.speed) FX.ult(u.id, wrap);
    await sleep(u.id === 'kim' ? 350 : 800);
    if (round !== G.round) return;
    wrap.classList.remove('quake'); void wrap.offsetWidth; wrap.classList.add('quake');
    SFX.boom();

    const k = bonus(u.el, v.el);
    let wipe = [];
    // Miễn Kháng xét một lần cho cả chiêu: né được thì không ăn sát thương lẫn hiệu ứng.
    const dodged = resist(v);
    if (dodged) {
      cutin(face(v.id), '🛡️ NÉ TUYỆT CHIÊU!', `${v.name} miễn kháng ${skill.ult}`, '#ffffff');
      say(`${v.name} miễn kháng, né trọn ${skill.ult}!`);
      if (side === 'me') Chat.react('dodge', 1, true);
      SFX.gem();
      await sleep(1200);
      if (round !== G.round) return;
    }
    const smite = (amount, opts = {}) => { if (!dodged) attack(side, amount, { ...opts, sure: true }); };
    if (u.id === 'kim') {
      wipe = tiles().filter(x => x.c === col || x.c === col + 1);
      smite(34 * k, { pierce: true });
    }
    if (u.id === 'thuy') {
      const rows = [0, 1, 2, 3, 4, 5, 6].sort(() => random() - 0.5).slice(0, 3);
      wipe = tiles().filter(x => rows.includes(x.r));
      smite(24 * k); if (!dodged) v.energy = 0;
    }
    if (u.id === 'hoa') { wipe = tiles(); smite(44 * k); }
    if (u.id === 'tho') { wipe = tiles(); u.armor = Math.min(60, u.armor + 35); smite(26 * k); }
    if (u.id === 'moc') {
      smite(22 * k);
      heal(u, 35, xOf(side));
      const pool = tiles().filter(x => x.t !== u.el);
      for (let i = 0; i < 9 && pool.length; i++) {
        const x = pool.splice(rand(pool.length), 1)[0];
        x.t = u.el; paint(x);
      }
    }
    hud();
    if (wipe.length) await drop(new Set(wipe), 'blast');
    else await sleep(400);
    if (round !== G.round) return;
    if (v.hp > 0) await resolve(side, false);
  }

  /* ---------- tiểu chiêu ---------- */
  async function castSkill(side) {
    const u = G[side], v = G[foeOf(side)], skill = SKILLS[u.id], round = G.round;
    G.busy = true; u.energy -= skill.cost; hud();
    cutin(face(u.id), `${skill.icon} ${skill.name}`, u.name, byId(u.id).color);
    SFX.cast();
    feel(side, 'angry', 1600);
    if (G.speed) FX.sparkles(faceBox(side), byId(u.id).color);
    say(`${u.name} dùng ${skill.name}: ${skill.desc}.`);
    await sleep(900);
    if (round !== G.round) return false;
    if (u.id === 'kim') u.double = 2;
    if (u.id === 'moc') { if (resist(v)) say(`${v.name} miễn kháng, không trói được!`); else v.bound = true; }
    if (u.id === 'tho') { u.armor = Math.min(60, u.armor + 25); u.guard = 3; }
    if (u.id === 'thuy') {
      if (resist(v)) say(`${v.name} miễn kháng, không phong ấn được!`);
      else {
        v.sockets.forEach(g => { g.sealed = 3; });
        const got = Math.min(3, v.energy);
        v.energy -= got; u.energy = Math.min(FULL, u.energy + got);
        banner('🔒 PHONG ẤN!', '#7ff0ff');
      }
    }
    if (u.id === 'hoa') {
      const pool = tiles().filter(x => !x.bomb);
      for (let i = 0; i < 3 && pool.length; i++) {
        const x = pool.splice(rand(pool.length), 1)[0];
        x.bomb = { owner: side, fuse: 3 }; paint(x);
      }
    }
    hud();
    return true;
  }
  /* ---------- chuyện xảy ra giữa hai lượt ---------- */
  async function turnEvents(side) {
    const round = G.round;
    G.clock++;
    if (G.moon) G.moon--;
    if (G.shine) G.shine--;
    if (G[side].regen && G[side].hp > 0) heal(G[side], G[side].regen, xOf(side));
    for (const u of [G.me, G.foe]) {
      if (u.guard) u.guard--;
      u.sockets.forEach(g => { if (g.sealed) g.sealed--; });
    }
    // bom đếm ngược
    for (const x of tiles().filter(y => y.bomb)) {
      if (!x.bomb) continue;
      if (--x.bomb.fuse > 0) { paint(x); continue; }
      const owner = x.bomb.owner;
      x.bomb = null; paint(x);
      SFX.boom(); banner('💣 BÙM!', '#ff8a3d'); attack(owner, BOMB_DMG);
      await sleep(350);
      if (round !== G.round) return;
    }
    // Nghịch Thiên: mỗi bên một lần, khi sắp gục thì bừng tỉnh.
    for (const who of ['me', 'foe']) {
      const u = G[who];
      if (u.awake || u.hp <= 0 || u.hp > u.max * 0.3) continue;
      u.awake = true; u.energy = FULL; u.armor = Math.min(60, u.armor + 25);
      cutin(face(u.id), '🔥 NGHỊCH THIÊN', `${u.name} bừng tỉnh: đầy mana, +25 giáp`, '#ff3b2f');
      SFX.omen(); hud();
      await sleep(1500);
      if (round !== G.round) return;
    }
    if (G.clock % EVENT_EVERY === 0 && G.me.hp > 0 && G.foe.hp > 0) await omen(pick(Object.keys(EVENTS).filter(k => k !== G.lastEvent)), side);
  }

  async function omen(kind, side) {
    const e = EVENTS[kind], round = G.round;
    G.lastEvent = kind;
    cutin(`<i>${e.icon}</i>`, e.name, e.desc, '#c58bff');
    SFX.omen();
    say(`Thiên biến! ${e.name}: ${e.desc}.`);
    await sleep(1600);
    if (round !== G.round) return;
    if (kind === 'moon') G.moon = 4;
    if (kind === 'shine') G.shine = 4;
    if (kind === 'fate') {
      const { me, foe } = G;
      [me.energy, foe.energy] = [foe.energy, me.energy];
      [me.sockets, foe.sockets] = [foe.sockets, me.sockets];
    }
    let gone = [];
    if (kind === 'hole') gone = tiles().filter(x => Math.abs(x.r - 3) <= 1 && Math.abs(x.c - 3) <= 1);
    if (kind === 'dragon') {
      const row = rand(N);
      gone = tiles().filter(x => x.r === row);
      pop('dragon', '🐉', `top:${(row + 0.5) * 100 / N}%`, wrap, 1300);
      await sleep(600);
      if (round !== G.round) return;
      const rich = G.me.hp / G.me.max > G.foe.hp / G.foe.max ? G.me : G.foe;
      G.origin = null;
      hurt(rich, 30, ' 🐉');
    }
    hud();
    if (gone.length) {
      SFX.boom();
      await drop(new Set(gone), kind === 'hole' ? 'suck' : 'blast');
      if (round !== G.round) return;
      if (G.me.hp > 0 && G.foe.hp > 0) await resolve(side, false);
    }
    hud();
  }

  /* ---------- giao diện ---------- */
  function hurt(u, amount, tag = '') {
    const blocked = Math.min(u.armor, amount);
    u.armor -= blocked;
    const dmg = amount - blocked;
    u.hp = Math.max(0, u.hp - dmg);
    const side = u === G.me ? 'me' : 'foe', attacker = foeOf(side), round = G.round;
    const impact = () => {
      if (round !== G.round) return;
      const el = card(side);
      float(dmg ? `-${dmg}${tag}` : 'Đỡ được!', '#ff5a4a', xOf(side), 16);
      if (!dmg) return FX.shield(faceBox(side));
      el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit');
      avatars?.hit(seat(side), dmg >= 30);
      SFX.hit();
      if (dmg >= 25) Chat.react(side === 'foe' ? 'hurt' : 'hit', 0.6);
      if (dmg >= 20) FX.quake(wrap, Math.min(9, dmg / 5));
    };
    if (!G.speed) return float(dmg ? `-${dmg}${tag}` : 'Đỡ được!', '#ff5a4a', xOf(side), 16);
    const from = G.origin?.length && G.originSide === attacker ? G.origin : [FX.mid(faceBox(attacker))];
    const count = Math.max(1, Math.min(3, 1 + Math.floor(amount / 20)));
    feel(attacker, 'angry', 700);
    FX.swords(from, faceBox(side), byId(G[attacker].id).color, count, amount >= 30 ? 34 : 26, impact);
  }
  function heal(u, amount, x) {
    const got = Math.min(amount, u.max - u.hp);
    u.hp += got;
    if (got) { float(`+${got} máu`, '#9df27a', x, 14); if (G.speed) FX.sparkles(faceBox(sideOf(u)), '#8dff7a'); }
  }
  function pop(cls, text, css, parent, ms) {
    const el = document.createElement('div');
    el.className = cls;
    el.textContent = text;
    el.style.cssText = css;
    parent.appendChild(el);
    setTimeout(() => el.remove(), ms);
  }
  const float = (text, color, x, y) => pop('float', text, `color:${color};left:${x}%;top:${y}%`, fx, 1000);
  let banners = 0;
  function banner(text, color) {
    const slot = banners++ % 3;
    pop('banner', text, `color:${color};top:${42 + slot * 9}%`, fx, 1300);
  }
  const say = text => Chat.system(text);

  function hud() {
    if (!G.me) return;
    for (const side of ['me', 'foe']) {
      const u = G[side], box = card(side);
      box.querySelector('.hp i').style.width = 100 * u.hp / u.max + '%';
      box.querySelector('.hp span').textContent = `${u.hp}/${u.max}`;
      box.querySelector('.mp i').style.width = 100 * u.energy / FULL + '%';
      box.querySelector('.armor').textContent = u.armor ? `🛡${u.armor}` : '';
      box.classList.toggle('awake', !!u.awake);
      box.classList.toggle('bound', !!u.bound);
      box.classList.toggle('doubled', u.double > 0);
      box.classList.toggle('turn', !G.duel && !G.over && G.turn === side);
      const row = box.querySelector('.sockets'), key = u.sockets.map(g => g.kind + g.level + g.sealed).join();
      if (row.dataset.key !== key) {
        row.dataset.key = key;
        row.innerHTML = Array.from({ length: SOCKETS }, (_, i) => {
          const g = u.sockets[i];
          if (!g) return '<i></i>';
          const relic = RELICS[g.kind];
          return `<button data-slot="${i}" data-kind="${g.kind}" style="--g:${relic.color}" title="${relic.name}"${g.sealed ? ' class="sealed"' : ''}>${relic.icon}<em>${g.sealed ? '🔒' : g.level}</em></button>`;
        }).join('');
      }
      box.classList.toggle('guard', !!u.guard);
    }
    $('#intent').textContent = G.over ? 'Kết thúc' : G.duel ? 'GHÉP NHANH!' : G.watch ? `Đang xem · ${G[G.turn].name}` : G.turn === G.my ? 'Lượt của bạn' : G.net ? 'Lượt đối thủ' : 'Lượt địch';
    if (!G.duel) {
      $('#timer i').style.width = 100 * G.rage / TUNE.rageFull + '%';
      const need = TUNE.rageFull - G.rage, soon = need <= 15;
      $('#timer span').textContent = soon ? `⚠️ Sắp tranh đoạt! Còn ${need} viên` : `⚡ Ghép thêm ${need} viên nữa thì tranh đoạt`;
      $('#timer').classList.toggle('soon', soon && !G.over);
    } else $('#timer').classList.remove('soon');
    // chưa tới lượt thì bàn mờ đi cho dễ biết
    wrap.classList.toggle('wait', !G.duel && !G.over && !G.watch && G.turn !== G.my);
    const me = G[G.my], foe = G[foeOf(G.my)];
    const idle = G.busy || G.pending || G.over || G.duel || G.turn !== G.my || G.watch;
    const locked = me.energy < FULL || idle;
    const minor = SKILLS[me.id], sk = $('#skill');
    sk.querySelector('i').style.width = Math.min(100, 100 * me.energy / minor.cost) + '%';
    sk.querySelector('span').innerHTML = `<em>${minor.icon}</em>${minor.name}`;
    sk.querySelector('small').textContent = `mana ${Math.min(me.energy, minor.cost)}/${minor.cost}`;
    sk.disabled = idle || me.energy < minor.cost || (me.id === 'moc' && foe.bound);
    view.classList.toggle('moon', !!G.moon);
    view.classList.toggle('shine', !!G.shine);
    for (const [sel, label] of [['#ult', `<em>${STATS[me.id].icon}</em>${STATS[me.id].ult}`], ['#flip', '<em>☯️</em>Đảo Hệ']]) {
      const b = $(sel);
      b.querySelector('i').style.width = 100 * me.energy / FULL + '%';
      b.querySelector('span').innerHTML = label;
      b.querySelector('small').textContent = `mana ${me.energy}/${FULL}`;
      b.disabled = locked;
    }
    $('#matchup').classList.toggle('swapped', !!G.swap);
    matchup();
  }
  function matchup() {
    const me = G[G.my], foe = G[foeOf(G.my)];
    const strong = HEROES.find(x => x.beats === foe.el).element;
    $('#matchup').textContent = (G.swap ? `☯ ${G[G.holder].name} giữ lợi thế +30%, còn ${G.swap} lượt · ` : '') +
      `Đá ${strong} khắc địch ×1.5 · đá ${byId(me.el).element} của ${G.watch ? me.name : 'bạn'} ×1.5 và nạp mana`;
  }

  const face = id => document.querySelector(`#roster [data-id="${id}"] .ava`).innerHTML;

  function elements() {
    for (const side of ['me', 'foe']) {
      const u = G[side], box = card(side), h = byId(u.el);
      box.style.setProperty('--e', h.color);
      box.querySelector('small').textContent = `Hệ ${h.element}` + (u.el !== u.id ? ' ☯' : '');
    }
  }
  function fighter(side) {
    const u = G[side], box = card(side);
    if (!avatars) box.querySelector('.face').innerHTML = face(u.id);
    box.querySelector('b').textContent = u.name;
  }

  function modal(title, html, buttons) {
    $('#m-title').textContent = title;
    $('#m-body').innerHTML = html;
    $('#m-body').onclick = null;
    const box = $('#m-actions');
    box.innerHTML = '';
    for (const [label, fn, cls] of buttons) {
      const b = document.createElement('button');
      b.innerHTML = label;
      if (cls) b.className = cls;
      b.onclick = () => { $('#modal').hidden = true; fn?.(); };
      box.appendChild(b);
    }
    $('#modal').hidden = false;
  }

  function help() {
    const u = STATS[G[G.my].id], m = SKILLS[G[G.my].id];
    modal('Luật chơi', `<ul class="rules">
      <li>Hai bên thay phiên ghép đá trên cùng một bàn. Ghép 4 viên: thêm lượt (không quá 1 lần liên tiếp) và +12 giáp.</li>
      <li><b>Cân bằng ngũ hành</b>: gặp hệ khắc mình thì được nội tại bù lại. ${Object.keys(COMEBACK).map(id => `${byId(id).element}: ${COMEBACK[id].name} (${comebackText(id)})`).join('; ')}.</li>
      <li>Mana đầy thì chọn một: tuyệt chiêu, hoặc <b>☯ Đảo Hệ</b> (đổi hệ hai bên và bạn được +30% sát thương trong ${SWAP_TURNS} lượt). Đối thủ đầy mana có thể đảo lại để giành lợi thế.</li>
      <li><b>Ngọc ẩn</b> nằm trong viên lâu lâu loé sáng ✦ và hay nhảy chỗ. 🌀 hút cạn mana; ⛏️ cướp giáp, khoá 1 ngọc khảm.</li>
      <li><b>Ngọc khảm</b> (khảm trong Kho đồ, tác dụng suốt trận, cấp càng cao càng mạnh): ${Object.values(RELICS).map(g => `${g.icon} ${g.name}`).join(', ')}. Miễn Kháng né được cả tuyệt chiêu.</li>
      <li><b>⚡ Tranh đoạt</b>: thanh đầy thì mỗi người chơi một bàn riêng trong 10 giây. Mỗi viên 1 điểm, đá hệ bạn 2 điểm, nổ dây chuyền được nhân thêm. Ai hơn điểm thì ra đòn theo số điểm hơn.</li>
      <li><b>${u.icon} ${u.ult}</b>: ${u.desc}.</li>
      <li><b>${m.icon} ${m.name}</b> (${m.cost} mana): ${m.desc}.</li>
      <li><b>🔥 Nghịch Thiên</b>: máu dưới 30% thì bừng tỉnh một lần, đầy mana và thêm giáp.</li>
      <li><b>Thiên biến</b>: cứ ${EVENT_EVERY} lượt trời giáng một chuyện: ${Object.values(EVENTS).map(e => `${e.icon} ${e.name}`).join(', ')}.</li></ul>`, [['Đã rõ']]);
  }

  function chooseWatch(firstId) {
    const first = byId(firstId);
    const pair = (a, b) => `${LEVELS[a].icon} ${LEVELS[a].name} đấu ${LEVELS[b].icon} ${LEVELS[b].name}`;
    let levels = { me: 'hard', foe: 'hard' };
    const pickRival = () => modal('Xem máy đấu', `<p><b>${first.name}</b> (${pair(levels.me, levels.foe)}). Đấu với ai?</p>`, [
      ...HEROES.filter(h => h.id !== firstId).map(h => [
        `<span class="face">${face(h.id)}</span><span><b>${h.name}</b><small>Hệ ${h.element}</small></span>`,
        () => start(firstId, h.id, { watch: true, levels }), 'foe-pick']),
      ['Quay lại', () => chooseWatch(firstId)],
    ]);
    modal('Xem máy đấu', `<p>${first.name} đứng bên trái. Chọn cấp độ hai bên:</p>`, [
      ...[['hard', 'hard'], ['hard', 'normal'], ['normal', 'easy'], ['easy', 'hard']].map(([a, b]) => [pair(a, b), () => { levels = { me: a, foe: b }; pickRival(); }]),
      ['Quay lại', () => chooseFoe(firstId)],
    ]);
  }
  function chooseLevel(myId, key) {
    level = key;
    try { localStorage.setItem('nguhanh.level', key); } catch { /* không lưu được */ }
    chooseFoe(myId);
  }
  function chooseFoe(myId) {
    const me = byId(myId);
    const others = HEROES.filter(h => h.id !== myId);
    const note = h => me.beats === h.id ? `bạn khắc, địch được ${COMEBACK[h.id].name}` : h.beats === myId ? `khắc bạn, bạn được ${COMEBACK[myId].name}` : 'cân sức';
    modal('Chọn đối thủ', `<p>${me.name} ra trận, hệ ${me.element}. Máy cấp <b>${LEVELS[level].name}</b>: ${LEVELS[level].note}.</p>`, [
      ...Object.entries(LEVELS).map(([key, lv]) => [`${lv.icon} ${lv.name}`, () => chooseLevel(myId, key), `level${key === level ? ' on' : ''}`]),
      ...others.map(h => [
        `<span class="face">${face(h.id)}</span><span><b>${h.name}</b><small>Hệ ${h.element} · ${note(h)}</small></span>`,
        () => loadout(myId, h.id), 'foe-pick']),
      ['Ngẫu nhiên', () => loadout(myId, pick(others).id)],
      ['📶 Chơi với bạn (mã phòng)', () => roomMenu(myId)],
      ['👀 Xem máy đấu máy', () => chooseWatch(myId)],
      ['Để sau', () => { if (G.over) leave(); }],
    ]);
  }

  /* ---------- chơi hai máy qua mã phòng (net.js) ---------- */
  let room = null, attempt = 0;
  function closeRoom() {
    attempt++;
    room?.close();
    room = G.net = null;
    Chat.online(null);
  }
  function roomMenu(myId, note = '') {
    modal('Chơi với bạn', `<p>Bạn dùng <b>${byId(myId).name}</b>. Một người tạo phòng, người kia nhập mã.</p>
      <input id="room-code" maxlength="5" placeholder="MÃ PHÒNG" autocomplete="off" autocapitalize="characters" aria-label="Mã phòng">
      ${note ? `<p><b>${note}</b></p>` : ''}`, [
      ['🏠 Tạo phòng', () => connect(myId, null)],
      ['🔑 Vào phòng', () => {
        const code = $('#room-code').value.toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (code.length === 5) connect(myId, code);
        else roomMenu(myId, 'Mã phòng gồm 5 ký tự.');
      }],
      ['Quay lại', () => chooseFoe(myId)],
    ]);
  }
  async function connect(myId, code) {
    closeRoom();
    const turn = attempt, live = () => turn === attempt;
    const cancel = [['Huỷ', () => { closeRoom(); roomMenu(myId); }]];
    modal(code ? 'Đang vào phòng…' : 'Đang tạo phòng…', '<p>Chờ một chút.</p>', cancel);
    const gear = () => Kho.equipped(myId).map(g => ({ kind: g.kind, level: g.level }));
    try {
      const made = await Net.join(code, { hero: myId, gear }, {
        code: text => live() && modal('Mã phòng', `<div class="room-code">${text}</div><p>Đọc mã này cho bạn của bạn. Đang chờ người vào…</p>`, cancel),
        start: game => {
          if (!live()) return;
          $('#modal').hidden = true;
          start(game.heroes[0], game.heroes[1], { online: { net: room, my: room.host ? 'me' : 'foe', seed: game.seed, gear: game.gear } });
        },
        chat: text => live() && Chat.hear(text),
        score: n => { if (live() && G.duel) G.score[foeOf(G.my)] = n; },
        again: () => {
          if (!live()) return;
          say('Đối thủ muốn đấu lại.');
          if (!$('#modal').hidden) $('#m-body').insertAdjacentHTML('beforeend', '<p><b>Đối thủ muốn đấu lại.</b></p>');
        },
        quiet: () => live() && say('Đối thủ đang im lặng (mất mạng hoặc tắt màn hình?).'),
        lost: why => {
          if (!live()) return;
          const playing = !view.hidden;
          closeRoom();
          if (!playing) return roomMenu(myId, why);
          G.over = true; G.busy = false; G.duel = false; view.classList.remove('duel'); hud();
          modal('Mất kết nối', `<p>${why}</p>`, [['Về màn chính', leave]]);
        },
      });
      if (!live()) return made.close();
      room = made;
    } catch (err) {
      console.warn(err);
      if (live()) roomMenu(myId, 'Không tải được phần kết nối. Kiểm tra mạng rồi thử lại.');
    }
  }
  // Dấu vân tay của trận: hai máy so với nhau để phát hiện lệch.
  function stamp() {
    const units = [G.me, G.foe].map(u => [u.hp, u.max, u.armor, u.energy, u.el, u.double, u.guard, u.bound, u.sockets.map(g => g.kind + g.level + g.sealed)]);
    const text = JSON.stringify([G.grid.map(row => row.map(x => x && [x.t, x.secret, x.bomb?.fuse])), units, G.turn, G.rage, G.clock, G.over]);
    let h = 0;
    for (let i = 0; i < text.length; i++) h = Math.imul(h, 31) + text.charCodeAt(i) | 0;
    return h;
  }
  async function netLoop() {
    const round = G.round, net = G.net;
    while (round === G.round) {
      const cmd = await net.next();
      if (!cmd || round !== G.round) return;
      if (cmd.side === G.my) G.pending = false;
      if (G.over) continue;
      if (cmd.side === G.turn) {
        if (cmd.c === 'move') {
          const a = at(...cmd.a), b = at(...cmd.b);
          if (a && b && adjacent(a, b)) { select(null); await playMove(cmd.side, a, b); }
        } else await act(cmd.side, cmd.c);
      }
      if (round !== G.round) return;
      hud();
      net.check(stamp());
    }
  }

  // `watch`: hai máy đấu nhau cho bạn xem; `levels` là cấp độ từng bên.
  function start(myId, foeId, { watch = false, levels = { me: level, foe: level }, online = null } = {}) {
    if (!online) closeRoom();
    G.net = online?.net ?? null;
    G.my = online?.my ?? 'me';
    G.pending = false;
    random = online ? seeded(online.seed) : Math.random;
    const unit = id => ({ ...byId(id), el: id, hp: Math.round(STATS[id].hp * TUNE.hpMul), max: Math.round(STATS[id].hp * TUNE.hpMul), armor: 0, energy: 0, sockets: [], double: 0, guard: 0, bound: false, awake: false, comeback: false, charge: 1, regen: 0 });
    Object.assign(G, { busy: false, over: false, duel: false, turn: 'me', streak: 0, rage: 0, swap: 0, holder: null, clock: 0, moon: 0, shine: 0, lastEvent: null });
    G.round++;
    G.watch = watch;
    G.lv = levels;
    G.me = unit(myId);
    G.foe = unit(foeId);
    G.me.sockets = Kho.equipped(myId).map(g => ({ ...g, sealed: 0 }));
    // Địch khảm ngọc ngang tầm với bạn (chênh tối đa 1 cấp).
    const avg = Math.round(G.me.sockets.reduce((sum, g) => sum + g.level, 0) / Math.max(1, G.me.sockets.length)) || 1;
    G.foe.sockets = Array.from({ length: SOCKETS }, () =>
      ({ kind: pick(Object.keys(RELICS)), level: Math.max(1, Math.min(9, avg + rand(3) - 1)), sealed: 0 }));
    for (const who of ['me', 'foe']) if (byId(G[foeOf(who)].id).beats === G[who].id) comeback(G[who]);
    // xem máy đấu thì không ai dùng ngọc trong kho của bạn
    if (watch) G.me.sockets = G.foe.sockets.map(() => ({ kind: pick(Object.keys(RELICS)), level: 1, sealed: 0 }));
    if (watch) G.foe.sockets.forEach(g => { g.level = 1; });
    // chơi hai máy thì mỗi người mang đúng ngọc của mình
    if (online) [G.me.sockets, G.foe.sockets] = online.gear.map(list => list.map(g => ({ ...g, sealed: 0 })));
    // người đi sau được bù máu và mana
    G.foe.max = G.foe.hp = Math.round(G.foe.max * (1 + TUNE.secondHp));
    G.foe.energy = Math.min(FULL, G.foe.energy + TUNE.secondMana);
    view.querySelectorAll('.sockets').forEach(row => { delete row.dataset.key; });
    document.body.classList.add('fighting');
    view.classList.remove('duel');
    view.hidden = false;
    fighter('me');
    fighter('foe');
    elements();
    fx.innerHTML = '';
    G.origin = null;
    FX.clear();
    Chat.reset(watch ? 'Khán giả' : G[G.my].name, G[foeOf(G.my)].name);
    Chat.online(online ? text => online.net.chat(text) : null);
    hud();
    mountAvatars();
    loadAvatars();
    fillBoard();
    const tag = side => `${LEVELS[levels[side]].icon} ${LEVELS[levels[side]].name}`;
    say(watch ? `Máy đấu máy: ${G.me.name} (${tag('me')}) gặp ${G.foe.name} (${tag('foe')}).`
      : online ? `Chơi với bạn: ${G.my === 'me' ? 'bạn đi trước' : 'đối thủ đi trước'}. Bấm ? để xem luật.`
      : `Đối thủ cấp ${tag('foe')}. Bạn đi trước, bấm ? để xem luật.`);
    say(`${G.foe.name} đi sau nên được bù ${Math.round(TUNE.secondHp * 100)}% máu và ${TUNE.secondMana} mana.`);
    for (const u of [G.me, G.foe]) {
      if (u.comeback) say(`${COMEBACK[u.id].icon} ${u.name} bị khắc nên được "${COMEBACK[u.id].name}": ${comebackText(u.id)}.`);
    }
    Chat.react('start', 1, true);
    if (watch) G.busy = true;
    hud();
    if (watch && G.speed) botTurn('me', false);
    if (online) netLoop();
    scrollTo(0, 0);
  }

  function leave() {
    closeRoom();
    G.round++; G.over = true; G.busy = false; G.duel = false;
    view.hidden = true;
    document.body.classList.remove('fighting');
  }

  function finish(win) {
    const { me, foe } = G;
    G.over = true; G.busy = false;
    hud();
    feel(win ? 'me' : 'foe', 'happy', 0);
    feel(win ? 'foe' : 'me', 'ko', 0);
    if (G.speed) Chat.react(win ? 'lose' : 'win', 1, true); // chơi hai máy thì Chat tự im
    if (G.watch) {
      const winner = win ? me : foe, loser = win ? foe : me, round = G.round, levels = G.lv;
      const show = () => modal(`${winner.name} thắng!`,
        `<div class="face big">${face(winner.id)}</div><p>${winner.name} (${LEVELS[levels[win ? 'me' : 'foe']].name}) đã hạ ${loser.name} (${LEVELS[levels[win ? 'foe' : 'me']].name}).</p>`,
        [['Xem trận nữa', () => start(me.id, foe.id, { watch: true, levels })], ['Đổi cặp đấu', () => chooseWatch(me.id)], ['Tôi vào đánh', () => chooseFoe(me.id)], ['Về màn chính', leave]]);
      if (G.speed) setTimeout(() => { if (round === G.round) show(); }, 1500);
      else show();
      return;
    }
    const online = !!G.net;
    if (online) win = win === (G.my === 'me'); // tính theo người cầm máy
    const mine = online ? G[G.my] : me, theirs = online ? G[foeOf(G.my)] : foe;
    const loot = Kho.reward(win).map(d => `<div>${Kho.orb(d.kind, d.level)}<small>${RELICS[d.kind].name}</small></div>`).join('');
    const reveal3d = () => modal(win ? 'Chiến thắng!' : 'Thất bại',
      `<div class="face big">${face(win ? mine.id : theirs.id)}</div>
       <p>${win ? `${mine.name} đã hạ ${theirs.name}.` : `${theirs.name} đã thắng. Canh lúc Đảo Hệ và săn ngọc ẩn để lật kèo.`}</p><p><b>Nhặt được:</b></p><div class="gear">${loot}</div>`,
      online ? [['Đấu lại', () => { modal('Chờ đối thủ', '<p>Trận mới bắt đầu khi cả hai cùng bấm Đấu lại.</p>', [['Thoát phòng', leave]]); room?.again(); }], ['Thoát phòng', leave]]
        : [['Chơi lại', () => start(me.id, foe.id)], ['🎒 Kho đồ', () => { leave(); Kho.open(me.id); }], ['Đổi đối thủ', () => chooseFoe(me.id)], ['Chọn nhân vật', leave]]);
    // để kịp nhìn kẻ thua gục xuống rồi mới hiện bảng
    const round = G.round;
    if (G.speed) setTimeout(() => { if (round === G.round) reveal3d(); }, 1500);
    else reveal3d();
  }

  /* ---------- điều khiển: bấm hai viên hoặc vuốt ---------- */
  let drag = null;
  function select(x) {
    G.sel?.el.classList.remove('sel');
    G.sel = x;
    x?.el.classList.add('sel');
  }
  const canPlay = () => !G.busy && !G.pending && !G.over && !G.watch && (G.duel || G.turn === G.my);
  board.addEventListener('pointerdown', e => {
    const x = e.target.closest('.tile')?.tile;
    if (!x || G.over || (!G.duel && !canPlay()) || G.watch) return;
    if (G.sel && G.sel !== x && Math.abs(G.sel.r - x.r) + Math.abs(G.sel.c - x.c) === 1) {
      const from = G.sel; select(null); tryMove(from, x);
      return;
    }
    select(x);
    drag = { x, px: e.clientX, py: e.clientY };
  });
  addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.px, dy = e.clientY - drag.py;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < board.clientWidth / N * 0.4) return;
    const horiz = Math.abs(dx) > Math.abs(dy);
    const from = drag.x;
    drag = null; select(null);
    if (!from.el.isConnected) return; // viên đá vừa bị địch giật mất
    const other = at(from.r + (horiz ? 0 : Math.sign(dy)), from.c + (horiz ? Math.sign(dx) : 0));
    if (other) tryMove(from, other);
  });
  addEventListener('pointerup', () => { drag = null; });
  addEventListener('pointercancel', () => { drag = null; });

  $('#fight').onclick = () => chooseFoe(HEROES[current].id);
  $('#ult').onclick = ultimate;
  $('#flip').onclick = flip;
  $('#help').onclick = help;
  $('#skill').onclick = skill;
  // Toàn màn hình: Android và máy tính bật thẳng được; iPhone chỉ được khi mở từ màn hình chính.
  const standalone = navigator.standalone || window.matchMedia?.('(display-mode: standalone)').matches;
  if (standalone) $('#full').hidden = true;
  $('#full').onclick = () => {
    const root = document.documentElement;
    if (document.fullscreenElement) return document.exitFullscreen();
    const help = () => modal('Toàn màn hình', `<ul class="rules">
      <li>Mở trang game bằng <b>Safari</b>.</li>
      <li>Bấm nút <b>Chia sẻ</b> (ô vuông có mũi tên lên).</li>
      <li>Chọn <b>Thêm vào MH chính</b>, rồi mở game từ biểu tượng vừa tạo.</li></ul>
      <p>Game mở từ biểu tượng có kho đồ riêng, bắt đầu lại từ đầu.</p>`, [['Đã rõ']]);
    if (root.requestFullscreen) root.requestFullscreen().catch(help);
    else help();
  };
  const muteLabel = () => { $('#mute').textContent = muted ? '🔇' : '🔊'; };
  $('#mute').onclick = () => {
    muted = !muted;
    try { localStorage.setItem('nguhanh.mute', muted ? '1' : '0'); } catch { /* không lưu được */ }
    muteLabel();
  };
  muteLabel();
  $('.fighters').onclick = e => {
    const b = e.target.closest('[data-slot]');
    if (!b) return;
    const u = G[seat(b.closest('.fighter').id.slice(2))], g = u.sockets[b.dataset.slot];
    if (g) say(`${RELICS[g.kind].name} cấp ${g.level} (${u.name}): ${Kho.info(g.kind, g.level)}` + (g.sealed ? `, đang bị khoá ${g.sealed} lượt.` : '.'));
  };
  $('#quit').onclick = () => modal('Rời trận?', `<p>Trận đang đánh sẽ bị huỷ${G.net ? ' và bạn thoát khỏi phòng' : ''}.</p>`,
    [['Đánh tiếp'], ['Rời trận', leave]]);

  window.battle = { connect, stamp, TUNE, LEVELS, botTurn, STATS, COMEBACK, G, findMove, aiMove, tryMove, ultimate, flip, skill, omen, loadout, start, leave }; // để chạy thử
})();
