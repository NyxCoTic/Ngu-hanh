// Chiêu khủng: 10 chiêu chung ai cũng học được (lên cấp, phá đỉnh tháp), lắp vào ô thay tuyệt chiêu gốc.
window.MANH = (() => {
  const $ = s => document.querySelector(s);
  const load = (key, or) => { try { return JSON.parse(localStorage.getItem(key)) ?? or; } catch { return or; } };
  const store = (key, v) => { try { localStorage.setItem(key, v); } catch { /* không lưu được */ } };
  const XP_CAP = 80; // điểm cho mỗi cấp
  // cap: cần cấp mấy · thap: đỉnh tháp thứ mấy (0..4), 'het' là cả năm · dmg: phần máu tối đa lấy đi (chỉ chiêu đã làm xong)
  const CHIEU = [
    { id: 'vankiem', name: 'Vạn Kiếm', icon: '🗡️', cap: 3, dmg: 0.24, ta: 'lốc kiếm: kiếm lao xuống phá mọi đá kiếm, kiếm cộng vào đòn' },
    { id: 'songthan', name: 'Sóng Thần', icon: '🌊', cap: 6, dmg: 0.24, ta: 'quét một cụm 3 hàng bất kỳ, 3 lượt sau sóng tự cuốn thêm 1 hàng bất kỳ; dập lửa địch, gỡ cháy' },
    { id: 'diachan', name: 'Địa Chấn', icon: '💢', cap: 9, dmg: 0.26, ta: 'nứt cả bàn, đánh vỡ nửa giáp địch' },
    { id: 'bangphong', name: 'Băng Phong', icon: '❄️', cap: 12, dmg: 0.18, ta: 'mưa băng: vỡ một mảng hình thoi, đóng băng đá xung quanh, địch mất lượt kế tiếp' },
    { id: 'phuong', name: 'Phượng Hoàng', icon: '🦅', thap: 0, dmg: 0.28, ta: 'phá hai đường chéo, cả bàn hoá đá lửa: 3 lượt địch ghép đá là bị thiêu' },
    { id: 'runggai', name: 'Rừng Gai', icon: '🌵', thap: 1, dmg: 0.28, ta: 'gai siết từ viền vào, địch không hồi máu được' },
    { id: 'hoden', name: 'Hố Đen', icon: '🕳️', thap: 2, dmg: 0.3, ta: 'hút đá giữa bàn, địch mất mana và nửa nộ' },
    { id: 'saobang', name: 'Sao Băng', icon: '🌠', cap: 20, dmg: 0.34, ta: 'phá nửa bàn, đánh xuyên giáp' },
    { id: 'thienloi', name: 'Thiên Lôi Trận', icon: '🌩️', thap: 3, dmg: 0.34, ta: 'sét đánh kín bàn, địch choáng' },
    { id: 'rong', name: 'Thần Long Giáng Thế', icon: '🐉', thap: 'het', dmg: 0.42, ta: 'rồng giậm chân, nát cả bàn đá' },
  ];
  const THU = /[?&]thurong=1/.test(location.search); // đường thử: mở sẵn cả mười chiêu; &chieu=tên để lắp sẵn
  const xp = () => Math.max(0, load('nguhanh.cap', {}).xp || 0);
  const cap = () => 1 + Math.floor(xp() / XP_CAP);
  const dinh = c => !!load('nguhanh.nguthap', {})[c * 20 + 19];
  const mo = s => THU || (s.cap ? cap() >= s.cap : s.thap === 'het' ? [0, 1, 2, 3, 4].every(dinh) : dinh(s.thap));
  const canh = s => s.cap ? `Cấp ${s.cap}` : s.thap === 'het' ? 'Đỉnh cả 5 tháp' : `Đỉnh tháp ${s.thap + 1}`;
  let chon = THU ? location.search.match(/[?&]chieu=(\w+)/)?.[1] ?? 'rong' : null;
  try { chon ??= localStorage.getItem('nguhanh.chieu'); } catch { /* bị chặn thì thôi */ }
  // chiêu mượn nhờ xem quảng cáo: dùng được một trận, được ưu tiên hơn chiêu đang lắp
  const muon = () => { try { return localStorage.getItem('nguhanh.muon'); } catch { return null; } };
  const current = () => CHIEU.find(s => s.id === muon() && s.dmg) || CHIEU.find(s => s.id === chon && s.dmg && mo(s)) || null;

  // cộng điểm cuối trận, trả về dòng báo để đắp vào bảng kết quả
  function reward(win, floor) {
    store('nguhanh.muon', ''); // hết trận là trả chiêu mượn
    const truoc = cap(), them = win ? (floor ? 50 : 40) : 15;
    const daMo = CHIEU.filter(mo);
    store('nguhanh.cap', JSON.stringify({ xp: xp() + them }));
    const moi = CHIEU.filter(s => mo(s) && !daMo.includes(s));
    return `<p class="manh-cap">+${them} điểm · Cấp ${cap()} (${xp() % XP_CAP}/${XP_CAP})${cap() > truoc ? ' · <b>LÊN CẤP!</b>' : ''}${moi.map(s => `<br><b>Học được ${s.icon} ${s.name}!</b>`).join('')}</p>`;
  }

  /* ---------- bảng chọn chiêu ---------- */
  let man = null, xem = null;
  function open() {
    man ??= document.body.appendChild(Object.assign(document.createElement('div'), { id: 'manh' }));
    man.innerHTML = `<button type="button" class="ve">‹ Về</button><h2>Chiêu khủng</h2>
      <p>Cấp ${cap()} · ${xp() % XP_CAP}/${XP_CAP} điểm. Lắp một chiêu vào ô tuyệt chiêu: chiêu này thay tuyệt chiêu gốc, đủ 16 nộ thì tung.</p>
      <ul>${CHIEU.map(s => {
    const co = mo(s), dung = current() === s;
    return `<li class="${co || dung ? '' : 'khoa'}${dung ? ' dung' : ''}"><i><img src="ui/manh/${s.id === 'rong' ? 'rong-nut' : 'nut-' + s.id}.webp" alt=""></i><span><b>${s.name}</b><small>${s.ta}</small></span>
          ${!co ? (dung ? '<em>Đang mượn 1 trận ✓</em>' : `<em>🔒 ${canh(s)}<button type="button" data-muon="${s.id}">📺 Mượn 1 trận</button></em>`) : !s.dmg ? '<em>Sắp có</em>' : `<button type="button" data-id="${s.id}">${dung ? 'Đang mang ✓' : 'Mang theo'}</button>`}</li>`;
  }).join('')}</ul><p class="ta"></p><p><small>Đấu với bạn qua mạng chưa dùng được chiêu khủng.</small></p>`;
    const moTa = li => {
      xem = [...li.parentNode.children].indexOf(li);
      man.querySelectorAll('li').forEach(x => x.classList.toggle('xem', x === li));
      man.querySelector('.ta').innerHTML = `<b>${CHIEU[xem].name}:</b> ${CHIEU[xem].ta}`;
    };
    moTa(man.querySelectorAll('li')[xem ?? Math.max(0, CHIEU.indexOf(current()))]);
    man.hidden = false;
    man.querySelector('.ve').onclick = () => { man.hidden = true; };
    man.querySelector('ul').onclick = e => {
      const b = e.target.closest('button'), li = e.target.closest('li');
      if (li) moTa(li);
      if (!b) return;
      if (b.dataset.muon) return window.TROLUC.xem(() => { store('nguhanh.muon', b.dataset.muon); open(); });
      store('nguhanh.muon', '');
      chon = current()?.id === b.dataset.id ? '' : b.dataset.id;
      store('nguhanh.chieu', chon);
      open();
    };
  }
  const kho = $('#open-kho');
  if (kho) {
    const nut = Object.assign(document.createElement('button'), { type: 'button', id: 'open-manh', textContent: '🐉 Chiêu khủng', onclick: e => { e.stopPropagation(); open(); } });
    kho.after(nut);
  }

  /* ---------- Thần Long: trận rung, mặt rồng hiện mờ, móng giậm vỡ đá ---------- */
  const anh = {};
  for (const k of ['3', 'chan']) {
    const i = new Image();
    i.onload = () => { anh[k] = i; };
    i.src = `ui/manh/rong-${k}.webp?v=1`;
  }
  const kep = t => t < 0 ? 0 : t > 1 ? 1 : t;
  const ease = t => { t = kep(t); return t * t * (3 - 2 * t); };

  // tiếng rồng gầm, đá vỡ, tụ lực: ba đoạn tạo sẵn, theo nút tắt tiếng của game
  let loa = null;
  const tep = {}, am = {};
  for (const k of ['xuat', 'gam', 'giam', 'kiem', 'song', 'bang', 'vo', 'lua', 'gai', 'hut', 'set']) tep[k] = fetch(`ui/manh/${k}.mp3?v=1`).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null);
  // phải gọi ngay trong lúc người chơi bấm, điện thoại mới cho phát
  function tieng() {
    let tat = false;
    try { tat = localStorage.getItem('nguhanh.mute') === '1' || document.querySelector('#mute')?.textContent === '🔇'; } catch { /* bị chặn thì thôi */ }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (tat || !AC) return () => {};
    try { loa ??= new AC(); loa.resume(); } catch { return () => {}; }
    for (const k in tep) am[k] ??= tep[k].then(b => b && new Promise((ok, loi) => loa.decodeAudioData(b.slice(0), ok, loi))).catch(() => null);
    return (ten, to = 1) => am[ten].then(buf => {
      if (!buf) return;
      const src = loa.createBufferSource(), g = loa.createGain();
      src.buffer = buf; g.gain.value = to;
      src.connect(g).connect(loa.destination);
      src.start();
    });
  }

  // tấm vẽ phủ màn hình: `ve(g, t)` gọi từng khung tới hết `dai` giây; tab ẩn thì vẫn kết thúc
  function dien(dai, ve, het) {
    return new Promise(done => {
      const W = innerWidth, H = innerHeight, k = Math.min(2, devicePixelRatio || 1);
      const cv = document.createElement('canvas');
      cv.id = 'manh-ve';
      cv.width = W * k; cv.height = H * k;
      document.body.appendChild(cv);
      const g = cv.getContext('2d');
      let xongRoi = false, dau = null;
      const xong = () => { if (xongRoi) return; xongRoi = true; het?.(); cv.remove(); done(); };
      setTimeout(xong, dai * 1000 + 1500);
      const khung = now => {
        if (xongRoi) return;
        dau ??= now;
        const t = (now - dau) / 1000;
        if (t >= dai) return xong();
        g.setTransform(k, 0, 0, k, 0, 0);
        g.clearRect(0, 0, W, H);
        ve(g, t, W, H);
        requestAnimationFrame(khung);
      };
      requestAnimationFrame(khung);
    });
  }

  const ngauNhien = (a, b) => a + Math.random() * (b - a);
  const HANH = ['#ffe9a8', '#63e06a', '#52c7ff', '#ff6a3d', '#d9a15c']; // Kim, Mộc, Thủy, Hỏa, Thổ

  function sang(g, x, y, r, mau, a) {
    if (a <= 0 || r <= 0) return;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${mau},${a})`); gr.addColorStop(1, `rgba(${mau},0)`);
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }

  /* ---------- nhân vật xuất chiêu: trận ngũ hành tụ lực rồi bùng ---------- */
  function xuat(src, ten, chu) {
    ten = window.tr?.(ten) ?? ten; chu = window.tr?.(chu) ?? chu;
    const keu = tieng(), nv = new Image();
    nv.src = src;
    keu('xuat');
    const DAI = 2.1, NO = 0.85;
    const hat = Array.from({ length: 90 }, () => ({ goc: ngauNhien(0, 7), xa: ngauNhien(0.45, 1.1), tre: Math.random(), mau: HANH[Math.random() * 5 | 0], to: ngauNhien(1.5, 4) }));
    const tia = Array.from({ length: 34 }, () => ({ goc: ngauNhien(0, 7), rong: ngauNhien(0.012, 0.05) }));
    return dien(DAI, (g, t, W, H) => {
      const vao = ease(t / 0.2), ra = 1 - ease((t - DAI + 0.25) / 0.25);
      const x = W / 2, y = H * 0.43, R = Math.min(W * 0.95, H * 0.55);
      const no = t - NO, giat = no > 0 ? 16 * Math.max(0, 1 - no / 0.4) : 3 * (t / NO);
      g.globalAlpha = ra;
      g.fillStyle = `rgba(8,2,28,${0.86 * vao})`;
      g.fillRect(0, 0, W, H);
      g.translate(ngauNhien(-giat, giat), ngauNhien(-giat, giat));
      g.globalCompositeOperation = 'lighter';
      sang(g, x, y, R * (0.7 + (no > 0 ? 0.35 : 0.15 * t)), '255,170,40', 0.55 * vao);

      // tia sáng xoay sau lưng khi bùng
      if (no > 0) {
        g.fillStyle = `rgba(255,205,90,${0.3 * (1 - ease(no / 1.2) * 0.5)})`;
        for (const a of tia) {
          const goc = a.goc + t * 0.5, dai = H * ease(no / 0.25);
          g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(goc - a.rong) * dai, y + Math.sin(goc - a.rong) * dai); g.lineTo(x + Math.cos(goc + a.rong) * dai, y + Math.sin(goc + a.rong) * dai); g.fill();
        }
      }

      // trận đồ dưới chân: hai vòng xoay ngược, sao năm cánh, năm viên ngũ hành
      const san = y + R * 0.42, rv = R * 0.56 * ease(t / 0.45) * (1 + (no > 0 ? 0.25 * ease(no / 0.3) : 0));
      g.save();
      g.translate(x, san); g.scale(1, 0.34);
      g.strokeStyle = 'rgba(255,215,110,.95)'; g.shadowColor = '#ffb320'; g.shadowBlur = 18;
      for (const [rr, day, huong] of [[1, 4, 1], [0.86, 2, -1], [0.45, 2, 1]]) {
        g.lineWidth = day;
        g.setLineDash(rr === 0.86 ? [14, 9] : []);
        g.lineDashOffset = huong * t * 90;
        g.beginPath(); g.arc(0, 0, rv * rr, 0, 7); g.stroke();
      }
      g.setLineDash([]);
      g.lineWidth = 2.5; g.beginPath();
      for (let i = 0; i <= 5; i++) { const a = t * 1.8 + i * Math.PI * 4 / 5; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rv * 0.86, Math.sin(a) * rv * 0.86); }
      g.stroke();
      g.restore();

      // năm luồng khí ngũ hành xoáy vào người
      const gom = ease(t / NO);
      if (t < NO) HANH.forEach((mau, i) => {
        for (let j = 0; j < 14; j++) {
          const u = Math.max(0, gom - j * 0.018), a = i / 5 * Math.PI * 2 + u * 7, d = rv * (1.25 - 1.2 * u);
          g.globalAlpha = ra * (1 - j / 14);
          g.fillStyle = mau; g.shadowColor = mau; g.shadowBlur = 16;
          g.beginPath(); g.arc(x + Math.cos(a) * d, san - u * R * 0.42 + Math.sin(a) * d * 0.34, 11 * (1 - j / 16), 0, 7); g.fill();
        }
      });
      g.shadowBlur = 0;
      // hạt khí: hút vào lúc tụ, bắn lên lúc bùng
      for (const p of hat) {
        if (no < 0) {
          const u = (t * 1.6 + p.tre) % 1, d = R * p.xa * (1 - u);
          g.globalAlpha = ra * u;
          g.strokeStyle = p.mau; g.lineWidth = p.to * 0.8;
          g.beginPath(); g.moveTo(x + Math.cos(p.goc) * d, y + Math.sin(p.goc) * d); g.lineTo(x + Math.cos(p.goc) * (d + 26), y + Math.sin(p.goc) * (d + 26)); g.stroke();
        } else {
          const px = x + Math.cos(p.goc) * R * p.xa * 0.55, py = san - ((no * p.xa * H * 0.9 + p.tre * R) % (H * 0.75));
          g.globalAlpha = ra * 0.9;
          g.fillStyle = p.mau;
          g.fillRect(px, py, p.to, p.to * 5);
        }
      }
      // cột sáng phụt lên
      if (no > 0) {
        const rong = R * 0.55 * ease(no / 0.15) * (1 - 0.5 * ease((no - 0.4) / 0.7));
        const gr = g.createLinearGradient(x - rong, 0, x + rong, 0);
        gr.addColorStop(0, 'rgba(255,180,40,0)'); gr.addColorStop(0.5, 'rgba(255,240,180,.75)'); gr.addColorStop(1, 'rgba(255,180,40,0)');
        g.globalAlpha = ra;
        g.fillStyle = gr; g.fillRect(x - rong, 0, rong * 2, san);
      }
      g.globalCompositeOperation = 'source-over';

      // nhân vật: trồi lên, rồi phóng to bật ra, để lại bóng mờ
      if (nv.complete && nv.width) {
        const nay = no > 0 ? 1.18 + 0.22 * (1 - ease(no / 0.22)) + 0.05 * no : 0.82 + 0.16 * gom;
        const h = R * 0.95 * nay, w = h * nv.width / nv.height, day = san + R * 0.04 - (no > 0 ? 8 : -30 * (1 - ease(t / 0.35)));
        if (no > 0 && no < 0.45) for (let i = 3; i; i--) {
          const f = 1 + i * 0.16 * ease(no / 0.3);
          g.globalAlpha = ra * 0.28 * (1 - no / 0.45);
          g.drawImage(nv, x - w * f / 2, day - h * f + h * (f - 1) / 2, w * f, h * f);
        }
        g.globalAlpha = ra * vao;
        g.shadowColor = no > 0 ? '#ffd24a' : '#8fd8ff'; g.shadowBlur = 24 + 20 * Math.abs(Math.sin(t * 14));
        g.drawImage(nv, x - w / 2, day - h, w, h);
        g.shadowBlur = 0; g.globalAlpha = ra;
      }
      // vòng xung kích lúc bùng
      for (const tre of [0, 0.12, 0.24]) {
        const v = (no - tre) / 0.55;
        if (v <= 0 || v >= 1) continue;
        g.strokeStyle = `rgba(255,236,170,${1 - v})`; g.lineWidth = 16 * (1 - v) + 1;
        g.beginPath(); g.ellipse(x, san, R * (0.2 + v), R * (0.2 + v) * 0.4, 0, 0, 7); g.stroke();
      }
      // tên chiêu nện xuống từng chữ
      if (no > 0.05) {
        const co = Math.min(40, W * 0.085), ky = [...ten.toUpperCase()];
        g.font = `italic 900 ${co}px "Baloo 2", system-ui`;
        const rong = ky.map(c => g.measureText(c).width), tong = rong.reduce((a, b) => a + b, 0), thu = Math.min(1, W * 0.94 / tong);
        let px = x - tong * thu / 2;
        const py = H * 0.76;
        const gr = g.createLinearGradient(0, py - co, 0, py + co * 0.2);
        gr.addColorStop(0, '#fffbe2'); gr.addColorStop(0.55, '#ffd23c'); gr.addColorStop(1, '#ff7a12');
        ky.forEach((c, i) => {
          const q = ease((no - 0.05 - i * 0.022) / 0.16), f = 1 + 1.6 * (1 - q);
          if (q > 0) {
            g.save();
            g.translate(px + rong[i] * thu / 2, py); g.scale(f * thu, f * thu);
            g.globalAlpha = ra * q;
            g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 8; g.strokeStyle = '#3d0a04'; g.fillStyle = gr;
            g.strokeText(c, 0, 0); g.fillText(c, 0, 0);
            g.restore();
          }
          px += rong[i] * thu;
        });
        g.globalAlpha = ra * ease((no - 0.35) / 0.2);
        g.font = `700 ${co * 0.48}px "Baloo 2", system-ui`; g.textAlign = 'center';
        g.lineWidth = 5; g.strokeStyle = '#3d0a04'; g.fillStyle = '#fff';
        g.strokeText(chu, x, py + co * 0.8); g.fillText(chu, x, py + co * 0.8);
      }
      g.globalAlpha = 1;
      if (no > 0 && no < 0.22) { g.fillStyle = `rgba(255,250,225,${0.95 * (1 - no / 0.22)})`; g.fillRect(-40, -40, W + 80, H + 80); }
    });
  }

  // mặt rồng chính diện với viền tan dần, để chồng mờ lên bàn đá
  let mat = null;
  function matRong() {
    if (mat || !anh['3']) return mat;
    const img = anh['3'], c = document.createElement('canvas'), w = c.width = img.width, h = c.height = img.height;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    g.globalCompositeOperation = 'destination-in';
    g.translate(w * 0.5, h * 0.46);
    g.scale(w * 0.54, h * 0.44);
    const r = g.createRadialGradient(0, 0, 0.55, 0, 0, 1);
    r.addColorStop(0, '#000'); r.addColorStop(1, 'transparent');
    g.fillStyle = r; g.fillRect(-2, -2, 4, 4);
    return mat = c;
  }

  // một khối đá có mặt sáng mặt tối, vẽ sẵn để lúc văng chỉ việc dán
  function cucDa(r, mau) {
    const c = document.createElement('canvas'), n = c.width = c.height = Math.ceil(r * 2.6), g = c.getContext('2d');
    const so = 5 + (Math.random() * 4 | 0);
    const d = Array.from({ length: so }, (_, i) => { const a = (i + ngauNhien(-0.3, 0.3)) / so * Math.PI * 2, l = r * ngauNhien(0.65, 1.1); return [n / 2 + Math.cos(a) * l, n / 2 + Math.sin(a) * l]; });
    const da = (ds, f) => { g.beginPath(); ds.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); g.fillStyle = f; g.fill(); };
    da(d.map(([x, y]) => [x + r * 0.16, y + r * 0.22]), '#1d140f'); // bề dày
    const tam = [n / 2 + ngauNhien(-r, r) * 0.25, n / 2 + ngauNhien(-r, r) * 0.25];
    d.forEach((p, i) => {
      const q = d[(i + 1) % so], huong = Math.atan2((p[1] + q[1]) / 2 - n / 2, (p[0] + q[0]) / 2 - n / 2);
      const l = 0.55 + 0.45 * Math.cos(huong + 2.3); // nắng từ góc trên trái
      da([tam, p, q], `rgb(${mau.map(v => v * (0.5 + 0.75 * l) | 0)})`);
    });
    for (let i = 0; i < r * 1.5; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(255,240,215,.25)' : 'rgba(20,10,5,.3)'; g.globalCompositeOperation = 'source-atop'; g.fillRect(ngauNhien(0, n), ngauNhien(0, n), 1.6, 1.6); }
    g.strokeStyle = 'rgba(255,225,180,.55)'; g.lineWidth = 1.2; g.beginPath(); d.forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.stroke();
    return c;
  }

  // đá vỡ hoá thành vệt sáng bay về hai khung mặt, lần lượt từng cột, bắt đầu từ giây `BAY`
  function bayVe(g, t, BAY, R, bay, them, daToi) {
    const LUOT = 0.55;
    // đá vỡ hoá thành vệt sáng: kiếm lao sang đối thủ, đá lợi chảy về mình, lần lượt từng cột
    for (const p of bay) {
      const u = kep((t - BAY - p.tre) / LUOT), dich = them.toi[p.dich];
      if (u >= 1) {
        if (!daToi[p.dich]) { daToi[p.dich] = true; them.den?.(p.dich); }
        const v = (t - BAY - p.tre - LUOT) / 0.18;
        if (v < 1) { // chớp nhỏ lúc chạm khung
          g.strokeStyle = `rgba(${p.mau},${1 - v})`; g.lineWidth = 2.5 * (1 - v) + 0.5;
          g.beginPath(); g.arc(dich.x, dich.y, p.s * (0.25 + v * 0.55), 0, 7); g.stroke();
        }
        continue;
      }
      const hien = t >= (p.no ?? 0) ? ease((t - BAY + 0.67 - p.tre * 0.5) / 0.25) : 0;
      if (!hien) continue;
      const tai = w => { // hơi văng ra rồi vút đi, càng gần càng nhanh
        const e = w * w * (0.4 + 0.6 * w), lech = (p.dich === 'foe' ? -1 : 1) * R * (0.18 + 0.12 * p.cong);
        const mx = p.x + lech, my = p.y - R * 0.1;
        return [(1 - e) ** 2 * p.x + 2 * e * (1 - e) * mx + e * e * dich.x, (1 - e) ** 2 * p.y + 2 * e * (1 - e) * my + e * e * dich.y];
      };
      const [x, y] = tai(u);
      g.globalCompositeOperation = 'lighter';
      g.lineCap = 'round';
      let truoc = [x, y];
      for (let i = 1; i <= 9 && u > 0; i++) { // đuôi thon dần
        const diem = tai(Math.max(0, u - i * 0.028));
        g.strokeStyle = `rgba(${p.mau},${0.75 * (1 - i / 10)})`; g.lineWidth = p.s * 0.16 * (1 - i / 10);
        g.beginPath(); g.moveTo(...truoc); g.lineTo(...diem); g.stroke();
        truoc = diem;
      }
      g.globalCompositeOperation = 'source-over';
      const [ax, ay] = tai(Math.max(0, u - 0.02)), goc = u > 0.02 ? Math.atan2(y - ay, x - ax) : -Math.PI / 2;
      g.save();
      g.translate(x, y);
      g.globalAlpha = hien;
      g.shadowColor = `rgb(${p.mau})`; g.shadowBlur = 10;
      if (p.kiem) { // lưỡi kiếm mũi hướng theo đường bay
        g.rotate(goc);
        const d = p.s * 0.42;
        g.fillStyle = '#fff6d8'; g.beginPath(); g.moveTo(d, 0); g.lineTo(d * 0.55, -d * 0.16); g.lineTo(-d * 0.45, -d * 0.11); g.lineTo(-d * 0.45, d * 0.11); g.lineTo(d * 0.55, d * 0.16); g.closePath(); g.fill();
        g.fillStyle = '#ffbf2f'; g.fillRect(-d * 0.55, -d * 0.34, d * 0.13, d * 0.68); g.fillRect(-d * 0.85, -d * 0.07, d * 0.32, d * 0.14);
      } else { // hạt ngọc nhỏ hình thoi
        const d = p.s * (0.2 - 0.06 * u);
        g.rotate(goc);
        g.fillStyle = `rgb(${p.mau})`; g.beginPath(); g.moveTo(d * 1.3, 0); g.lineTo(0, -d * 0.8); g.lineTo(-d, 0); g.lineTo(0, d * 0.8); g.closePath(); g.fill();
        g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.moveTo(d * 0.8, 0); g.lineTo(0, -d * 0.4); g.lineTo(-d * 0.3, 0); g.closePath(); g.fill();
      }
      g.restore();
    }
  }

  // diễn trên tấm vẽ phủ màn hình; `giam` được gọi đúng lúc móng chạm bàn
  // `them`: { bay: [{ x, y, s, mau, kiem, dich }] đá trên bàn bay về `toi.me` / `toi.foe`; den(phe): viên đầu tiên chạm tới nơi }
  function play(wrap, giam, view, them = {}) {
    const bay = them.bay ?? [], daToi = {};
    const box = wrap.getBoundingClientRect();
    const o = [...wrap.querySelectorAll('.tile')].map(el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, s: r.width }; });
    const cx = box.left + box.width / 2, cy = box.top + box.height / 2, R = box.width;
    bay.forEach(p => { p.tre = (p.x - box.left) / R * 0.3 + Math.random() * 0.12; p.cong = Math.random() * 2 - 1; });
    const keu = tieng(), daKeu = {};
    const phat = (ten, to) => { if (!daKeu[ten]) { daKeu[ten] = true; keu(ten, to); } };
    const HIEN = 0.15, ROI = 1.6, GIAM = 1.9, KHUNG = 0.13, HET = 4.5, BAY = GIAM + 0.8;

    // cả giao diện trận rung: nhẹ rồi mạnh dần, giật mạnh nhất lúc móng chạm
    const rung = [];
    for (let t = 0; t <= HET; t += 0.04) {
      const a = t < GIAM ? 2 + 7 * (t / GIAM) ** 2 : 30 * Math.max(0, 1 - (t - GIAM) / 1.1);
      rung.push({ translate: `${ngauNhien(-a, a) / 2}px ${ngauNhien(-a, a) / 2}px`, offset: t / HET });
    }
    rung.push({ translate: '0px 0px', offset: 1 });
    const lac = view?.animate?.(rung, { duration: HET * 1000 });

    // vết nứt toả từ chỗ móng chạm
    const dam = { x: cx, y: cy + R * 0.08 }, nut = [];
    const nhanh = (x, y, goc, dai, to, cap) => {
      const d = [[x, y]];
      for (let i = 0; i < 6; i++) {
        goc += ngauNhien(-0.9, 0.9);
        x = Math.max(box.left, Math.min(box.right, x + Math.cos(goc) * dai / 6));
        y = Math.max(box.top, Math.min(box.bottom, y + Math.sin(goc) * dai / 6));
        d.push([x, y]);
        if (cap && (i === 1 || i === 3)) nhanh(x, y, goc + (i === 1 ? 0.95 : -0.95), dai * 0.4, to * 0.5, cap - 1);
      }
      nut.push({ d, to });
    };
    for (let i = 0; i < 11; i++) nhanh(dam.x, dam.y, i / 11 * Math.PI * 2 + ngauNhien(0, 0.3), R * ngauNhien(0.55, 0.75), 13, 1);

    // mặt bàn vỡ thành tảng: những mảng hình quạt, mỗi mảng bật lên rồi rơi
    const tang = [];
    const vong = [0, 0.17, 0.36, 0.6, 0.95];
    for (let v = 0; v < 4; v++) {
      const so = [6, 9, 12, 14][v], lech = ngauNhien(0, 1);
      for (let i = 0; i < so; i++) {
        const a0 = (i + lech) / so * Math.PI * 2, a1 = (i + 1 + lech) / so * Math.PI * 2;
        const d = [[a0, vong[v]], [a1, vong[v]], [a1, vong[v + 1] * ngauNhien(0.85, 1.1)], [(a0 + a1) / 2, vong[v + 1] * ngauNhien(0.9, 1.2)], [a0, vong[v + 1] * ngauNhien(0.85, 1.1)]]
          .map(([a, r]) => [Math.max(box.left, Math.min(box.right, dam.x + Math.cos(a) * r * R)), Math.max(box.top, Math.min(box.bottom, dam.y + Math.sin(a) * r * R))]);
        const tx = d.reduce((s, p) => s + p[0], 0) / 5, ty = d.reduce((s, p) => s + p[1], 0) / 5, goc = Math.atan2(ty - dam.y, tx - dam.x);
        const sac = ngauNhien(0.85, 1.15);
        tang.push({ d: d.map(([x, y]) => [x - tx, y - ty]), x: tx, y: ty, vx: Math.cos(goc) * R * ngauNhien(0.25, 0.8), vy: Math.sin(goc) * R * 0.4 - R * ngauNhien(0.35, 1.1),
          w: ngauNhien(-4, 4), lat: ngauNhien(3, 9), tre: v * 0.07 + ngauNhien(0, 0.06), mau: [106 * sac, 90 * sac, 80 * sac] });
      }
    }

    // đá vụn các cỡ và mảnh ngọc lấp lánh
    const kieu = Array.from({ length: 14 }, (_, i) => cucDa(i < 3 ? R * 0.085 : i < 8 ? R * 0.045 : R * 0.024, [[150, 128, 108], [116, 100, 88], [178, 156, 128]][i % 3]));
    const manh = [];
    const nem = (x, y, luc, i, tre) => {
      const goc = Math.atan2(y - dam.y, x - dam.x) + ngauNhien(-0.6, 0.6), v = R * ngauNhien(0.3, 1.5) * luc;
      manh.push({ x, y, vx: Math.cos(goc) * v, vy: Math.sin(goc) * v - R * ngauNhien(0.5, 1.6) * luc, q: ngauNhien(0, 7), w: ngauNhien(-12, 12), lat: ngauNhien(3, 12), tre, img: kieu[i] });
    };
    for (const p of o) {
      const tre = Math.hypot(p.x - dam.x, p.y - dam.y) / (R * 3.5);
      for (let i = 0; i < 4; i++) nem(p.x + ngauNhien(-p.s, p.s) * 0.35, p.y + ngauNhien(-p.s, p.s) * 0.35, 1, 8 + (Math.random() * 6 | 0), tre);
      nem(p.x, p.y, 0.8, 3 + (Math.random() * 5 | 0), tre);
    }
    for (let i = 0; i < 12; i++) nem(dam.x + ngauNhien(-R, R) * 0.25, dam.y + ngauNhien(-R, R) * 0.25, 0.9, i % 3, 0);
    const than = Array.from({ length: 70 }, () => ({ x: dam.x + ngauNhien(-R, R) * 0.5, y: dam.y + ngauNhien(-R, R) * 0.5, v: ngauNhien(40, 190), tre: ngauNhien(0, 1.2), r: ngauNhien(1.2, 3.4) }));
    const bui = Array.from({ length: 34 }, () => ({ goc: ngauNhien(0, 7), xa: ngauNhien(0.2, 0.85), r: R * ngauNhien(0.09, 0.22), tre: ngauNhien(0, 0.35) }));

    let stomped = false;
    const cham = () => { if (!stomped) { stomped = true; giam(); } };
    return dien(HET, (g, t, W, H) => {
      const tan = 1 - ease((t - HET + 0.55) / 0.55);
      // khựng một nhịp đúng lúc chạm, rồi mọi thứ mới văng ra
      const q = Math.max(0, t - GIAM - KHUNG);

      // mặt rồng mờ, phóng dần về phía người chơi, vẫn thấy bàn đá phía sau
      const hien = ease((t - HIEN) / 0.45) * (1 - ease((t - GIAM) / 0.4));
      const m = matRong();
      if (t >= HIEN) phat('gam', 1);
      if (m && hien > 0) {
        const gam = Math.max(0, Math.sin((t - HIEN) * 38)) * ease((t - 0.45) / 0.3) * 0.02;
        const h = R * (1.5 + 0.35 * ease((t - HIEN) / (GIAM - HIEN))) * (1 + gam), w = h * m.width / m.height;
        g.globalAlpha = 0.62 * hien;
        g.drawImage(m, cx - w / 2, cy - h * 0.46, w, h);
        g.globalAlpha = 1;
        for (let i = 0; i < 3; i++) { // sóng gầm lan ra
          const v = ((t - 0.45 - i * 0.28) / 0.6);
          if (v <= 0 || v >= 1) continue;
          g.strokeStyle = `rgba(255,190,90,${0.6 * (1 - v)})`; g.lineWidth = 10 * (1 - v) + 1;
          g.beginPath(); g.arc(cx, cy + R * 0.1, R * (0.15 + v * 0.75), 0, 7); g.stroke();
        }
      }

      if (t >= GIAM) {
        phat('giam', 1);
        cham();
        const moc = kep((t - GIAM) / 0.14), nguoi = 1 - ease((q - 1.2) / 0.7);
        // nền nham thạch lộ ra dưới bàn
        g.globalCompositeOperation = 'lighter';
        sang(g, dam.x, dam.y, R * 0.75, '255,110,20', (0.7 + 0.2 * Math.sin(t * 17)) * tan * nguoi * ease(q / 0.2));
        g.globalCompositeOperation = 'source-over';
        // vết nứt: rãnh đen, lòng đỏ rực
        g.lineCap = 'round'; g.lineJoin = 'round'; g.globalAlpha = tan;
        for (const [mau, he, loe] of [['#160905', 1.5, 0], ['#ff6a0c', 0.8, 18], ['#fff0a8', 0.28, 0]]) {
          g.strokeStyle = mau; g.shadowColor = '#ff7a10'; g.shadowBlur = loe;
          for (const n of nut) {
            for (let i = 1; i <= Math.ceil(moc * (n.d.length - 1)); i++) { // nhọn dần ra đầu vết
              g.lineWidth = Math.max(0.6, n.to * he * (1 - 0.85 * (i - 1) / (n.d.length - 1)));
              g.beginPath(); g.moveTo(...n.d[i - 1]); g.lineTo(...n.d[i]); g.stroke();
            }
          }
        }
        g.shadowBlur = 0;
        // tảng mặt bàn bật lên, lật, rơi xuống
        for (const p of tang) {
          const u = Math.max(0, q - p.tre);
          const nay = u ? 1 + 0.35 * Math.sin(Math.min(1, u / 0.5) * Math.PI) : 1;
          const mo = tan * (u ? 1 - ease((u - 0.75) / 0.5) : ease((t - GIAM) / 0.08) * 0.82);
          if (mo <= 0) continue;
          g.save();
          g.globalAlpha = mo;
          g.translate(p.x + p.vx * u, p.y + p.vy * u + R * 2.1 * u * u);
          g.rotate(p.w * u);
          g.scale(nay * (u ? Math.max(0.18, Math.abs(Math.cos(p.lat * u))) : 1), nay);
          const duong = (dx, dy) => { g.beginPath(); p.d.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x + dx, y + dy)); g.closePath(); };
          duong(5, 8); g.fillStyle = '#1b100b'; g.fill();
          duong(0, 0);
          const gr = g.createLinearGradient(-R * 0.1, -R * 0.1, R * 0.1, R * 0.1);
          gr.addColorStop(0, `rgb(${p.mau.map(v => v * 1.45 | 0)})`); gr.addColorStop(0.5, `rgb(${p.mau.map(v => v | 0)})`); gr.addColorStop(1, `rgb(${p.mau.map(v => v * 0.55 | 0)})`);
          g.fillStyle = gr; g.fill();
          g.strokeStyle = u ? 'rgba(255,215,160,.7)' : '#ff8a20'; g.lineWidth = u ? 1.5 : 2.5; g.stroke();
          g.restore();
        }
        // bụi đá cuộn lên
        for (const b of bui) {
          const u = Math.max(0, q - b.tre * 0.5);
          if (!u) continue;
          const d = R * b.xa * ease(u / 0.9);
          sang(g, dam.x + Math.cos(b.goc) * d, dam.y + Math.sin(b.goc) * d * 0.65 - u * 25, b.r * (0.6 + u), '196,170,142', 0.55 * Math.max(0, 1 - u / 1.5) * tan);
        }
        // đá vụn và mảnh ngọc
        for (const p of manh) {
          const u = Math.max(0, q - p.tre);
          if (!u) continue;
          g.save();
          g.globalAlpha = tan;
          g.translate(p.x + p.vx * u, p.y + p.vy * u + R * 1.9 * u * u);
          g.rotate(p.q + p.w * u);
          g.scale(Math.max(0.3, Math.abs(Math.cos(p.lat * u))), 1);
          g.drawImage(p.img, -p.img.width / 2, -p.img.height / 2);
          g.restore();
        }
        // than hồng bay lên
        g.globalCompositeOperation = 'lighter';
        for (const p of than) {
          const u = q - p.tre;
          if (u <= 0 || u > 1.2) continue;
          g.globalAlpha = tan * (1 - u / 1.2);
          g.fillStyle = '#ff9a2a';
          g.beginPath(); g.arc(p.x + Math.sin(u * 7 + p.v) * 9, p.y - p.v * u, p.r, 0, 7); g.fill();
        }
        g.globalCompositeOperation = 'source-over';
        g.globalAlpha = 1;
        for (const tre of [0, 0.14]) {
          const v = (q - tre) / 0.55;
          if (v <= 0 || v >= 1) continue;
          g.strokeStyle = `rgba(255,235,170,${1 - v})`; g.lineWidth = R * 0.08 * (1 - v) + 2;
          g.beginPath(); g.ellipse(dam.x, dam.y, R * (0.15 + v * 0.95), R * (0.1 + v * 0.65), 0, 0, 7); g.stroke();
        }
      }

      // chân rồng giậm xuống, đè một nhịp rồi nhấc lên
      if (t >= ROI && anh.chan) {
        const roi = kep((t - ROI) / (GIAM - ROI)), img = anh.chan;
        const w = Math.min(R * 1.05, H * 0.52), h = w * img.height / img.width;
        const nhac = ease((t - GIAM - 0.4) / 0.45);
        const day = dam.y + R * 0.24 - (1 - roi ** 4) * H - nhac * H * 0.45;
        g.globalAlpha = 1 - ease((t - GIAM - 0.55) / 0.35);
        g.drawImage(img, cx - w / 2, day - h, w, h);
        g.globalAlpha = 1;
      }
      if (t >= GIAM) bayVe(g, t, BAY, R, bay, them, daToi);
      const loe = t >= GIAM ? 0.85 * Math.max(0, 1 - (t - GIAM) / 0.22) : 0;
      if (loe > 0) { g.fillStyle = `rgba(255,248,220,${loe})`; g.fillRect(0, 0, W, H); }
    }, () => { cham(); lac?.cancel(); });
  }

  return { CHIEU, current, reward, open, xuat, play, cap, dung: { dien, tieng, sang, kep, ease, bayVe, cucDa } };
})();
