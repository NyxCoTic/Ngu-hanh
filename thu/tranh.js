// Màn hình vẽ nguyên bức: tranh là giao diện, nút trong suốt đặt đúng chỗ rồi bấm hộ nút thật bên dưới.
// Chỉ dùng cho màn dọc, tiếng Việt (chữ đã vẽ sẵn trong tranh).
(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  if (document.documentElement.lang !== 'vi') return;
  const W = 657, H = 1078, doc = matchMedia('(orientation: portrait)');
  const root = document.createElement('div'), box = document.createElement('div');
  root.id = 'tranh';
  root.hidden = true;
  box.className = 'buc';
  root.appendChild(box);
  document.body.appendChild(root);

  const dat = (el, [x, y, w, h]) => Object.assign(el.style, { left: `${x / W * 100}%`, top: `${y / H * 100}%`, width: `${w / W * 100}%`, height: `${h / H * 100}%` });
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
  const nho = (vung, that) => { const b = bam(vung, that); if (b) { b.className = 'nho' + (that.classList.contains('on') ? ' on' : ''); b.textContent = that.textContent.trim(); } };

  const MAN = {
    chedo() {
      const a = $$('#m-actions > button');
      [[60, 585, 540, 100], [60, 702, 540, 108], [60, 826, 540, 108]].forEach((v, k) => bam(v, a[[0, 4, 5][k]]));
      [1, 2, 3].forEach((i, k) => nho([120 + k * 145, 948, 128, 44], a[i]));
      [6, 7, 8].forEach((i, k) => nho([[60, 248, 448][k], 1006, [180, 192, 150][k], 44], a[i]));
    },
    chinh() {
      bam([22, 222, 75, 85], $('#prev'));
      bam([560, 222, 75, 85], $('#next'));
      ['hp', 'ar', 'mp', 'nu'].forEach((k, i) => them('span', 'so', [95 + i * 146, 461, 96, 24], $(`#stats .st-${k} b`)?.textContent ?? ''));
      const chieu = $$('#stage .moves-side button');
      chieu.forEach((c, i) => bam([35 + i * 153, 498, 135, 128], c));
      $$('#roster button').forEach((r, i) => bam([[18, 152, 278, 403, 525][i], 632, 124, 162], r));
      bam([125, 800, 410, 108], $('#fight'));
      bam([80, 912, 245, 75], $('#open-rules'));
      bam([335, 912, 245, 75], $('#open-kho'));
      const dang = chieu.find(c => c.getAttribute('aria-pressed') === 'true');
      if (dang) them('button', 'giai', [30, 630, 597, 165], $('#stats em')?.innerHTML).onclick = () => { dang.click(); doi(); };
    },
    thang() {
      const a = $$('#m-actions > button'), body = $('#m-body');
      them('div', 'dau', [0, 8, W, 62], $('#m-title').textContent);
      them('div', 'sao', [0, 68, W, 55], body.querySelector('.leo-stars')?.innerHTML ?? '');
      const than = body.cloneNode(true);
      than.querySelectorAll('.leo-stars, img.cut').forEach(e => e.remove());
      them('div', 'khung', [32, 537, 593, 132], than.innerHTML);
      // nút vàng vẽ sẵn "Màn tiếp theo": màn cuối tháp đổi nhãn thì đè chữ mới lên
      const dau = a[0];
      if (dau && !dau.textContent.includes('Lên màn')) them('span', 'de', [140, 718, 380, 68], dau.textContent.trim());
      [[100, 695, 460, 110], [95, 808, 470, 78], [95, 900, 470, 80]].forEach((v, k) => bam(v, a[k]));
    },
    truoc() {
      const a = $$('#m-actions > button'), body = $('#m-body');
      them('div', 'dau', [0, 8, W, 70], $('#m-title').textContent);
      const p = [...body.querySelectorAll('p')].slice(0, -1);
      them('div', 'khung', [34, 446, 590, 136], p.map(e => e.outerHTML).join(''));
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
    if (!doc.matches || document.body.classList.contains('info')) return null;
    if (!$('#battle').hidden && $('#modal').hidden) return null;
    if ($('#kho') && !$('#kho').hidden) return null;
    const modal = $('#modal');
    if (!modal.hidden) {
      const c = modal.classList, hero = modal.dataset.scene;
      if (c.contains('modes') && hero) return ['chedo', `chedo-${hero}`];
      if (c.contains('brief') && hero) return ['truoc', `truoc-${hero}`];
      const mung = $('#m-body img.mung')?.getAttribute('src')?.match(/nv-(\w+)/)?.[1];
      if (mung) return ['thang', `thang-${mung}`];
      if ($('#m-body .guide.list')) return ['luat', 'luat'];
      return null;
    }
    const map = $('#leo-map');
    if (map) return map.querySelector('.isles') ? ['thap', 'thap'] : null;
    const id = $('#roster button[aria-pressed="true"]')?.dataset.id;
    return id ? ['chinh', `chinh-${id}`] : null;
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
    const url = `url(ui/man/${m[1]}.webp)`;
    root.style.setProperty('--buc', url);
    root.dataset.man = m[0];
    box.innerHTML = '';
    MAN[m[0]]();
  }
  const doi = () => { hen ||= requestAnimationFrame(ve); };
  new MutationObserver(list => {
    if (list.every(r => root.contains(r.target))) return;
    doi();
  }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'class', 'aria-pressed', 'data-scene'] });
  doc.addEventListener('change', doi);
  doi();
})();
