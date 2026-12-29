// Bộ màn hình mới (dọc cho điện thoại, ngang cho máy tính): tranh không chữ, chữ Việt/Anh do mã viết, nút bấm hộ nút thật bên dưới.
(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const doc = matchMedia('(orientation: portrait)');
  const ngang = matchMedia('(orientation: landscape) and (min-aspect-ratio: 4/3) and (min-width: 560px)');
  // mỗi chỗ đặt có hai giá trị: theo tranh dọc và theo tranh ngang
  const g = (d, n) => ngang.matches ? n : d;
  const lay = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const ghi = (k, v) => { try { localStorage.setItem(k, v); } catch { /* không lưu được */ } };
  let en = lay('nguhanh.lang') === 'en'; // phần trong trận mới có tiếng Việt, nên mặc định là Việt
  const t = (vi, anh) => en ? anh : vi;

  const TUONG = {
    kim: ['Ngân Linh', 'Ngan Linh', 'Kim', 'Metal'], moc: ['Diệp Nhi', 'Diep Nhi', 'Mộc', 'Wood'], thuy: ['Lam Miên', 'Lam Mien', 'Thủy', 'Water'],
    hoa: ['Viêm Bảo', 'Viem Bao', 'Hỏa', 'Fire'], tho: ['Nham Đôn', 'Nham Don', 'Thổ', 'Earth'],
  };
  const HE = Object.keys(TUONG);
  const CHIEU_PHU = {
    kim: ['Blade Echo', 'Your next sword strike deals double damage and forges 3 gems into swords'],
    moc: ['Vine Snare', 'Binds the foe so they skip a turn, and grows 4 leaf gems'],
    thuy: ['Water Arrow', 'Burns up to 12 mana for damage and drains 3 mana from the foe'],
    hoa: ['Ignite', 'The foe burns for 3 turns, and 4 gems are trapped with fire'],
    tho: ['Stone Body', 'Extra armor, reflects damage for 3 turns and petrifies 4 gems'],
  };
  const TUYET = {
    kim: ['Thunder Strike', 'Lightning hits 4-cell groups where you tap, piercing armor'],
    moc: ['Root Bind', 'Roots wrap every gem of the type you tap; the foe skips a turn'],
    thuy: ['Cyclone', 'A whirlwind sweeps the line you drag and takes all foe mana'],
    hoa: ['Meteor Rain', 'Meteors fall where you tap and set the foe on fire'],
    tho: ['Mountain Crush', 'A mountain drops on the circle you pick and stuns the foe'],
  };
  const NOI_TAI = {
    kim: 'Sharp Blade: swords ignore half of the foe armor', moc: 'Regrowth: heals at the start of each turn', thuy: 'Mana Sea: holds far more mana',
    hoa: 'Wildfire: a sword hit on health burns the foe for 1 turn', tho: 'Earth Armor: starts with armor that wears off half as fast',
  };
  const MANH_EN = {
    vankiem: ['Sword Storm', 'Flying swords break every sword gem and add to your hit'], songthan: ['Tsunami', 'Sweeps 3 rows, then 1 more row 3 turns later'],
    diachan: ['Earthquake', 'Cracks the whole board and breaks half of the foe armor'], bangphong: ['Ice Age', 'Ice rain shatters and freezes gems; the foe skips a turn'],
    phuong: ['Phoenix', 'Breaks both diagonals and turns the board into fire gems'], runggai: ['Thorn Forest', 'Thorns close in; the foe cannot heal'],
    hoden: ['Black Hole', 'Swallows the middle; the foe loses mana and half rage'], saobang: ['Meteor', 'Breaks half the board and pierces armor'],
    thienloi: ['Thunder Field', 'Lightning covers the board and stuns the foe'], rong: ['Dragon Descent', 'A giant dragon stomps and shatters the whole board'],
  };

  const MAU = { vankiem: '#ffd23f', songthan: '#38c8ff', diachan: '#ff9a3c', bangphong: '#8fe4ff', phuong: '#ff6a2c', runggai: '#6fe05a', hoden: '#c264ff', saobang: '#ff8438', thienloi: '#b48cff', rong: '#ffc21f' };
  const root = document.createElement('div'), box = document.createElement('div');
  root.id = 'moi';
  root.hidden = true;
  box.className = 'buc';
  root.appendChild(box);
  document.body.appendChild(root);

  // toạ độ theo khổ tranh: dọc 941×1672, ngang 1672×941
  const them = (tag, cls, [x, y, w, h], html) => {
    const el = document.createElement(tag);
    el.className = cls;
    if (html !== undefined) el.innerHTML = html;
    const [W, H] = g([941, 1672], [1672, 941]);
    Object.assign(el.style, { left: `${x / W * 100}%`, top: `${y / H * 100}%`, width: `${w / W * 100}%`, height: `${h / H * 100}%` });
    box.appendChild(el);
    return el;
  };
  // cắt đúng một mảng tranh, đặt chồng lên chỗ cũ rồi cho cử động; mép mờ dần nên không thấy đường cắt
  const song = (vung, cls, tre = 0) => {
    const e = them('div', `song ${cls}`, vung), [x, y, w, h] = vung, [W, H] = g([941, 1672], [1672, 941]);
    Object.assign(e.style, { backgroundSize: `${W / w * 100}% ${H / h * 100}%`, backgroundPosition: `${x / (W - w) * 100}% ${y / (H - h) * 100}%`, animationDelay: `${-tre}s` });
  };
  const chu = (vung, html, cls = '', co = 40) => {
    const e = them('div', `chu ${cls}`, vung, `<span>${html}</span>`);
    e.style.fontSize = `${co / g(16.72, 9.41)}cqh`;
    return e;
  };
  const tatTieng = () => $('#mute')?.textContent === '🔇';
  const bam = (vung, ten, lam) => {
    const b = them('button', 'cham', vung);
    b.type = 'button';
    b.setAttribute('aria-label', ten);
    b.onclick = e => { e.stopPropagation(); lam(); doi(); };
    return b;
  };
  const ve = lam => { bam(g([25, 18, 210, 85], [25, 18, 205, 75]), t('Về', 'Back'), lam); chu(g([112, 30, 100, 58], [112, 28, 90, 55]), t('Về', 'Back'), '', g(42, 36)); };

  let trang = 'chu', chon = -1, xemManh = null;
  const di = m => { trang = m; chon = -1; cu = null; };
  const heroId = () => $('#roster button[aria-pressed="true"]')?.dataset.id;

  // chữ trong bảng quà thật đang là tiếng Việt: đọc trạng thái từ đó rồi viết lại
  const VIEC_EN = ['Win 2 battles', 'Cast 3 ultimates', 'Clear 1 tower stage'];

  const MAN = {
    chu() {
      [
        [[60, 370, 380, 260], [20, 180, 420, 260]], [[500, 385, 400, 240], [500, 180, 390, 270]], [[0, 600, 340, 300], [0, 390, 340, 420]],
        [[600, 600, 341, 300], [660, 390, 340, 470]], [[280, 510, 380, 400], [280, 330, 510, 520]],
      ].forEach(([d, n], i) => song(g(d, n), 'tho', i * .7));
      song(g([95, 965, 750, 210], [1020, 250, 580, 195]), 'nut-song');
      const oNut = g([548, 18, 235, 84], [1291, 28, 250, 60]);
      chu(oNut, t('<b>VI</b> / EN', 'VI / <b>EN</b>'), '', g(44, 36));
      bam(oNut, 'VI / EN', () => { ghi('nguhanh.lang', en ? 'vi' : 'en'); location.reload(); });
      const oLoa = g([812, 18, 100, 100], [1562, 16, 90, 90]);
      if (tatTieng()) them('div', 'loa-tat', oLoa);
      bam(oLoa, t('Âm thanh', 'Sound'), () => $('#mute')?.click());
      chu(g([90, 120, 700, 270], [150, 10, 640, 150]), t(g('Ngũ Hành<br>Chibi', 'Ngũ Hành Chibi'), g('Five Elements<br>Chibi', 'Five Elements Chibi')), 'tua', g(en ? 92 : 118, 84));
      them('div', 'loe', g([95, 990, 750, 160], [1055, 283, 512, 135]));
      bam(g([60, 970, 820, 200], [1036, 268, 550, 165]), t('Chơi ngay', 'Play'), () => di('chon'));
      chu(g([140, 990, 660, 160], [1070, 285, 480, 130]), t('Chơi ngay', 'Play'), 'dam', g(118, 90)).classList.add('nhip');
      bam(g([30, 1205, 410, 130], [1024, 465, 300, 138]), t('Chơi với bạn', 'Play with Friend'), () => { di('chon'); window.battle.roomMenu(heroId()); });
      chu(g([170, 1215, 265, 110], [1148, 488, 160, 92]), t('Chơi với bạn', 'Play with<br>Friend'), '', g(42, 32));
      bam(g([475, 1205, 435, 130], [1336, 465, 312, 138]), t('Quà hằng ngày', 'Daily Gift'), () => window.TROLUC.open());
      chu(g([628, 1210, 262, 120], [1448, 488, 184, 92]), t('Quà<br>hằng ngày', 'Daily<br>Gift'), '', g(44, 32));
      bam(g([45, 1365, 400, 125], [1024, 637, 300, 136]), t('Kho đồ', 'Inventory'), () => window.Kho.open(heroId()));
      chu(g([205, 1372, 225, 108], [1148, 660, 160, 90]), t('Kho đồ', 'Inventory'), '', g(46, 34));
      bam(g([485, 1362, 420, 125], [1336, 637, 312, 136]), t('Luật chơi', 'How to Play'), () => window.battle.rules());
      chu(g([632, 1370, 262, 108], [1448, 660, 184, 90]), t('Luật chơi', 'How to Play'), '', g(en ? 40 : 46, en ? 30 : 34));
      const oManh = g([150, 1500, 320, 70], [1050, 800, 290, 62]), oLuu = g([500, 1500, 300, 70], [1360, 800, 260, 62]);
      bam(oManh, t('Chiêu khủng', 'Mega Skills'), () => window.MANH.open());
      chu(oManh, `🐉 ${t('Chiêu khủng', 'Mega Skills')}`, 'phu', g(40, 34));
      bam(oLuu, t('Sao lưu', 'Save code'), () => $('#open-saoluu')?.click());
      chu(oLuu, `💾 ${t('Sao lưu', 'Save code')}`, 'phu', g(40, 34));
    },

    chon() {
      const id = heroId(), h = TUONG[id], B = window.battle, tu = B.TUNE;
      song(g([120, 140, 700, 470], [40, 50, 720, 660]), 'tho');
      song(g([105, 1340, 710, 205], [860, 660, 670, 185]), 'nut-song');
      ve(() => di('chu'));
      chu(g([230, 55, 660, 115], [960, 30, 620, 100]), t('Chọn chiến binh', 'Choose Your Hero'), 'tua', g(72, 62));
      bam(g([20, 360, 100, 120], [15, 355, 90, 105]), t('Nhân vật trước', 'Previous'), () => $('#prev').click());
      bam(g([825, 360, 100, 120], [678, 355, 90, 105]), t('Nhân vật sau', 'Next'), () => $('#next').click());
      const sk = B.SKILLS[id], ult = B.HERO[id], noi = B.PASSIVE[id].split(': ');
      const chieu = [
        [t('Nội tại', 'Passive'), t(B.PASSIVE[id], NOI_TAI[id])],
        [t(sk.name, CHIEU_PHU[id][0]), `${sk.cost} mana · ${t(sk.desc, CHIEU_PHU[id][1])}`],
        [t(ult.ult, TUYET[id][0]), t(`${tu.nuFull} nộ · ${ult.zone}, ${ult.extra}`, `${tu.nuFull} rage · ${TUYET[id][1]}`)],
        [t('Dựng khiên', 'Raise Shield'), t(`${tu.guardCost} mana · tới lượt sau, mọi đòn chỉ còn ${Math.round(tu.guardCut * 100)}%`, `${tu.guardCost} mana · until your next turn, hits deal only ${Math.round(tu.guardCut * 100)}%`)],
      ];
      const ten = `${t(h[0], h[1])} • ${t(`hệ ${h[2]}`, h[3])}`, mota = chon >= 0 ? `<b>${chieu[chon][0]}:</b> ${chieu[chon][1]}` : '';
      // tranh ngang có chỗ riêng cho công dụng chiêu, tên tướng luôn đứng dưới chân
      if (ngang.matches) { chu([170, 775, 460, 60], ten, 'tua', 44); if (mota) chu([840, 842, 710, 92], mota, 'mota', 24); }
      else if (mota) chu([75, 628, 790, 135], mota, 'mota', 26);
      else chu([90, 648, 760, 95], ten, 'tua', 64);
      [[t('Máu', 'HP'), tu.hp[id]], [t('Giáp', 'Armor'), tu.start[id].ar], ['Mana', tu.start[id].mp], [t('Nộ', 'Rage'), tu.nuFull]].forEach(([ten, so], i) => {
        const x = g([178, 418, 645, 858], [962, 1163, 1356, 1562])[i];
        const w = g(124, [105, 96, 96, 118][i]);
        chu(g([x - 62, 786, 124, 44], [x - w / 2, 165, w, 38]), ten, '', g(36, 29));
        chu(g([x - 62, 830, 124, 52], [x - w / 2, 204, w, 40]), so, 'vang', g(46, 37));
      });
      chieu.forEach(([ten], i) => {
        const x = g([135, 360, 584, 810], [906, 1112, 1319, 1530])[i];
        // chiêu đang xem: phát sáng, tên sáng lên
        if (i === chon) them('div', 'sang chieu-sang', g([x - 85, 900, 170, 170], [x - 76, 264, 152, 152]));
        chu(g([x - 94, 1048, 188, 54], [x - 89, 397, 178, 46]), ten, `dam mot-dong${i === chon ? ' chon-ten' : ''}`, g(29, 25));
        bam(g([x - 100, 880, 200, 222], [x - 92, 265, 184, 180]), ten, () => { chon = chon === i ? -1 : i; cu = null; });
      });
      const iTuong = HE.indexOf(id), xT = g([110, 297, 475, 653, 838], [860, 1036, 1216, 1391, 1566])[iTuong];
      them('div', 'sang', g([xT - 84, 1138, 168, 168], [xT - 76, 482, 152, 152]));
      $$('#roster button').forEach((r, i) => bam(g([[110, 297, 475, 653, 838][i] - 92, 1130, 184, 184], [[860, 1036, 1216, 1391, 1566][i] - 85, 473, 170, 170]), t(TUONG[HE[i]][0], TUONG[HE[i]][1]), () => { r.click(); chon = -1; }));
      bam(g([120, 1355, 700, 190], [876, 668, 640, 168]), t('Vào trận', 'Fight'), () => $('#fight').click());
      chu(g([150, 1372, 640, 155], [900, 690, 590, 125]), t('Vào trận', 'Fight'), 'dam', g(108, 86)).classList.add('nhip');
    },

    qua() {
      const hop = $('#troluc'), tab = k => hop.querySelector(`[data-the="${k}"]`);
      const luc = tab('luc').getAttribute('aria-pressed') === 'true';
      ve(() => hop.querySelector('.ve').click());
      song(g([230, 165, 480, 265], [0, 0, 1, 1]), ngang.matches ? 'an' : 'tho');
      chu(g([200, 55, 680, 120], [560, 25, 600, 105]), t('Quà & Trợ lực', 'Gifts & Boosts'), 'tua', g(82, 68));
      chu(g([50, 440, 420, 84], [540, 160, 310, 66]), t('Quà & nhiệm vụ', 'Gifts & Missions'), luc ? '' : 'dam', g(44, 34));
      chu(g([505, 440, 390, 84], [900, 160, 300, 66]), t('Trợ lực', 'Boosts'), luc ? 'dam' : '', g(46, 36));
      bam(g([40, 435, 440, 95], [525, 150, 340, 86]), t('Quà & nhiệm vụ', 'Gifts & Missions'), () => tab('qua').click());
      bam(g([495, 435, 420, 95], [884, 150, 332, 86]), t('Trợ lực', 'Boosts'), () => tab('luc').click());
      if (luc) return MAN.troluc(hop);
      const moc = [...hop.querySelectorAll('.moc li')];
      moc.forEach((li, i) => {
        const x = g([97, 228, 352, 475, 599, 724, 848], [126, 246, 362, 476, 589, 699, 836])[i];
        const nay = li.classList.contains('nay'), xong = li.classList.contains('xong');
        chu(g([x - 63, 555, 126, 45], [x - 56, 372, 112, 36]), `${t('Ngày', 'Day')} ${i + 1}`, nay ? 'vang' : '', g(34, 27));
        const [vien, cap] = [li.querySelector('b'), li.querySelector('small')].map(e => e.textContent.match(/\d+/)[0]);
        chu(g([x - 64, 722, 128, 44], [x - 58, 530, 116, 38]), xong ? '✅' : `×${vien} ${t('cấp', 'lv')}${cap}`, '', g(27, 23));
      });
      const nhan = hop.querySelector('[data-qua="1"]'), x2 = hop.querySelector('[data-qua="2"]');
      if (nhan) song(g([160, 765, 620, 150], [212, 600, 536, 135]), 'nut-song');
      const e = chu(g([180, 790, 580, 105], [230, 620, 500, 95]), nhan ? t('Nhận quà', 'Claim Gift') : t('Đã nhận ✓', 'Claimed ✓'), 'dam', g(70, 56));
      if (nhan) e.classList.add('nhip');
      if (nhan) bam(g([160, 778, 620, 128], [212, 608, 536, 120]), t('Nhận quà', 'Claim Gift'), () => nhan.click());
      chu(g([195, 955, 570, 75], [285, 757, 425, 70]), x2 && !window.KHONG_QC ? t('Xem quảng cáo, nhận gấp đôi', 'Watch an ad, get double') : t('Mai quay lại nhé!', 'Come back tomorrow!'), '', g(38, 29));
      if (!window.KHONG_QC) chu(g([765, 955, 110, 75], [715, 757, 90, 70]), '×2', 'vang', g(52, 42));
      if (x2 && !window.KHONG_QC) bam(g([60, 945, 830, 95], [145, 748, 675, 90]), t('Nhận gấp đôi', 'Get double'), () => x2.click());
      chu(g([220, 1068, 500, 60], [1090, 278, 430, 66]), t('Nhiệm vụ hôm nay', "Today's Missions"), 'tua', g(50, 42));
      [...hop.querySelectorAll('.viec li')].forEach((li, i) => {
        const y = g([1199, 1319, 1441], [433, 567, 700])[i], nut = li.querySelector('button'), so = li.querySelector('small').textContent.match(/(\d+\/\d+)\D+(\d+)\D+(\d+)/);
        const ten = t(li.querySelector('span').childNodes[0].textContent, VIEC_EN[i]);
        chu(g([215, y - 46, 360, 92], [1095, y - 46, 295, 92]), `${ten}<small>${so ? `${so[1]} · ${t('thưởng', 'reward')} ${so[2]} ${t('ngọc cấp', 'gems lv')} ${so[3]}` : ''}</small>`, 'trai', g(38, 31));
        const duoc = nut && !nut.disabled;
        chu(g([708, y - 36, 195, 72], [1460, y - 29, 150, 56]), !nut ? '✓' : t('Nhận', 'Claim'), duoc ? 'dam' : 'dam mo', g(42, 33));
        if (duoc) bam(g([700, y - 45, 215, 92], [1450, y - 42, 175, 84]), `${t('Nhận', 'Claim')}: ${ten}`, () => nut.click());
      });
      const vua = hop.querySelector('.vua');
      if (vua) chu(g([40, 1500, 860, 70], [300, 855, 1100, 60]), t(vua.textContent, `Received ${vua.textContent.split(',').length} gem type(s) — see Inventory`), 'mota', g(30, 27));
    },

    troluc(hop) {
      const nut = k => hop.querySelector(`[data-a="${k}"]`);
      const phu = k => nut(k).querySelector('small').textContent;
      const x2Bat = nut('x2').disabled;
      [
        ['ruong', t('Mở rương ngọc', 'Open Gem Chest'), t(phu('ruong'), `6 level-2 gems · ${phu('ruong').match(/\d+(?= lần| left)/)?.[0] ?? 0} left today`)],
        ['x2', x2Bat ? t('Đã bật gấp đôi ✓', 'Double is on ✓') : t('Gấp đôi ngọc', 'Double Gems'), t('cho trận thắng kế tiếp', 'for your next win')],
        ['muon', t('Mượn chiêu khủng', 'Borrow Mega Skill'), t('dùng cho 1 trận', 'use it for 1 battle')],
        ['kho', t('Khảm ngọc', 'Socket Gems'), t('lắp ngọc cho nhân vật', 'equip your gems')],
      ].forEach(([k, ten, ta], i) => {
        const y = g([690, 911, 1126, 1351], [497, 497, 699, 699])[i], trai = i % 2 === 0;
        chu(g([320, y - 70, 540, 140], [trai ? 345 : 1145, y - 60, 440, 120]), `${ten}<small>${ta}</small>`, 'trai', g(50, 40));
        if (!nut(k).disabled) bam(g([40, y - 90, 860, 180], [trai ? 62 : 846, y - 85, 764, 170]), ten, () => nut(k).click());
      });
      const qua = [...hop.querySelectorAll('.qua figcaption')].map(f => f.textContent).join(' · ');
      chu(g([60, 1490, 820, 80], [400, 830, 900, 60]), qua ? `${t('Nhận được', 'You got')}: ${qua}` : window.KHONG_QC ? t('Đang tặng miễn phí', 'Free for now') : t('📺 = xem quảng cáo để nhận', '📺 = watch an ad to get it'), 'mota', g(32, 28));
    },

    // màn Chiêu khủng: huy hiệu đang chọn đứng lớn giữa màn, bên dưới là mười huy hiệu để đổi, một nút chính
    chieu() {
      const hop = $('#manh'), ds = [...hop.querySelectorAll('li')], CHIEU = window.MANH.CHIEU;
      xemManh ??= Math.max(0, ds.findIndex(li => li.classList.contains('dung')));
      const s = CHIEU[xemManh], li = ds[xemManh];
      const anh = c => `ui/manh/${c.id === 'rong' ? 'rong-nut' : `nut-${c.id}`}.webp`;
      const hinh = (vung, c, cls) => { const i = them('img', cls, vung); i.src = anh(c); i.alt = ''; return i; };
      box.style.setProperty('--mau', MAU[s.id]);
      them('div', 'tia', g([80, 100, 780, 780], [20, -30, 780, 780]));
      hinh(g([245, 265, 450, 450], [195, 140, 430, 430]), s, `to${li.classList.contains('khoa') ? ' khoa-to' : ''}`);
      const oVe = g([28, 34, 205, 84], [25, 22, 200, 76]);
      chu(oVe, `‹ ${t('Về', 'Back')}`, 'nen-ve', g(44, 38));
      bam(oVe, t('Về', 'Back'), () => hop.querySelector('.ve').click());
      chu(g([230, 60, 640, 130], [560, 12, 560, 105]), t('Chiêu khủng', 'Mega Skills'), 'tua', g(88, 72));
      chu(g([50, 728, 840, 110], [60, 580, 700, 85]), t(s.name, MANH_EN[s.id][0]), 'tua', g(84, 64));
      chu(g([60, 842, 820, 150], [60, 672, 700, 150]), t(s.ta[0].toUpperCase() + s.ta.slice(1), MANH_EN[s.id][1]), 'mota', g(31, 25));
      ds.forEach((o, i) => {
        const x = g(31, 815) + (i % 5) * g(176, 166), y = g(1030, 190) + Math.floor(i / 5) * g(188, 200);
        const c = CHIEU[i], khoa = o.classList.contains('khoa'), dung = o.classList.contains('dung');
        const vung = g([x, y, 176, 176], [x, y, 166, 166]);
        hinh(vung, c, `o${i === xemManh ? ' chon' : ''}${khoa ? ' khoa-o' : ''}`);
        if (khoa) them('img', 'khoa', g([x + 68, y + 122, 40, 46], [x + 64, y + 115, 38, 44])).src = 'ui/moi2/khoa.webp';
        if (dung) chu(g([x + 108, y - 4, 60, 60], [x + 102, y - 4, 56, 56]), '✓', 'mang', g(40, 34));
        bam(vung, t(c.name, MANH_EN[c.id][0]), () => { xemManh = i; cu = null; });
      });
      const muon = li.querySelector('[data-muon]'), nutThat = li.querySelector('button[data-id]');
      const dung = li.classList.contains('dung');
      const can = s.cap ? t(`Cần cấp ${s.cap}`, `Level ${s.cap} needed`) : s.thap === 'het' ? t('Cần lên đỉnh cả 5 tháp', 'Clear all 5 towers') : t(`Cần lên đỉnh tháp ${s.thap + 1}`, `Clear tower ${s.thap + 1}`);
      const nhan = muon ? `${window.KHONG_QC ? '' : '📺 '}${t('Mượn 1 trận', 'Borrow once')}`
        : nutThat ? (dung ? t('✓ Đang mang', '✓ Equipped') : t('Mang theo', 'Equip'))
          : dung ? t('✓ Đang mượn 1 trận', '✓ Borrowed for 1 battle') : t('Sắp có', 'Coming soon');
      if (muon) chu(g([120, 1425, 700, 60], [815, 610, 830, 55]), `🔒 ${can}`, 'can', g(40, 34));
      const oNut = g([190, 1500, 560, 130], [950, 690, 560, 125]);
      chu(oNut, nhan, `chinh${nutThat && dung ? ' roi' : ''}`, g(54, 46));
      const that = muon || nutThat;
      if (that) bam(oNut, nhan, () => that.click());
    },

    thap() {
      const map = $('#leo-map'), he = map.style.backgroundImage.match(/nen-(\w+)\.webp/)?.[1];
      ve(() => map.querySelector('.back').click());
      chu(g([220, 60, 620, 125], [560, 15, 560, 110]), t(`Tháp ${TUONG[he][2]}`, `${TUONG[he][3]} Tower`), 'tua', g(90, 76));
      // tranh ngang: 4 hàng 5 bệ, hàng dưới cùng là màn 1-5
      const O = ngang.matches ? [658, 506, 354, 202].flatMap(y => [344, 582, 822, 1058, 1320].map(x => [x, y])) : [
        [128, 1196], [294, 1196], [460, 1196], [625, 1196], [803, 1186],
        [129, 938], [295, 938], [460, 938], [622, 938], [800, 926],
        [803, 680], [642, 680], [482, 680], [321, 680], [136, 660],
        [138, 440], [303, 440], [460, 440], [618, 440], [795, 390],
      ];
      [...map.querySelectorAll('.node')].forEach((n, i) => {
        const [x, y] = O[i], c = n.classList, shut = c.contains('shut');
        if (c.contains('next')) them('div', 'toi', g([x - 68, y - 70, 136, 136], [x - 70, y - 42, 140, 72]));
        chu(g([x - 55, y - 52, 110, 70], [x - 55, y - 40, 110, 56]), i + 1, shut ? 'so mo' : 'so', g(58, 46));
        if (shut) them('img', 'khoa', g([x - 23, y + 10, 46, 53], [x - 17, y + 16, 34, 40])).src = 'ui/moi2/khoa.webp';
        else if (c.contains('done')) chu(g([x - 70, y + 14, 140, 40], [x - 70, y + 22, 140, 38]), n.querySelector('small').textContent.replace(/☆/g, '').replace(/★/g, '⭐'), '', g(30, 27));
        if (!shut) bam(g([x - 75, y - 80, 150, 160], [x - 85, y - 60, 170, 120]), `${t('Màn', 'Stage')} ${i + 1}`, () => n.click());
      });
      const sao = map.querySelector('header span').textContent.replace(' ★', '');
      chu(g([220, 1418, 500, 70], [660, 775, 460, 56]), `${g('⭐ ', '')}${sao} ${t('sao', 'stars')}`, 'vang', g(56, 44));
      const ruong = map.querySelector('.chest')?.textContent.match(/\d+/)?.[0];
      if (ruong) chu(g([120, 1505, 700, 55], [460, 858, 750, 50]), `🎁 ${t(`Còn ${ruong} sao nữa để mở rương`, `${ruong} more stars to open a chest`)}`, 'phu', g(34, 30));
    },
  };

  function man() {
    if (!(doc.matches || ngang.matches) || document.body.classList.contains('info')) return null;
    const mo = s => { const e = $(s); return e && !e.hidden; };
    if (mo('#modal') || mo('#kho') || mo('#saoluu') || !$('#battle').hidden) return null;
    if (mo('#troluc')) return 'qua';
    if (mo('#manh')) return 'chieu';
    const map = $('#leo-map');
    if (map) return map.querySelector('.sky') ? 'thap' : null;
    return heroId() ? trang : null;
  }

  // cánh hoa và đốm sáng bay trên mọi màn ngoài trận
  const bay = document.createElement('div');
  bay.id = 'bay';
  bay.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 26; i++) {
    const h = document.createElement('i'), r = n => (i * n % 101) / 101;
    h.className = i % 3 ? 'dom' : 'canh';
    h.style.cssText = `--x:${r(37) * 100}vw;--l:${(r(53) - .5) * 30}vw;--t:${7 + r(71) * 8}s;--tre:${-r(29) * 15}s;--co:${.6 + r(83) * .8}`;
    bay.appendChild(h);
  }
  document.body.appendChild(bay);

  let cu = null, hen = 0, manCu = null, henVao = 0;
  function veLai() {
    hen = 0;
    const trongTran = !$('#battle').hidden && $('#modal').hidden;
    if (bay.hidden !== trongTran) bay.hidden = trongTran;
    const m = man();
    const dau = m ? [m, ngang.matches, en, chon, xemManh, heroId(), tatTieng(), $('#troluc')?.hidden === false ? $('#troluc').innerHTML : '', $('#manh')?.hidden === false ? $('#manh ul')?.innerHTML : '', $('#leo-map .sky')?.innerHTML].join('|') : '';
    if (dau === cu) return;
    cu = dau;
    root.hidden = !m;
    document.body.classList.toggle('co-moi', !!m);
    if (!m) return;
    const he = m === 'thap' ? null : heroId();
    const ten = m === 'chon' ? `chon-${he}` : m === 'qua' && $('#troluc [data-the="luc"]').getAttribute('aria-pressed') === 'true' ? 'troluc' : m;
    root.style.setProperty('--buc', m === 'chieu' ? 'url(ui/moi/nen-chinh.webp)' : `url(ui/moi2/${g('', 'ngang-')}${ten}.webp)`);
    root.toggleAttribute('data-ngang', ngang.matches);
    root.dataset.man = m;
    box.innerHTML = '';
    MAN[m]();
    if (m !== manCu) {
      manCu = m;
      box.classList.remove('vao'); void box.offsetWidth; box.classList.add('vao');
      clearTimeout(henVao); henVao = setTimeout(() => box.classList.remove('vao'), 700);
    }
    for (const e of box.querySelectorAll('.chu > span')) co(e);
  }
  // chữ dài hơn chỗ thì thu nhỏ cho vừa
  function co(span) {
    const o = span.parentElement;
    let px = parseFloat(getComputedStyle(o).fontSize);
    for (let i = 0; i < 14 && (span.offsetHeight > o.clientHeight + 1 || span.offsetWidth > o.clientWidth + 1); i++) o.style.fontSize = `${px *= .93}px`;
  }
  const doi = () => { hen ||= setTimeout(veLai, 0); };
  new MutationObserver(list => {
    if (list.every(r => root.contains(r.target) || r.target === bay)) return;
    doi();
  }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'class', 'aria-pressed', 'style'] });
  doc.addEventListener('change', () => { cu = null; doi(); });
  ngang.addEventListener('change', () => { cu = null; doi(); });
  addEventListener('resize', () => { cu = null; doi(); });
  document.fonts?.ready.then(() => { cu = null; doi(); });
  doi();
})();
