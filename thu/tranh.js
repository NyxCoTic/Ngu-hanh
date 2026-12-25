// Màn hình vẽ nguyên bức: tranh là giao diện, nút trong suốt đặt đúng chỗ rồi bấm hộ nút thật bên dưới.
// Chỉ dùng cho tiếng Việt (chữ đã vẽ sẵn trong tranh). Màn ngang mới có bức màn chính và màn chọn chế độ.
(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  if (document.documentElement.lang !== 'vi') return;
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
  // vùng bấm: chạm vào tranh là bấm nút thật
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
  const chanTrang = (chieu, vungDong, vungLuu) => {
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

      chanTrang(chieu, [30, 388, 597, 28], [165, 1000, 327, 48]);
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
      chanTrang(chieu, [80, 726, 710, 44], [1010, 828, 420, 52]);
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
    thang() {
      // nền vẽ sẵn chữ "Thắng màn!" và ba nút; sao, nhân vật, quà, danh hiệu ghép lên đúng chỗ trong mẫu
      const a = $$('#m-actions > button'), body = $('#m-body');
      const hero = body.querySelector('img.mung')?.getAttribute('src').match(/nv-(\w+)/)?.[1];
      const so = [...(body.querySelector('.leo-stars')?.textContent ?? '')].filter(c => c === '★').length;
      [[319, 211, 132, 132], [447, 173, 160, 160], [607, 223, 118, 118]].forEach((v, k) => anh(`ngoi${k < so ? '' : ' tat'}`, v, 'sao-vang'));
      anh('vui', [219, 318, 550, 432], `vui-${hero}`);
      const qua = new Map();
      body.querySelectorAll('.leo-loot > div').forEach(d => {
        const o = d.querySelector('.orb'), khoa = `${o.dataset.k}:${o.querySelector('em').textContent}`;
        qua.set(khoa, (qua.get(khoa) ?? 0) + 1);
      });
      if (qua.size) {
        const ruong = [...body.querySelectorAll('p')].some(p => p.textContent.includes('rương'));
        them('div', 'muc', [0, 738, 929, 62], ruong ? '🎁 Phần thưởng rương sao' : 'Phần thưởng');
        const to = Math.min(150, 760 / qua.size), buoc = Math.min(272, 850 / qua.size), x0 = 508 - buoc * (qua.size - 1) / 2;
        [...qua].forEach(([khoa, n], k) => {
          const [loai, cap] = khoa.split(':'), x = x0 + buoc * k;
          anh('qua', [x - to / 2 - 18, 886 - to / 2, to, to], `ngoc-${loai}`);
          them('span', 'dem', [x + to / 2 - 40, 908, 80, 50], `×${n}`);
          them('span', 'ten', [x - buoc / 2 - 12, 962, buoc, 30], `${Kho.GEMS[loai].name} ${cap}`);
        });
      }
      const hieu = body.querySelector('.hieu')?.textContent;
      if (hieu) {
        them('div', 'muc nho2', [0, 992, 929, 54], 'Danh hiệu mới');
        anh('huy', [119, 1044, 690, 170], 'huy-hieu');
        them('div', 'hieu2', [220, 1108, 490, 70], hieu);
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
    },
    luat() {
      $$('#m-body [data-tab]').slice(0, 6).forEach((t, i) => bam([35, [261, 377, 491, 601, 707, 813][i] - 52, 590, 104], t));
      bam([100, 892, 460, 98], $('#m-actions > button'));
    },
  };

  // màn nào đang mở; null là giữ giao diện thường
  function man() {
    if (!(doc.matches || ngang.matches) || document.body.classList.contains('info')) return null;
    if (!$('#battle').hidden && $('#modal').hidden) return null;
    if ($('#kho') && !$('#kho').hidden) return null;
    const modal = $('#modal');
    if (!modal.hidden) {
      if (ngang.matches) return modal.classList.contains('modes') && modal.dataset.scene ? ['chedo-ngang', `chedo-ngang-${modal.dataset.scene}`] : null;
      const c = modal.classList, hero = modal.dataset.scene;
      if (c.contains('modes') && hero) return ['chedo', `chedo-${hero}`];
      if (c.contains('brief') && hero) return ['truoc', `truoc-${hero}`];
      const mung = $('#m-body img.mung')?.getAttribute('src')?.match(/nv-(\w+)/)?.[1];
      if (mung) return ['thang', `thang-${mung}`];
      if ($('#m-body .guide.list')) return ['luat', 'luat'];
      return null;
    }
    const map = $('#leo-map');
    if (map) return !ngang.matches && map.querySelector('.isles') ? ['thap', 'thap'] : null;
    const id = $('#roster button[aria-pressed="true"]')?.dataset.id;
    const ten = ngang.matches ? 'chinh-ngang' : 'chinh';
    return id ? [ten, `${ten}-${id}`] : null;
  }

  let cu = '', hen = 0;
  function ve() {
    hen = 0;
    const m = man();
    const dau = m ? [m[1], $('#m-title').textContent, $('#modal').hidden ? '' : $('#m-actions').textContent + $('#m-body').textContent.length, $('#stats em')?.textContent, $('#leo-map header span')?.textContent, $$('#stage .moves-side button').map(b => b.getAttribute('aria-pressed')).join(), $('#m-actions .on')?.textContent].join('|') : '';
    if (dau === cu) return;
    cu = dau;
    root.hidden = !m;
    document.body.classList.toggle('co-tranh', !!m);
    if (!m) return;
    kho = m[0] === 'thang' ? [929, 1694] : m[0].endsWith('-ngang') ? [1672, 941] : [W, H];
    const url = m[0] === 'thang' ? 'url(ui/moi/nen-thang.webp?v=4)' : `url(ui/man/${m[1]}.webp?v=6)`;
    root.style.setProperty('--buc', url);
    root.dataset.man = m[0];
    root.toggleAttribute('data-ngang', m[0].endsWith('-ngang'));
    box.innerHTML = '';
    MAN[m[0]]();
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
