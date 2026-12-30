// BẢN THỬ: kiếm để đánh, 5 màu đá để mạnh lên và khoá sở trường đối thủ, tích nộ tung chiêu, đón chiêu.
(() => {
  const N = 7, DUEL_MS = 10000;
  const IDS = HEROES.map(h => h.id);
  const RELICS = Kho.GEMS, SOCKETS = Kho.SOCKETS;

  // Mọi con số cân bằng nằm ở đây để dò bằng cách cho máy tự đấu.
  const TUNE = {
    hp: { kim: 354, moc: 404, thuy: 346, hoa: 430, tho: 212 },
    swordShare: 0.22,           // tỉ lệ đá kiếm
    sword: 8,                   // sát thương mỗi viên kiếm
    armor: 3, heal: 2, mana: 1, rage: 1, grow: 3, // lợi ích mỗi viên màu (đúng hệ mình thì gấp đôi)
    melt: 4, wither: 4, block: 1,                 // khoá sở trường đối thủ, mỗi viên
    growCap: 90, quench: 0.34,     // quench: nộ địch mất mỗi viên nước khi Thủy khắc hệ họ
    nuHalf: 9, nuFull: 16,      // nộ cần để tung chiêu yếu / mạnh
    ultHalf: 0.14, ultFull: 0.34,// phần máu tối đa mà chiêu lấy đi (chưa kể đá kiếm trong vùng phá)
    ultScale: {},  // hệ số đòn gốc riêng từng hệ; bỏ trống là 100%
    // vùng phá đá [bản non, bản đầy nộ]: Hỏa/Kim là số cụm 2x2, Mộc là số ô lẻ, Thổ là bán kính² hình tròn, Thủy là số đường quét
    area: { kim: [2, 3], moc: [7, 12], thuy: [1, 2], hoa: [2, 4], tho: [2, 4] }, aimMs: 6000,
    vineSwords: [1, 2], // Mộc chọn được cả loại đá, nên kiếm bị rễ quấn chỉ tính bấy nhiêu viên [bản non, đầy nộ]
    guardCost: 5, guardCut: 0.4, // khiên: chỉ giảm, còn chịu 40% (dội đòn là việc của ngọc khảm)
    escalate: 26,
    momFull: 60, momHurt: 80, rageGap: 0.2, rageHit: 2.5, haulPart: 0.5, haulCap: 24, duelHit: 1, duelCap: 0.2, // Khí thế và tranh đoạt
    secondHp: 0.04,
    turnCap: 150,                   // một lượt (kể cả chuỗi nổ, lượt thêm) lấy tối đa chừng này máu
    armorMax: 60, wear: 3,          // giáp giảm tối đa 60% sát thương, mỗi đòn mòn 1/wear
    counter: 0.16,                  // kiếm mạnh thêm khi khắc hệ đối thủ
    gemRest: 4, leech: 15,          // ngọc nổ xong nghỉ; giáp địch từ mức này mới đáng hút
    edge: 0.3, regen: 5, ember: 1, earthWear: 6, // nội tại
    arrow: 2.5, arrowMax: 12,         // Thủy Tiễn: sát thương mỗi mana đốt
  };

  // Lợi ích của từng màu và thế mạnh mà nó khoá được khi khắc hệ đối thủ.
  // chiêu phụ biến đổi bàn đá (không nổ): số viên mỗi hệ, máu mất khi giẫm lửa
  Object.assign(TUNE, { forge: 3, grove: 4, wash: 1, mines: 4, mineHit: 8, rocks: 4, luaHit: 4, luaTurns: 3, songTurns: 3, bangDong: 8, capMax: 30, capHp: 0.02, capGiap: 0.7 });
  // giáp (ar) và mana (mp) tối đa của từng hệ; vào trận giáp đầy, mana một nửa; bên khắc hệ đối thủ được thêm mức tối đa
  Object.assign(TUNE, { start: { kim: { ar: 60, mp: 12 }, moc: { ar: 50, mp: 14 }, thuy: { ar: 45, mp: 18 }, hoa: { ar: 40, mp: 16 }, tho: { ar: 80, mp: 10 } }, khac: { ar: 10, mp: 2 } });
  // rương báu: hiện từ lượt `chestFirst`, khoá 1 lượt rồi mở được trong `chestTurns` lượt
  Object.assign(TUNE, { chestFirst: 4, chestEvery: 5, chestTurns: 3, chestHeal: 0.15, chestRage: 8, chestHit: 0.1 });
  const PRIZE = { mau: { icon: '❤️', name: 'hồi máu' }, no: { icon: '⚡', name: 'đầy mana và thêm nộ' }, don: { icon: '💥', name: 'giáng một đòn' } };
  const COLOR = {
    kim: { gain: 'giáp', lock: 'chặn hồi máu' },
    moc: { gain: 'máu tối đa', lock: 'hút bớt máu tối đa' },
    thuy: { gain: 'mana', lock: 'dập bớt nộ' },
    hoa: { gain: 'hồi máu', lock: 'nung chảy giáp' },
    tho: { gain: 'nộ', lock: 'chặn mana' },
  };
  const HERO = {
    kim: { ult: 'Thiên Lôi Phạt', icon: '⚡', extra: 'đánh xuyên giáp', zone: 'sét đánh các cụm 4 ô ở những chỗ bạn chạm', aim: true },
    moc: { ult: 'Vạn Mộc Giảo Sát', icon: '🌳', extra: 'trói đối thủ mất lượt', zone: 'rễ cây quấn từng viên cùng loại với viên bạn chạm (quấn kiếm thì chỉ tính sát thương tối đa 2 viên)', aim: true },
    thuy: { ult: 'Cuồng Phong Trận', icon: '🌪️', extra: 'cuốn sạch mana đối thủ', zone: 'gió lốc quét ngang, dọc hoặc chéo theo hướng bạn kéo', aim: true },
    hoa: { ult: 'Mưa Thiên Thạch', icon: '☄️', extra: 'thiêu cháy thêm 3 lượt', zone: 'thiên thạch rơi vào những chỗ bạn chạm, mỗi viên 4 ô', aim: true },
    tho: { ult: 'Thái Sơn Áp Đỉnh', icon: '⛰️', extra: 'làm đối thủ choáng', zone: 'núi đá đè một vùng tròn ở vị trí bạn chọn', aim: true },
  };
  // Mỗi hệ một nội tại luôn bật, để hệ nào cũng có lý do để chọn.
  const PASSIVE = {
    kim: 'Kiếm Sắc: kiếm bỏ qua một nửa giáp địch',
    moc: 'Sinh Sôi: đầu mỗi lượt tự hồi máu',
    thuy: 'Biển Mana: chứa được nhiều mana hơn hẳn',
    hoa: 'Lửa Lan: kiếm trúng máu là đối thủ cháy 1 lượt, mất 8 máu (xuyên giáp)',
    tho: 'Địa Giáp: vào trận có sẵn giáp, giáp mòn chậm một nửa',
  };
  const SKILLS = {
    kim: { name: 'Ảnh Kiếm', icon: '⚔️', cost: 6, desc: 'nhát kiếm kế tiếp gấp đôi, rèn 3 viên đá thành kiếm' },
    moc: { name: 'Dây Leo Trói', icon: '🌿', cost: 10, desc: 'trói đối thủ, họ mất lượt kế; mọc thêm 4 đá lá' },
    thuy: { name: 'Thủy Tiễn', icon: '💧', cost: 5, desc: 'đốt tới 12 mana, mỗi mana gây 2,5 sát thương, hút thêm 3 mana địch; cuốn 1 đá hệ địch thành đá nước' },
    hoa: { name: 'Thiêu Đốt', icon: '🔥', cost: 6, desc: 'đối thủ cháy 8 máu mỗi lượt, trong 3 lượt; gài lửa 4 viên, họ ghép trúng mất 8 máu mỗi viên' },
    tho: { name: 'Kim Cang Thể', icon: '🗿', cost: 6, desc: '+25 giáp và dội lại 40% sát thương trong 3 lượt; hoá đá 4 viên, đối thủ không đổi chỗ được trong 1 lượt' },
  };

  // smart: chọn nước tốt · skill: dùng tiểu chiêu · guard: biết đón chiêu · duel: điểm mỗi giây khi tranh đoạt
  const LEVELS = {
    easy: { name: 'Dễ', icon: '🐣', note: 'đi nước ngẫu hứng', smart: 0.1, skill: 0.15, guard: 0.08, duel: 2 },
    normal: { name: 'Vừa', icon: '🦊', note: 'biết chọn nước hay', smart: 0.55, skill: 0.4, guard: 0.3, duel: 3 },
    hard: { name: 'Khó', icon: '🐉', note: 'tính kỹ, hay đón chiêu', smart: 1, skill: 0.75, guard: 0.5, duel: 4 },
  };
  Object.defineProperty(LEVELS, 'tower', { value: {}, enumerable: false }); // cấp máy theo tầng tháp, không hiện trong bảng chọn
  let level = 'normal';
  try { level = LEVELS[localStorage.getItem('nguhanh.level')] ? localStorage.getItem('nguhanh.level') : 'normal'; } catch { /* bị chặn thì thôi */ }

  const view = $('#battle'), board = $('#board'), fx = $('#fx'), wrap = $('.board-wrap');
  const G = { khoa: {}, grid: [], busy: false, over: true, round: 0, sel: null, speed: 1, duel: false, paused: false, duelMs: DUEL_MS, turnMs: 30000, hintMs: 8000, step: 0, score: { me: 0, foe: 0 }, my: 'me', net: null, pending: false };

  const PACES = [1, 0.5, 0.25]; // tua khi xem máy đấu máy: x1, x2, x4
  let pace = 0;
  // đang tạm dừng thì mọi nhịp chờ của trận đứng lại cho tới khi chơi tiếp
  const resumed = done => { if (G.paused) setTimeout(() => resumed(done), 120); else done(); };
  const sleep = ms => G.speed ? new Promise(r => setTimeout(() => resumed(r), ms * G.speed * (G.duel ? 0.45 : 1))) : Promise.resolve();
  // Ngẫu nhiên của luật chơi: hai máy dùng chung hạt giống.
  let random = Math.random;
  const seeded = a => () => {
    a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  const rand = n => Math.floor(random() * n);
  const pick = list => list[rand(list.length)];
  const drawStone = () => random() < TUNE.swordShare ? 'kiem' : pick(IDS);
  const at = (r, c) => G.grid[r]?.[c] ?? null;
  const tiles = () => G.grid.flat().filter(Boolean);
  const foeOf = side => side === 'me' ? 'foe' : 'me';
  const seat = side => G.my === 'me' ? side : foeOf(side);
  const xOf = side => seat(side) === 'me' ? 25 : 75;
  const beats = (a, b) => byId(a).beats === b;
  const sideOf = u => u === G.me ? 'me' : 'foe';

  /* ---------- avatar, âm thanh ---------- */
  // hệ nào có tranh thì mặt là tranh; có nhiều biểu cảm thì đổi theo diễn biến trận
  const idleMood = u => u.nu >= TUNE.nuHalf || angry(sideOf(u)) ? 'gian' : 'thuong';
  const artOf = (u, mood) => ART[u.id][mood] || ART[u.id].thuong;
  const moodTimer = {}, hurtUntil = {}; // đang đau thì không cười/giận đè lên
  function portrait(side) {
    const spot = faceBox(side), u = G[side];
    clearTimeout(moodTimer[seat(side)]);
    delete moodTimer[seat(side)];
    delete hurtUntil[seat(side)];
    spot.querySelector('.art')?.remove();
    if (!ART[u.id]) return;
    if (typeof Image === 'function') Object.values(ART[u.id]).forEach(src => { new Image().src = src; });
    const img = document.createElement('img');
    img.className = 'art';
    img.src = artOf(u, idleMood(u));
    spot.dataset.mood = idleMood(u);
    img.alt = u.name;
    spot.appendChild(img);
  }
  function artMood(side, mood, ms) {
    const u = G[side], img = faceBox(side).querySelector('.art'), key = seat(side);
    if (!img || !ART[u.id]) return;
    if (mood === 'dau') hurtUntil[key] = Date.now() + (ms || 0);
    else if (ms && hurtUntil[key] > Date.now()) return;
    clearTimeout(moodTimer[key]);
    img.setAttribute('src', artOf(u, mood));
    faceBox(side).dataset.mood = mood;
    if (!ms) { moodTimer[key] = 'giu'; return; } // hết trận: giữ nguyên mặt
    moodTimer[key] = setTimeout(() => {
      delete moodTimer[key];
      img.setAttribute('src', artOf(u, idleMood(u)));
      faceBox(side).dataset.mood = idleMood(u);
    }, ms);
  }
  const ART_MOOD = { hurt: 'dau', ko: 'dau', angry: 'gian', happy: 'cuoi' };
  const card = side => $('#f-' + seat(side));
  const faceBox = side => card(side).querySelector('.face');
  const ART = Object.fromEntries(['kim', 'moc', 'thuy', 'hoa', 'tho'].map(id =>
    [id, Object.fromEntries(['thuong', 'cuoi', 'dau', 'gian'].map(m => [m, typeof NVSRC === 'function' ? NVSRC(`${id}-${m}`) : `nv/${id}-${m}.webp`]))]));
  const face = (id, mood = 'thuong') => `<img class="art" src="${ART[id][mood]}" alt="">`;
  const ELEMENT_ICON = { kim: '⚔️', moc: '🍃', thuy: '💧', hoa: '🔥', tho: '⛰️' };
  const feel = (side, mood, ms) => { artMood(side, ART_MOOD[mood], ms); };

  /* ---------- phản ứng của nhân vật trên thẻ và cú giáng chiêu ---------- */
  // dùng element.animate nên vẫn chạy khi máy bật "Giảm chuyển động"
  function react(side, kind, power = 0) {
    const el = faceBox(side);
    if (!G.speed || !el?.animate) return;
    const dir = seat(side) === 'me' ? 1 : -1, push = Math.min(20, 9 + power / 8);
    const moves = {
      attack: [[{ translate: '0 0', scale: 1 }, { translate: `${-7 * dir}px 0`, scale: 0.94, offset: 0.25 }, { translate: `${20 * dir}px 4px`, scale: 1.24, offset: 0.55 }, { translate: '0 0', scale: 1 }], 430],
      hurt: [[{ translate: '0 0', rotate: '0deg', filter: 'brightness(1)' }, { translate: `${-push * dir}px 0`, rotate: `${-14 * dir}deg`, filter: 'brightness(3.2)', offset: 0.14 }, { translate: `${push * 0.5 * dir}px 0`, rotate: `${7 * dir}deg`, filter: 'brightness(1) saturate(2.2) hue-rotate(-18deg)', offset: 0.4 }, { translate: `${-push * 0.25 * dir}px 0`, rotate: `${-3 * dir}deg`, offset: 0.66 }, { translate: '0 0', rotate: '0deg', filter: 'brightness(1)' }], 460],
      cast: [[{ scale: 1, filter: 'brightness(1)' }, { scale: 1.32, filter: 'brightness(1.6) drop-shadow(0 0 10px var(--e))', offset: 0.3 }, { scale: 1.26, filter: 'brightness(1.4) drop-shadow(0 0 16px var(--e))', offset: 0.8 }, { scale: 1, filter: 'brightness(1)' }], 1500],
      win: [[{ translate: '0 0' }, { translate: '0 -12px', scale: 1.12, offset: 0.4 }, { translate: '0 0' }], 650],
      ko: [[{ translate: '0 0', rotate: '0deg', filter: 'grayscale(0) brightness(1)' }, { translate: `${-6 * dir}px 0`, rotate: `${-6 * dir}deg`, filter: 'grayscale(0) brightness(2.5)', offset: 0.2 }, { translate: '0 9px', rotate: `${-24 * dir}deg`, scale: 0.88, filter: 'grayscale(1) brightness(.55)' }], 800],
    };
    const [frames, duration] = moves[kind];
    el.getAnimations().forEach(a => a.id === 'pu' && a.cancel());
    el.animate(frames, { duration, id: 'pu', easing: 'ease-out', iterations: kind === 'win' ? 3 : 1, fill: kind === 'ko' ? 'forwards' : 'none' });
  }
  const calm = () => ['me', 'foe'].forEach(side => faceBox(side)?.getAnimations?.().forEach(a => a.id === 'pu' && a.cancel()));
  // tranh đoạt: thỉnh thoảng một tia điện mảnh loé ở viền bàn; 3 giây cuối dồn dập hơn và viền đập theo nhịp.
  // Chỉ trang trí, không đụng luật.
  let stormTimer = null, beat = null;
  function calmStorm() { clearInterval(stormTimer); beat?.cancel(); beat = null; }
  function storm() {
    calmStorm();
    if (!G.speed || !FX.bolt) return;
    let wait = 0;
    stormTimer = setInterval(() => {
      if (!G.duel || view.hidden) return calmStorm();
      if (G.paused || document.hidden) return;
      const bar = parseFloat($('#timer i').style.width) || 100, rush = bar * G.duelMs / 100000 < 3;
      if (rush && !beat && wrap.animate) beat = wrap.animate([{ filter: 'drop-shadow(0 0 4px #9fdcff)' }, { filter: 'drop-shadow(0 0 14px #9fdcff)', scale: 1.008 }, { filter: 'drop-shadow(0 0 4px #9fdcff)' }], { duration: 500, iterations: Infinity });
      if (--wait > 0) return;
      wait = rush ? 2 : 5; // mỗi nhịp 120 ms
      const b = FX.mid(wrap), flat = Math.random() < 0.5, far = Math.random() < 0.5;
      const side = flat ? b.w : b.h, len = side * (0.18 + Math.random() * 0.17), from = Math.random() * (side - len);
      const x1 = flat ? b.left + from : b.left + (far ? b.w : 0), y1 = flat ? b.top + (far ? b.h : 0) : b.top + from;
      FX.bolt(x1, y1, x1 + (flat ? len : 0), y1 + (flat ? 0 : len), '#8fd2ff', 0.2, 0, 1.1);
    }, 120);
  }
  // chiêu giáng xuống: như giọt nước rơi giữa bàn, sóng lan ra làm méo mọi thứ nó đi qua
  function ripple(cx, cy, power) {
    const parts = [...wrap.querySelectorAll('.tile'), ...view.querySelectorAll('.fighter, .cast')];
    const reach = Math.hypot(innerWidth, innerHeight) * 0.5;
    for (const el of parts) {
      if (!el.animate) return;
      const r = el.getBoundingClientRect();
      const dx = r.left + r.width / 2 - cx, dy = r.top + r.height / 2 - cy, d = Math.hypot(dx, dy) || 1;
      const amp = 13 * power * Math.max(0.15, 1 - d / reach), grow = amp / 75;
      // đẩy ra, hút vào, nảy nhẹ rồi yên: mỗi nhịp yếu hơn nhịp trước
      const at = (push, scale, offset) => ({ translate: `${dx / d * push}px ${dy / d * push}px`, scale, offset });
      el.animate([at(0, 1, 0), at(amp, 1 + grow, 0.18), at(-amp * 0.7, 1 - grow * 0.8, 0.4), at(amp * 0.4, 1 + grow * 0.45, 0.62), at(-amp * 0.18, 1 - grow * 0.2, 0.82), at(0, 1, 1)],
        { duration: 620, delay: d * 1.7, easing: 'ease-in-out' });
    }
  }
  function slam(color, full) {
    if (!G.speed || !wrap.animate) return;
    const k = full ? 1 : 0.6, p = FX.mid(wrap);
    wrap.animate([{ scale: 1 }, { scale: 1 - 0.035 * k, offset: 0.2 }, { scale: 1 + 0.015 * k, offset: 0.55 }, { scale: 1 }], { duration: 460, easing: 'ease-out' });
    ripple(p.x, p.y, k);
    FX.shock?.(p.x, p.y, p.w * 0.85 * k);
  }

  let muted = false;
  try { muted = localStorage.getItem('nguhanh.mute') === '1'; } catch { /* bị chặn thì thôi */ }
  // tiếng nằm trong am.js; xem máy đấu tua nhanh (G.speed = 0) thì im
  function am(ten, rate, win) {
    if (!G.speed) return;
    if (ten) window.AM?.play(ten, rate);
    else window.AM?.ket(win);
  }
  const SFX = {
    match: n => am('ghep', 2 ** (Math.min(Math.max(n - 1, 0), 7) * 2 / 12)),
    hit: () => am('chem'),
    boom: () => am('no'),
    gem: () => am('ngoc'),
    cast: () => am('phep'),
  };
  const onLeft = side => { const b = faceBox(side)?.getBoundingClientRect?.(); return b?.width ? b.left + b.width / 2 < innerWidth / 2 : side === G.my; };
  function cutin(side, title, note, mini = false) {
    const u = G[side], el = document.createElement('div'), src = window.FXIMG?.[`pose-${u.id}`] ?? (typeof NVSRC === 'function' ? NVSRC(`${u.id}-0`) : `nv/${u.id}-0.webp`);
    el.className = `ultcut${onLeft(side) ? '' : ' foe'}${mini ? ' mini' : ''}`;
    el.style.setProperty('--e', byId(u.id).color);
    el.innerHTML = `<div class="band"></div><img src="${src}" alt=""><p><b>${title}</b><small>${note}</small></p>`;
    view.appendChild(el);
    setTimeout(() => el.remove(), 1500);
  }
  // chớp sáng màu hệ lúc chiêu nổ
  function flash(color) {
    const el = document.createElement('div');
    el.className = 'ultflash';
    el.style.setProperty('--e', color);
    view.appendChild(el);
    setTimeout(() => el.remove(), 600);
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
  const banner = (text, color) => pop('banner', text, `color:${color};top:${42 + (banners++ % 3) * 9}%`, fx, 1300);
  const say = text => Chat.system(text);
  // tin đối thủ được giữ trên dòng nhỏ: người thật 5 giây, câu soạn sẵn của máy 2,5 giây
  if (window.MutationObserver) new MutationObserver(list => {
    for (const p of list.flatMap(x => [...x.addedNodes])) {
      if (!p.classList?.contains('foe')) continue;
      p.parentNode?.querySelector('.hold')?.classList.remove('hold');
      p.classList.add('hold');
      setTimeout(() => p.classList.remove('hold'), G.net ? 5000 : 2500);
    }
  }).observe($('#chat-log'), { childList: true });
  // chạm vào dòng diễn biến thì mở cả nhật ký và khung chat
  $('#chat').addEventListener('click', e => { const box = e.currentTarget; if (!box.classList.contains('open') && !e.target.closest('#chat-toggle, #chat-quick') && matchMedia('(orientation: portrait)').matches) $('#chat-toggle').click(); });

  /* ---------- ô đá ---------- */
  // Ảnh đá và kỹ năng của bộ giao diện pha lê (thư mục ui/).
  const STONE = { kiem: 'sword', kim: 'light', moc: 'leaf', thuy: 'water', hoa: 'heart', tho: 'earth' };
  // đá hệ: màu của hệ, hình của thứ nó cộng (khiên, tim, giọt nước, lửa), khớp với thanh trên đầu; dựng bằng cg-nguon/da.py
  const daTen = t => 'da-' + t;
  const uiSrc = name => window.UI?.[name] ?? `ui/${name}.${name.startsWith('ic-') ? 'svg' : 'webp'}`;
  const art = name => `<img src="${uiSrc(name)}" alt="" draggable="false">`;
  const nameOf = t => t === 'kiem' ? 'Kiếm' : t === 'ruong' ? 'Rương báu' : t === 'qua' ? 'Hộp quà' : byId(t).stone;
  const colorOf = t => t === 'kiem' ? '#dfe8ff' : t === 'ruong' ? '#ffd23f' : t === 'qua' ? '#ff6fb5' : byId(t).color;
  function paint(x) {
    x.el.className = 'tile';
    x.el.dataset.t = x.t;
    x.el.innerHTML = x.t === 'ruong'
      ? `<b class="box">🎁</b><i>${PRIZE[x.prize].icon}</i><u>${x.left > TUNE.chestTurns ? '🔒' : x.left}</u>`
      : x.t === 'qua' ? art('o-qua') : art(daTen(x.t));
    x.el.setAttribute('aria-label', nameOf(x.t));
    mark(x);
  }
  function mark(x) {
    x.el.classList.toggle('fire', !!x.fire);
    x.el.classList.toggle('lua', !!(x.fire && x.lua));
    x.el.classList.toggle('rock', !!x.rock);
    x.el.classList.toggle('ice', !!x.ice);
    x.el.classList.toggle('bomb', !!x.bomb);
    if (x.bomb) x.el.dataset.bomb = x.bomb; else delete x.el.dataset.bomb;
  }
  // viên đã hoá đá thì người đang đi không đổi chỗ được (chỉ người gài mới đụng được)
  const locked = x => !G.duel && (x.t === 'ruong' || x.t === 'qua' || !!x.ice || !!x.rock && x.rock !== G.turn);

  /* ---------- rương báu ---------- */
  const chest = () => tiles().find(x => x.t === 'ruong');
  const openable = x => x && x.left <= TUNE.chestTurns;
  // hàng ghép nằm sát rương thì mở được
  const touches = (runs, box) => openable(box) && runs.some(run => run.some(x => Math.abs(x.r - box.r) + Math.abs(x.c - box.c) === 1));
  // mỗi đầu lượt: đếm lùi, hết giờ thì rương hoá lại thành đá; vắng đủ lâu thì hiện rương mới
  function tickChest() {
    if (G.khoa.ruong) return;
    const box = chest();
    if (box) {
      if (--box.left > 0) return paint(box);
      const from = rand(IDS.length);
      for (let i = 0; i < IDS.length; i++) { box.t = IDS[(from + i) % IDS.length]; if (!findRuns().length) break; }
      paint(box);
      G.chestAt = G.clock + TUNE.chestEvery;
      return say('Rương báu đã tan, không ai mở được.');
    }
    if (G.chestAt === Infinity) G.chestAt = G.clock + TUNE.chestEvery; // rương mất vì bày lại đá
    if (G.clock < G.chestAt) return;
    const pool = tiles().filter(x => x.r >= 1 && x.r <= 4 && !x.fire && !x.rock && !x.ice && !x.bomb && x.t !== 'qua');
    if (!pool.length) return;
    const x = pool[rand(pool.length)];
    x.t = 'ruong';
    x.left = TUNE.chestTurns + 1;
    x.prize = Object.keys(PRIZE)[rand(3)];
    paint(x);
    G.chestAt = Infinity;
    banner('🎁 RƯƠNG BÁU!', '#ffd23f');
    window.LEO?.tip('chest');
    say(`Rương báu xuất hiện (${PRIZE[x.prize].name}). Lượt sau mở được: ghép đá ngay cạnh nó.`);
  }
  // trả về việc trao thưởng (hoặc null); rương còn khoá thì không nổ theo
  function takeChest(side, cells, runs) {
    const box = chest();
    if (!box) return null;
    if (!openable(box)) { cells.delete(box); return null; }
    if (!cells.has(box) && !touches(runs, box)) return null;
    cells.add(box);
    G.chestAt = G.clock + TUNE.chestEvery;
    return () => {
      const u = G[side], v = G[foeOf(side)];
      banner(`🎁 ${PRIZE[box.prize].icon} MỞ RƯƠNG!`, '#ffd23f');
      say(`${u.name} mở rương báu: ${PRIZE[box.prize].name}.`);
      SFX.gem();
      if (box.prize === 'mau') heal(u, Math.round(u.max * TUNE.chestHeal), xOf(side));
      if (box.prize === 'no') { u.mana = manaCap(u); u.nu = Math.min(TUNE.nuFull, u.nu + TUNE.chestRage); }
      if (box.prize === 'don') { G.origin = null; attack(side, Math.round(v.max * TUNE.chestHit), { tag: ' 🎁' }); }
      hud();
    };
  }
  const hole = (r, c) => !!G.holes?.has(r * N + c);
  // bàn khoét ô: thay khung vuông bằng tranh vẽ đúng hình, lưới 7x7 của tranh trùng với #board
  const dang = Object.assign(document.createElement('img'), { className: 'dang', alt: '', draggable: false });
  const fitDang = () => { const b = $('#board'), over = 162 / 1050; if (!dang.isConnected) return;
    Object.assign(dang.style, { left: b.offsetLeft + b.clientLeft - b.clientWidth * over + 'px', top: b.offsetTop + b.clientTop - b.clientHeight * over + 'px',
      width: b.clientWidth * (1 + 2 * over) + 'px', height: b.clientHeight * (1 + 2 * over) + 'px' }); };
  const dangWatch = new ResizeObserver(fitDang);
  function dressBoard(shape) {
    const wrap = $('.board-wrap');
    dangWatch.disconnect();
    if (!shape) { dang.remove(); delete wrap.dataset.dang; return; }
    wrap.dataset.dang = shape; dang.src = `ui/ban-${shape}.webp`; wrap.prepend(dang);
    dangWatch.observe($('#board')); dangWatch.observe(wrap); fitDang();
  }
  addEventListener('resize', () => requestAnimationFrame(fitDang));
  function place(x, r, c) {
    x.r = r; x.c = c; G.grid[r][c] = x;
    x.el.style.left = c * 100 / N + '%';
    x.el.style.top = r * 100 / N + '%';
  }
  function makeTile(t, r, c, fromRow = r) {
    const x = { t, el: document.createElement('div') };
    paint(x);
    if (G.lua) chayDa(x); // bàn đang là biển lửa thì đá mới rơi xuống cũng cháy
    x.el.tile = x;
    x.el.style.left = c * 100 / N + '%';
    x.el.style.top = fromRow * 100 / N + '%';
    board.appendChild(x.el);
    if (fromRow !== r) void x.el.offsetHeight;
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
          if (hole(r, c)) { const gap = document.createElement('div'); gap.className = 'khoet'; gap.style.left = c * 100 / N + '%'; gap.style.top = r * 100 / N + '%'; board.appendChild(gap); continue; }
          let t;
          do { t = drawStone(); }
          while ((at(r, c - 1)?.t === t && at(r, c - 2)?.t === t) || (at(r - 1, c)?.t === t && at(r - 2, c)?.t === t));
          makeTile(t, r, c);
        }
      }
    } while (!findMove());
  }

  /* ---------- hộp quà, ô băng, bom (leo tháp) ---------- */
  const GIFTS = { mau: 'hồi máu', no: 'đầy nộ', luot: 'thêm 3 lượt', ngoc: 'một viên ngọc khảm', bay: 'BẪY, mất giáp và máu' };
  // hộp nằm sát hàng ghép (hoặc dính vùng nổ) thì mở; trả về việc trao quà
  function takeGifts(side, cells, runs) {
    const opened = tiles().filter(x => x.t === 'qua' && (cells.has(x) || runs.some(run => run.some(y => Math.abs(x.r - y.r) + Math.abs(x.c - y.c) === 1))));
    if (!opened.length) return null;
    opened.forEach(x => cells.add(x));
    return () => opened.forEach(() => {
      const u = G[side];
      let prize = Object.keys(GIFTS)[rand(5)];
      if (side !== 'me' && (prize === 'luot' || prize === 'ngoc')) prize = 'mau'; // địch không có lượt leo tháp hay kho đồ
      let text = GIFTS[prize];
      if (prize === 'mau') heal(u, Math.round(u.max * 0.15), xOf(side));
      if (prize === 'no') u.nu = TUNE.nuFull;
      if (prize === 'luot') { G.floorTurns = Math.max(0, G.floorTurns - 3); window.LEO?.count(); }
      if (prize === 'ngoc') { const got = Kho.reward(false); text = `ngọc ${Kho.GEMS[got[0].kind].name}`; }
      if (prize === 'bay') { u.armor = 0; G.origin = null; hurt(u, Math.round(u.max * 0.08), ' 🎁', true); }
      banner(prize === 'bay' ? '💥 HỘP BẪY!' : `🎁 ${text.toUpperCase()}!`, prize === 'bay' ? '#ff6a4a' : '#ff9ad2');
      say(`${u.name} mở hộp quà: ${text}.`);
      SFX.gem();
      hud();
    });
  }
  // ghép trúng ô băng thì chỉ vỡ băng, viên đá còn lại
  function breakIce(cells) {
    cells.forEach(x => { if (x.ice) { x.ice = false; mark(x); cells.delete(x); } });
  }
  // đầu lượt của bạn: bom đếm lùi, hết giờ thì nổ
  function tickBombs() {
    let boom = 0;
    tiles().forEach(x => { if (x.bomb) { x.bomb--; if (!x.bomb) boom++; mark(x); } });
    if (!boom) return;
    banner('💣 BOM NỔ!', '#ff6a4a');
    say(`${boom} quả bom phát nổ!`);
    G.origin = null;
    hurt(G.me, Math.round(G.me.max * 0.12) * boom, ' 💣', true);
  }

  /* ---------- tìm hàng ghép ---------- */
  function findRuns() {
    const runs = [];
    for (const row of [true, false]) {
      for (let i = 0; i < N; i++) {
        let run = [];
        for (let j = 0; j <= N; j++) {
          const x = j < N ? (row ? G.grid[i][j] : G.grid[j][i]) : null;
          const stone = x && x.t !== 'qua' ? x : null;
          if (stone && run.length && run[0].t === stone.t) { run.push(stone); continue; }
          if (run.length >= 3) runs.push(run);
          run = stone ? [stone] : [];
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
          if (!a || !b || locked(a) || locked(b)) continue;
          swapCells(a, b);
          const runs = findRuns();
          const box = chest(), open = !!box && runs.length > 0 && touches(runs, box);
          swapCells(a, b);
          if (runs.length) out.push({ a, b, runs, open });
        }
      }
    }
    return out;
  }
  const findMove = () => { const m = allMoves()[0]; return m ? [m.a, m.b] : null; };
  function ensureMove() {
    if (findMove()) return;
    say('Hết nước đi, bày lại đá!');
    fillBoard();
  }

  /* ---------- máy ---------- */
  // Máy có hai lối chơi: bào bằng kiếm ('kiem') hoặc dồn nộ ('no'). Người xem không biết trước.
  function weight(t, side) {
    if (t === 'ruong') return openable(chest()) ? 6 : 0;
    if (t === 'qua') return 6;
    const u = G[side], v = G[foeOf(side)];
    if (t === 'kiem') return 3.2;
    let w = 1;
    if (t === u.el) w = u.nu < TUNE.nuFull ? 2.4 : 1.8;
    if (t === 'hoa' && u.hp < u.max * 0.6 && !u.noheal) w += 1;
    if (beats(t, v.el)) w += 0.7;
    if (t === 'tho' && u.el !== 'tho' && u.nu < TUNE.nuFull) w += 1;
    return w;
  }
  function aiMove(side) {
    const moves = allMoves();
    if (!moves.length) return null;
    const lv = LEVELS[G.lv[side]];
    if (Math.random() >= lv.smart) { const m = moves[Math.floor(Math.random() * moves.length)]; return [m.a, m.b]; }
    let best = moves[0], top = -Infinity;
    for (const m of moves) {
      let s = 0;
      new Set(m.runs.flat()).forEach(x => { s += weight(x.t, side) - (x.fire && x.fire !== side ? 3 : 0); });
      if (m.runs.some(run => run.length >= 4)) s += 5;
      if (m.open) s += 8;
      if (s > top) { top = s; best = m; }
    }
    return [best.a, best.b];
  }

  /* ---------- một nước đi ---------- */
  async function swapAndResolve(side, a, b) {
    am('doi');
    const round = G.round;
    if (locked(a) || locked(b)) return null;
    G.busy = true; hud();
    swapCells(a, b);
    await sleep(190);
    if (round !== G.round) return null;
    if (!findRuns().length) {
      swapCells(a, b);
      await sleep(190);
      return null;
    }
    const extra = await resolve(side);
    return round === G.round ? { extra } : null;
  }
  const adjacent = (a, b) => Math.abs(a.r - b.r) + Math.abs(a.c - b.c) === 1;
  const canPlay = () => !G.paused && !G.busy && !G.pending && !G.over && !G.watch && (G.duel || G.turn === G.my);
  async function tryMove(a, b) {
    if (!canPlay() || !adjacent(a, b)) return false;
    if (G.gate && !G.gate('move', a, b)) return false;
    if (G.duel) return duelMove(a, b);
    if (a.t === 'ruong' || b.t === 'ruong') { float('🎁 Ghép đá cạnh rương để mở!', '#ffd23f', 50, 46); return false; }
    if (a.t === 'qua' || b.t === 'qua') { float('🎁 Ghép đá cạnh hộp để mở!', '#ff9ad2', 50, 46); return false; }
    if (a.ice || b.ice) { float('🧊 Đóng băng! Ghép trúng nó để phá', '#aee7ff', 50, 46); return false; }
    if (locked(a) || locked(b)) { float('🪨 Đá bị hoá cứng!', '#e8d2a8', 50, 46); return false; }
    if (G.net) return submit({ c: 'move', a: [a.r, a.c], b: [b.r, b.c] });
    return playMove(G.my, a, b);
  }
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
      return false;
    }
    await nextTurn(done.extra ? side : foeOf(side), done.extra);
    return true;
  }

  async function nextTurn(side, extra) {
    const round = G.round;
    if (dead()) return;
    // ghép 4 được đi thêm, tối đa 1 lần liên tiếp
    if (extra && G.streak >= 1) { side = foeOf(side); extra = false; }
    G.streak = extra ? G.streak + 1 : 0;
    if (!extra) startTurn(side);
    if (round !== G.round || dead()) return;
    if (!extra && (G[side].bound || G[side].frozen)) {
      banner(G[side].frozen ? '❄️ ĐÓNG BĂNG, MẤT LƯỢT!' : '🌿 BỊ TRÓI, MẤT LƯỢT!', G[side].frozen ? '#aee7ff' : '#9df27a');
      G[side].bound = G[side].frozen = false;
      side = foeOf(side);
      await sleep(900);
      if (round !== G.round) return;
      startTurn(side);
      if (dead()) return;
    }
    ensureMove();
    G.turn = side;
    if (await surge()) {
      if (round !== G.round || dead()) return;
      ensureMove();
    }
    if (round !== G.round) return;
    if (!extra && G.song?.side === side) {
      await quetSong(side);
      if (round !== G.round || dead()) return;
      ensureMove();
    }
    G.step++; // mỗi lần đến lượt đi mới: đếm giờ lại từ đầu (hai máy đếm như nhau)
    if (G.net || (side === G.my && !G.watch)) {
      if (extra) banner('THÊM LƯỢT!', '#9df27a');
      G.busy = false; hud();
      return;
    }
    hud();
    await botTurn(side, extra);
  }

  // Dư chấn Sóng Thần: đầu mỗi lượt của người tung (3 lượt), một con sóng nữa cuốn một hàng đá ngẫu nhiên, đá tính cho người tung.
  async function quetSong(side) {
    const round = G.round, con = tiles().filter(x => x.t !== 'ruong');
    const hang = [...new Set(con.map(x => x.r))], chon = hang[rand(hang.length)], cells = new Set(con.filter(x => x.r === chon));
    if (!--G.song.left) G.song = null;
    G.busy = true; G.noRage = true; hud();
    say(`🌊 Sóng Thần còn dội lại, cuốn một hàng đá cho ${G[side].name}!`);
    if (G.speed) {
      const foe = foeOf(side);
      const bay = [...cells].map(x => {
        const p = FX.mid(x.el);
        const mau = { kiem: '255,200,90', kim: '255,222,70', moc: '80,235,110', thuy: '80,190,255', hoa: '255,80,90', tho: '230,160,85' }[x.t] ?? '255,120,200';
        return { x: p.x, y: p.y, s: p.w, el: x.el, mau, kiem: x.t === 'kiem', dich: x.t === 'kiem' || (IDS.includes(x.t) && beats(x.t, G[foe].el)) ? 'foe' : 'me' };
      });
      const o = tiles().map(x => { const p = FX.mid(x.el); return { x: p.x, y: p.y, s: p.w, el: x.el }; });
      await window.MANH.canh('songnho', wrap, view, () => {}, {
        o, tuPhai: side !== G.my, cells: bay, toi: { foe: FX.mid(faceBox(foe)), me: FX.mid(faceBox(side)) },
        den: phe => { if (round !== G.round) return; SFX.gem(); if (phe === 'foe') { SFX.hit(); react(foe, 'hurt', 90); } },
      });
      if (round !== G.round) return;
    }
    const prize = takeChest(side, cells, []), gifts = takeGifts(side, cells, []);
    breakIce(cells);
    G.origin = G.speed ? [FX.mid(faceBox(foeOf(side)))] : null; G.originSide = side;
    strike(side, cells, 1, false, false);
    prize?.();
    gifts?.();
    await drop(cells, 'gone');
    if (round === G.round && G.me.hp > 0 && G.foe.hp > 0) await resolve(side);
    G.noRage = false;
    hud();
  }

  // Khí thế đầy thì tự nổ tranh đoạt. Cả hai cùng đầy thì tính chung một lần, bên máu thấp hơn được coi là người mở.
  async function surge() {
    const full = ['me', 'foe'].filter(side => ready(side, 'duel'));
    if (!full.length || G.over) return false;
    full.sort((a, b) => G[a].hp / G[a].max - G[b].hp / G[b].max);
    full.forEach(side => { G[side].mom = 0; });
    await duel(full[0]);
    return true;
  }

  // Đầu lượt của `side`: trạng thái đếm lùi, lửa đốt, thủ thế cũ hết hạn.
  function startTurn(side) {
    const u = G[side], v = G[foeOf(side)];
    G.clock++;
    G.turn = side;
    u.guard = false;
    u.taken = v.taken = 0;
    // tới lượt người tung là đối thủ vừa đi xong một lượt trong biển lửa
    if (G.lua?.side === side && --G.lua.left <= 0) { tatLua(); say('🔥 Lửa trên bàn đã tàn.'); }
    tiles().forEach(x => { if (x.rock === side) { x.rock = null; mark(x); } });
    if (v.daze && v.dazeSeen) v.daze = 0;
    if (u.daze) u.dazeSeen = true;
    if (v.sealed && v.sealSeen) v.sealed = 0;
    if (u.sealed) u.sealSeen = true;
    for (const key of ['tired', 'noheal', 'dazeRest', 'boundRest', 'wall', 'gemRest']) if (u[key]) u[key]--;
    u.sockets.forEach(g => { if (g.sealed) g.sealed--; });
    if (u.burn) {
      u.burn--;
      G.origin = null;
      hurt(u, 8, ' 🔥', true);
    }
    if (u.el === 'moc') heal(u, TUNE.regen, xOf(side));
    tickChest();
    if (G.floor && side === 'me') tickBombs();
    if (G.floor) window.LEO.turn(side, G.floor);
  }

  /* ---------- vùng phá đá của tuyệt chiêu ---------- */
  // `at` = [hàng, cột, hướng] cho chiêu chọn được vùng; bỏ trống thì rơi ngẫu nhiên. Trả về danh sách [r, c].
  const clampTo = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  // Kim/Hỏa: `at` là danh sách góc trên trái của các cụm. Mộc/Thổ/Thủy: [hàng, cột, hướng].
  // `fill` = false khi chỉ xem trước: không được dùng số ngẫu nhiên chung, kẻo hai máy lệch nhau.
  function zone(id, full, at, fill = true) {
    const size = TUNE.area[id][full ? 1 : 0], out = new Map();
    const add = (r, c) => { if (r >= 0 && r < N && c >= 0 && c < N && G.grid[r][c]) out.set(r * N + c, [r, c]); };
    if (id === 'hoa' || id === 'kim') { // cụm 2x2
      const four = (r, c) => [[r, c], [r, c + 1], [r + 1, c], [r + 1, c + 1]];
      let made = 0;
      for (const [r, c] of (at || []).slice(0, size)) { four(clampTo(r, 0, N - 2), clampTo(c, 0, N - 2)).forEach(([y, x]) => add(y, x)); made++; }
      for (let tries = 0; fill && made < size && tries < 200; tries++) {
        const next = four(rand(N - 1), rand(N - 1));
        if (next.some(([y, x]) => out.has(y * N + x)) || !next.some(([y, x]) => G.grid[y]?.[x])) continue;
        next.forEach(([y, x]) => add(y, x));
        made++;
      }
    } else if (id === 'moc') {
      if (at) { // rễ cây lan từ viên được chạm sang các viên cùng loại, gần trước xa sau
        const [r, c] = at, t = G.grid[r][c]?.t, far = x => (x.r - r) ** 2 + (x.c - c) ** 2;
        tiles().filter(x => x.t === t).sort((a, b) => far(a) - far(b) || a.r - b.r || a.c - b.c).slice(0, size).forEach(x => add(x.r, x.c));
      }
      while (fill && out.size < size) add(rand(N), rand(N));
    } else {
      // vùng ngẫu nhiên lấy tâm trong khoảng giữa bàn để không bị cụt
      const [r, c, way] = at || [1 + rand(N - 2), 1 + rand(N - 2), rand(8)];
      const dir = [0, 2, 1, 3][way % 4]; // trục quét: hàng, chéo \\, cột, chéo /
      out.way = way;
      if (id === 'tho') {
        for (let y = r - 2; y <= r + 2; y++) for (let x = c - 2; x <= c + 2; x++) if ((y - r) ** 2 + (x - c) ** 2 <= size) add(y, x);
      } else {
        for (let k = 0; k < size; k++) {
          for (let i = 0; i < N; i++) {
            if (dir === 0) add(Math.min(r, N - size) + k, i);
            else if (dir === 1) add(i, Math.min(c, N - size) + k);
            else if (dir === 2) add(i, i - clampTo(r - c, -2, 2 - (size - 1)) - k); // chéo \
            else add(i, clampTo(r + c, 4, 8 - (size - 1)) + k - i);               // chéo /
          }
        }
      }
    }
    return Object.assign([...out.values()], { way: out.way });
  }
  // chỗ ăn được nhiều nhất cho chiêu chọn vùng: máy dùng để đánh, người chơi dùng làm chỗ gợi ý
  const multiAim = id => id === 'kim' || id === 'hoa';
  function bestAim(side) {
    const u = G[side], full = u.nu >= TUNE.nuFull, dirs = u.id === 'thuy' ? [0, 1, 2, 3] : [0];
    const value = ([r, c]) => G.grid[r][c].t === u.el ? 0 : weight(G.grid[r][c].t, side) + (G.grid[r][c].t === 'kiem' ? 2 : 0);
    const total = at => {
      let swords = 0; // rễ quấn kiếm chỉ ăn sát thương của vài viên đầu
      return zone(u.id, full, at, false).reduce((sum, cell) => sum + (u.id === 'moc' && G.grid[cell[0]][cell[1]].t === 'kiem' && ++swords > TUNE.vineSwords[full ? 1 : 0] ? 0 : value(cell)), 0);
    };
    if (multiAim(u.id)) { // chọn lần lượt cụm đáng nhất, không đè lên cụm trước
      const picks = [];
      while (picks.length < TUNE.area[u.id][full ? 1 : 0]) {
        let best = null, top = -1;
        for (let r = 0; r < N - 1; r++) for (let c = 0; c < N - 1; c++) {
          if (picks.some(([y, x]) => Math.abs(y - r) < 2 && Math.abs(x - c) < 2)) continue;
          const score = total([[r, c]]);
          if (score > top) { top = score; best = [r, c]; }
        }
        if (!best) break;
        picks.push(best);
      }
      return picks;
    }
    let best = null, top = -1;
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) for (const dir of dirs) {
      const score = total([r, c, dir]);
      if (score > top) { top = score; best = [r, c, dir]; }
    }
    return best;
  }
  // càng khó càng hay lấy vùng nhiều kiếm; không thì để rơi ngẫu nhiên
  const aiAim = side => HERO[G[side].id].aim && Math.random() < LEVELS[G.lv[side]].smart ? bestAim(side) : null;

  /* ---------- người chơi ngắm: Thổ chọn vị trí, Thủy kéo theo hướng muốn quét ---------- */
  function paintAim() {
    board.querySelectorAll('.tile.zone').forEach(el => el.classList.remove('zone'));
    const a = G.aiming;
    if (!a) return;
    const at = multiAim(a.id) ? [...a.at, ...(a.hover ? [a.hover] : [])] : a.at;
    if (!at || !at.length) return;
    const cells = zone(a.id, a.full, at, false);
    cells.forEach(([r, c]) => G.grid[r][c].el.classList.add('zone'));
  }
  function closeAim() {
    if (!G.aiming) return;
    clearInterval(G.aiming.timer);
    G.aiming = null;
    $('#aimbar')?.remove();
    $('#ult').classList.remove('aiming');
    board.querySelectorAll('.tile.zone').forEach(el => el.classList.remove('zone'));
  }
  function fireAim(at) {
    const a = G.aiming;
    if (!a) return;
    closeAim();
    if (G.over || G.duel || G.turn !== G.my || a.round !== G.round) return;
    if (G.net) submit({ c: 'ult', at });
    else act(G.my, 'ult', at);
  }
  function openAim() {
    const u = G[G.my];
    closeAim(); unhint(); select(null);
    const bar = document.createElement('div');
    bar.id = 'aimbar';
    const how = { tho: 'Chọn vị trí bạn muốn tấn công', thuy: 'Kéo để chọn hướng di chuyển của cơn lốc', moc: 'Chạm một viên đá để rễ cây quấn các viên cùng loại', kim: 'Chạm từng chỗ để thả sét', hoa: 'Chạm từng chỗ để thả thiên thạch' }[u.id];
    bar.innerHTML = `<p><b>${HERO[u.id].icon} ${how}</b><small></small></p>`;
    view.appendChild(bar);
    const full = u.nu >= TUNE.nuFull, multi = multiAim(u.id);
    const a = G.aiming = { id: u.id, full, at: multi ? [] : u.id === 'moc' ? null : bestAim(G.my), hover: null, round: G.round, left: TUNE.aimMs * (multi ? 2 : 1), from: null };
    const note = bar.querySelector('small');
    a.show = () => {
      const more = multi ? `còn ${TUNE.area[a.id][a.full ? 1 : 0] - a.at.length} cụm · ` : '';
      note.textContent = `${more}${Math.ceil(a.left / 1000)}s · hết giờ rơi ngẫu nhiên`;
    };
    a.show();
    // đứng ngay trên bàn đá, cùng chỗ với lời hướng dẫn
    const top = wrap.getBoundingClientRect().top;
    bar.style.top = Math.max(4, top - bar.offsetHeight - 4) + 'px';
    a.timer = setInterval(() => {
      if (G.aiming !== a) return;
      if (a.round !== G.round || G.over || G.duel || G.turn !== G.my) return closeAim();
      if (G.paused || (!G.net && !$('#modal').hidden)) return;
      a.left -= 200;
      if (a.left <= 0) fireAim(multi && a.at.length ? a.at : null); else a.show();
    }, 200);
    $('#ult').classList.add('aiming');
    paintAim();
    hud();
  }
  const cellAt = e => {
    const b = board.getBoundingClientRect();
    const r = Math.floor((e.clientY - b.top) / b.height * N), c = Math.floor((e.clientX - b.left) / b.width * N);
    return r >= 0 && r < N && c >= 0 && c < N ? [r, c] : null;
  };
  function aimStart(e) {
    const a = G.aiming, cell = cellAt(e);
    if (!cell) return;
    a.from = { cell, x: e.clientX, y: e.clientY, swiped: false };
    if (multiAim(a.id)) a.hover = cell;
    else if (a.id !== 'thuy') a.at = [cell[0], cell[1], 0];
    paintAim();
  }
  function aimMove(e) {
    const a = G.aiming, from = a.from;
    if (a.id !== 'thuy') {
      const cell = cellAt(e);
      if (!cell) return;
      if (multiAim(a.id)) a.hover = cell; else a.at = [cell[0], cell[1], 0];
      return paintAim();
    }
    const dx = e.clientX - from.x, dy = e.clientY - from.y;
    if (Math.hypot(dx, dy) < board.clientWidth / N * 0.6) return;
    from.swiped = true;
    a.at = [from.cell[0], from.cell[1], (Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8]; // 0 = sang phải, quay theo chiều kim đồng hồ
    paintAim();
  }
  function aimEnd(e) {
    const a = G.aiming, from = a.from, cell = cellAt(e);
    a.from = null;
    if (multiAim(a.id)) { // mỗi lần thả là thêm một cụm; chạm vào cụm đã chọn thì bỏ nó
      a.hover = null;
      if (from && cell) {
        const had = a.at.findIndex(([r, c]) => cell[0] >= r && cell[0] <= r + 1 && cell[1] >= c && cell[1] <= c + 1);
        const r = clampTo(cell[0], 0, N - 2), c = clampTo(cell[1], 0, N - 2);
        if (had >= 0) a.at.splice(had, 1);
        else if (!a.at.some(([y, x]) => Math.abs(y - r) < 2 && Math.abs(x - c) < 2)) a.at.push([r, c]);
      }
      paintAim(); a.show();
      if (a.at.length >= TUNE.area[a.id][a.full ? 1 : 0]) fireAim(a.at);
      return;
    }
    // Thổ, Mộc: thả ngoài bàn là chưa đánh. Thủy: phải vuốt mới đánh.
    if (from && (a.id === 'thuy' ? from.swiped : cell)) fireAim(a.at);
  }

  async function botTurn(side, extra) {
    const round = G.round, u = G[side], v = G[foeOf(side)], lv = LEVELS[G.lv[side]];
    if (extra) say(`${u.name} được thêm lượt!`);
    await sleep(500);
    if (round !== G.round) return;
    if (ready(side, 'ult') && wantsUlt(side)) { await castUlt(side, aiAim(side)); if (round !== G.round || dead()) return; ensureMove(); }
    // dựng khiên khi đối thủ sắp đánh mạnh
    if (ready(side, 'guard') && (v.nu >= TUNE.nuHalf || v.double || angry(foeOf(side))) && Math.random() < lv.guard) doGuard(side);
    // máy hệ Thủy chờ nhiều mana mới bắn, trừ khi bắn là kết liễu
    const hold = u.el === 'thuy' && u.mana < 9 && v.hp > u.mana * TUNE.arrow && Math.random() < 0.85;
    if (ready(side, 'skill') && !hold && Math.random() < lv.skill) {
      if (!await castSkill(side)) return;
      if (dead()) return;
      ensureMove();
    }
    const [a, b] = aiMove(side);
    a.el.classList.add('aim'); b.el.classList.add('aim');
    await sleep(G.watch ? 1200 : 550);
    if (round !== G.round) return;
    a.el.classList.remove('aim'); b.el.classList.remove('aim');
    const done = await swapAndResolve(side, a, b);
    if (round !== G.round) return;
    await nextTurn(done?.extra ? side : foeOf(side), !!done?.extra);
  }
  function wantsUlt(side) {
    const u = G[side], v = G[foeOf(side)];
    // chiêu khủng: đầy nộ mới tung được; màn càng cao máy càng tung ngay, đối thủ dựng khiên thì chờ
    if (mega(side)) return !v.guard && Math.random() < G.floor.megaHam;
    const kill = v.hp <= v.max * TUNE.ultHalf * (TUNE.ultScale[u.id] ?? 1);
    if (kill) return true;
    if (v.guard) return false;
    if (u.nu >= TUNE.nuFull) return Math.random() < 0.75;
    return Math.random() < 0.3;
  }

  function dead() {
    if (G.over) return true;
    if (G.foe.hp > 0 && G.me.hp > 0) return false;
    finish(G.foe.hp <= 0 && G.me.hp <= 0 ? G.turn === 'me' : G.foe.hp <= 0);
    return true;
  }

  // Xoá, rơi, lặp lại đến khi bàn ổn định. Trả về true nếu có hàng từ 4 viên.
  async function resolve(side) {
    const round = G.round;
    let combo = 0, extra = false;
    for (;;) {
      const runs = findRuns();
      if (!runs.length) break;
      combo++;
      if (runs.some(run => run.length >= 4)) extra = true;
      SFX.match(combo);
      const clear = new Set(runs.flat());
      const origin = [...clear].map(x => x.el);
      specials(runs, clear, !G.speed);
      const prize = takeChest(side, clear, runs);
      const gifts = takeGifts(side, clear, runs);
      breakIce(clear);
      if (G.speed) {
        G.origin = origin.map(FX.mid); G.originSide = side;
        FX.pieces([...clear].map(x => x.el), el => colorOf(el.tile.t));
        if (combo >= 2 || clear.size >= 5) FX.quake(wrap, Math.min(8, combo * 2 + clear.size * 0.4));
        if (combo >= 3 || clear.size >= 7) {
          const p = FX.mid(wrap);
          FX.words(['NGON!', 'TUYỆT!', 'ĐỈNH!', 'SIÊU CẤP!', 'BÙNG NỔ!'][Math.min(4, combo - 1)], p.x, p.y - p.h * 0.3, '#ffd23f', Math.min(46, 30 + combo * 4));
        }
      }
      strike(side, clear, combo, runs.some(run => run.length >= 5 && run[0].t === 'kiem'), runs.some(run => run.length >= 4 && run[0].t === 'kiem'));
      prize?.();
      gifts?.();
      await drop(clear, 'gone');
      if (round !== G.round || G.me.hp <= 0 || G.foe.hp <= 0) break;
    }
    return extra;
  }
  // Ghép 4 nổ cả hàng, ghép 5 nổ cả màu, chữ L/T nổ 3x3.
  function specials(runs, clear, quiet) {
    for (const run of runs) {
      const mid = run[run.length >> 1], flat = run[0].r === run[1].r;
      if (run.length >= 5) {
        const same = tiles().filter(x => x.t === mid.t && !clear.has(x));
        if (!quiet) FX.chain(mid.el, same.map(x => x.el), colorOf(mid.t));
        same.forEach(x => clear.add(x));
      } else if (run.length === 4) {
        const line = tiles().filter(x => flat ? x.r === mid.r : x.c === mid.c);
        if (!quiet) FX.beam(mid.el, board, flat, colorOf(mid.t));
        line.forEach(x => clear.add(x));
      }
    }
    const seen = new Set();
    for (const x of runs.flat()) {
      if (!seen.has(x)) { seen.add(x); continue; }
      tiles().filter(y => Math.abs(y.r - x.r) <= 1 && Math.abs(y.c - x.c) <= 1).forEach(y => clear.add(y));
    }
  }
  async function drop(cells, cls) {
    const round = G.round;
    cells.forEach(x => x.el.classList.add(cls));
    await sleep(cls === 'gone' ? 210 : 420);
    if (round !== G.round) return;
    cells.forEach(x => { x.el.remove(); G.grid[x.r][x.c] = null; });
    for (let c = 0; c < N; c++) {
      // đá rơi xuống các ô chơi được của cột, đi xuyên qua ô khoét
      const slots = [];
      for (let r = N - 1; r >= 0; r--) if (!hole(r, c)) slots.push(r);
      let write = 0;
      for (let r = N - 1; r >= 0; r--) {
        const x = G.grid[r][c];
        if (!x) continue;
        G.grid[r][c] = null;
        place(x, slots[write++], c);
      }
      const rest = slots.slice(write), missing = rest.length ? rest[0] + 1 : 0;
      for (const r of rest) makeTile(drawStone(), r, c, r - missing);
    }
    await sleep(230);
  }

  /* ---------- tác dụng của đá ---------- */
  // Nổi Giận: phần máu còn lại thua đối thủ từ rageGap trở lên thì kiếm đánh mạnh hơn.
  const angry = side => G[foeOf(side)].hp / G[foeOf(side)].max - G[side].hp / G[side].max >= TUNE.rageGap;
  // đá lửa của Phượng Hoàng: cả bàn cháy, đối thủ của người tung ghép viên nào bị thiêu viên đó
  function chayDa(x) {
    if (x.t === 'ruong' || x.t === 'qua') return;
    x.fire = G.lua.side; x.lua = true; mark(x);
    x.el.style.setProperty('--tre', `-${Math.random().toFixed(2)}s`); // mỗi viên cháy lệch nhịp nhau
  }
  function tatLua() {
    G.lua = null;
    tiles().forEach(x => { if (x.lua) { x.lua = false; x.fire = null; mark(x); } });
  }
  function trap(side, cells) {
    let n = 0, chay = 0;
    cells.forEach(x => { if (x.fire && x.fire !== side) x.lua ? chay++ : n++; });
    if (!n && !chay) return;
    say(chay ? `🔥 ${G[side].name} ghép đá lửa, bị thiêu: ${chay + n} viên.` : `${G[side].name} ghép trúng lửa gài: ${n} viên.`);
    banner(chay ? '🔥 BỊ THIÊU ĐỐT!' : '🔥 GIẪM LỬA!', '#ff8a3c');
    G.origin = null;
    hurt(G[side], TUNE.mineHit * n + TUNE.luaHit * chay, ' 🔥', true);
  }
  function strike(side, cells, combo, crit, breaker) {
    if (!G.duel) trap(side, cells);
    const u = G[side], v = G[foeOf(side)];
    const count = {};
    cells.forEach(x => { count[x.t] = (count[x.t] || 0) + 1; });
    if (!G.duel && !G.khoa.duel) u.mom = Math.min(TUNE.momFull, u.mom + cells.size);
    for (const t of IDS) if (count[t]) stone(side, t, count[t]);
    if (count.kiem) {
      let amount = TUNE.sword * count.kiem * (1 + 0.25 * (combo - 1)) + u.fury;
      u.fury = 0;
      if (crit) amount *= 2;
      if (u.double) { u.double = false; amount *= 2; }
      if (u.tired === 1) amount *= 0.7;
      if (G.clock > TUNE.escalate) amount *= 1 + 0.06 * (G.clock - TUNE.escalate); // trận dài thì kiếm sắc dần
      if (beats(u.el, v.el)) amount *= 1 + TUNE.counter;
      if (angry(side)) amount *= TUNE.rageHit;
      // xuyên giáp chờ từ lượt trước được dùng ở nhát này
      if (breaker && v.guard) {
        v.guard = false;
        banner('💥 PHÁ KHIÊN!', '#ff9a4a');
        say(`${u.name} ghép 4 kiếm phá khiên của ${v.name}.`);
      }
      let tag = crit ? ' CHÍ MẠNG!' : '';
      if (!G.duel) {
        amount *= 1 + power(u, 'crit', 0.6);
        const got = Math.round(v.armor * power(u, 'power', 0.6));
        v.armor -= got;
        u.armor = Math.min(u.armorCap, u.armor + got);
        v.mana = Math.max(0, v.mana - Math.round(10 * power(u, 'absorb', 0.6)));
      }
      const lost = attack(side, Math.round(amount), { tag, edge: u.el === 'kim' });
      if (crit && lost) daze(v);
      if (u.el === 'hoa' && lost) v.burn = Math.max(v.burn, TUNE.ember);
    }
    hud();
  }
  // `t`: màu đá, `n`: số viên. Đúng hệ mình thì gấp đôi và được cộng nộ.
  function stone(side, t, n, noRage) {
    const u = G[side], v = G[foeOf(side)];
    const mine = t === u.el, k = n * (mine ? 2 : 1), x = xOf(side);
    if (mine && !noRage && !G.noRage) u.nu = Math.min(TUNE.nuFull, u.nu + Math.round(n * (side !== G.my && G.floor ? G.floor.nuMul : 1)));
    if (t === 'kim') u.armor = Math.min(u.armorCap, u.armor + TUNE.armor * k);
    if (t === 'hoa') heal(u, TUNE.heal * k, x);
    if (t === 'thuy') u.mana = Math.min(manaCap(u), u.mana + TUNE.mana * k);
    // đá nâu: ai ghép cũng được nộ (hệ Thổ được thêm phần đúng hệ ở trên, thành gấp đôi)
    if (t === 'tho' && !noRage && !G.noRage) u.nu = Math.min(TUNE.nuFull, u.nu + Math.round(n * TUNE.rage * (side !== G.my && G.floor ? G.floor.nuMul : 1)));
    if (t === 'moc') {
      const add = Math.min(TUNE.grow * k, TUNE.growCap - u.grown);
      u.grown += add; u.max += add; u.hp += add;
    }
    if (!beats(t, v.el)) return;
    if (t === 'kim') v.noheal = 2;
    if (t === 'moc') {
      const cut = Math.min(TUNE.wither * n, v.max - Math.round(v.base * 0.8));
      if (cut > 0) { v.max -= cut; v.hp = Math.min(v.hp, v.max); }
    }
    if (t === 'thuy') v.nu = Math.max(0, v.nu - Math.round(n * TUNE.quench));
    if (t === 'hoa') v.armor = Math.max(0, v.armor - TUNE.melt * n);
    if (t === 'tho') v.mana = Math.max(0, v.mana - TUNE.block * n);
  }

  /* ---------- sát thương và ngọc khảm ---------- */
  const power = (u, kind, cap = 1) => Math.min(cap, u.sockets.reduce((sum, g) => g.kind === kind && !g.sealed ? sum + Kho.stat(kind, g.level) : sum, 0) / 100);
  function proc(u, kind) {
    const dot = card(sideOf(u)).querySelector(`[data-kind="${kind}"]`);
    if (dot) { dot.classList.remove('proc'); void dot.offsetWidth; dot.classList.add('proc'); }
  }
  const manaCap = u => u.manaCap;
  // Trả về số máu đối thủ thật sự mất.
  function attack(side, amount, { tag = '', pierce = false, edge = false } = {}) {
    const u = G[side], v = G[foeOf(side)];
    if (amount <= 0) return 0;
    const before = v.hp;
    // khiên chặn phần lớn đòn, trừ cú chém tranh đoạt
    if (v.guard && !G.judging) {
      amount = Math.round(amount * TUNE.guardCut);
      tag += ' 🛡️';
    }
    hurt(v, amount, tag, pierce, edge);
    let back = power(v, 'reflect', 0.6);
    if (back) proc(v, 'reflect');
    if (v.wall) back += 0.4;
    if (back) hurt(u, Math.round(amount * back), ' phản!');
    return before - v.hp;
  }
  function daze(v) {
    if (v.hp <= 0 || v.daze || v.dazeRest) return;
    v.daze = 1; v.dazeSeen = false; v.dazeRest = 4;
    banner('😵 CHOÁNG!', '#ffe27a');
    say(`${v.name} bị choáng: lượt tới không dùng được chiêu.`);
    feel(sideOf(v), 'hurt', 1600);
  }
  function bind(v) {
    if (v.bound || v.boundRest) return;
    v.bound = true; v.boundRest = 4;
  }
  // Giáp giảm theo phần trăm (1 giáp = 1%, tối đa armorMax), mỗi đòn bị mòn một phần.
  function hurt(u, amount, tag = '', pierce = false, edge = false) {
    let cutBy = pierce ? 0 : Math.min(u.armor, TUNE.armorMax) / 100;
    cutBy *= 1 - power(G[foeOf(sideOf(u))], 'pierce', 0.6); // ngọc xuyên giáp của người đánh
    if (edge) cutBy *= TUNE.edge;
    const blocked = Math.round(amount * cutBy);
    if (blocked) u.armor -= Math.ceil(u.armor / (u.el === 'tho' ? TUNE.earthWear : TUNE.wear));
    let dmg = amount - blocked;
    // trần mỗi lượt: chuỗi nổ may mắn không được kết liễu trong một nước
    if (!G.judging) {
      const room = Math.max(0, TUNE.turnCap - (u.taken || 0));
      if (dmg > room) { dmg = room; tag += ' (chạm trần)'; }
      u.taken = (u.taken || 0) + dmg;
    }
    u.hp = Math.max(0, u.hp - dmg);
    // bị đánh càng đau thì Khí thế càng nạp nhanh (tính theo phần máu mất), để bên đang thua có cửa gỡ
    if (!G.duel && !G.judging && !G.khoa.duel) u.mom = Math.min(TUNE.momFull, u.mom + Math.round(dmg / u.max * TUNE.momHurt));
    const side = sideOf(u), attacker = foeOf(side), round = G.round;
    const text = dmg ? `-${dmg}${tag}` : tag.includes('trần') ? 'Đã chạm trần!' : 'Đỡ được!';
    if (!G.speed) return float(text, '#ff5a4a', xOf(side), 16);
    const impact = () => {
      if (round !== G.round) return;
      float(text, '#ff5a4a', xOf(side), 16);
      if (!dmg) return FX.shield(faceBox(side));
      const el = card(side);
      el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit');
      artMood(side, 'dau', dmg >= 40 ? 1100 : 750);
      artMood(attacker, 'cuoi', 900);
      SFX.hit();
      react(side, 'hurt', dmg);
      if (dmg >= 40) FX.quake(wrap, Math.min(9, dmg / 8));
    };
    const from = G.origin?.length && G.originSide === attacker ? G.origin : [FX.mid(faceBox(attacker))];
    feel(attacker, 'angry', 700);
    react(attacker, 'attack');
    FX.swords(from, faceBox(side), byId(G[attacker].id).color, Math.max(1, Math.min(3, 1 + Math.floor(amount / 30))), amount >= 50 ? 34 : 26, impact);
  }
  function heal(u, amount, x) {
    if (u.noheal) return;
    const got = Math.min(amount, u.max - u.hp);
    u.hp += got;
    if (got > 0) float(`+${got} máu`, '#9df27a', x, 14);
  }

  /* ---------- tung chiêu, đón chiêu, tiểu chiêu ---------- */
  function ready(side, kind) {
    const u = G[side];
    if (G.khoa[{ duel: 'duel', skill: 'chieu', guard: 'don' }[kind]]) return false; // màn đầu chưa mở
    if (kind === 'duel') return u.mom >= TUNE.momFull;
    if (u.daze) return false;
    if (kind === 'skill' && side === 'me' && G.floor?.noSkill) return false;
    if (kind === 'ult') return u.nu >= (mega(side) ? TUNE.nuFull : TUNE.nuHalf);
    if (kind === 'guard') return !u.guard && u.mana >= TUNE.guardCost;
    if (kind === 'skill' && u.sealed) return false; // phong ấn không chặn được Đón chiêu
    const skill = SKILLS[u.id], v = G[foeOf(side)];
    return u.mana >= skill.cost && !(u.id === 'moc' && (v.bound || v.boundRest)) && !(u.id === 'kim' && u.double);
  }
  // Người chơi bấm nút: 'ult', 'guard' hoặc 'skill'.
  async function press(kind) {
    if (G.aiming) { if (kind === 'ult') { closeAim(); hud(); } return; }
    if (!canPlay() || G.duel || !ready(G.my, kind) || G.gate && !G.gate(kind)) return;
    if (kind === 'ult' && G.speed && HERO[G[G.my].id].aim && !mega(G.my)) return openAim();
    if (G.net) return submit({ c: kind });
    await act(G.my, kind);
  }
  async function act(side, kind, n) {
    const round = G.round;
    if (kind === 'pass') return pass(side, n);
    if (G.over || G.duel || G.turn !== side || !ready(side, kind)) return;
    if (kind === 'duel') await duel(side);
    else if (kind === 'guard') doGuard(side);
    else if (kind === 'skill') { if (!await castSkill(side)) return; }
    else await castUlt(side, n);
    if (round !== G.round || dead()) return;
    ensureMove();
    G.busy = false; hud();
  }
  // hết giờ mà chưa đi: mất lượt
  async function pass(side, n) {
    const round = G.round;
    if (G.over || G.duel || G.turn !== side || n !== G.step) return;
    G.busy = true; select(null); hud();
    banner('⏳ HẾT GIỜ, MẤT LƯỢT!', '#ffb02e');
    say(`⏳ ${G[side].name} hết giờ, mất lượt.`);
    await sleep(800);
    if (round === G.round) await nextTurn(foeOf(side), false);
  }

  /* ---------- tạm dừng ---------- */
  const PAUSE_MAX = 60; // chơi với bạn: dừng tối đa 60 giây rồi tự chơi tiếp
  let pauseTimer = null;
  function setPause(on, byRival = false) {
    clearInterval(pauseTimer);
    G.paused = on;
    let box = $('#pause');
    if (!on) return box?.remove();
    if (!box) {
      box = document.createElement('div');
      box.id = 'pause';
      box.innerHTML = '<div><h2>⏸ Tạm dừng</h2><p></p><button type="button">▶ Chơi tiếp</button></div>';
      box.querySelector('button').onclick = () => { setPause(false); G.net?.pause(false); };
      view.appendChild(box);
    }
    const note = box.querySelector('p'), until = Date.now() + PAUSE_MAX * 1000;
    const show = () => {
      if (!G.net) return void (note.textContent = 'Trận đấu đang đứng yên.');
      const left = Math.max(0, Math.ceil((until - Date.now()) / 1000));
      note.textContent = `${byRival ? 'Đối thủ' : 'Bạn'} đã tạm dừng. Tự chơi tiếp sau ${left} giây.`;
      if (!left) setPause(false);
    };
    show();
    if (G.net) pauseTimer = setInterval(show, 500);
  }

  /* ---------- đếm giờ lượt, gợi ý nước ghép ---------- */
  let ticker = null, turnKey = '', used = 0, idle = 0, last = 0, told = false;
  function unhint() {
    idle = 0;
    board.querySelectorAll('.tile.hint').forEach(el => el.classList.remove('hint'));
  }
  // nước ăn được nhiều đá nhất, ưu tiên kiếm; không dùng số ngẫu nhiên để hai máy khỏi lệch
  function showHint() {
    const worth = m => m.runs.reduce((sum, run) => sum + run.length * (run[0].t === 'kiem' ? 1.5 : 1), m.open ? 6 : 0);
    const best = allMoves().sort((a, b) => worth(b) - worth(a))[0];
    if (!best) return;
    best.a.el.classList.add('hint');
    best.b.el.classList.add('hint');
  }
  function clearClock() {
    delete $('#intent').dataset.left;
    $('#intent').classList.remove('late');
  }
  function tick() {
    const now = Date.now(), mine = G.turn === G.my;
    let dt = now - last;
    last = now;
    if (G.paused) return;
    if (G.tut || G.over || G.duel || G.watch || view.hidden || (!G.net && !mine)) { clearClock(); unhint(); return; }
    const key = `${G.round}:${G.step}`;
    if (key !== turnKey) { turnKey = key; used = 0; told = false; unhint(); }
    // đang chạy hiệu ứng thì không tính giờ; chơi với máy thì mở bảng hay tắt màn hình cũng tạm dừng
    if (G.busy || G.pending) return;
    if (!G.net) {
      if (!$('#modal').hidden || document.hidden) return;
      dt = Math.min(dt, 1000);
    }
    used += dt;
    const left = Math.max(0, Math.ceil((G.turnMs - used) / 1000));
    $('#intent').dataset.left = left;
    $('#intent').style.setProperty('--p', Math.max(0, 1 - used / G.turnMs));
    $('#intent').classList.toggle('late', left <= 8);
    if (mine) {
      idle += dt;
      if (idle >= G.hintMs && !board.querySelector('.tile.hint')) showHint();
      if (used >= G.turnMs && !told && !G.aiming) {
        told = true; unhint();
        if (G.net) submit({ c: 'pass', n: G.step });
        else pass(G.my, G.step);
      }
    } else if (used >= G.turnMs + 6000 && !told && G.net && G.my === 'me') { // chủ phòng chờ thêm vài giây rồi bỏ lượt thay
      told = true;
      G.net.skip(G.step);
    }
  }
  const openDuel = () => press('duel');
  const ultimate = () => press('ult'), guard = () => press('guard'), skill = () => press('skill');
  // Thủ thế giữ kín: chỉ người thủ biết.
  function doGuard(side) {
    const u = G[side];
    u.mana -= TUNE.guardCost;
    u.guard = true;
    banner('🛡️ DỰNG KHIÊN!', '#8fd2ff');
    if (side !== G.my) window.LEO?.tip('guard');
    say(`🛡️ ${u.name} dựng khiên tới lượt sau: mọi đòn đánh vào chỉ còn ${TUNE.guardCut * 100}%. Ghép 4 kiếm trở lên thì phá được.`);
    hud();
  }
  // Tuyệt chiêu đập thẳng xuống từng ô: mỗi hệ một kiểu rơi và một thứ tự vỡ, không che bàn.
  function onBoard(cls, text, c, r, css = '') {
    const el = document.createElement('div');
    el.className = cls;
    el.textContent = text;
    el.style.cssText = `left:${(c + 0.5) * 100 / N}%;top:${(r + 0.5) * 100 / N}%;${css}`;
    board.appendChild(el);
    setTimeout(() => el.remove(), 900);
    return el;
  }
  function shatter(x) {
    const color = colorOf(x.t);
    FX.pieces([x.el], () => color);
    x.el.classList.remove('zone');
    x.el.classList.add('smash');
    const size = board.clientWidth / N;
    onBoard('crackring', '', x.c, x.r, `--e:${color}`).animate?.([{ scale: 0.3, opacity: 1 }, { scale: 1.25, opacity: 0 }], { duration: 380, easing: 'ease-out', fill: 'forwards' });
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2 + Math.random(), far = size * (0.55 + Math.random() * 0.45);
      onBoard('shard', '', x.c, x.r, `--e:${color}`).animate?.([{ translate: '0 0', rotate: '0deg', opacity: 1 }, { translate: `${Math.cos(a) * far}px ${Math.sin(a) * far + size * 0.3}px`, rotate: `${120 + i * 50}deg`, opacity: 0 }], { duration: 480, easing: 'cubic-bezier(.2,.7,.5,1)', fill: 'forwards' });
    }
  }
  async function smash(id, cells, way = 0, full = true) {
    if (!G.speed || !cells.length) return;
    const vx = Math.round(Math.cos(way * Math.PI / 4)), vy = Math.round(Math.sin(way * Math.PI / 4));
    const low = Math.min(...cells.map(x => x.c * vx + x.r * vy));
    const mid = key => cells.reduce((sum, x) => sum + x[key], 0) / cells.length, mr = mid('r'), mc = mid('c');
    const delay = (x, i) => id === 'kim' || id === 'hoa' ? Math.floor(i / 4) * 260   // từng cụm một
      : id === 'moc' ? i * 65                                                         // lan dần theo rễ
      : id === 'thuy' ? (x.c * vx + x.r * vy - low) * 90                              // theo đường lốc đi
      : Math.hypot(x.r - mr, x.c - mc) * 70;                                          // núi đè: từ giữa ra
    const LEAD = 300, IMPACT = 190; // hiệu ứng bay tới trước, chạm ô nào thì ô đó vỡ
    const size = board.clientWidth / N;
    const marks = cells.map((x, i) => {
      const p = FX.mid(x.el);
      return { x: p.x, y: p.y, at: (LEAD + delay(x, i) + IMPACT) / 1000, line: x.c * vy - x.r * vx };
    });
    window.ULTFX?.play(id, wrap, full, FX.quake, marks, size);
    // tiếng của từng hệ, khớp lúc hiệu ứng chạm bàn
    const keu = (ten, luc, to) => setTimeout(() => window.AM?.chieu(ten, to), luc);
    const cham = LEAD + IMPACT, dot = i => cham + delay(cells[i], i); // từng cụm 4 ô
    if (id === 'kim') cells.forEach((x, i) => { if (i % 4 === 0) keu('set', dot(i) - 60, 0.75); });
    else if (id === 'hoa') { keu('lua', 0, 0.9); cells.forEach((x, i) => { if (i % 4 === 0) keu('giam', dot(i), 0.7); }); }
    else if (id === 'moc') { keu('gai', cham, 1); keu('gai', cham + 700, 0.7); }
    else if (id === 'thuy') keu('song', 120, 1);
    else { keu('giam', cham, 1); keu('vo', cham + 120, 0.8); }
    setTimeout(() => flash(byId(id).color), LEAD + IMPACT);
    let last = 0;
    cells.forEach((x, i) => {
      const at = LEAD + delay(x, i) + IMPACT;
      last = Math.max(last, at);
      setTimeout(() => { if (x.el.isConnected) { shatter(x); if (i % 4 === 0) SFX.match(3 + (i / 4 | 0)); } }, at);
    });
    await sleep(last + 620);
  }
  // nhãn nhỏ cạnh người dùng chiêu phụ, không phủ màn hình
  function skilltag(side, text) {
    const box = faceBox(side).getBoundingClientRect?.();
    if (!G.speed || !box) return;
    const el = document.createElement('div');
    el.className = 'skilltag';
    el.textContent = text;
    el.style.setProperty('--e', byId(G[side].id).color);
    el.style.left = Math.max(80, Math.min(innerWidth - 80, box.left + box.width / 2)) + 'px';
    el.style.top = box.bottom + 4 + 'px';
    view.appendChild(el);
    setTimeout(() => el.remove(), 1400);
  }
  // thẻ báo chiêu phụ: nhân vật trượt vào từ mép dưới bàn, bên nào dùng thì hiện bên đó
  function skillcard(side, title) {
    if (!G.speed) return;
    const u = G[side], el = document.createElement('div'), r = wrap.getBoundingClientRect(), mine = onLeft(side);
    const src = window.FXIMG?.[`pose-${u.id}`] ?? (typeof NVSRC === 'function' ? NVSRC(`${u.id}-0`) : `nv/${u.id}-0.webp`);
    el.className = `skillcard${mine ? '' : ' foe'}`;
    el.style.setProperty('--e', byId(u.id).color);
    el.style.width = r.width * 0.34 + 'px';
    el.style.left = (mine ? r.left : r.right - r.width * 0.34) + 'px';
    el.style.top = r.bottom + 8 + 'px';
    el.innerHTML = `<i></i><img src="${src}" alt=""><b>${title}</b>`;
    view.appendChild(el);
    // tạm làm mờ dòng chat bên dưới để tên chiêu không đè lên chữ
    view.classList.add('casting');
    clearTimeout(view.castT);
    view.castT = setTimeout(() => view.classList.remove('casting'), 2000);
    setTimeout(() => el.remove(), 2100);
    return el;
  }
  // chiêu khủng đang mang thay hẳn tuyệt chiêu gốc (đủ nộ là tung); không dùng trong trận qua mạng.
  // Phía đối thủ chỉ có ở những màn tháp được giao chiêu (leo.js).
  const mega = side => {
    if (G.net || G.watch) return null;
    if (side === G.my) return window.MANH?.current() || null;
    return G.floor?.mega && window.MANH?.CHIEU.find(s => s.id === G.floor.mega) || null;
  };
  // mặt sợ hãi trên khung avatar: đổi sang mặt đau, mặt xám xanh, mồ hôi túa ra, run lẩy bẩy; trả về hàm gỡ
  function soHai(side) {
    const mat = faceBox(side), r = mat.getBoundingClientRect?.();
    if (!r?.width) return () => {};
    artMood(side, 'dau', 6500);
    const el = document.createElement('div');
    el.className = 'so-hai';
    el.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
    el.innerHTML = '<i></i><s></s><s></s><s></s><b>!?</b>';
    view.appendChild(el);
    return () => el.remove();
  }
  async function castMega(side, m) {
    if (side === G.my && !G.watch) window.NGAY?.ghi('chieu');
    const u = G[side], v = G[foeOf(side)], round = G.round;
    G.busy = true; u.nu = 0; hud();
    feel(side, 'angry', 3200);
    react(side, 'cast');
    say(`${u.name} tung ${m.name}!`);
    const inZone = new Set(tiles().filter(x => x.t !== 'ruong')), prize = takeChest(side, inZone, []), gifts = takeGifts(side, inZone, []);
    const { cells, tam, dong = [] } = m.id === 'rong' ? { cells: [...inZone] } : vungMega(m.id, [...inZone]);
    if (G.speed) {
      // nhân vật xuất chiêu trước, chiêu giáng sau
      await window.MANH.xuat(window.FXIMG?.[`pose-${u.id}`] ?? (typeof NVSRC === 'function' ? NVSRC(`${u.id}-0`) : `nv/${u.id}-0.webp`), m.name, u.name);
      if (round !== G.round) return;
      const foe = foeOf(side), matKia = faceBox(foe), matMinh = faceBox(side);
      // kiếm và đá khắc hệ đối thủ lao sang họ, đá còn lại (đá lợi) lao về mình
      const bay = cells.map(x => {
        const p = FX.mid(x.el);
        const mau = { kiem: '255,200,90', kim: '255,222,70', moc: '80,235,110', thuy: '80,190,255', hoa: '255,80,90', tho: '230,160,85' }[x.t] ?? '255,120,200';
        return { x: p.x, y: p.y, s: p.w, el: x.el, mau, kiem: x.t === 'kiem', dich: x.t === 'kiem' || (IDS.includes(x.t) && beats(x.t, v.el)) ? 'foe' : 'me' };
      });
      const khung = on => { card(side).classList.toggle('long-chu', on); card(foe).classList.toggle('long-bi', on); };
      khung(true);
      const hetSo = soHai(foe); // rồng vừa hiện là đối thủ đã sợ xanh mặt
      artMood(side, 'gian', 1800);
      const o = tiles().map(x => { const p = FX.mid(x.el); return { x: p.x, y: p.y, s: p.w, el: x.el }; });
      const dienChieu = m.id === 'rong' ? window.MANH.play.bind(null, wrap) : window.MANH.canh.bind(null, m.id, wrap);
      const luc = [view, () => {
        FX.quake(wrap, 14);
        G.origin = null;
        if (m.id === 'rong') cells.forEach(x => { x.el.style.visibility = 'hidden'; }); // chiêu khác tự giấu từng viên đúng lúc nó vỡ
        artMood(foe, 'dau', 4200);
        artMood(side, 'gian', 1400);
        react(foe, 'hurt', 90);
      }, {
        o, bay, tuPhai: side !== G.my, cells: bay, tam: tam && FX.mid(tam.el), dong: dong.map(x => { const p = FX.mid(x.el); return { x: p.x, y: p.y, s: p.w }; }), toi: { foe: FX.mid(matKia), me: FX.mid(matMinh) },
        den: phe => {
          if (round !== G.round) return;
          SFX.gem();
          if (phe === 'foe') { SFX.hit(); react(foe, 'hurt', 90); } else artMood(side, 'cuoi', 1400);
        },
      }];
      // Thần Long nhận (giậm, khung rung), chín chiêu còn lại nhận (khung rung, vỡ)
      if (m.id === 'rong') await dienChieu(luc[1], luc[0], luc[2]);
      else await dienChieu(...luc);
      khung(false);
      hetSo();
    }
    if (round !== G.round) return;
    const count = {};
    cells.forEach(x => { count[x.t] = (count[x.t] || 0) + 1; });
    for (const t of IDS) if (count[t]) stone(side, t, count[t], true); // đá bay về ai thì có tác dụng thật
    dong.forEach(x => { x.ice = true; mark(x); }); // đá bị đóng băng ở lại trên bàn, ghép trúng mới phá được
    const blasted = drop(cells, 'gone');
    // kiếm đã bay tới nơi rồi: đòn nổ ngay tại khung đối thủ
    G.origin = G.speed ? [FX.mid(faceBox(foeOf(side)))] : null; G.originSide = side;
    const chan = v.guard; // khiên đỡ thì không dính hiệu ứng kèm theo
    const nhe = side === G.my ? 1 : G.floor.megaLuc; // chiêu của địch trong tháp nhẹ hơn ở màn thấp
    attack(side, Math.round((v.max * m.dmg + TUNE.sword * (count.kiem || 0)) * nhe * (1 - power(v, 'immune', 0.6))), { tag: ` ${m.icon}`, pierce: m.id === 'saobang' && !chan });
    if (!chan) theoMega(side, m.id);
    u.tired = 2;
    hud();
    await blasted;
    if (round !== G.round) return;
    if (v.hp > 0 && u.hp > 0) { prize?.(); gifts?.(); }
    await sleep(200);
    if (round === G.round && v.hp > 0 && u.hp > 0) {
      G.noRage = true;
      await resolve(side);
      G.noRage = false;
    }
    hud();
  }
  // vùng đá mỗi chiêu khủng phá (Thần Long phá cả bàn)
  function vungMega(id, all) {
    const tron = list => takeSome([...list], list.length);
    let cells = all, tam = null, dong = [];
    if (id === 'vankiem') { const k = all.filter(x => x.t === 'kiem'); cells = [...k, ...tron(all.filter(x => x.t !== 'kiem')).slice(0, Math.max(0, 22 - k.length))]; }
    if (id === 'songthan') { const hang = [...new Set(all.map(x => x.r))].sort((a, b) => a - b), dau = rand(Math.max(1, hang.length - 2)), cum = hang.slice(dau, dau + 3); cells = all.filter(x => cum.includes(x.r)); }
    if (id === 'diachan') cells = all.filter(x => (x.r + x.c) % 2 === 0);
    if (id === 'bangphong') { // mảng hình thoi vỡ, rồi vài viên quanh đó bị đóng băng
      tam = tron(all.filter(x => x.r >= 2 && x.r <= N - 3 && x.c >= 2 && x.c <= N - 3))[0] ?? all[0];
      const cach = x => Math.abs(x.r - tam.r) + Math.abs(x.c - tam.c);
      cells = all.filter(x => cach(x) <= 2);
      dong = tron(all.filter(x => cach(x) > 2 && cach(x) <= 4 && !x.ice && !x.bomb && !x.rock && x.t !== 'qua')).slice(0, TUNE.bangDong);
    }
    if (id === 'phuong') cells = all.filter(x => x.r === x.c || x.r + x.c === N - 1);
    if (id === 'runggai') cells = all.filter(x => x.r === 0 || x.c === 0 || x.r === N - 1 || x.c === N - 1);
    if (id === 'hoden') cells = all.filter(x => x.r >= 1 && x.r <= N - 2 && x.c >= 1 && x.c <= N - 2);
    if (id === 'saobang') {
      tam = tron(all.filter(x => x.r >= 2 && x.r <= N - 3 && x.c >= 2 && x.c <= N - 3))[0] ?? all[0];
      cells = all.filter(x => (x.r - tam.r) ** 2 + (x.c - tam.c) ** 2 <= 9);
    }
    if (id === 'thienloi') cells = tron(all).slice(0, 26);
    return { cells, tam, dong };
  }
  // hiệu ứng kèm theo của từng chiêu khủng
  function theoMega(side, id) {
    const u = G[side], v = G[foeOf(side)];
    if (id === 'songthan') { v.fury = 0; u.burn = 0; G.song = { side, left: TUNE.songTurns }; }
    if (id === 'diachan') v.armor = Math.floor(v.armor / 2);
    if (id === 'bangphong') v.frozen = true;
    if (id === 'phuong') { G.lua = { side, left: TUNE.luaTurns }; tiles().forEach(chayDa); }
    if (id === 'runggai') v.noheal = 3;
    if (id === 'hoden') { v.mana = 0; v.nu = Math.floor(v.nu / 2); }
    if (id === 'thienloi') daze(v);
  }
  async function castUlt(side, at) {
    if (side === G.my && !G.watch && !mega(side)) window.NGAY?.ghi('chieu');
    if (mega(side)) return castMega(side, mega(side));
    const u = G[side], v = G[foeOf(side)], round = G.round, h = HERO[u.id];
    const full = u.nu >= TUNE.nuFull;
    G.busy = true; u.nu = 0; hud();
    cutin(side, `${h.icon} ${h.ult}`, full ? u.name : `${u.name} · bản non`);
    SFX.cast();
    feel(side, 'angry', 1600);
    react(side, 'cast');
    // chốt vùng phá ngay để người xem thấy chỗ sắp nổ
    const area = zone(u.id, full, at), cells = area.map(([r, c]) => G.grid[r][c]);
    cells.forEach(x => x.el.classList.add('zone'));
    say(`${u.name} tung ${h.ult}${full ? ' với toàn bộ nộ!' : ' khi mới tích một nửa.'}`);
    await sleep(1350);
    if (round !== G.round) return;
    G.origin = null;
    await sleep(200); // chờ ảnh tung chiêu tắt hẳn rồi mới đập đá
    if (round !== G.round) return;
    const inZone = new Set(cells), prize = takeChest(side, inZone, []), gifts = takeGifts(side, inZone, []);
    cells.length = 0;
    cells.push(...inZone);
    // nổ vùng đá: kiếm cộng thẳng vào đòn, đá màu cho người tung nhưng không nạp lại nộ
    const count = {};
    cells.forEach(x => { count[x.t] = (count[x.t] || 0) + 1; });
    // đá cùng hệ bị phá thì không cho gì (không nộ, không lợi ích), kẻo chọn đá mình là lời to
    for (const t of IDS) if (count[t] && t !== u.el) stone(side, t, count[t], true);
    trap(side, cells);
    G.origin = G.speed ? cells.map(x => FX.mid(x.el)) : null; G.originSide = side;
    await smash(u.id, cells, area.way, full);
    if (round !== G.round) return;
    SFX.boom();
    if (G.speed) FX.quake(wrap, full ? 9 : 5);
    const blasted = drop(cells, 'gone');
    let amount = Math.round(v.max * (full ? TUNE.ultFull : TUNE.ultHalf) * (TUNE.ultScale[u.id] ?? 1)) + TUNE.sword * Math.min(count.kiem || 0, u.id === 'moc' ? TUNE.vineSwords[full ? 1 : 0] : Infinity);
    amount = Math.round(amount * (1 - power(v, 'immune', 0.6)));
    const caught = v.guard;
    if (caught) {
      skilltag(foeOf(side), '🛡️ Khiên đỡ!');
      say(`Khiên của ${v.name} đỡ tuyệt chiêu: chặn phần lớn sát thương và mọi hiệu ứng kèm theo.`);
      SFX.gem();
      await sleep(900);
      if (round !== G.round) return;
      attack(side, amount);
    } else {
      attack(side, amount, { pierce: full && u.id === 'kim' });
      if (full) {
        if (u.id === 'moc') bind(v);
        if (u.id === 'thuy') v.mana = 0;
        if (u.id === 'hoa') v.burn = 3;
        if (u.id === 'tho') daze(v);
      }
    }
    u.tired = 2;
    hud();
    await blasted;
    if (round !== G.round) return;
    if (v.hp > 0 && u.hp > 0) { prize?.(); gifts?.(); }
    await sleep(200);
    // đá rơi xuống thành hàng thì tính như ghép bình thường
    if (round === G.round && v.hp > 0 && u.hp > 0) {
      G.noRage = true; // chuỗi nổ do chính tuyệt chiêu gây ra không nạp lại nộ
      await resolve(side);
      G.noRage = false;
    }
    hud();
  }
  function takeSome(list, n) {
    const out = [];
    while (out.length < n && list.length) out.push(list.splice(rand(list.length), 1)[0]);
    return out;
  }
  // hoá đá màu khác thành `t`, không để tự thành hàng ngay (chiêu là dọn đường, không phải nổ)
  function transform(t, n, from) {
    const pool = tiles().filter(x => x.t !== t && x.t !== 'ruong' && x.t !== 'qua' && (!from || x.t === from));
    for (let made = 0; made < n && pool.length;) {
      const [x] = takeSome(pool, 1), old = x.t;
      x.t = t;
      if (findRuns().length) { x.t = old; continue; }
      paint(x); made++;
    }
  }
  function reshape(side) {
    const u = G[side], v = G[foeOf(side)];
    if (u.id === 'kim') transform('kiem', TUNE.forge);
    if (u.id === 'moc') transform('moc', TUNE.grove);
    if (u.id === 'thuy') transform('thuy', TUNE.wash, v.el === 'thuy' ? null : v.el);
    if (u.id === 'hoa') takeSome(tiles().filter(x => !x.fire && !x.ice && !x.bomb && x.t !== 'ruong' && x.t !== 'qua'), TUNE.mines).forEach(x => { x.fire = side; mark(x); });
    if (u.id === 'tho') takeSome(tiles().filter(x => !x.rock && !x.ice && !x.bomb && x.t !== 'ruong' && x.t !== 'qua'), TUNE.rocks).forEach(x => { x.rock = side; mark(x); });
  }
  async function castSkill(side) {
    const u = G[side], v = G[foeOf(side)], s = SKILLS[u.id], round = G.round;
    G.busy = true; u.mana -= s.cost; hud();
    const badge = skillcard(side, `${s.icon} ${s.name}`);
    SFX.cast();
    say(`${u.name} dùng ${s.name}: ${s.desc}.`);
    await sleep(600);
    if (round !== G.round) return false;
    if (u.id === 'kim') u.double = true;
    else if (u.id === 'tho') { u.armor = Math.min(u.armorCap, u.armor + 25); u.wall = 3; }
    else if (u.id === 'moc') bind(v);
    else if (u.id === 'thuy') {
      const spent = Math.min(TUNE.arrowMax, u.mana + s.cost); // phần giá gốc đã trừ ở trên
      u.mana -= spent - s.cost;
      const got = Math.min(3, v.mana);
      v.mana -= got; u.mana = Math.min(manaCap(u), u.mana + got);
      G.origin = null;
      attack(side, Math.round(spent * TUNE.arrow * (1 - power(v, 'immune', 0.6))), { tag: ' 💧' });
    } else v.burn = 3;
    const look = x => x.t + (x.fire || '') + (x.rock || '');
    const before = new Map(tiles().map(x => [x, look(x)]));
    reshape(side);
    // nháy đúng những ô vừa bị chiêu phụ đổi
    if (G.speed) {
      const changed = tiles().filter(x => before.get(x) !== look(x));
      const card_ = badge?.getBoundingClientRect();
      const at = el => { const p = FX.mid(el); return { x: p.x, y: p.y }; };
      if (card_) window.ULTFX?.skill(u.id, wrap, changed.map(x => at(x.el)), board.clientWidth / N, { from: { x: card_.left + card_.width / 2, y: card_.top + card_.height / 3 }, own: at(faceBox(side)), foe: at(faceBox(foeOf(side))) });
      changed.forEach(x => x.el.animate?.([{ scale: 1 }, { scale: 1.28, filter: 'brightness(2)' }, { scale: 1 }], { duration: 520, iterations: 2, delay: 300, easing: 'ease-in-out' }));
    }
    hud();
    await sleep(1400); // chờ hiệu ứng diễn xong
    return round === G.round;
  }

  /* ---------- tranh đoạt: người đầy Khí thế chủ động mở, hai bên cùng một bàn xuất phát ---------- */
  const HAUL = [...IDS, 'kiem'];
  const emptyHaul = () => Object.fromEntries(HAUL.map(t => [t, 0]));
  // máy không ghép bàn thật: ước lượng số đá nó vét được trong 10 giây
  function botHaul(side) {
    const u = G[side], total = LEVELS[G.lv[side]].duel * DUEL_MS / 1000 * (0.75 + Math.random() * 0.5);
    const share = emptyHaul();
    share.kiem = 0.24;
    share[u.el] += 0.26;
    const rest = (1 - share.kiem - share[u.el]) / 4;
    IDS.forEach(t => { if (t !== u.el) share[t] = rest; });
    return Object.fromEntries(HAUL.map(t => [t, Math.round(total * share[t])]));
  }
  async function duel(opener) {
    const round = G.round, seed = rand(1000000000);
    G.busy = true; G[opener].mom = 0; hud(); select(null);
    say(`⚡ Khí thế ${G[opener].name} bùng nổ, tranh đoạt! Cùng một bàn xuất phát, ghép gì hưởng nấy.`);
    const box = document.createElement('div');
    box.className = 'countdown';
    wrap.appendChild(box);
    for (const n of ['3', '2', '1', 'GHÉP!']) {
      box.innerHTML = `<small>⚡ TRANH ĐOẠT ⚡</small><b>${n}</b><small>Ghép gì hưởng nấy · Ai nhiều kiếm hơn thì chém</small>`;
      SFX.match(n === 'GHÉP!' ? 6 : 1);
      await sleep(n === 'GHÉP!' ? 500 : 800);
      if (round !== G.round) break;
    }
    box.remove();
    if (round !== G.round) return;
    FX.clear();
    const bots = G.net ? [] : G.watch || !G.speed ? ['me', 'foe'] : ['foe'];
    const goal = {};
    bots.forEach(side => { goal[side] = botHaul(side); });
    G.haul = { me: emptyHaul(), foe: emptyHaul() };
    G.score = { me: 0, foe: 0 };
    G.duel = true; G.pending = false;
    view.classList.add('duel');
    window.LEO?.hide();
    window.LEO?.tip('duel');
    $('#chat').classList.remove('open');
    placeDuel();
    tally(0, 0);
    storm();
    const playing = !bots.includes(G.my), shared = random, grid = G.grid, nodes = [...board.children];
    if (playing) { random = seeded(seed); fillBoard(); G.busy = false; }
    hud(); // đổi tiêu đề sang "GHÉP NHANH!" dù tranh đoạt nổ ở lượt ai
    let left = G.duelMs, last = performance.now(), sent = 0;
    if (!G.speed) { bots.forEach(side => { G.score[side] = Math.round(goal[side].kiem); }); left = 0; } // chạy thử không hoạt cảnh: khỏi chờ 10 giây
    while (left > 0 && round === G.round) {
      await new Promise(r => setTimeout(r, 80));
      const now = performance.now(), dt = now - last;
      last = now;
      if (G.paused || (!G.net && !$('#modal').hidden)) continue;
      left -= G.watch ? dt / (G.speed || 1) : dt; // đang xem thì tranh đoạt cũng được tua
      bots.forEach(side => { G.score[side] = Math.round(goal[side].kiem * Math.min(1, 1 - left / G.duelMs)); });
      countdown(left);
      if (G.net && now - sent > 500) { sent = now; G.net.live(G.score[G.my]); }
    }
    while (playing && G.busy && round === G.round) await new Promise(r => setTimeout(r, 40));
    if (round !== G.round) return;
    bots.forEach(side => { G.haul[side] = goal[side]; });
    G.duel = false; G.busy = true;
    view.classList.remove('duel');
    select(null);
    if (playing) { board.replaceChildren(...nodes); G.grid = grid; random = shared; }
    if (G.net) {
      const net = G.net, got = {};
      say('Hết giờ! Chờ đối thủ...');
      net.submit({ c: 'haul', n: HAUL.map(t => G.haul[G.my][t]) });
      while (!got.me || !got.foe) {
        const cmd = await net.next();
        if (!cmd || round !== G.round) return;
        if (cmd.c === 'haul') got[cmd.side] = Object.fromEntries(HAUL.map((t, i) => [t, cmd.n[i]]));
      }
      G.haul = got;
    }
    await judge();
  }
  async function judge() {
    const sides = ['me', 'foe'], round = G.round;
    hud();
    await harvest();
    if (round !== G.round) return;
    // đá màu: ai vét được gì hưởng nấy, chỉ tính một phần
    for (const side of sides) {
      for (const t of IDS) {
        const n = Math.round(Math.min(TUNE.haulCap, G.haul[side][t]) * TUNE.haulPart);
        if (n) stone(side, t, n);
      }
      G.score[side] = G.haul[side].kiem;
    }
    const mine = G.score[G.my], theirs = G.score[foeOf(G.my)], diff = G.score.me - G.score.foe;
    tally(mine, theirs, true);
    hud();
    if (!diff) { banner('⚡ HOÀ!', '#fff'); say(`Kiếm bằng nhau ${mine} – ${theirs}, không ai chém được.`); await sleep(900); return; }
    const win = diff > 0 ? 'me' : 'foe', loser = G[foeOf(win)];
    say(`Kiếm ${mine} – ${theirs}: ${G[win].name} chém phần chênh.`);
    G.origin = null;
    G.judging = true;
    attack(win, Math.min(Math.round(Math.abs(diff) * TUNE.sword * TUNE.duelHit), Math.round(loser.max * TUNE.duelCap)), { tag: ' ⚡' });
    G.judging = false;
    hud();
    await sleep(1000);
  }
  // hai ô điểm kiếm to hai bên thanh đếm (chỉ màn ngang hiện; màn dọc ẩn trong art.css)
  function tally(mine, theirs, end) {
    if (!$('#tally')) view.insertAdjacentHTML('beforeend', '<div id="tally" aria-hidden="true"><div><b></b><small></small></div><div><b></b><small></small></div></div>');
    const box = $('#tally'), v = [mine, theirs], who = [G.watch ? G.me.name : 'Bạn', G.watch ? G.foe.name : 'Đối thủ'];
    clearTimeout(box.t);
    box.classList.toggle('end', !!end);
    if (end) box.t = setTimeout(() => box.classList.remove('end'), 1600);
    [...box.children].forEach((el, i) => {
      const [b, small] = el.children, old = +b.textContent || 0;
      small.textContent = '⚔️ ' + who[i];
      if (b.textContent !== String(v[i])) {
        b.textContent = v[i];
        el.classList.remove('pop');
        if (v[i] > old) { el.dataset.add = '+' + (v[i] - old); void el.offsetWidth; el.classList.add('pop'); }
      }
      el.classList.toggle('lead', v[i] > v[1 - i]);
      el.classList.toggle('lose', !!end && v[i] < v[1 - i]);
    });
  }
  // màn dọc: điểm và đồng hồ tranh đoạt nằm ở khoảng trống trên bàn; máy màn thấp thì xuống dưới bàn
  function placeDuel() {
    const fighters = [...view.querySelectorAll('.fighter')].map(x => x.getBoundingClientRect?.().bottom || 0);
    const r = wrap.getBoundingClientRect?.();
    if (!r || !view.style?.setProperty) return;
    const top = Math.max(0, ...fighters), room = r.top - top, low = room < 46;
    view.style.setProperty('--dt', (low ? r.bottom + 6 : top) + 'px');
    view.style.setProperty('--dh', (low ? 66 : room) + 'px');
  }
  // hết giờ: đá vét được bay từ bàn về đúng thanh của mỗi người
  async function harvest() {
    if (!G.speed) return;
    const from = wrap.getBoundingClientRect(), size = from.width / N;
    const goal = { kim: '.ar', moc: '.hp', thuy: '.mp', hoa: '.face', tho: '.hp', kiem: '.face' };
    let count = 0;
    for (const side of ['me', 'foe']) {
      HAUL.filter(t => G.haul[side][t]).forEach((t, i) => {
        const to = card(t === 'kiem' ? foeOf(side) : side).querySelector(goal[t])?.getBoundingClientRect();
        const art = G.grid.flat().find(x => x?.t === t)?.el.querySelector('img')?.src;
        if (!to || !art) return;
        const el = document.createElement('div'), mine = side === G.my;
        el.className = 'harvest';
        el.innerHTML = `<img src="${art}" alt=""><b>×${G.haul[side][t]}</b>`;
        el.style.setProperty('--e', mine ? '#4fb4ff' : '#ff6a4a');
        const x0 = from.left + from.width * (mine ? 0.27 : 0.73) + ((i % 2) - 0.5) * size * 1.3, y0 = from.top + from.height * 0.28 + Math.floor(i / 2) * size * 1.25;
        el.style.left = x0 + 'px';
        el.style.top = y0 + 'px';
        view.appendChild(el);
        const dx = to.left + to.width / 2 - x0, dy = to.top + to.height / 2 - y0;
        el.animate([
          { translate: '0 0', scale: 0.2, opacity: 0 },
          { translate: '0 0', scale: 1.15, opacity: 1, offset: 0.16 },
          { translate: '0 0', scale: 1, opacity: 1, offset: 0.52 },
          { translate: `${dx}px ${dy}px`, scale: 0.45, opacity: 0.9 },
        ], { duration: 1500, delay: i * 70, easing: 'cubic-bezier(.5,0,.4,1)', fill: 'both' });
        setTimeout(() => el.remove(), 1500 + i * 70);
        count = Math.max(count, i + 1);
      });
    }
    if (count) { SFX.gem(); await sleep(1500 + count * 70); }
  }
  function countdown(left) {
    tally(G.score[G.my], G.score[foeOf(G.my)]);
    $('#timer i').style.width = Math.max(0, 100 * left / G.duelMs) + '%';
    $('#timer span').innerHTML = `<b>⚡ ${Math.max(0, left / 1000).toFixed(1)}s</b><em>⚔️ ${G.watch ? G.me.name : 'Bạn'} ${G.score[G.my]} – ${G.score[foeOf(G.my)]} ${G.watch ? G.foe.name : 'Đối thủ'}</em>`;
  }
  async function duelMove(a, b) {
    const round = G.round, alive = () => round === G.round && G.duel;
    G.busy = true;
    swapCells(a, b);
    await sleep(190);
    if (!alive()) { G.busy = false; return false; }
    if (!findRuns().length) { swapCells(a, b); await sleep(190); G.busy = false; return false; }
    let combo = 0;
    for (let runs = findRuns(); runs.length && alive(); runs = findRuns()) {
      combo++;
      const clear = new Set(runs.flat());
      specials(runs, clear, true);
      const got = emptyHaul();
      clear.forEach(x => { got[x.t]++; G.haul[G.my][x.t]++; });
      G.score[G.my] = G.haul[G.my].kiem;
      SFX.match(combo);
      float(got.kiem ? `⚔️ +${got.kiem}` : `+${clear.size}`, got.kiem ? '#ffffff' : '#ffd23f', 50, 46);
      await drop(clear, 'gone');
    }
    if (alive()) ensureMove();
    G.busy = false;
    return true;
  }

  /* ---------- giao diện ---------- */
  // Hào quang là tất cả những gì đối thủ biết về nộ: 0 chưa có gì, 1 đang tụ, 2 có thể tung bất cứ lúc nào.
  const aura = u => u.nu >= TUNE.nuHalf ? 2 : u.nu >= 3 ? 1 : 0;
  function hud() {
    if (!G.me) return;
    for (const side of ['me', 'foe']) {
      const u = G[side], box = card(side), open = side === G.my || G.watch;
      const level = (sel, v) => box.querySelector(sel).style.setProperty('--v', Math.max(0, Math.min(1, v)));
      box.querySelector('.hp span').textContent = `${u.hp}/${u.max}`;
      level('.hp', u.hp / u.max);
      let ar = box.querySelector('.ar');
      if (!ar) {
        ar = document.createElement('div');
        ar.className = 'ar';
        ar.innerHTML = '<i></i><span></span>';
        box.querySelector('.hp').after(ar);
      }
      level('.ar', u.armor / u.armorCap);
      ar.querySelector('span').innerHTML = `${u.armor}<em>/${u.armorCap}</em>`;
      level('.mp', u.mana / manaCap(u));
      const mp = box.querySelector('.mp');
      (mp.querySelector('span') || mp.appendChild(document.createElement('span'))).textContent = `${u.mana}/${manaCap(u)}`;
      const nu = box.querySelector('.nu');
      nu.className = 'nu ' + (u.nu >= TUNE.nuFull ? 'full' : u.nu >= TUNE.nuHalf ? 'half' : '');
      level('.nu', u.nu / TUNE.nuFull);
      // đầy nộ: avatar bốc khí lực để đối phương biết mà đề phòng
      const hot = u.nu >= TUNE.nuFull && !G.over, face_ = box.querySelector('.face');
      box.classList.toggle('full-nu', hot);
      if (hot && !face_.querySelector('.luc')) face_.insertAdjacentHTML?.('beforeend', `<span class="luc">${'<b></b>'.repeat(9)}</span>`);
      nu.querySelector('span').textContent = `${u.nu}/${TUNE.nuFull}`;
      let mo = box.querySelector('.mo');
      if (!mo) {
        mo = document.createElement('div');
        mo.className = 'mo';
        mo.innerHTML = '<span></span><div><i></i></div><b></b>';
        box.appendChild(mo);
      }
      const full = u.mom >= TUNE.momFull;
      mo.querySelector('span').textContent = full ? '⚡ BÙNG NỔ!' : '⚡ Khí thế';
      level('.mo', u.mom / TUNE.momFull);
      mo.querySelector('b').innerHTML = full ? 'BÙNG NỔ!' : `${u.mom}<em>/${TUNE.momFull}</em>`;
      mo.classList.toggle('full', full);
      const art = box.querySelector('.face .art');
      if (art && ART[u.id] && !moodTimer[seat(side)]) { art.setAttribute('src', artOf(u, idleMood(u))); faceBox(side).dataset.mood = idleMood(u); }
      const mad = !G.over && angry(side);
      if (mad && !box.classList.contains('rage')) {
        banner('😡 NỔI GIẬN!', '#ff6a4a');
        say(`${u.name} nổi giận: kiếm đánh mạnh gấp ${TUNE.rageHit} cho tới khi gỡ lại.`);
      }
      box.classList.toggle('rage', mad);
      box.querySelector('.armor').textContent = [mad && '😡', u.fury && `⚔️+${u.fury}`, u.burn && '♨️', u.noheal && '🚫', u.daze && '😵', u.tired === 1 && '🥱', u.bound && '🌿', u.frozen && '❄️', G.lua && G.lua.side !== sideOf(u) && '♨️' + G.lua.left, G.song && G.song.side === sideOf(u) && '🌊' + G.song.left, u.pierceReady && '🗡️', u.sealed && '🔒', u.guard && '✋'].filter(Boolean).join(' ');
      box.classList.toggle('dazed', !!u.daze);
      box.classList.toggle('tired', u.tired === 1);
      box.classList.toggle('bound', !!u.bound);
      box.classList.toggle('menace', aura(u) === 2);
      box.classList.toggle('doubled', !!u.double);
      box.classList.toggle('turn', !G.duel && !G.over && G.turn === side);
      box.classList.toggle('guard', !!u.wall);
      box.classList.toggle('shielded', !!u.guard);
      const row = box.querySelector('.sockets'), key = u.sockets.map(g => g.kind + g.level + g.sealed).join();
      if (row.dataset.key !== key) {
        row.dataset.key = key;
        row.innerHTML = Array.from({ length: SOCKETS }, (_, i) => {
          const g = u.sockets[i];
          if (!g) return '<i></i>';
          const relic = RELICS[g.kind];
          return `<button data-slot="${i}" data-kind="${g.kind}" style="--g:${relic.color}" title="${relic.name}">${relic.icon}<em>${g.level}</em></button>`;
        }).join('');
      }
    }
    const me = G[G.my], foe = G[foeOf(G.my)];
    $('#intent').textContent = G.over ? 'Kết thúc' : G.duel ? 'GHÉP NHANH!' : G.watch ? 'Đang xem' : G.turn === G.my ? '' : 'Đối thủ';
    // lượt mình không ghi chữ: đồng hồ to hiện lên là biết
    $('#intent').classList.toggle('mine', !G.over && !G.duel && !G.watch && G.turn === G.my);
    wrap.classList.toggle('wait', !G.duel && !G.over && !G.watch && G.turn !== G.my);

    const idle = G.busy || G.pending || G.over || G.duel || G.turn !== G.my || G.watch;
    const button = (sel, icon, label, note, fill, ok) => {
      const b = $(sel);
      b.querySelector('i').style.width = Math.min(100, fill * 100) + '%';
      // chỉ vẽ lại khi đổi, để ảnh trên nút không chớp mỗi lần cập nhật
      const html = `<em>${art(`ic-${icon}`)}</em>${label}`, span = b.querySelector('span');
      if (span.dataset.html !== html) { span.dataset.html = html; span.innerHTML = html; }
      b.querySelector('small').textContent = note;
      b.disabled = idle || !ok || (!!G.aiming && sel !== '#ult');
      b.style.setProperty('--p', Math.max(0, Math.min(1, fill))); // vòng nạp quanh nút
      b.classList.toggle('charged', fill >= 1);
    };
    const s = SKILLS[me.id], h = HERO[me.id];
    button('#skill', me.el, s.name, me.sealed ? '🔒 bị phong' : me.el === 'thuy' && me.mana >= s.cost ? `đốt ${Math.min(me.mana, TUNE.arrowMax)} = ${Math.round(Math.min(me.mana, TUNE.arrowMax) * TUNE.arrow)}` : `mana ${Math.min(me.mana, s.cost)}/${s.cost}`, me.mana / s.cost, ready(G.my, 'skill'));
    $('#ult').style.setProperty('--half', TUNE.nuHalf / TUNE.nuFull);
    const m = mega(G.my);
    button('#ult', 'ult-' + me.el, m ? m.name : h.ult, m ? (me.nu >= TUNE.nuFull ? '🐉 đầy nộ' : `cần ${TUNE.nuFull} nộ`) : me.nu >= TUNE.nuFull ? 'đầy nộ' : me.nu >= TUNE.nuHalf ? 'bản non' : `cần ${TUNE.nuHalf} nộ`, me.nu / TUNE.nuFull, ready(G.my, 'ult'));
    $('#ult').classList.toggle('mega', !!m);
    $('#ult').dataset.chieu = m?.id ?? '';
    const ve = $('#ult em'); if (ve) ve.dataset.icon = m?.icon ?? '';
    button('#guard', 'guard', me.guard ? 'Có khiên' : 'Dựng khiên', `mana ${Math.min(me.mana, TUNE.guardCost)}/${TUNE.guardCost}`, me.mana / TUNE.guardCost, ready(G.my, 'guard'));
    $('#matchup').textContent = `⚔️ đánh · ${byId(me.el).element} tích nộ` + (beatsColor(foe) ? ` · ${beatsColor(foe)} khoá địch` : '');
  }
  const beatsColor = foe => HEROES.find(x => x.beats === foe.el)?.element;

  function fighter(side) {
    const u = G[side], box = card(side), h = byId(u.id);
    box.querySelector('b').textContent = u.name;
    box.style.setProperty('--e', h.color);
    box.dataset.el = u.id;
    box.querySelector('small').textContent = `${ELEMENT_ICON[u.id]} ${h.element}`;
    portrait(side);
  }
  function modal(title, html, buttons) {
    $('#modal').classList.remove('doc', 'tower', 'brief', 'modes', 'lobby');
    delete $('#modal').dataset.scene;
    $('#m-title').textContent = title;
    $('#m-body').innerHTML = html;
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
  function help() { rules(undefined, G[G.my].id); }

  // luật chơi chia tab, mở từ màn chính hoặc nút ? trong trận (khi đó tab Tướng chọn sẵn nhân vật của mình)
  function rules(back, mine) {
    const stone = t => `<img class="ic" src="${uiSrc(daTen(t))}" alt="">`;
    const pages = [
      ['Cơ bản', `<h3>Mục tiêu</h3>
        <p>Đổi chỗ hai viên đá cạnh nhau để xếp <b>3 viên cùng loại</b> trở lên. Đánh cho đối thủ <b>hết máu</b> là thắng.</p>
        <h3>Mỗi lượt</h3>
        <ul><li>Đi lần lượt, mỗi lượt <b>30 giây</b>, hết giờ là mất lượt.</li>
          <li>Đứng quá 8 giây, hai viên ghép được sẽ nhấp nháy gợi ý.</li>
          <li>Ghép 4 viên được <b>đi thêm</b>. Ghép 5 viên thì chí mạng và làm đối thủ choáng.</li></ul>
        <h3>Rương báu 🎁</h3>
        <p>Thỉnh thoảng rương hiện trên bàn, khoá lượt đầu rồi mở được trong ${TUNE.chestTurns} lượt. <b>Ghép đá ngay cạnh rương</b> để lấy thưởng ghi trên góc: ❤️ hồi ${TUNE.chestHeal * 100}% máu, ⚡ đầy mana thêm ${TUNE.chestRage} nộ, 💥 đánh ${TUNE.chestHit * 100}% máu đối thủ.</p>`],
      ['Đá', `<ul class="stones"><li>${stone('kiem')}<span><b>Kiếm</b>: cách đánh chính.</span></li>
          ${IDS.map(id => `<li>${stone(id)}<span><b>Đá ${byId(id).element}</b>: được ${COLOR[id].gain}.</span></li>`).join('')}</ul>
        <p>Đá nào ai ghép cũng được hưởng. Ghép đá <b>đúng hệ mình</b> thì gấp đôi và tích thêm <b>Nộ</b>.</p>`],
      ['Chiêu', `<h3>Ba nút chiêu</h3>
        <ul><li><b>Chiêu nhỏ</b> (trái): tốn mana.</li>
          <li><b>Tuyệt chiêu</b> (giữa): ${TUNE.nuHalf} nộ tung bản nhỏ (${Math.round(TUNE.ultHalf * 100)}% máu), ${TUNE.nuFull} nộ tung bản lớn (${Math.round(TUNE.ultFull * 100)}% máu). Chiêu còn phá một vùng đá: mỗi viên kiếm trong vùng cộng ${TUNE.sword} sát thương, đá màu vẫn cho lợi ích. Xem từng hệ ở tab Tướng.</li>
          <li><b>Dựng khiên</b> (phải, ${TUNE.guardCost} mana): cả hai cùng thấy. Tới lượt sau của bạn, mọi đòn đánh vào bạn chỉ còn ${TUNE.guardCut * 100}% và tuyệt chiêu mất hiệu ứng kèm theo. Khiên không dội đòn. Đối thủ ghép 4 kiếm trở lên thì phá khiên.</li><li><b>Trần sát thương:</b> một lượt chỉ lấy được tối đa ${TUNE.turnCap} máu của đối thủ, dù chuỗi nổ dài đến đâu.</li><li><b>Phá đá bằng tuyệt chiêu:</b> đá cùng hệ mình bị phá không cho gì; chuỗi nổ sau đó không nạp nộ.</li></ul>
        <h3>Tranh đoạt</h3>
        <p>Thanh <b>Khí thế</b> (${TUNE.momFull}) đầy, bị đánh càng đau nạp càng nhanh, thì hai bên cùng ghép 10 giây. Ai nhiều kiếm hơn chém phần chênh (tối đa ${TUNE.duelCap * 100}% máu). Đá màu được hưởng ${TUNE.haulPart * 100}%. Lúc này không dùng được chiêu.</p>`],
      ['Khắc hệ', `<h3>Khắc hệ</h3>
        <p>Vào trận, giáp đầy sẵn còn mana có một nửa. Mức tối đa mỗi hệ: ${HEROES.map(h => `${h.element} ${TUNE.start[h.id].ar} giáp, ${TUNE.start[h.id].mp} mana`).join(' · ')}. Bên khắc hệ được thêm ${TUNE.khac.ar} giáp và ${TUNE.khac.mp} mana vào mức tối đa.</p>
        <p>Khắc hệ đối thủ thì kiếm mạnh thêm ${Math.round(TUNE.counter * 100)}%, và ghép màu khắc hệ sẽ khoá một thứ của họ:</p>
        <ul>${IDS.map(id => `<li><b>${byId(id).element}</b> khắc ${byId(byId(id).beats).element}: ${COLOR[id].lock}.</li>`).join('')}</ul>
        <h3>Giáp</h3>
        <p>30 giáp là giảm 30% sát thương, tối đa ${TUNE.armorMax}%. Mỗi đòn trúng làm giáp mòn đi.</p>
        <h3>Nổi Giận</h3>
        <p>Máu còn lại thua đối thủ từ ${TUNE.rageGap * 100}% trở lên thì kiếm đánh mạnh gấp ${TUNE.rageHit}.</p>`],
      ['Ký hiệu', `<h3>Ngọc khảm</h3>
        <p>Luôn có tác dụng, không may rủi. Mỗi nhát kiếm: 💥 thêm sát thương, 🗡️ xuyên bớt giáp, 🧲 rút bớt giáp địch về mình, 🔒 rút mana địch. 🛡️ giảm sát thương tuyệt chiêu và Thủy Tiễn, 🔁 dội đòn.</p>
        <h3>Trên thẻ</h3>
        <p>Thanh vàng 🛡 là giáp · ♨️ đang cháy · 🚫 không hồi máu được · ✋ đang có khiên.</p>
        <h3>Trạng thái xấu</h3>
        <p>😵 choáng: không dùng được chiêu · 🥱 vừa tung chiêu: lượt sau kiếm yếu đi · 🌿 trói: mất lượt.</p>`],
      ['Tướng', `<div class="pick">${HEROES.map(h => `<button type="button" data-hero="${h.id}" style="--e:${h.color}" aria-label="${h.name}">${face(h.id)}</button>`).join('')}</div>
        ${HEROES.map(h => `<div class="who-rule" data-of="${h.id}" style="--e:${h.color}"><p><b>${h.name}</b> · Hệ ${h.element} (khắc ${byId(h.beats).element})<br>
          <b>Nội tại</b>: ${PASSIVE[h.id]}.<br>${SKILLS[h.id].icon} <b>${SKILLS[h.id].name}</b> (${SKILLS[h.id].cost} mana): ${SKILLS[h.id].desc}.<br>${HERO[h.id].icon} <b>${HERO[h.id].ult}</b>: ${HERO[h.id].extra}; ${HERO[h.id].zone}.</p></div>`).join('')}`],
    ];
    const muc = [['sach', 'Mục tiêu, lượt chơi và điều kiện thắng.'], ['o', 'Các loại đá và hiệu ứng ghép.'], ['sao', 'Chiêu thức và cách dùng.'], ['kiem', 'Kim, Mộc, Thổ, Thủy, Hỏa khắc nhau.'], ['khoa', 'Ý nghĩa các biểu tượng trong trận.'], ['tuong', 'Đặc điểm của 5 chiến binh.']];
    modal('Luật chơi', `<div class="guide list"><div class="tabs" role="tablist">${pages.map(([name], i) => `<button type="button" role="tab" data-tab="${i}"><img src="ui/moi/ic-${(muc[i] ?? muc[0])[0]}.webp" alt=""><span><b>${name}</b><small>${(muc[i] ?? muc[0])[1]}</small></span></button>`).join('')}</div>
      ${pages.map(([, html], i) => `<section data-page="${i}">${html}</section>`).join('')}</div>`, [['Đã hiểu', back]]);
    $('#modal').classList.add('doc');
    const box = $('#m-body');
    const tab = n => {
      box.querySelector('.guide').classList.remove('list');
      box.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === String(n)));
      box.querySelectorAll('[data-page]').forEach(p => { p.hidden = p.dataset.page !== String(n); });
      box.scrollTop = 0;
    };
    const hero = id => {
      box.querySelectorAll('[data-hero]').forEach(b => b.setAttribute('aria-selected', b.dataset.hero === id));
      box.querySelectorAll('[data-of]').forEach(p => { p.hidden = p.dataset.of !== id; });
    };
    box.querySelectorAll('[data-tab]').forEach(b => { b.onclick = () => tab(b.dataset.tab); });
    box.querySelectorAll('[data-hero]').forEach(b => { b.onclick = () => hero(b.dataset.hero); });
    hero(mine || document.querySelector('#roster [aria-pressed="true"]')?.dataset.id || IDS[0]);
    box.querySelectorAll('[data-page]').forEach(p => { p.hidden = true; });
  }

  /* ---------- chọn đối thủ, mã phòng ---------- */
  // chọn chế độ chơi; đấu với máy thì đối thủ ra ngẫu nhiên
  function chooseFoe(myId) {
    const me = byId(myId), others = HEROES.filter(h => h.id !== myId);
    const title = window.LEO.title();
    const card = (icon, name, sub) => `<span class="ico">${icon}</span><span><b>${name}</b><small>${sub}</small></span>`;
    modal('Chọn chế độ', `<img class="cut" src="ui/moi/nv-${myId}.webp" alt=""><p>${me.name} · hệ ${me.element}<br><b>${PASSIVE[myId]}</b></p>`, [
      [card('<img src="ui/moi/ic-kiem.webp" alt="">', 'Đấu với máy', 'Đối thủ ngẫu nhiên'), () => start(myId, pick(others).id), 'mode'],
      ...Object.entries(LEVELS).map(([key, lv]) => [`${lv.icon} ${lv.name}`, () => {
        level = key;
        try { localStorage.setItem('nguhanh.level', key); } catch { /* không lưu được */ }
        chooseFoe(myId);
      }, `level${key === level ? ' on' : ''}`]),
      [card('<img src="ui/moi/ic-thap.webp" alt="">', 'Tháp Ngũ Hành', title ? `🏅 ${title}` : '5 tháp · 100 màn'), () => window.LEO.towers(myId), 'mode leo-tower'],
      [card('<img src="ui/moi/ic-tay.webp" alt="">', 'Chơi với bạn', 'Tạo hoặc nhập mã phòng'), () => roomMenu(myId), 'mode'],
      ['🎓 Hướng dẫn', () => window.LEO.teach(myId), 'mini'],
      ['👀 Xem máy đấu', () => start(myId, pick(others).id, { watch: true, levels: { me: 'hard', foe: 'hard' } }), 'mini'],
      ['✕ Đóng', () => { if (G.over) leave(); }, 'mini'],
    ]);
    $('#modal').classList.add('modes');
    $('#modal').dataset.scene = myId;
  }
  let room = null, attempt = 0;
  const inviteLink = code => `${window.location?.origin ?? ''}${window.location?.pathname ?? ''}?phong=${code}`;
  async function share(button, link) {
    const label = button.querySelector('b');
    try {
      if (navigator.share) return await navigator.share({ title: window.tr?.('Ngũ Hành Chibi') ?? 'Ngũ Hành Chibi', text: window.tr?.('Vào đấu với mình một trận!') ?? 'Vào đấu với mình một trận!', url: link });
      await navigator.clipboard.writeText(link);
      label.textContent = 'Đã chép link, dán vào tin nhắn';
    } catch (err) {
      if (err?.name !== 'AbortError') label.textContent = 'Nhấn giữ link bên dưới để chép';
    }
  }
  // phòng chờ: mình bên trái, bạn bên phải (chưa có ai thì là chỗ bấm mời), chủ phòng bấm Bắt đầu
  let lobbyState = null;
  function waitingRoom(state, myId) {
    lobbyState = state;
    // đang đọc hướng dẫn thì đừng chen ngang; bấm Đã hiểu là về phòng với tin mới nhất
    if (!$('#modal').hidden && $('#modal').classList.contains('doc')) return;
    const { code, host, mine, rival, ready } = state;
    const guide = () => rules(() => waitingRoom(lobbyState, myId), lobbyState.mine);
    const leaveRoom = () => { closeRoom(); roomMenu(myId); };
    const slot = (id, who, ok) => `<div class="slot"><img class="cut" src="ui/moi/nv-${id}.webp" alt=""><b>${byId(id).name}</b><small>${who} · Hệ ${byId(id).element}</small>${ok ? '<u>✅ Đã sẵn sàng</u>' : ''}</div>`;
    const empty = `<button type="button" class="slot invite"><i>+</i><b>Mời bạn</b><small>Gửi link qua Zalo, Messenger</small></button>`;
    modal('Phòng chờ', `<div class="pair">${slot(mine, 'Bạn')}<em>VS</em>${rival ? slot(rival, 'Đối thủ', host && ready) : empty}</div>
      <p>Chọn tướng của bạn</p><div class="pick">${HEROES.map(h => `<button type="button" data-hero="${h.id}" aria-pressed="${h.id === mine}" aria-label="${h.name}"><span class="face">${face(h.id)}</span></button>`).join('')}</div>
      ${host && !rival ? `<p class="code">Mã phòng <strong>${code}</strong></p><p class="url">${inviteLink(code)}</p>` : ''}
      <p>${!rival ? 'Đang chờ bạn vào… Giữ trang này mở nhé.' : host ? (ready ? 'Bạn ấy đã sẵn sàng, bấm Bắt đầu!' : 'Chờ bạn ấy bấm Sẵn sàng…') : (ready ? 'Đã sẵn sàng. Chờ chủ phòng bấm Bắt đầu…' : 'Chọn tướng rồi bấm Sẵn sàng.')}</p>`,
    [...(!rival ? [] : host ? [[ready ? '⚔️ Bắt đầu' : '⏳ Chờ bạn sẵn sàng', () => room?.start(), 'go']]
      : [[ready ? '✖ Chưa sẵn sàng' : '✅ Sẵn sàng', () => room?.setReady(!ready), 'go']]),
      ['📖 Hướng dẫn', guide, 'huong-dan'], ['Rời phòng', leaveRoom]]);
    $('#modal').classList.add('lobby');
    if (host && rival && !ready) $('#m-actions > button.go').disabled = true;
    const invite = $('#m-body .invite');
    if (invite) invite.onclick = () => share(invite, inviteLink(code));
    for (const b of $('#m-body').querySelectorAll('[data-hero]')) b.onclick = () => room?.pick(b.dataset.hero);
  }
  // mở game từ link mời: vào thẳng phòng chờ, đổi tướng trong đó
  function invited(code) { connect(HEROES[0].id, code); }
  function closeRoom() {
    attempt++;
    room?.close();
    room = G.net = null;
    Chat.online(null);
  }
  function roomMenu(myId, note = '', last = '') {
    modal('Chơi với bạn', `<p>Bạn dùng <b>${byId(myId).name}</b>. Một người tạo phòng, người kia nhập mã.</p>
      <input id="room-code" maxlength="5" value="${last}" placeholder="MÃ PHÒNG" autocomplete="off" autocapitalize="characters" aria-label="Mã phòng">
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
    const player = { hero: myId, gear: () => Kho.equipped(player.hero).map(g => ({ kind: g.kind, level: g.level })) };
    let roomCode = code;
    try {
      const made = await Net.join(code, player, {
        code: text => { roomCode = text; if (live() && view.hidden) waitingRoom({ code: text, host: true, mine: player.hero, rival: null }, myId); },
        lobby: state => { if (live() && view.hidden) waitingRoom({ ...state, code: roomCode }, myId); },
        start: game => {
          if (!live()) return;
          $('#modal').hidden = true;
          start(game.heroes[0], game.heroes[1], { online: { net: room, my: room.host ? 'me' : 'foe', seed: game.seed, gear: game.gear } });
        },
        chat: text => live() && Chat.hear(text),
        pause: on => { if (live() && !G.over) setPause(on, true); },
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
          if (!playing) return roomMenu(myId, why, code || '');
          setPause(false);
          G.over = true; G.busy = false; G.duel = false; view.classList.remove('duel'); hud();
          modal('Mất kết nối', `<p>${why}</p>`, [['Về màn chính', leave]]);
        },
      });
      if (!live()) return made.close();
      room = made;
    } catch (err) {
      console.warn(err);
      if (live()) roomMenu(myId, 'Không tải được phần kết nối. Kiểm tra mạng rồi thử lại.', code || '');
    }
  }
  function stamp() {
    const units = [G.me, G.foe].map(u => [u.hp, u.max, u.armor, u.mana, u.nu, u.fury, u.burn, u.noheal, u.daze, u.dazeSeen, u.dazeRest, u.tired, u.bound, u.boundRest, u.guard, u.wall, u.double, u.grown, u.mom, u.gemRest, u.sealed, u.sealSeen, u.pierceReady, u.pierceTurn]);
    const text = JSON.stringify([G.grid.map(row => row.map(x => x && x.t + (x.fire || '') + (x.rock ? '#' + x.rock : '') + (x.t === 'ruong' ? x.left + x.prize : ''))), units, G.turn, G.clock, G.over]);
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
        } else await act(cmd.side, cmd.c, cmd.n ?? cmd.at);
      }
      if (round !== G.round) return;
      hud();
      net.check(stamp());
    }
  }

  /* ---------- bắt đầu, kết thúc ---------- */
  function start(myId, foeId, { watch = false, levels = { me: level, foe: level }, online = null, style = null, floor = null } = {}) {
    if (!online) closeRoom();
    window.LEO?.hide();
    G.floor = floor;
    G.khoa = floor?.khoa ?? {};
    view.dataset.khoa = Object.keys(G.khoa).join(' ');
    G.holes = new Set(floor?.holes || []);
    dressBoard(floor?.holes?.length ? floor.dang : '');
    G.outOfTurns = false;
    $('#leo-left')?.remove?.();
    G.tut = false;
    G.gate = null;
    G.turnMs = floor?.turnMs ?? 30000;
    if (floor) levels = { me: levels.me, foe: 'tower' };
    if (G.speed) G.speed = watch ? PACES[pace] : 1; // 0 = bỏ hết hoạt cảnh (khi chạy thử)
    G.step = 0; turnKey = '';
    calm();
    closeAim();
    setPause(false);
    clearInterval(ticker);
    if (G.speed) { last = Date.now(); ticker = setInterval(tick, 250); }
    clearClock();
    $('#fast').hidden = !watch;
    $('#full').hidden = watch || !!standalone; // nhường chỗ cho nút tua
    G.net = online?.net ?? null;
    G.my = online?.my ?? 'me';
    G.pending = false;
    random = online ? seeded(online.seed) : Math.random;
    const unit = id => ({ ...byId(id), el: id, hp: TUNE.hp[id], max: TUNE.hp[id], base: TUNE.hp[id], armor: 0, mana: 0, nu: 0, fury: 0, burn: 0, noheal: 0,
      daze: 0, dazeSeen: false, dazeRest: 0, tired: 0, bound: false, boundRest: 0, guard: false, taken: 0, wall: 0, double: false, grown: 0, sockets: [], mom: 0, gemRest: 0, sealed: 0, sealSeen: false, pierceReady: false, pierceTurn: 0 });
    Object.assign(G, { busy: false, over: false, duel: false, turn: 'me', streak: 0, clock: 0, chestAt: TUNE.chestFirst, lua: null, song: null });
    G.round++;
    G.noRage = false;
    G.watch = watch;
    G.lv = levels;
    const coin = () => Math.random() < 0.5 ? 'kiem' : 'no';
    G.style = style || { me: coin(), foe: coin() };
    G.me = unit(myId);
    G.foe = unit(foeId);
    G.me.sockets = Kho.equipped(myId).map(g => ({ ...g, sealed: 0 }));
    const avg = Math.round(G.me.sockets.reduce((sum, g) => sum + g.level, 0) / Math.max(1, G.me.sockets.length)) || 1;
    G.foe.sockets = Array.from({ length: SOCKETS }, () => ({ kind: pick(Object.keys(RELICS).filter(k => k !== 'hp' && k !== 'armor')), level: Math.max(1, Math.min(9, avg + rand(3) - 1)), sealed: 0 }));
    if (watch) G.me.sockets = G.foe.sockets.map(() => ({ kind: pick(Object.keys(RELICS)), level: 1, sealed: 0 }));
    if (watch) G.foe.sockets.forEach(g => { g.level = 1; });
    if (online) [G.me.sockets, G.foe.sockets] = online.gear.map(list => list.map(g => ({ ...g, sealed: 0 })));
    for (const u of [G.me, G.foe]) {
      const s = TUNE.start[u.el], bonus = beats(u.el, (u === G.me ? G.foe : G.me).el) ? TUNE.khac : { ar: 0, mp: 0 };
      u.armor = u.armorCap = s.ar + bonus.ar;
      u.manaCap = s.mp + bonus.mp;
      u.mana = Math.ceil(u.manaCap / 2);
    }
    // người đi sau được bù máu
    G.foe.base = G.foe.max = G.foe.hp = Math.round(G.foe.max * (1 + TUNE.secondHp));
    if (floor) { // địch mạnh theo tầng; không được bù lượt đi sau
      G.foe.base = G.foe.max = G.foe.hp = Math.round(TUNE.hp[foeId] * floor.hp);
      G.foe.sockets = G.foe.sockets.slice(0, floor.sockets).map(g => ({ ...g, level: Math.min(9, floor.gem) }));
    }
    // ngọc Sinh Lực, Thiết Giáp tăng chỉ số lúc vào trận; khi leo tháp người chơi còn được cộng theo cấp
    for (const u of [G.me, G.foe]) {
      const gem = kind => u.sockets.reduce((sum, g) => g.kind === kind ? sum + Kho.stat(kind, g.level) : sum, 0);
      const bac = floor && u === G.me ? Math.min(TUNE.capMax, window.MANH?.cap() ?? 1) - 1 : 0;
      u.base = u.max = u.hp = Math.round(u.max * (1 + gem('hp') / 100 + bac * TUNE.capHp));
      const giap = Math.round(gem('armor') + bac * TUNE.capGiap);
      u.armorCap += giap; u.armor += giap;
      if (G.khoa.giap) u.armor = u.armorCap = 0;
      if (G.khoa.mana) u.mana = u.manaCap = 0;
    }
    view.querySelectorAll('.sockets').forEach(row => { delete row.dataset.key; });
    view.querySelectorAll('.fighter').forEach(box => {
      if (box.querySelector('.nu')) return;
      const bar = document.createElement('div');
      bar.className = 'nu';
      bar.innerHTML = '<i></i><span></span>';
      box.appendChild(bar);
    });
    document.body.classList.add('fighting');
    view.classList.remove('duel');
    view.hidden = false;
    // đấu trường theo hệ của người đang xem
    const arena = window.BGIMG?.[G[G.my].id];
    view.classList.toggle('arena', !!arena);
    view.dataset.el = G[G.my].id; // chọn bộ tranh nút chiêu theo hệ
    if (arena) view.style.setProperty('--arena', `url("${arena}")`);
    fighter('me');
    fighter('foe');
    fx.innerHTML = '';
    G.origin = null;
    FX.clear();
    window.ULTFX?.stop();
    Chat.reset(watch ? 'Khán giả' : G[G.my].name, G[foeOf(G.my)].name);
    Chat.online(online ? text => online.net.chat(text) : null);
    // báo bên nào khắc hệ, được thêm bao nhiêu
    view.querySelectorAll('.khac').forEach(e => e.remove());
    for (const side of ['me', 'foe']) {
      if (!beats(G[side].el, G[foeOf(side)].el)) continue;
      const tag = document.createElement('div');
      tag.className = 'khac';
      tag.innerHTML = `<b>KHẮC HỆ!</b>+${TUNE.khac.ar} giáp · +${TUNE.khac.mp} mana`;
      card(side).appendChild(tag);
      say(`${G[side].name} khắc hệ đối thủ: thêm ${TUNE.khac.ar} giáp và ${TUNE.khac.mp} mana tối đa.`);
    }
    hud();
    fillBoard();
    if (floor) window.LEO.setup(floor);
    say(watch ? `Máy đấu máy: ${G.me.name} gặp ${G.foe.name}. Đoán xem ai chơi kiểu bào, ai dồn nộ.`
      : online ? `Chơi với bạn: ${G.my === 'me' ? 'bạn đi trước' : 'đối thủ đi trước'}. Bấm ? để xem luật.`
      : 'Ghép ⚔️ để đánh, ghép đá hệ mình để tích nộ. Bấm ? để xem luật.');
    if (watch) G.busy = true;
    hud();
    if (watch && G.speed) botTurn('me', false);
    if (online) netLoop();
    scrollTo(0, 0);
  }
  function leave() {
    closeAim();
    setPause(false);
    clearInterval(ticker);
    clearClock();
    closeRoom();
    G.round++; G.over = true; G.busy = false; G.duel = false;
    view.hidden = true;
    document.body.classList.remove('fighting');
  }
  function finish(win) {
    closeAim();
    setPause(false);
    const { me, foe } = G;
    G.over = true; G.busy = false;
    hud();
    feel(win ? 'me' : 'foe', 'happy', 0);
    feel(win ? 'foe' : 'me', 'ko', 0);
    react(win ? 'me' : 'foe', 'win');
    react(win ? 'foe' : 'me', 'ko');
    const online = !!G.net, round = G.round;
    if (online) win = win === (G.my === 'me');
    const mine = online ? G[G.my] : me, theirs = online ? G[foeOf(G.my)] : foe;
    const winner = win ? mine : theirs;
    let body = `<div class="face big">${face(winner.id, 'cuoi')}</div>`, buttons;
    if (G.watch) {
      body += `<p>${winner.name} thắng.</p>`;
      buttons = [['Xem trận nữa', () => start(me.id, foe.id, { watch: true, levels: G.lv })], ['Tôi vào đánh', () => chooseFoe(me.id)], ['Về màn chính', leave]];
    } else if (!G.floor) {
      const x2 = win && window.TROLUC?.x2();
      const loot = [...Kho.reward(win), ...(x2 ? Kho.reward(win) : [])].map(d => `<div>${Kho.orb(d.kind, d.level)}<small>${RELICS[d.kind].name}</small></div>`).join('');
      body += `<p>${win ? `${mine.name} đã hạ ${theirs.name}.` : `${theirs.name} đã thắng.`}</p><p><b>Nhặt được:</b></p><div class="gear">${loot}</div>`;
      buttons = online ? [['Đấu lại', () => { modal('Chờ đối thủ', '<p>Trận mới bắt đầu khi cả hai cùng bấm Đấu lại.</p>', [['Thoát phòng', leave]]); room?.again(); }], ['Thoát phòng', leave]]
        : [['Chơi lại', () => start(me.id, foe.id)], ['Đối thủ khác', () => start(me.id, pick(HEROES.filter(h => h.id !== me.id && h.id !== foe.id)).id)], ['Chọn nhân vật', leave]];
    }
    const title = G.watch ? `${winner.name} thắng!` : win ? 'Chiến thắng!' : 'Thất bại';
    const climbed = G.floor && window.LEO.result(win, G.floor, me.id);
    am(null, 1, G.watch || win);
    if (win && !G.watch) { window.NGAY?.ghi('thang'); if (G.floor) window.NGAY?.ghi('man'); }
    const diem = G.watch ? '' : window.MANH?.reward(win, !!G.floor) || '';
    body += diem;
    if (climbed) climbed.body += diem;
    const show = () => climbed ? modal(climbed.title, `<div class="face big">${face(winner.id, 'cuoi')}</div>` + climbed.body, climbed.buttons) : modal(title, body, buttons);
    if (G.speed) setTimeout(() => { if (round === G.round) show(); }, 1500);
    else show();
  }

  /* ---------- điều khiển ---------- */
  let drag = null;
  function select(x) {
    G.sel?.el.classList.remove('sel');
    G.sel = x;
    x?.el.classList.add('sel');
  }
  board.addEventListener('pointerdown', e => {
    if (G.aiming) { e.preventDefault(); aimStart(e); return; }
    const x = e.target.closest('.tile')?.tile;
    if (!x || G.over || G.watch || (!G.duel && !canPlay())) return;
    if (G.sel && G.sel !== x && adjacent(G.sel, x)) { const from = G.sel; select(null); tryMove(from, x); return; }
    unhint();
    select(x);
    drag = { x, px: e.clientX, py: e.clientY };
  });
  addEventListener('pointermove', e => {
    if (G.aiming?.from) return aimMove(e);
    if (!drag) return;
    const dx = e.clientX - drag.px, dy = e.clientY - drag.py;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < board.clientWidth / N * 0.4) return;
    const horiz = Math.abs(dx) > Math.abs(dy), from = drag.x;
    drag = null; select(null);
    if (!from.el.isConnected) return;
    const other = at(from.r + (horiz ? 0 : Math.sign(dy)), from.c + (horiz ? Math.sign(dx) : 0));
    if (other) tryMove(from, other);
  });
  addEventListener('pointerup', e => { drag = null; if (G.aiming?.from) aimEnd(e); });
  addEventListener('pointercancel', () => { drag = null; if (G.aiming) G.aiming.from = null; });

  $('#fight').onclick = () => window.LEO?.first(HEROES[current].id) || chooseFoe(HEROES[current].id);
  $('#ult').onclick = ultimate;
  $('#guard').onclick = guard;
  $('#skill').onclick = skill;
  $('#help').onclick = help;
  $('#stop').onclick = () => {
    if (G.over) return;
    select(null);
    setPause(true);
    G.net?.pause(true);
  };
  const fastLabel = () => { $('#fast').textContent = `${pace ? '⏩' : '▶'}x${[1, 2, 4][pace]}`; };
  $('#fast').onclick = () => {
    pace = (pace + 1) % PACES.length;
    G.speed = PACES[pace];
    fastLabel();
  };
  fastLabel();
  const standalone = window.navigator?.standalone || window.matchMedia?.('(display-mode: standalone)').matches;
  if (standalone) $('#full').hidden = true;
  $('#full').onclick = () => {
    const root = document.documentElement;
    if (document.fullscreenElement) return document.exitFullscreen();
    const tip = () => modal('Toàn màn hình', '<p>Trên iPhone: mở bằng Safari, bấm <b>Chia sẻ</b> rồi <b>Thêm vào MH chính</b>.</p>', [['Đã rõ']]);
    if (root.requestFullscreen) root.requestFullscreen().catch(tip);
    else tip();
  };
  const muteLabel = () => { $('#mute').textContent = muted ? '🔇' : '🔊'; $('#mute').toggleAttribute('data-tat', muted); };
  $('#mute').onclick = () => {
    muted = !muted;
    try { localStorage.setItem('nguhanh.mute', muted ? '1' : '0'); } catch { /* không lưu được */ }
    muteLabel();
  };
  muteLabel();
  // bấm avatar (hoặc viên đá bên dưới): xem thông số đá khảm cỡ lớn
  let gemCard = null, gemTimer = 0;
  function closeGems() {
    clearTimeout(gemTimer);
    gemCard?.remove();
    gemCard = null;
  }
  function openGems(box) {
    const side = box.id.slice(2), again = gemCard?.dataset.side === side;
    closeGems();
    if (again) return;
    const u = G[seat(side)];
    const rows = u.sockets.map((g, i) => {
      const slot = box.querySelector(`[data-slot="${i}"]`);
      const img = slot ? getComputedStyle(slot).backgroundImage : 'none';
      const icon = img.startsWith('url') ? `<i style='background-image:${img.replace(/'/g, '%27')}'></i>` : `<i>${RELICS[g.kind].icon}</i>`;
      return `<li>${icon}<span><b style="color:${RELICS[g.kind].color}">${RELICS[g.kind].name} ${g.level}</b><small><em>${Kho.info(g.kind, g.level)}${g.sealed ? ' — đang bị phong ấn' : ''}</em></small></span></li>`;
    }).join('');
    gemCard = document.createElement('div');
    gemCard.id = 'gemcard';
    gemCard.dataset.side = side;
    gemCard.innerHTML = `<p>Đá khảm của ${u.name}</p>${rows ? `<ul>${rows}</ul>` : '<small>Chưa khảm đá nào.</small>'}`;
    gemCard.onclick = closeGems;
    view.appendChild(gemCard);
    gemCard.style.top = $('.fighters').getBoundingClientRect().bottom + 'px';
    // chú thích dài quá bề ngang thì tự chạy sang cuối rồi chạy ngược về
    let longest = 0;
    gemCard.querySelectorAll('li small').forEach(line => {
      const text = line.firstElementChild, over = text.offsetWidth - line.clientWidth;
      if (over <= 0) return;
      const ms = over / 30 * 1000 + 1600; // 30px mỗi giây, nghỉ một nhịp ở hai đầu
      longest = Math.max(longest, ms);
      const move = [['0px', 0], ['0px', 800 / ms], [`${-over}px`, 1 - 800 / ms], [`${-over}px`, 1]];
      text.animate?.(move.map(([x, offset]) => ({ transform: `translateX(${x})`, offset })), { duration: ms, iterations: Infinity, direction: 'alternate' });
    });
    gemTimer = setTimeout(closeGems, Math.max(8000, longest * 2 + 2000)); // đủ giờ chạy đi và về
  }
  $('.fighters').onclick = e => {
    const hit = e.target.closest('.face, .sockets');
    if (hit) openGems(hit.closest('.fighter'));
  };
  view.addEventListener('pointerdown', e => { if (gemCard && !e.target.closest('#gemcard, .face, .sockets')) closeGems(); });
  $('#quit').onclick = () => modal('Rời trận?', `<p>Trận đang đánh sẽ bị huỷ${G.net ? ' và bạn thoát khỏi phòng' : ''}.</p>`, [['Đánh tiếp'], ['Rời trận', leave]]);

  const invite = (window.location?.search?.match(/[?&]phong=([A-Za-z0-9]{5})(?![A-Za-z0-9])/) || [])[1];
  if (invite) {
    window.history?.replaceState(null, '', location.pathname); // tải lại trang thì không tự vào phòng cũ
    invited(invite.toUpperCase());
  }
  window.battle = { ensureMove, N, modal, chooseFoe, paint, mark, hud, findRuns, rules, zone, SKILLS, HERO, PASSIVE, TUNE, LEVELS, G, connect, stamp, findMove, aiMove, tryMove, ultimate, guard, skill, openDuel, ready, botTurn, start, leave, face, roomMenu };
})();
