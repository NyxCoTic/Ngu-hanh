// Màn hình vẽ nguyên bức: tranh là giao diện, nút trong suốt đặt đúng chỗ rồi bấm hộ nút thật bên dưới.
// Chỉ dùng cho tiếng Việt (chữ đã vẽ sẵn trong tranh). Màn ngang mới có bức màn chính và màn chọn chế độ.
(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  if (document.documentElement.lang !== 'vi') return; // bản tiếng Anh: chữ vẽ sẵn không dịch được, dùng giao diện chữ thật
  const W = 657, H = 1078, doc = matchMedia('(orientation: portrait)');
  const ngang = matchMedia('(orientation: landscape) and (min-aspect-ratio: 4/3) and (min-width: 560px)');
  const root = document.createElement('div'), box = document.createElement('div');
  root.id = 'tranh';
  root.hidden = true;
  box.className = 'buc';
  root.appendChild(box);
  document.body.appendChild(root);

  let kho = [W, H]; // khổ toạ độ của bức đang vẽ
  const dat = (el, [x, y, w, h]) => Object.assign(el.style, { left: `${x / kho[0] * 100}%`, top: `${y / kho[1] * 100}%`, width: `${w / kho[0] * 100}%`, height: `${h / kho[1] * 100}%` });
  const anh = (cls, vung, ten) => { const i = them('img', cls, vung); i.alt = ''; i.src = `ui/moi/${ten}.webp`; return i; };
  const them = (tag, cls, vung, html) => {
    const el = document.createElement(tag);
    el.className = cls;
    if (html !== undefined) el.innerHTML = html;
    dat(el, vung);
    box.appendChild(el);
    return el;
  };
  const song = (vung, tre) => {
    const e = them('div', 'song', vung), [x, y, w, h] = vung;
    Object.assign(e.style, { backgroundSize: `${kho[0] / w * 100}% ${kho[1] / h * 100}%`, backgroundPosition: `${x / (kho[0] - w) * 100}% ${y / (kho[1] - h) * 100}%`, animationDelay: `${-tre}s` });
  };
  // vùng bấm: chạm vào tranh là bấm nút thật
  const thach = (vung, ngang) => {
    const that = $('#leo-map .thach');
    if (!that) return;
    them('span', 'chu-thap chu-thach' + (ngang ? ' ngang' : ''), vung, that.querySelector('small') ? '<b>👑 Thách đấu màn 100</b><small>Thắng là Vô Địch Thiên Hạ</small>' : '<b>👑 Đấu lại màn 100</b>');
    bam(vung, that, 'Thách đấu màn 100');
  };
  const troLuc = vung => {
    const that = $('#leo-map .troluc');
    if (!that) return;
    them('span', 'chu-thap chu-thach', vung, '<b>🎁 Quà & Trợ lực</b>');
    bam(vung, that, 'Quà & Trợ lực');
  };
  const bam = (vung, that, ten) => {
    if (!that) return;
    const b = them('button', 'cham', vung);
    b.type = 'button';
    b.setAttribute('aria-label', ten ?? that.getAttribute('aria-label') ?? that.textContent.trim());
    b.onclick = () => { that.click(); doi(); };
    return b;
  };
  const nho = (vung, that) => { const b = bam(vung, that); if (b) { b.className = 'nho' + (that.classList.contains('on') ? ' on' : ''); b.textContent = that.textContent.trim(); } return b; };

  // nút sao lưu và một dòng chú thích: nội tại, hoặc công dụng của chiêu đang bấm; dài quá thì tự cuộn qua lại
  const chanTrang = (chieu, vungDong, vungLuu, vungManh) => {
    const manh = bam(vungManh, $('#open-manh'));
    if (manh) { manh.className = 'luu'; manh.textContent = $('#open-manh').textContent; }
    const luu = bam(vungLuu, $('#open-saoluu'));
    if (luu) { luu.className = 'luu'; luu.textContent = $('#open-saoluu').textContent; }
    const dang = chieu.find(c => c.getAttribute('aria-pressed') === 'true');
    const id = $('#roster button[aria-pressed="true"]')?.dataset.id;
    const dong = them('div', 'dong', vungDong, `<span>${dang ? $('#stats em')?.innerHTML : window.battle?.PASSIVE?.[id] ?? ''}</span>`);
    const chu = dong.firstChild;
    requestAnimationFrame(() => {
      const du = chu.offsetWidth - dong.clientWidth;
      if (du <= 1) return;
      dong.classList.add('dai');
      chu.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(0)', offset: .12 }, { transform: `translateX(${-du}px)`, offset: .88 }, { transform: `translateX(${-du}px)` }],
        { duration: Math.max(3000, du / 30 * 1000 / .76), iterations: Infinity, direction: 'alternate' });
    });
  };

  // cắt một mảnh của mẫu đã chốt đắp vào phần tử
  const manh = (el, [x, y, w, h], ten) => Object.assign(el.style, {
    backgroundImage: `url(ui/man/${ten}.webp?v=6)`,
    backgroundSize: `${1672 / w * 100}% ${941 / h * 100}%`,
    backgroundPosition: `${x / (1672 - w) * 100}% ${y / (941 - h) * 100}%`,
  });
  // ô thứ k trên mẫu kho đồ, theo đúng thứ tự loại ngọc trong Kho.GEMS
  const oNgoc = loai => { const k = Object.keys(Kho.GEMS).indexOf(loai); return [902 + 255 * (k % 3), 240 + 293 * Math.floor(k / 3)]; };
  let cuon = 0;
  function khoDo(ep) {
    const q = s => $(`#kho ${s}`), qq = s => $$(`#kho ${s}`);
    const loaiCua = el => el.querySelector('.orb').dataset.k, capCua = el => el.querySelector('em').textContent;
    const ngoc = (loai, [cx, cy], to, cls = '') => {
      them('img', `ngoc-ve ${cls}`, [cx - to / 2, cy - to * .44, to, to * .88]).src = `ui/man/ngoc-${loai}.webp?v=7`;
    };
    bam([22, 26, 198, 80], q('[data-close]'), 'Về');
    if (ep) {
      them('div', 'the-nghi', [408, 118, 416, 82], '◆ Khảm ngọc');
      them('div', 'the-chon', [849, 119, 406, 80], '⚒ Ép ngọc');
    }
    bam([408, 118, 416, 82], q('[data-tab="socket"]'), 'Khảm ngọc');
    bam([849, 119, 406, 80], q('[data-tab="forge"]'), 'Ép ngọc');
    const lo = [[213, 517], [461, 663], [728, 517]];
    const nutVang = (chu, that, mo) => {
      them('div', `nut-chinh${mo ? ' mo' : ''}`, [150, 755, 622, 86], `${ep ? '' : '<span class="kc"></span>'}<b>${chu}</b>`);
      if (!ep) manh($('#tranh .kc'), [205, 758, 80, 80], 'kho-ngang-mau');
      if (!mo) bam([150, 755, 622, 86], that);
    };
    if (!ep) {
      const chon = qq('.who [data-hero]');
      chon.forEach((b, k) => {
        const x = [180, 323, 465, 609, 757][k];
        if (b.getAttribute('aria-pressed') === 'true') {
          them('div', 'vong', [x - 72, 202, 144, 144]);
          anh('tuong', [286, 338, 356, 350], `nv-${b.dataset.hero}`);
        }
        bam([x - 70, 204, 140, 140], b, b.dataset.hero);
      });
      qq('.worn > *').forEach((o, i) => {
        const [x, y] = lo[i];
        if (!o.dataset.off) { them('div', 'o-trong', [x - 80, y - 24, 160, 48], 'Ô trống'); return; }
        ngoc(loaiCua(o), [x, y], 128);
        them('div', 'cap', [x - 46, y + 38, 92, 32], `Cấp ${capCua(o)}`);
        them('div', 'cong', i === 1 ? [542, 646, 300, 74] : [x - 125, y + 80, 250, 74], o.querySelector('small').textContent);
        bam([x - 75, y - 75, 150, 150], o, `Gỡ ${Kho.GEMS[loaiCua(o)].name}`);
      });
      nutVang('Tự khảm ngọc tốt nhất', q('[data-autosocket]'));
      them('div', 'goi-y', [80, 848, 772, 44], q('.hint').textContent);
    } else {
      const ban = q('.bench'), quay = ban?.classList.contains('spin') ? 'quay' : '';
      let loai, cap;
      [...(ban?.children ?? [])].forEach((o, i) => {
        if (!o.querySelector('.orb')) return;
        loai = loaiCua(o); cap = Number(capCua(o));
        ngoc(loai, lo[i], 118, quay);
      });
      if (loai) {
        ngoc(loai, [461, 455], 190, quay);
        them('div', 'cap', [400, 540, 122, 36], `Cấp ${cap} → ${Math.min(9, cap + 1)}`);
      }
      const tat = q('[data-autoforge]');
      them('div', `nut-phu${tat.disabled ? ' mo' : ''}`, [190, 232, 540, 76], tat.textContent);
      if (!tat.disabled) bam([190, 232, 540, 76], tat);
      const kq = q('.result').textContent;
      if (kq) them('div', 'bao-phong ket-qua', [50, 310, 840, 58], kq);
      const nut = q('[data-forge]');
      nutVang(nut?.textContent ?? 'Chọn ngọc bên phải', nut, !nut || nut.disabled);
      them('div', 'goi-y nho-chu', [30, 844, 860, 96], q('#anvil .hint')?.innerHTML ?? '');
    }
    const nut = qq(ep ? '.bag [data-pick]' : '.bag [data-on]');
    const cot = nut.length <= 6 ? 3 : nut.length <= 12 ? 4 : 5;
    const tui = them('div', 'tui', [882, 232, 766, 660]);
    tui.style.setProperty('--w', `${[14, 10.4, 8.4][cot - 3]}cqw`);
    nut.forEach(b => {
      const [x, y] = oNgoc(loaiCua(b)), el = document.createElement('button');
      el.type = 'button';
      el.className = `the${b.getAttribute('aria-pressed') === 'true' ? ' dang' : ''}`;
      el.setAttribute('aria-label', `${Kho.GEMS[loaiCua(b)].name} cấp ${capCua(b)}`);
      const moi = loaiCua(b) === 'hp' || loaiCua(b) === 'armor'; // hai loại mới không có trên mẫu vẽ
      el.innerHTML = `<i class="manh${moi ? ' moi' : ''}"></i>${moi ? `<b class="ten">${Kho.GEMS[loaiCua(b)].name}</b>` : ''}<span class="cap">Cấp ${capCua(b)}</span><span class="dem">${b.querySelector('small').textContent}</span>`;
      if (moi) el.firstChild.style.backgroundImage = `url(ui/man/ngoc-${loaiCua(b)}.webp)`;
      else manh(el.firstChild, [x, y, 240, 266], 'kho-ngang-mau');
      el.onclick = () => { b.click(); doi(); };
      tui.appendChild(el);
    });
    if (!nut.length) tui.innerHTML = `<p>${q('.empty')?.textContent ?? ''}</p>`;
    tui.scrollTop = cuon;
    tui.onscroll = () => { cuon = tui.scrollTop; };
  }

  const MAN = {
    chedo() {
      const a = $$('#m-actions > button');
      [[60, 631, 540, 100], [60, 748, 540, 108], [60, 872, 540, 108]].forEach((v, k) => bam(v, a[[0, 4, 5][k]]));
      // hai hàng chữ tự căn giữa theo bề ngang chữ, không đặt cột cứng
      const hang = (y, cls, list) => {
        const h = them('div', `hang ${cls}`, [0, y, W, 56]);
        list.forEach(e => { if (e) { e.removeAttribute('style'); h.appendChild(e); } });
      };
      hang(562, 'do-kho', [them('span', 'nhan-kho', [0, 0, 0, 0], 'Độ khó:'), ...[1, 2, 3].map(i => nho([0, 0, 0, 0], a[i]))]);
      hang(1012, 'duoi', [6, 7, 8].map(i => nho([0, 0, 0, 0], a[i])));
    },
    chinh() {
      bam([22, 222, 75, 85], $('#prev'));
      bam([560, 222, 75, 85], $('#next'));
      ['hp', 'ar', 'mp', 'nu'].forEach((k, i) => them('span', 'so', [[135, 286, 432, 579][i] - 48, 456, 96, 22], $(`#stats .st-${k} b`)?.textContent ?? ''));
      const chieu = $$('#stage .moves-side button');
      chieu.forEach((c, i) => bam([35 + i * 153, 498, 135, 128], c));
      $$('#roster button').forEach((r, i) => bam([[18, 152, 278, 403, 525][i], 632, 124, 162], r));
      bam([125, 800, 410, 108], $('#fight'));
      bam([80, 912, 245, 75], $('#open-rules'));
      bam([335, 912, 245, 75], $('#open-kho'));

      chanTrang(chieu, [30, 388, 597, 28], [75, 1000, 260, 48], [335, 1000, 250, 48]);
    },
    // màn chính ngang: tranh 1672×941, chỉ đắp số, một dòng nội tại và nút trong suốt
    'chinh-ngang'() {
      bam([50, 385, 75, 95], $('#prev'));
      bam([702, 385, 75, 95], $('#next'));
      ['hp', 'ar', 'mp', 'nu'].forEach((k, i) => them('span', 'so', [[958, 1163, 1355, 1553][i], 118, [70, 60, 80, 80][i], 32], $(`#stats .st-${k} b`)?.textContent ?? ''));
      const chieu = $$('#stage .moves-side button');
      chieu.forEach((c, i) => bam([[947, 1145, 1345, 1546][i] - 85, 182, 170, 154], c));
      $$('#roster button').forEach((r, i) => bam([[901, 1068, 1236, 1399, 1565][i] - 80, 356, 160, 198], r));
      bam([950, 578, 560, 112], $('#fight'));
      bam([858, 724, 350, 78], $('#open-rules'));
      bam([1238, 724, 342, 78], $('#open-kho'));
      chanTrang(chieu, [80, 726, 710, 44], [1010, 828, 420, 52], [1010, 882, 420, 50]);
    },
    // chọn chế độ ngang: nút theo thứ tự của battle.js; mức đang chọn được viền sáng
    'chedo-ngang'() {
      const a = $$('#m-actions > button');
      bam([862, 165, 690, 122], a[0]);
      [1098, 1254, 1412].forEach((x, i) => {
        const v = [x, 307, 138, 54];
        if (a[i + 1]?.classList.contains('on')) them('span', 'chon', v);
        bam(v, a[i + 1]);
      });
      bam([836, 375, 718, 148], a[4]);
      bam([836, 556, 718, 145], a[5]);
      bam([862, 738, 216, 114], a[6]);
      bam([1108, 738, 250, 114], a[7]);
      bam([1396, 738, 172, 114], a[8]);
    },
    // ô nhập của tranh chép chữ sang ô thật bên dưới, vì bức tranh được vẽ lại lúc trạng thái đổi
    'luat-ngang'() {
      const o = [[65, 180, 745, 160], [836, 180, 770, 160], [65, 355, 745, 165], [836, 355, 770, 165], [65, 550, 745, 180], [836, 550, 770, 180]];
      $$('#m-body [data-tab]').slice(0, 6).forEach((t, i) => bam(o[i], t));
      bam([560, 780, 550, 120], $('#m-actions > button'));
    },
    'saoluu-ngang'() {
      const that = s => $(`#saoluu ${s}`);
      bam([33, 33, 190, 65], that('.ve'), 'Về');
      bam([731, 307, 745, 124], that('.lay'));
      nhap('textarea', [805, 545, 660, 100], that('.vao'), 'Dán mã sao lưu');
      bam([797, 696, 615, 120], that('.phuc'));
      const chu = [that('.phuc').textContent === 'Khôi phục' ? '' : 'Bấm Khôi phục lần nữa để ghi đè.', that('.bao').textContent].find(Boolean);
      if (chu) them('div', 'bao', [640, 830, 900, 48], chu);
      const ra = that('.ra');
      if (!ra.hidden) them('textarea', 'ra', [640, 880, 900, 50]).value = ra.value;
    },
    'choiban-ngang'() {
      const a = $$('#m-actions > button'), that = $('#room-code');
      bam([718, 310, 705, 128], a[0]);
      nhap('input', [800, 490, 590, 100], that, 'Mã phòng').maxLength = 5;
      bam([777, 640, 582, 118], a[1]);
      bam([901, 794, 353, 84], a[2]);
      const note = [...$$('#m-body p')].slice(1).map(p => p.textContent).join(' ');
      if (note) them('div', 'bao', [640, 885, 900, 48], note);
    },
    // tháp ngang: tranh nền là 4 đảo còn khoá; tháp đã mở thì cắt đúng đảo đó ở bản đủ màu đắp lên
    'thap-ngang'() {
      const dao = { kim: [40, 372, 193], thuy: [372, 690, 537], moc: [690, 1006, 856], hoa: [1006, 1325, 1179], tho: [1325, 1660, 1509] };
      $$('#leo-map .isle').forEach(d => {
        const el = [...d.classList].find(c => c.startsWith('i-'))?.slice(2), v = dao[el];
        if (!v) return;
        const [x1, x2, giua] = v, w = x2 - x1, y = 240, h = 385;
        if (el !== 'kim' && !d.classList.contains('shut')) {
          const mo = them('div', 'mo-dao', [x1, y, w, h]);
          mo.style.backgroundSize = `${1672 / w * 100}% ${941 / h * 100}%`;
          mo.style.backgroundPosition = `${x1 / (1672 - w) * 100}% ${y / (941 - h) * 100}%`;
        }
        bam([x1, y, w, 440], d, d.querySelector('b')?.textContent);
        them('span', 'chu-thap', [giua - 160, 630, 320, 38], saoVang(d.querySelector('small')?.textContent));
      });
      them('span', 'chu-thap to', [1415, 36, 236, 52], `⭐ ${$('#leo-map header span')?.textContent.replace('★', '') ?? ''}⭐`);
      const hieu = $('#leo-map .leo-title b')?.textContent;
      if (hieu) them('span', 'chu-thap hieu-thap', [436, 690, 800, 46], `Danh hiệu của bạn: <b>${hieu}</b>`);
      bam([33, 33, 190, 70], $('#leo-map .back'), 'Về');
      thach([436, 862, 800, 74], true);
      troLuc([1415, 100, 236, 56]);
    },
    // leo tháp ngang: nền có sẵn 8 đảo trống, mỗi trang đặt 8 màn (20 màn chia 3 trang)
    'leo-ngang'() {
      const nodes = $$('#leo-map .node'), dau = Math.max(0, nodes.findIndex(n => n.classList.contains('next')));
      const trang = leo.trang ?? Math.floor(dau / 8);
      // [giữa, đáy, bề ngang] của huy hiệu trên từng đảo
      const cho = [[450, 838, 166], [810, 765, 152], [1180, 708, 140], [1335, 537, 132], [930, 548, 150], [522, 462, 122], [803, 347, 108], [1120, 320, 112]];
      let tuong = null;
      nodes.slice(trang * 8, trang * 8 + 8).forEach((n, k) => {
        const c = n.classList, trum = c.contains('boss'), khoa = c.contains('shut');
        const [giua, day, rong] = cho[k], w = trum ? rong * 1.55 : rong;
        const loai = trum ? (khoa ? 'trum' : 'trum-mo') : khoa ? 'khoa' : 'vang';
        const h = w / { vang: .955, khoa: 1.03, trum: 1.1, 'trum-mo': 1.06 }[loai], v = [giua - w / 2, day - h, w, h];
        const o = them('span', `nut-man ${loai}${c.contains('next') ? ' toi' : ''}`, v, `<b>${n.querySelector('b').textContent}</b>`);
        o.style.backgroundImage = `url(ui/man/leo-${loai}.webp?v=1)`;
        o.style.fontSize = `${rong * .42 / 941 * 100}cqh`;
        const sao = khoa ? '' : n.querySelector('small').textContent;
        if (c.contains('done')) them('span', 'sao-man', [giua - 70, day - 6, 140, 34], sao);
        bam(v, n, n.getAttribute('aria-label'));
        if (c.contains('next')) tuong = [giua, day, rong, k];
      });
      const id = $('#roster button[aria-pressed="true"]')?.dataset.id;
      if (tuong && id) {
        const [giua, day, rong, k] = tuong, t = rong / 166 * (k ? .85 : 1);
        anh('tuong-leo', [giua - 165 * t - 150 * t, day - 350 * t, 270 * t, 350 * t], `nv-${id}`);
      }
      const got = $('#leo-map header span')?.textContent.replace(' ★', '') ?? '';
      them('span', 'chu-thap to', [1445, 40, 205, 52], `${got} ⭐`);
      const ruong = $('#leo-map .chest')?.textContent.match(/\d+/)?.[0];
      if (ruong) {
        them('div', 'ruong-leo', [445, 122, 145, 112]);
        them('span', 'chu-thap chu-ruong', [600, 148, 540, 46], `Còn <b>${ruong}</b><i>⭐</i>nữa để mở rương`);
      }
      bam([33, 33, 190, 70], $('#leo-map .back'), 'Về');
      const so = Math.ceil(nodes.length / 8);
      [[-1, 30], [1, 1432]].forEach(([d, x]) => {
        const toi = trang + d;
        if (toi < 0 || toi >= so) return;
        const b = them('button', 'lat', [x, 850, 210, 62], `${d < 0 ? '‹ ' : ''}Màn ${toi * 8 + 1}–${Math.min(nodes.length, toi * 8 + 8)}${d > 0 ? ' ›' : ''}`);
        b.type = 'button';
        b.onclick = () => { leo.trang = toi; cu = ''; doi(); };
      });
    },
    // thắng ngang: tranh trống chữ, hai nút dưới đã vẽ sẵn; sao, quà và nút chính đắp lên đúng chỗ trong mẫu
    'thang-ngang'() {
      const a = $$('#m-actions > button'), body = $('#m-body');
      // cắt một mảnh của mẫu đã chốt
      const cat = (cls, [x, y, w, h]) => {
        const el = them('div', `cat ${cls}`, [x, y, w, h]);
        el.style.backgroundSize = `${1672 / w * 100}% ${941 / h * 100}%`;
        el.style.backgroundPosition = `${x / (1672 - w) * 100}% ${y / (941 - h) * 100}%`;
      };
      cat('net', [898, 112, 140, 28]);
      cat('net', [1172, 112, 186, 30]);
      them('div', 'tua', [640, 28, 920, 108], $('#m-title').textContent);
      const so = [...(body.querySelector('.leo-stars')?.textContent ?? '')].filter(c => c === '★').length;
      [[858, 128, 160, 144], [1018, 108, 172, 158], [1188, 127, 160, 144]].forEach((v, k) => cat(`ngoi-n${k < so ? '' : ' tat'}`, v));
      them('div', 'tieu-chi', [720, 262, 780, 40], saoVang(body.querySelector('small')?.textContent).replace(/★ /g, '<i>⭐</i> ').replace(/·/g, '•'));
      const qua = new Map();
      body.querySelectorAll('.leo-loot > div').forEach(d => {
        const o = d.querySelector('.orb'), khoa = `${o.dataset.k}:${o.querySelector('em').textContent}`;
        qua.set(khoa, (qua.get(khoa) ?? 0) + 1);
      });
      if (qua.size) {
        if ([...body.querySelectorAll('p')].some(p => p.textContent.includes('rương'))) them('div', 'muc-n', [700, 315, 810, 56], '🎁 Phần thưởng rương sao');
        else cat('muc-anh', [784, 311, 640, 65]);
        const buoc = Math.min(285, 760 / Math.max(1, qua.size - 1)), to = Math.min(140, buoc * .76), x0 = 1105 - buoc * (qua.size - 1) / 2;
        [...qua].forEach(([khoa, n], k) => {
          const [loai, cap] = khoa.split(':'), x = x0 + buoc * k, c = Number(cap.match(/\d+/)?.[0]);
          anh('qua', [x - to / 2, 447 - to / 2, to, to], `ngoc-${loai}`);
          if (qua.size <= 5) them('span', 'nhan-qua', [x - Math.min(206, buoc - 8) / 2, 500, Math.min(206, buoc - 8), 44], `${Kho.GEMS[loai].name}${c > 1 ? ` ${c}` : ''}${n > 1 ? ` ×${n}` : ''}`);
        });
      }
      const hieu = body.querySelector('.hieu')?.textContent;
      if (hieu) them('div', 'tieu-chi hieu-moi', [700, 862, 810, 46], `Danh hiệu mới: <b>${hieu}</b>`);
      const chu = (a[0]?.textContent ?? '').replace('›', '').trim();
      them('div', 'nut-chinh', [745, 592, 718, 106], `<span class="kiem"></span><b>${chu}</b>`);
      bam([745, 586, 718, 118], a[0]);
      bam([718, 738, 368, 92], a[1]);
      bam([1120, 738, 410, 92], a[2]);
    },
    // phòng chờ: nền trống, đắp tướng, tên, mã phòng và chữ theo phòng thật
    'phong-ngang'() {
      const a = $$('#m-actions > button'), o = $$('#m-body .pair .slot'), khach = o[1];
      const tuong = (s, x) => {
        const he = s.querySelector('img').getAttribute('src').match(/nv-(\w+)/)[1];
        anh('tuong', [x + 30, 48, 440, 330], `nv-${he}`);
        them('div', 'nhan-tuong', [x, 372, 500, 68], `<b>${s.querySelector('b').textContent}</b> · ${s.querySelector('small').textContent.replace(/^(Bạn|Đối thủ)/, '<em>$1</em>')}`);
      };
      tuong(o[0], 148);
      if (khach.classList.contains('invite')) {
        manh(them('div', 'manh net', [1030, 60, 520, 390]), [1030, 60, 520, 390], 'phong-ngang-mau');
        bam([1040, 80, 500, 360], khach, 'Mời bạn');
      } else tuong(khach, 1018);
      const chon = $$('#m-body .pick [data-hero]');
      [[460, 573], [661, 569], [862, 571], [1049, 567], [1250, 569]].forEach(([x, y], k) => {
        if (chon[k]?.getAttribute('aria-pressed') === 'true') them('div', 'vong', [x - 86, y - 86, 172, 172]);
        bam([x - 86, y - 86, 172, 172], chon[k]);
      });
      const ma = $('#m-body .code strong')?.textContent;
      if (ma) {
        them('div', 'ma-phong', [480, 668, 712, 92], `<span class="chia"></span>Mã phòng <strong>${ma}</strong>`);
        manh($('#tranh .chia'), [478, 668, 84, 86], 'phong-ngang-mau');
      } else if (a.length > 2) { // Bắt đầu (chủ phòng) hoặc Sẵn sàng (khách)
        them('div', `nut-chinh vang${a[0].disabled ? ' mo' : ''}`, [590, 670, 492, 86], `<b>${a[0].textContent}</b>`);
        bam([590, 670, 492, 86], a[0]);
      }
      them('div', 'nut-chinh vang', [1100, 826, 330, 80], '<b>📖 Hướng dẫn</b>');
      bam([1100, 826, 330, 80], a.at(-2));
      const loi = khach.classList.contains('invite') ? khach.querySelector('b').textContent : 'Mời bạn';
      them('div', 'bao-phong', [380, 770, 912, 44], loi === 'Mời bạn' ? [...$$('#m-body > p')].at(-1).textContent : loi);
      if (loi.startsWith('Nhấn giữ')) them('div', 'link', [330, 910, 1012, 28], $('#m-body .url')?.textContent);
      bam([655, 826, 364, 80], a.at(-1));
    },
    // kho đồ: khảm ngọc và ép ngọc chung một bức nền
    'kho-ngang'() { khoDo(false); },
    'kho-ep-ngang'() { khoDo(true); },
    // thua ngang: cả bức là mẫu đã chốt, chỉ đặt nút trong suốt
    'thua-ngang'() {
      const a = $$('#m-actions > button');
      bam([692, 529, 810, 137], a[0]);
      bam([679, 701, 377, 92], a[1]);
      bam([1088, 701, 414, 92], a[2]);
    },
    thang() {
      // nền vẽ sẵn chữ "Thắng màn!" và ba nút; sao, nhân vật, quà, danh hiệu ghép lên đúng chỗ trong mẫu
      const a = $$('#m-actions > button'), body = $('#m-body');
      const hero = body.querySelector('img.mung')?.getAttribute('src').match(/nv-(\w+)/)?.[1];
      const so = [...(body.querySelector('.leo-stars')?.textContent ?? '')].filter(c => c === '★').length;
      them('div', 'tia-thang', [165, 190, 680, 680]);
      [[297, 211, 132, 132], [425, 173, 160, 160], [585, 223, 118, 118]].forEach((v, k) => anh(`ngoi${k < so ? '' : ' tat'}`, v, 'sao-vang'));
      anh('vui', [230, 318, 550, 432], `vui-${hero}`);
      const qua = new Map();
      body.querySelectorAll('.leo-loot > div').forEach(d => {
        const o = d.querySelector('.orb'), khoa = `${o.dataset.k}:${o.querySelector('em').textContent}`;
        qua.set(khoa, (qua.get(khoa) ?? 0) + 1);
      });
      if (qua.size) {
        const ruong = [...body.querySelectorAll('p')].some(p => p.textContent.includes('rương'));
        them('div', 'muc', [41, 738, 929, 62], ruong ? '🎁 Phần thưởng rương sao' : 'Phần thưởng');
        const to = Math.min(150, 760 / qua.size), buoc = Math.min(272, 850 / qua.size), x0 = 505 - buoc * (qua.size - 1) / 2;
        [...qua].forEach(([khoa, n], k) => {
          const [loai, cap] = khoa.split(':'), x = x0 + buoc * k;
          anh('qua', [x - to / 2, 886 - to / 2, to, to], `ngoc-${loai}`);
          them('span', 'dem', [x + to / 2 - 34, 908, 80, 50], `×${n}`);
          if (qua.size <= 4) them('span', 'ten', [x - buoc / 2, 962, buoc, 30], `${Kho.GEMS[loai].name} ${cap}`);
        });
      }
      const hieu = body.querySelector('.hieu')?.textContent;
      if (hieu) {
        them('div', 'muc nho2', [41, 992, 929, 54], 'Danh hiệu mới');
        anh('huy', [160, 1044, 690, 170], 'huy-hieu');
        them('div', 'hieu2', [261, 1108, 490, 70], hieu);
      }
      const nhan = a[0]?.textContent ?? '';
      them('span', 'kem', [628, 1286, 190, 46], nhan.includes('Lên màn') ? `(màn ${nhan.match(/\d+/)?.[0]})` : '(tháp khác)');
      [[175, 1258, 660, 100], [175, 1366, 650, 104], [175, 1478, 640, 102]].forEach((v, k) => bam(v, a[k]));
    },
    truoc() {
      const a = $$('#m-actions > button'), body = $('#m-body');
      them('div', 'dau', [0, 8, W, 70], $('#m-title').textContent);
      const p = [...body.querySelectorAll('p')].slice(0, -1);
      them('div', 'khung', [34, 420, 590, 176], p.map(e => e.outerHTML).join(''));
      a.slice(0, 5).forEach((n, i) => {
        const x = [12, 141, 269, 397, 522][i];
        bam([x, 692, 126, 162], n, n.textContent.trim());
        them('span', 'hop' + (n.classList.contains('on') ? ' on' : ''), [x, 852, 126, 30], n.querySelector('small')?.textContent ?? '');
      });
      bam([90, 912, 480, 92], a[5]);
    },
    thap() {
      const dao = { kim: [20, 95, 340, 200, 200, 296], thuy: [320, 262, 325, 172, 483, 436], moc: [30, 405, 340, 172, 190, 578], hoa: [305, 512, 350, 182, 478, 696], tho: [30, 650, 340, 190, 200, 842] };
      Object.values(dao).forEach((v, k) => song(v.slice(0, 4), k * .8));
      $$('#leo-map .isle').forEach(d => {
        const el = [...d.classList].find(c => c.startsWith('i-'))?.slice(2), v = dao[el];
        if (!v) return;
        const shut = d.classList.contains('shut');
        bam(v.slice(0, 4), d, d.querySelector('b')?.textContent);
        them('span', 'hop' + (shut ? ' khoa' : ''), [v[4] - 110, v[5], 220, 28], `${shut ? '🔒 ' : ''}${d.querySelector('small')?.textContent ?? ''}`);
      });
      them('span', 'hop', [430, 100, 215, 30], `${$('#leo-map header span')?.textContent ?? ''}`);
      them('span', 'hop', [30, 1040, 597, 30], $('#leo-map .leo-title b')?.textContent ?? '');
      bam([80, 945, 500, 90], $('#leo-map .back'), 'Quay lại');
      thach([350, 772, 262, 84]);
      troLuc([380, 862, 200, 52]);
    },
    luat() {
      song([170, 80, 320, 190], 0);
      $$('#m-body [data-tab]').slice(0, 6).forEach((t, i) => bam([35, [261, 377, 491, 601, 707, 813][i] - 52, 590, 104], t));
      bam([100, 892, 460, 98], $('#m-actions > button'));
    },
  };

  const leo = { thap: '', trang: null }; // trang đang xem của bản đồ leo tháp
  // hệ nào đã có tranh nền leo tháp
  const CO_LEO = ['kim', 'moc', 'thuy', 'hoa', 'tho'];
  const saoVang = t => (t ?? '').replace('★', '<i>⭐</i>');
  const nhap = (tag, vung, that, ten) => {
    const o = them(tag, 'nhap', vung);
    o.value = that.value;
    // chữ mờ đã vẽ trong tranh; lớp .co che nó đi khi ô có chữ
    const co = () => o.classList.toggle('co', !!o.value);
    o.placeholder = ' ';
    o.addEventListener('input', co);
    co();
    o.setAttribute('aria-label', ten);
    o.spellcheck = false;
    o.oninput = () => { that.value = o.value; that.dispatchEvent(new Event('input', { bubbles: true })); };
    return o;
  };
  // tướng nào đã có tranh "Chơi với bạn"
  const CO_CHOIBAN = ['kim', 'moc', 'thuy', 'hoa', 'tho'];

  // màn nào đang mở; null là giữ giao diện thường
  function man() {
    if (!(doc.matches || ngang.matches) || document.body.classList.contains('info')) return null;
    if (!$('#battle').hidden && $('#modal').hidden) return null;
    if ($('#kho') && !$('#kho').hidden) {
      if (!ngang.matches) return null;
      const ten = $('#kho [data-tab="forge"]').getAttribute('aria-pressed') === 'true' ? 'kho-ep-ngang' : 'kho-ngang';
      return [ten, ten];
    }
    if (ngang.matches && $('#saoluu') && !$('#saoluu').hidden) return ['saoluu-ngang', 'saoluu-ngang'];
    const modal = $('#modal');
    if (!modal.hidden) {
      if (ngang.matches) {
        if (modal.classList.contains('modes') && modal.dataset.scene) return ['chedo-ngang', `chedo-ngang-${modal.dataset.scene}`];
        if ($('#m-body .guide.list')) return ['luat-ngang', 'luat-ngang'];
        if (modal.classList.contains('lobby')) return ['phong-ngang', 'phong-ngang'];
        const toi = $('#roster button[aria-pressed="true"]')?.dataset.id;
        if ($('#room-code') && CO_CHOIBAN.includes(toi)) return ['choiban-ngang', `choiban-ngang-${toi}`];
        const thang = $('#m-body img.mung')?.getAttribute('src')?.match(/nv-(\w+)/)?.[1];
        if (thang) return ['thang-ngang', `thang-ngang-${thang}`];
        // thua khi leo tháp (đấu thường không có nút Về tháp)
        if (toi && $('#m-title').textContent === 'Thất bại' && $('#m-actions').textContent.includes('Về tháp')) return ['thua-ngang', `thua-ngang-${toi}`];
        return null;
      }
      const c = modal.classList, hero = modal.dataset.scene;
      if (c.contains('modes') && hero) return ['chedo', `chedo-${hero}`];
      if (c.contains('brief') && hero) return ['truoc', `truoc-${hero}`];
      const mung = $('#m-body img.mung')?.getAttribute('src')?.match(/nv-(\w+)/)?.[1];
      if (mung) return ['thang', `thang-${mung}`];
      if ($('#m-body .guide.list')) return ['luat', 'luat'];
      return null;
    }
    const map = $('#leo-map');
    if (map) {
      if (map.querySelector('.isles')) { leo.thap = ''; return ngang.matches ? ['thap-ngang', 'thap-ngang-khoa'] : ['thap', 'thap']; }
      return null; // màn leo tháp do moi.js vẽ
    }
    return null; // trang chủ và chọn nhân vật (cả dọc lẫn ngang) do moi.js vẽ
  }

  let cu = '', hen = 0, manCu = '', henVao = 0;
  function ve() {
    hen = 0;
    const m = man();
    const dau = m ? [m[1], $('#m-title').textContent, $('#modal').hidden ? '' : $('#m-actions').textContent + $('#m-body').textContent.length, $('#stats em')?.textContent, $('#leo-map header span')?.textContent, $$('#stage .moves-side button').map(b => b.getAttribute('aria-pressed')).join(), $('#m-actions .on')?.textContent, $('#saoluu .bao')?.textContent, $('#saoluu .phuc')?.textContent, $('#saoluu .ra')?.hidden, $('#modal.lobby #m-body')?.innerHTML, $('#kho')?.hidden ? '' : $('#kho-body')?.innerHTML].join('|') : '';
    if (dau === cu) return;
    cu = dau;
    root.hidden = !m;
    document.body.classList.toggle('co-tranh', !!m);
    if (!m) { manCu = ''; return; }
    kho = m[0] === 'thang' ? [929, 1694] : m[0].endsWith('-ngang') ? [1672, 941] : [W, H];
    const url = m[0] === 'thang' ? 'url(ui/moi/nen-thang.webp?v=4)' : `url(ui/man/${m[1]}.webp?v=7)`;
    root.style.setProperty('--buc', url);
    root.dataset.man = m[0];
    root.toggleAttribute('data-ngang', m[0].endsWith('-ngang'));
    box.innerHTML = '';
    MAN[m[0]]();
    // sang màn khác thì các món bật vào; vẽ lại cùng màn thì đứng yên
    if (m[1] !== manCu) {
      manCu = m[1];
      root.classList.add('vao');
      clearTimeout(henVao); henVao = setTimeout(() => root.classList.remove('vao'), 1400);
    }
  }
  const doi = () => { hen ||= requestAnimationFrame(ve); };
  new MutationObserver(list => {
    if (list.every(r => root.contains(r.target))) return;
    doi();
  }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'class', 'aria-pressed', 'data-scene'] });
  doc.addEventListener('change', doi);
  ngang.addEventListener('change', doi);
  doi();
})();
