// Chín chiêu khủng còn lại (Thần Long nằm trong manh.js). Mỗi chiêu là một cảnh vẽ trên tấm phủ màn hình:
// `no(p)` = giây viên đá `p` vỡ; `ve(g, t)` vẽ cảnh. Vỡ đá, rung màn và đá bay về hai bên dùng chung.
(() => {
  const { dien, tieng, sang, kep, ease, bayVe } = window.MANH.dung;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const TAU = Math.PI * 2;

  const anh = {};
  const hinh = ten => anh[ten] ||= Object.assign(new Image(), { src: ten.startsWith('ui/') ? ten : window.FXIMG?.[ten] ?? '' });
  const dan = (g, ten, x, y, w, h = w, rot = 0, alpha = 1, add = false) => {
    const i = typeof ten === 'string' ? hinh(ten) : ten;
    if (alpha <= 0 || !i || !i.width || i.complete === false) return;
    g.save();
    g.globalAlpha = Math.min(1, alpha);
    if (add) g.globalCompositeOperation = 'lighter';
    g.translate(x, y); g.rotate(rot);
    g.drawImage(i, -w / 2, -h / 2, w, h);
    g.restore();
  };
  const sang2 = (g, x, y, r, mau, a) => { g.globalCompositeOperation = 'lighter'; sang(g, x, y, r, mau, Math.min(1, a)); g.globalCompositeOperation = 'source-over'; };
  const vong = (g, x, y, r, mau, a, day, dep = 1) => {
    if (a <= 0 || r <= 0) return;
    g.strokeStyle = `rgba(${mau},${a})`; g.lineWidth = day;
    g.beginPath(); g.ellipse(x, y, r, r * dep, 0, 0, TAU); g.stroke();
  };
  const toi = (g, W, H, mau, a) => { g.fillStyle = `rgba(${mau},${a})`; g.fillRect(-40, -40, W + 80, H + 80); };
  const da = () => window.MANH.dung.cucDa;

  // Thủy Long cắt thành lát dọc, mỗi lát nhấp nhô lệch nhịp nên thân rồng uốn được. (x, y) là đầu rồng;
  // `den` < 1 thì chỉ vẽ phần đuôi, và (x, y) là mép trước của phần đó.
  let tamRong = null;
  function rong(g, t, x, y, w, goc, bien, a, den = 1) {
    const img = tr('thuylong');
    if (a <= 0 || !img.naturalWidth) return;
    const N = 60, RW = 900, RH = Math.round(RW * img.naturalHeight / img.naturalWidth), LE = 90;
    tamRong ||= Object.assign(document.createElement('canvas'), { width: RW, height: RH + LE * 2 });
    const k = tamRong.getContext('2d'), lech = bien * RW / w;
    k.clearRect(0, 0, RW, RH + LE * 2);
    for (let i = 0; i < N * den; i++) {
      const u = i / N, dy = Math.sin(u * 10 - t * 13) * lech * (1.25 - u), cao = 1 + 0.05 * Math.sin(u * 15 - t * 17) * (1 - u);
      k.drawImage(img, u * img.naturalWidth, 0, img.naturalWidth / N + 1, img.naturalHeight, u * RW, LE + dy - RH * (cao - 1) / 2, RW / N + 1.2, RH * cao);
    }
    if (den < 1) { // vẽ một phần thân thì cho mép trước tan dần, khỏi lộ vết cắt thẳng
      const gr = k.createLinearGradient(RW * den * 0.55, 0, RW * den, 0);
      gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, '#000');
      k.globalCompositeOperation = 'destination-out'; k.fillStyle = gr; k.fillRect(RW * den * 0.55, 0, RW, RH + LE * 2); k.globalCompositeOperation = 'source-over';
    }
    const h = w * RH / RW, ti = w / RW, gocX = den < 1 ? den : 0.9, gocY = den < 1 ? 0.62 : 0.34;
    g.save(); g.globalAlpha = Math.min(1, a); g.translate(x, y); g.rotate(goc);
    g.drawImage(tamRong, -w * gocX, -h * gocY - LE * ti, w, (RH + LE * 2) * ti);
    g.restore();
  }
  function net(g, d, day, mau) {
    g.strokeStyle = mau; g.lineWidth = day;
    g.beginPath(); d.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.stroke();
  }
  // tranh ChatGPT của bảy chiêu; `chan` vẽ tranh đứng trên mặt đất tại (x, y)
  const tr = ten => hinh(`ui/manh/t-${ten}.webp`);
  const chan = (g, ten, x, y, w, cao = 1, a = 1, lat = 1) => {
    const i = tr(ten);
    if (a <= 0 || cao <= 0 || !i.naturalWidth) return;
    const h = w * i.naturalHeight / i.naturalWidth * cao;
    g.save(); g.globalAlpha = Math.min(1, a); g.translate(x, y); g.scale(lat, 1); g.drawImage(i, -w / 2, -h, w, h); g.restore();
  };
  // vết nứt toả từ (x, y)
  function vetNut(box, x, y, so, dai) {
    return Array.from({ length: so }, (_, i) => {
      let a = i / so * TAU + rnd(0, 0.4), px = x, py = y;
      const d = [[px, py]];
      for (let j = 0; j < 6; j++) {
        a += rnd(-0.8, 0.8);
        px = Math.max(box.left, Math.min(box.right, px + Math.cos(a) * dai / 6));
        py = Math.max(box.top, Math.min(box.bottom, py + Math.sin(a) * dai / 6));
        d.push([px, py]);
      }
      return d;
    });
  }
  function veNut(g, nut, moc, a, long = '#ff6a0c') {
    if (a <= 0) return;
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.globalAlpha = a;
    for (const [mau, day, loe] of [['#160905', 14, 0], [long, 7, 16], ['#fff0a8', 2.4, 0]]) {
      g.shadowColor = long; g.shadowBlur = loe;
      for (const d of nut) for (let i = 1; i <= Math.ceil(kep(moc) * (d.length - 1)); i++) net(g, [d[i - 1], d[i]], Math.max(0.6, day * (1 - 0.8 * (i - 1) / d.length)), mau);
    }
    g.restore();
  }

  // tranh của Phượng Hoàng và Rừng Gai: tải sẵn cho kịp lúc diễn
  ['phuong-xoe', 'phuong-lao', 'lua-om', 'lua-chan', 'lua-ngon', 'gai-day', 'gai-chum', 't-kiem', 't-saobang', 't-gaida', 't-gaibang', 't-hoden', 't-set', 't-may', 't-thuylong'].forEach(n => hinh(`ui/manh/${n}.webp`));

  // một khung trong dải lửa động 16 khung: `pha` chạy theo giây
  const khungLua = (g, img, pha, x, y, w, h) => {
    const k = Math.floor(pha * 19) % 16, rong = img.naturalWidth / 16;
    g.drawImage(img, k * rong, 0, rong, img.naturalHeight, x, y, w, h);
  };

  /* ---------- chín cảnh ---------- */
  const CANH = {
    // Vạn Kiếm: kiếm cuộn thành vòi rồng, rồi từng thanh lao ra khỏi lốc; cắm trúng viên nào viên đó vỡ
    vankiem(S) {
      const { c, cells, cx, box, R } = S;
      const DAU = 1.5, BAY = 0.26, NHIP = Math.min(0.06, 1.1 / cells.length);
      const chan = box.bottom - c * 0.2, cao = R * 1.12;
      const truc = (h, t) => cx + Math.sin(t * 2.6 + h * 3.2) * c * 0.9 * h; // trục lốc lắc lư
      const tren = (k, t) => { // vị trí một thanh trong lốc
        const a = k.a + t * k.v, r = (c * 0.4 + Math.pow(k.h, 1.3) * R * 0.47) * k.day, moc = ease((t - 0.1 - k.h * 0.45) / 0.45);
        const toe = 1 + (1 - moc) * 2.2 + ease((t - DAU - NHIP * cells.length) / 0.5) * 1.6; // gom vào lúc đầu, tản ra lúc tan
        return { x: truc(k.h, t) + Math.cos(a) * r * toe, y: chan - k.h * cao + Math.sin(a) * r * 0.24 + (1 - moc) * c * 2.5, sau: Math.sin(a), goc: Math.atan2(Math.cos(a) * 0.24, -Math.sin(a)) - Math.PI / 2, a: moc };
      };
      // góc và độ cao rải ngẫu nhiên để cả đàn thành một phễu đặc, không xếp thành dải
      const thanh = () => { const h = Math.pow(Math.random(), 0.85); return { a: rnd(0, TAU), h, v: 11 - 4.5 * h + rnd(-0.6, 0.6), to: rnd(0.75, 1.2), day: rnd(0.72, 1.12) }; };
      const thuTu = [...cells].sort(() => Math.random() - 0.5);
      const danh = thuTu.map((p, i) => { p.no = DAU + i * NHIP + BAY; return { ...thanh(), p, di: DAU + i * NHIP }; });
      const phu = Array.from({ length: 88 }, thanh);
      const HET = DAU + NHIP * cells.length + BAY;
      let nho = null; // bản thu nhỏ để vẽ cả đàn kiếm cho nhẹ máy
      const banNho = () => {
        const i = tr('kiem');
        if (nho || !i.naturalWidth) return nho;
        nho = document.createElement('canvas'); nho.width = 200; nho.height = Math.round(200 * i.naturalHeight / i.naturalWidth);
        nho.getContext('2d').drawImage(i, 0, 0, nho.width, nho.height);
        return nho;
      };
      const mui = (g, img, x, y, h, goc, a) => { // (x, y) là giữa thanh kiếm, goc = 0 thì mũi chúc xuống
        if (a <= 0 || !img) return;
        const w = h * img.width / img.height;
        g.save(); g.globalAlpha = Math.min(1, a); g.translate(x, y); g.rotate(goc); g.drawImage(img, -w / 2, -h / 2, w, h); g.restore();
      };
      const nut = vetNut(box, cx, box.top + box.height / 2, 9, R * 0.55);
      return {
        dai: HET + 0.65,
        keu: [['hut', 0.05], ['kiem', 0.35], ['kiem', 0.9, 0.9], ...danh.filter((k, i) => i % 4 === 0).map(k => ['kiem', k.di + BAY, 0.6]), ['giam', HET, 1]],
        rung: t => t > HET ? 20 * Math.max(0, 1 - (t - HET) / 0.5) : t > DAU + BAY ? 7 : t > 0.5 ? 3.5 : 0,
        ve(g, t, W, H) {
          const mo = 1 - ease((t - HET - 0.15) / 0.45), loc = ease(t / 0.4) * (1 - ease((t - HET + 0.25) / 0.45));
          toi(g, W, H, '18,10,40', 0.55 * ease(t / 0.25) * mo);
          // luồng gió vàng xoáy
          if (loc) {
            g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
            for (let i = 0; i < 17; i++) {
              const h = i / 16, r = c * 0.5 + Math.pow(h, 1.3) * R * 0.5, a = t * (9 - 4 * h) + i * 1.7;
              for (const [lech, dai, day] of [[0, 2.2, 5], [Math.PI, 1.4, 3]]) {
                g.strokeStyle = `rgba(255,${190 + i * 3},90,${0.55 * loc * (1 - h * 0.35)})`; g.lineWidth = day;
                g.beginPath(); g.ellipse(truc(h, t), chan - h * cao, r, r * 0.24, 0, a + lech, a + lech + dai); g.stroke();
              }
            }
            g.globalCompositeOperation = 'source-over';
            for (let i = 0; i < 9; i++) sang2(g, truc(i / 8, t), chan - i / 8 * cao, c * (0.9 + i * 0.3), '255,175,45', 0.34 * loc); // thân lốc
          }
          const img = banNho();
          const ve = [];
          for (const k of phu) ve.push({ ...tren(k, t), to: k.to, mo: mo * (1 - ease((t - HET + 0.2) / 0.4)) });
          for (const k of danh) if (t < k.di) ve.push({ ...tren(k, t), to: k.to, mo: 1 });
          ve.sort((a, b) => a.sau - b.sau);
          for (const k of ve) mui(g, img, k.x, k.y, c * k.to * (0.82 + 0.24 * k.sau), k.goc, k.mo * k.a * (0.76 + 0.24 * k.sau));
          // vết nứt khi đợt kiếm cuối cắm xuống
          veNut(g, nut, (t - HET) / 0.16, mo * (t > HET ? 1 : 0), '#ffc21a');
          // từng thanh lao ra khỏi lốc, cắm vào viên đá của mình
          for (const k of danh) {
            const u = (t - k.di) / BAY;
            if (u < 0) continue;
            const { p } = k, dau = tren(k, k.di), dich = { x: p.x, y: p.y - c * 0.35 }, giua = { x: p.x + (dau.x - p.x) * 0.25, y: p.y - c * 3.6 };
            const tai = q => ({ x: (1 - q) ** 2 * dau.x + 2 * q * (1 - q) * giua.x + q * q * dich.x, y: (1 - q) ** 2 * dau.y + 2 * q * (1 - q) * giua.y + q * q * dich.y });
            const gocTai = q => Math.atan2((1 - q) * (giua.y - dau.y) + q * (dich.y - giua.y), (1 - q) * (giua.x - dau.x) + q * (dich.x - giua.x)) - Math.PI / 2;
            if (u < 1) {
              const q = u * u * 0.6 + u * 0.4;
              for (let j = 3; j >= 0; j--) { const qq = Math.max(0, q - j * 0.07), pt = tai(qq); mui(g, img, pt.x, pt.y, c * 1.55, gocTai(qq), j ? 0.14 * (4 - j) : 1); }
              continue;
            }
            const n = t - p.no;
            mui(g, img, dich.x, dich.y, c * 1.55, gocTai(1), 1 - ease((n - 0.16) / 0.2));
            if (n < 0.3) {
              sang2(g, p.x, p.y, c * (0.7 + n * 2), '255,225,120', 1 - n / 0.3);
              vong(g, p.x, p.y + c * 0.15, c * (0.25 + n * 3), '255,232,150', 1 - n / 0.3, 5 * (1 - n / 0.3) + 1, 0.55);
            }
          }
          const n = t - HET;
          if (n > 0 && n < 0.5) {
            toi(g, W, H, '255,240,180', 0.6 * Math.max(0, 1 - n / 0.18));
            vong(g, cx, box.top + box.height / 2, R * (0.1 + n * 1.5), '255,225,130', 1 - n / 0.5, 12 * (1 - n) + 2);
          }
        },
      };
    },

    // Sóng Thần: Thủy Long tụ nước, trồi lên gầm, rồi lao ngang qua một cụm 3 hàng; đầu rồng tới đâu đá vỡ tới đó
    songthan(S) {
      const { c, cells, cx, box, R } = S;
      const lat = x => S.tuPhai ? 2 * cx - x : x; // cảnh tính từ trái sang, đối thủ tung thì lật gương
      const tren = Math.min(...cells.map(p => p.y)), duoi = Math.max(...cells.map(p => p.y)), giua = (tren + duoi) / 2;
      const TROI = 0.45, LAO = 1.1, BAY = 1.25;
      const X0 = box.left + c * 0.4, X1 = box.right + R * 0.62, CUOI = box.right - c * 0.2;
      const oX = t => X0 + (X1 - X0) * (t - LAO) / BAY; // đầu rồng đi đều nên tính được lúc chạm từng viên
      const luc = x => LAO + BAY * kep((x - X0) / (X1 - X0));
      cells.forEach(p => { p.no = luc(lat(p.x)) + Math.abs(p.y - giua) / c * 0.05 + rnd(0, 0.025); });
      const HET = LAO + BAY, NO = luc(CUOI);
      const bot = Array.from({ length: 100 }, () => { const x = rnd(box.left, box.right); return { x, y: rnd(tren - c * 0.5, duoi), tre: luc(x), v: rnd(-40, 130), len: rnd(70, 260), r: rnd(1.5, 4.5) }; });
      const no = Array.from({ length: 90 }, () => ({ a: rnd(-Math.PI, 0), v: rnd(120, 520), r: rnd(2, 6) }));
      const hut = Array.from({ length: 46 }, () => ({ a: rnd(0, TAU), r: rnd(0.3, 1), v: rnd(0.6, 1.4) }));
      return {
        dai: HET + 0.55, keu: [['hut', 0.05], ['gam', TROI + 0.12, 0.9], ['song', LAO], ['giam', NO, 1]],
        rung: t => t > NO ? 24 * Math.max(0, 1 - (t - NO) / 0.55) : t > LAO ? 7 : t > TROI + 0.25 ? 6 : 0,
        ve(g, t, W, H) {
          const mo = 1 - ease((t - HET - 0.1) / 0.4);
          toi(g, W, H, '0,14,40', 0.6 * ease(t / 0.3) * mo);
          g.save(); if (S.tuPhai) { g.translate(2 * cx, 0); g.scale(-1, 1); }
          // tụ nước: xoáy ở đầu cụm sắp quét
          const tu = ease(t / 0.3) * (1 - ease((t - TROI - 0.15) / 0.3));
          if (tu) {
            const x = box.left + R * 0.18, y = duoi;
            sang2(g, x, y, c * 2.6, '40,170,255', 0.8 * tu);
            for (let i = 0; i < 4; i++) { const u = (t * 1.6 + i / 4) % 1; vong(g, x, y, c * 3.4 * (1 - u), '150,225,255', u * tu, 2 + 4 * u, 0.3); }
            g.fillStyle = '#cdf2ff';
            for (const h of hut) { const u = (h.r - t * h.v % 1 + 1) % 1, a = h.a + (1 - u) * 4; g.globalAlpha = tu * (1 - u); g.beginPath(); g.arc(x + Math.cos(a) * u * R * 0.6, y + Math.sin(a) * u * c * 1.6, 2.6, 0, TAU); g.fill(); }
            g.globalAlpha = 1;
          }
          // nước dâng kín cả cụm phía sau đầu rồng, ghép từ phần đuôi sóng trong tranh
          const nuoc = ease((t - LAO) / 0.2) * (1 - ease((t - HET) / 0.4));
          if (nuoc) {
            const mui = Math.min(box.right + c, oX(t));
            sang2(g, mui - c * 2, giua, c * 3.2, '30,140,255', 0.5 * nuoc);
            for (const [lui, y, a, pha] of [[c * 2.4, tren + c * 0.2, 0.75, 0.4], [c * 1.6, duoi + c * 0.15, 0.9, 1.3], [c * 0.4, giua + c * 0.3, 0.6, 2.1]])
              rong(g, t * 1.15 + pha, mui - lui, y, R * 0.95, -0.03, c * 0.22, a * nuoc, 0.47);
          }
          // trồi lên gầm
          const gam = Math.max(0, 1 - Math.abs(t - TROI - 0.4) / 0.25), w = R * 1.4;
          const yDau = giua - c * 0.45;
          if (t > TROI && t < LAO) {
            const u = kep((t - TROI) / 0.38), nay = 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2;
            const x = X0 - (1 - ease(u)) * R * 0.3, y = duoi + c * 1.4 + (yDau - duoi - c * 1.4) * nay, goc = -0.5 * (1 - ease((t - TROI - 0.35) / 0.3));
            sang2(g, x - c, y, c * (2.4 + gam), '60,190,255', 0.65);
            rong(g, t, x, y, w * (1 + 0.1 * gam), goc, c * 0.35, ease(u / 0.3));
            sang2(g, x, y, c * (0.5 + 0.5 * gam), '190,255,255', 0.55 + 0.4 * gam);
            if (gam) for (let i = 0; i < 3; i++) { const q = (t - TROI - 0.2 - i * 0.09) / 0.4; if (q > 0 && q < 1) vong(g, x + c * 0.8, y + c * 0.3, c * (0.6 + q * 4), '200,245,255', 1 - q, 6 * (1 - q) + 1); }
          }
          // lao ngang qua cụm: thân uốn lượn, đầu nhấp lên chúi xuống
          if (t >= LAO && t < HET) {
            const u = (t - LAO) / BAY, x = oX(t), y = yDau + Math.sin(u * TAU * 1.5) * c * 0.3, a = 1 - ease((u - 0.88) / 0.12);
            sang2(g, x - c, y, c * 2.6, '60,190,255', 0.6 * a);
            rong(g, t, x, y, w, Math.cos(u * TAU * 1.5) * 0.08, c * 0.45, a);
            sang2(g, x, y, c * 0.65, '190,255,255', 0.6 * a);
            for (const dy of [tren, giua, duoi]) sang2(g, x - c * 0.3, dy, c * 1.1, '220,250,255', 0.5 * a); // chỗ đá đang vỡ
          }
          g.fillStyle = '#e8fbff';
          for (const b of bot) {
            const u = t - b.tre;
            if (u <= 0 || u > 0.55) continue;
            g.globalAlpha = (1 - u / 0.55) * mo; g.beginPath(); g.arc(b.x + b.v * u, b.y - b.len * u + 560 * u * u, b.r, 0, TAU); g.fill();
          }
          g.globalAlpha = 1;
          // lượt cuối đập vào mép bàn bên đối thủ: nước phụt ngược lên
          const n = t - NO, ny = duoi;
          if (n > 0 && n < 0.8) {
            sang2(g, CUOI, ny - c, R * 0.55, '120,220,255', 1 - n / 0.6);
            for (const q of [0, 0.12]) vong(g, CUOI, ny, R * (0.1 + (n - q) * 1.3), '190,240,255', 1 - n / 0.7, 13 * (1 - n) + 2, 0.45);
            for (const [dx, g0, to] of [[-1.5, -2.0, 0.85], [0.1, -1.55, 1.15], [1.0, -1.05, 0.8]]) {
              const vot = ease(n / 0.22);
              rong(g, t + dx, CUOI + dx * c * 0.6 + Math.cos(g0) * R * 0.36 * vot * to, ny + c + Math.sin(g0) * R * 0.36 * vot * to + c * 4 * n * n, R * 0.85 * to * (0.5 + 0.5 * vot), g0, c * 0.22, 1 - n / 0.8, 0.47);
            }
            g.fillStyle = '#dff8ff';
            for (const p of no) { g.globalAlpha = 1 - n / 0.8; g.beginPath(); g.arc(CUOI + Math.cos(p.a) * p.v * n, ny + Math.sin(p.a) * p.v * n + 620 * n * n, p.r * (1 - n * 0.6), 0, TAU); g.fill(); }
            g.globalAlpha = 1;
          }
          g.restore();
          if (n > 0 && n < 0.2) toi(g, W, H, '215,245,255', 0.6 * (1 - n / 0.2));
        },
      };
    },

    // dư chấn Sóng Thần: đuôi rồng quét qua đúng hàng được chọn
    songnho(S) {
      const { c, cells, cx, box, R } = S;
      const y = Math.max(...cells.map(p => p.y)), DAU = 0.15, QUA = 0.85;
      const lat = x => S.tuPhai ? 2 * cx - x : x, mui = t => box.left - c + (R + c * 5) * kep((t - DAU) / QUA);
      cells.forEach(p => { p.no = DAU + QUA * kep((lat(p.x) - box.left + c) / (R + c * 5)) + rnd(0, 0.04); });
      return {
        dai: 1.4, keu: [['song', 0]], rung: t => t > DAU && t < DAU + QUA ? 5 : 0,
        ve(g, t, W, H) {
          const mo = 1 - ease((t - 1.05) / 0.3), x = mui(t);
          g.save(); if (S.tuPhai) { g.translate(2 * cx, 0); g.scale(-1, 1); }
          rong(g, t, x, y - c * 0.35, R * 1.05, Math.sin(t * 9) * 0.07, c * 0.32, mo * ease(t / 0.2), 0.56);
          sang2(g, x - c * 0.6, y - c * 0.4, c * 1.5, '120,220,255', 0.5 * mo);
          g.restore();
        },
      };
    },

    // Địa Chấn: ba đợt chấn động, đất nứt, núi đá trồi lên
    diachan(S) {
      const { c, cells, cx, cy, box, R } = S;
      const DOT = [0.55, 1.15, 1.8];
      cells.forEach(p => { const d = Math.hypot(p.x - cx, p.y - cy) / (R * 0.7); p.no = DOT[Math.min(2, d * 2.4 | 0)] + d * 0.15 + rnd(0, 0.08); });
      const nut = [vetNut(box, cx, cy, 8, R * 0.35), vetNut(box, cx, cy, 10, R * 0.6), vetNut(box, cx, cy, 12, R * 0.85)];
      const cot = [[-0.27, -0.2, 3, 1.15], [0.28, -0.16, 3, 1.15], [-0.26, 0.3, 3.6, 1.2], [0.27, 0.32, 3.6, 1.2], [0, 0.22, 6.4, 1.8]];
      const vun = Array.from({ length: 46 }, (_, i) => ({ tu: DOT[i % 3], x: cx + rnd(-R, R) * 0.4, y: cy + rnd(-R, R) * 0.35, vx: rnd(-190, 190), vy: -rnd(230, 640), q: rnd(-9, 9), to: rnd(0.3, 0.8) * c, ten: i % 2 ? 'bit-rock1' : 'bit-rock2' }));
      return {
        dai: 2.9, keu: [['giam', 0.55, 0.8], ['giam', 1.15, 0.9], ['giam', 1.8, 1]],
        rung: t => DOT.reduce((a, d, i) => t > d ? a + (14 + i * 8) * Math.max(0, 1 - (t - d) / 0.5) : a, 2),
        ve(g, t, W, H) {
          const mo = 1 - ease((t - 2.35) / 0.5);
          toi(g, W, H, '40,18,4', 0.35 * ease(t / 0.3) * mo);
          DOT.forEach((d, i) => { if (t > d) veNut(g, nut[i], (t - d) / 0.16, mo); });
          DOT.forEach(d => { const u = (t - d) / 0.55; if (u > 0 && u < 1) { vong(g, cx, cy, R * (0.1 + u * 0.8), '255,220,140', 1 - u, R * 0.07 * (1 - u) + 2, 0.75); sang2(g, cx, cy, R * 0.7, '255,140,30', 0.8 * (1 - u)); } });
          cot.forEach(([dx, dy, to, tu], i) => {
            const u = kep((t - tu + 0.1) / 0.22), tan = 1 - ease((t - tu - 0.45) / 0.4);
            if (!u || !tan) return;
            const x = cx + dx * R, y = cy + dy * R, len = 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2;
            sang2(g, x, y + c * 0.6, c * to * 0.7, '255,160,40', 0.7 * tan);
            chan(g, 'gaida', x, y + c * to * 0.36, c * to * 1.15, len, tan, dx > 0 ? -1 : 1);
          });
          for (const v of vun) { const u = t - v.tu; if (u > 0 && u < 1) dan(g, v.ten, v.x + v.vx * u, v.y + v.vy * u + 900 * u * u, v.to, v.to * 1.15, v.q * u, mo); }
        },
      };
    },

    // Băng Phong: mưa băng trút khắp bàn, một mảng hình thoi vỡ tung, hơi lạnh nổ lan đóng băng đá quanh đó
    bangphong(S) {
      const { c, cells, box, R, matDich, tam, dong } = S;
      const VO = 2.05, cach = p => (Math.abs(p.x - tam.x) + Math.abs(p.y - tam.y)) / c;
      cells.forEach(p => { p.no = VO + cach(p) * 0.05; });
      const toiNoi = dong.map(p => ({ ...p, luc: VO + 0.14 + cach(p) * 0.09 }));
      const mua = Array.from({ length: 78 }, (_, i) => ({ x: rnd(box.left, box.right), y: box.top + rnd(0, box.height), cham: 0.55 + i / 78 * 1.35 + rnd(-0.05, 0.05), to: rnd(0.65, 1.35) }));
      const tuyet = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), r: rnd(1, 3.2), v: rnd(0.1, 0.45) }));
      let nhon = null; // một mũi băng cắt từ cụm băng trong tranh
      const muiBang = () => {
        const i = tr('gaibang');
        if (nhon || !i.naturalWidth) return nhon;
        const k = i.naturalWidth / 900, v = [[490, 2], [548, 135], [528, 290], [480, 340], [436, 265], [448, 125]];
        nhon = document.createElement('canvas'); nhon.width = 112; nhon.height = 340;
        const n = nhon.getContext('2d');
        n.beginPath(); v.forEach(([x, y], j) => n[j ? 'lineTo' : 'moveTo'](x - 436, y)); n.closePath(); n.clip();
        n.drawImage(i, 436 * k, 0, 112 * k, 340 * k, 0, 0, 112, 340);
        const gr = n.createLinearGradient(0, 210, 0, 340); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, '#000');
        n.globalCompositeOperation = 'destination-out'; n.fillStyle = gr; n.fillRect(0, 210, 112, 130);
        return nhon;
      };
      const cam = (g, x, y, h, goc, a) => { // (x, y) là mũi nhọn, goc = 0 thì mũi chúc xuống
        const img = muiBang();
        if (a <= 0 || !img) return;
        const w = h * img.width / img.height;
        g.save(); g.globalAlpha = Math.min(1, a); g.translate(x, y); g.rotate(goc + Math.PI); g.drawImage(img, -w / 2, 0, w, h); g.restore();
      };
      const thoi = (g, r) => { g.beginPath(); g.moveTo(tam.x, tam.y - r); g.lineTo(tam.x + r, tam.y); g.lineTo(tam.x, tam.y + r); g.lineTo(tam.x - r, tam.y); g.closePath(); };
      return {
        dai: 3.3, keu: [['bang', 0.45], ['bang', 0.95, 0.8], ['bang', 1.45, 0.9], ['vo', VO], ['giam', VO + 0.05, 1], ['bang', VO + 0.4, 1.1]],
        rung: t => t > VO ? 18 * Math.max(0, 1 - (t - VO) / 0.5) : t > 0.6 ? 3 : 0,
        ve(g, t, W, H) {
          const tan = 1 - ease((t - 2.85) / 0.4);
          toi(g, W, H, '6,30,70', 0.5 * ease(t / 0.3) * tan);
          // mảng hình thoi tích lạnh, sáng dần trước khi vỡ
          const nap = ease((t - 1.35) / 0.6) * (t < VO ? 1 : 0);
          if (nap) {
            g.save(); g.lineJoin = 'round';
            g.globalCompositeOperation = 'lighter';
            thoi(g, c * 2.62); g.fillStyle = `rgba(90,190,255,${0.35 * nap})`; g.fill();
            g.shadowColor = '#7fdcff'; g.shadowBlur = 18; g.strokeStyle = `rgba(220,248,255,${nap})`; g.lineWidth = 3 + 3 * nap + Math.sin(t * 30) * 1.5; g.stroke();
            g.restore();
          }
          // mưa băng
          for (const m of mua) {
            const u = (t - m.cham + 0.3) / 0.3, h = c * m.to * 1.5;
            if (u < 0) continue;
            const xa = (1 - kep(u)) * H * 0.62, x = m.x + xa * 0.22, y = m.y - xa;
            if (u < 1) { cam(g, x + c * 0.14, y - c * 0.64, h, 0.22, 0.35); cam(g, x, y, h, 0.22, 1); continue; }
            const n = t - m.cham;
            cam(g, x, y, h * (1 - 0.25 * ease(n / 0.3)), 0.22, 1 - ease((n - 0.12) / 0.3));
            if (n < 0.28) { sang2(g, m.x, m.y, c * 0.55, '190,235,255', 1 - n / 0.28); vong(g, m.x, m.y, c * (0.15 + n * 2.4), '215,245,255', 1 - n / 0.28, 3, 0.45); }
          }
          const n = t - VO;
          if (n > 0) {
            // cụm băng phá từ giữa mảng thoi rồi tan
            const k = kep(n / 0.24), vot = 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2, het = ease((n - 0.35) / 0.35);
            sang2(g, tam.x, tam.y, c * (2 + n * 4), '120,215,255', 0.9 * (1 - n / 0.7));
            chan(g, 'gaibang', tam.x, tam.y + c * 1.5, c * 5.4 * (1 + het * 0.3), vot, 1 - het);
            g.save(); g.lineJoin = 'round';
            for (const d of [0, 0.13]) { const q = n - d; if (q > 0 && q < 0.55) { thoi(g, c * (1.5 + q * 11)); g.strokeStyle = `rgba(210,245,255,${1 - q / 0.55})`; g.lineWidth = 14 * (1 - q / 0.55) + 2; g.stroke(); } }
            g.restore();
          }
          // mảnh băng văng ra, trúng viên nào viên đó đóng băng
          for (const p of toiNoi) {
            const u = (t - VO - 0.04) / (p.luc - VO - 0.04);
            if (u > 0 && u < 1) {
              const x = tam.x + (p.x - tam.x) * u, y = tam.y + (p.y - tam.y) * u;
              sang2(g, x, y, c * 0.5, '170,230,255', 0.8);
              cam(g, x, y, c * 1.1, Math.atan2(p.y - tam.y, p.x - tam.x) - Math.PI / 2, 1);
            }
            const v = ease((t - p.luc) / 0.18);
            if (!v) continue;
            dan(g, 'ui/o-bang.webp', p.x, p.y, p.s * (1.6 - 0.5 * v), p.s * (1.6 - 0.5 * v), 0, v);
            sang2(g, p.x, p.y, c * 0.8, '225,250,255', 0.9 * Math.max(0, 1 - (t - p.luc) / 0.35));
          }
          const lanh = ease((t - VO - 0.1) / 0.3) * tan;
          if (lanh) { sang2(g, matDich.x, matDich.y, matDich.w * 0.9, '150,220,255', 0.7 * lanh); dan(g, 'ui/o-bang.webp', matDich.x, matDich.y, matDich.w * (1.5 - 0.3 * lanh), matDich.w * (1.5 - 0.3 * lanh), 0, lanh * 0.6); } // vẫn thấy mặt đối thủ trong băng
          if (n > 0 && n < 0.2) toi(g, W, H, '220,245,255', 0.65 * (1 - n / 0.2));
          g.fillStyle = `rgba(240,250,255,${0.9 * ease(t / 0.4) * tan})`;
          for (const s of tuyet) { g.beginPath(); g.arc((s.x * W + Math.sin(t * 2 + s.y * 9) * 14 + W) % W, ((s.y + t * s.v) % 1) * H, s.r, 0, TAU); g.fill(); }
        },
      };
    },

    // Phượng Hoàng (tranh ChatGPT): chim hiện ra, lao hai đường chéo kéo vệt lửa, rồi bung cánh giữa bàn
    phuong(S) {
      const { c, cells, cx, cy, box, R } = S;
      const BAY1 = 0.6, BAY2 = 1.35, LAU = 0.7, BUNG = 2.15;
      const xoe = hinh('ui/manh/phuong-xoe.webp'), lao = hinh('ui/manh/phuong-lao.webp');
      const duong = [
        { tu: BAY1, a: { x: box.left - R * 0.3, y: box.top - R * 0.3 }, b: { x: box.right + R * 0.45, y: box.bottom + R * 0.45 } },
        { tu: BAY2, a: { x: box.right + R * 0.3, y: box.top - R * 0.3 }, b: { x: box.left - R * 0.45, y: box.bottom + R * 0.45 } },
      ];
      const tren = (d, u) => [d.a.x + (d.b.x - d.a.x) * u, d.a.y + (d.b.y - d.a.y) * u];
      cells.forEach(p => {
        const xa = d => Math.abs((d.b.x - d.a.x) * (d.a.y - p.y) - (d.a.x - p.x) * (d.b.y - d.a.y)) / Math.hypot(d.b.x - d.a.x, d.b.y - d.a.y);
        const d = xa(duong[0]) <= xa(duong[1]) ? duong[0] : duong[1];
        p.no = d.tu + LAU * kep(((p.x - d.a.x) * (d.b.x - d.a.x) + (p.y - d.a.y) * (d.b.y - d.a.y)) / ((d.b.x - d.a.x) ** 2 + (d.b.y - d.a.y) ** 2)) + rnd(0, 0.05);
      });
      // đá còn lại trên bàn: vẽ đè lên trên lửa để vẫn nhìn rõ từng viên
      const vo = new Set(cells.map(p => p.el));
      const da = S.o.map(p => ({ ...p, img: vo.has(p.el) ? null : anhDa(p.el) }));
      const than = Array.from({ length: 80 }, () => ({ x: rnd(box.left, box.right), y: rnd(box.top, box.bottom + c), v: rnd(50, 190), tre: rnd(0.4, 2.3), r: rnd(1.2, 3.4) }));
      // một con chim: đầu trong tranh hướng lên; `vay` là độ khép mở cánh
      const chim = (g, img, x, y, goc, cao, vay, a, them) => {
        if (!img.naturalWidth || a <= 0) return;
        const w = cao * img.naturalWidth / img.naturalHeight;
        g.save(); g.translate(x, y); g.rotate(goc); g.scale(vay, 1); g.globalAlpha = Math.min(1, a);
        if (them) g.globalCompositeOperation = 'lighter';
        g.drawImage(img, -w / 2, -cao * 0.42, w, cao);
        g.restore();
      };
      // vệt lửa: đóng dấu liên tiếp chùm đuôi vẽ trong tranh, càng xa đầu chim càng nhỏ, mờ và tản ra
      const vet = (g, d, u, t, a) => {
        if (!lao.naturalWidth || a <= 0 || u <= 0) return;
        const goc = Math.atan2(d.b.y - d.a.y, d.b.x - d.a.x), dai = Math.hypot(d.b.x - d.a.x, d.b.y - d.a.y);
        const sy = lao.naturalHeight * 0.42, sh = lao.naturalHeight * 0.58, buoc = c * 0.55 / dai;
        for (let i = 0, v = 0.04; v < u; i++, v += buoc) {
          const gan = kep(1 - (u - v) * 1.1), lech = Math.sin(i * 2.4 + t * 11) * c * 0.28 * (1.2 - gan);
          const cao = c * (1.3 + 1.6 * gan) * (1 + 0.18 * Math.sin(i * 5 + t * 23)), w = cao * lao.naturalWidth / sh * 0.8;
          const [x, y] = tren(d, v);
          g.save(); g.translate(x - Math.sin(goc) * lech, y + Math.cos(goc) * lech); g.rotate(goc + Math.PI / 2 + Math.sin(i * 1.7 + t * 9) * 0.22);
          g.globalAlpha = a * (0.25 + 0.6 * gan);
          g.drawImage(lao, 0, sy, lao.naturalWidth, sh, -w / 2, -cao / 2, w, cao);
          g.restore();
        }
      };
      return {
        dai: 3.3, keu: [['lua', 0.1], ['lua', BAY1], ['lua', BAY2], ['giam', BUNG, 0.8]],
        rung: t => t > BUNG ? 22 * Math.max(0, 1 - (t - BUNG) / 0.6) : duong.some(d => t > d.tu && t < d.tu + LAU) ? 7 : 0,
        ve(g, t, W, H) {
          const mo = 1 - ease((t - 2.8) / 0.45);
          toi(g, W, H, '32,2,8', 0.66 * ease(t / 0.3) * mo * (1 - 0.55 * ease((t - BUNG) / 0.5))); // bàn sáng lại cho rõ đá
          sang2(g, cx, cy, R * 0.8, '255,80,10', 0.55 * ease(t / 0.4) * mo);
          // mở đầu: chim bay lên từ dưới bàn
          const h = ease(t / 0.2) * (1 - ease((t - 0.52) / 0.14));
          if (h) {
            const y = cy + R * 0.35 - R * 0.6 * ease(t / 0.6);
            sang2(g, cx, y, R * 0.6, '255,140,20', 0.85 * h);
            chim(g, xoe, cx, y, 0, R * (0.55 + 0.6 * ease(t / 0.55)), 0.86 + 0.14 * Math.sin(t * 22), h);
          }
          duong.forEach((d, i) => {
            const u = kep((t - d.tu) / LAU);
            if (!u) return;
            vet(g, d, u, t, (1 - ease((t - d.tu - LAU - 0.45) / 0.5)) * 0.92);
            for (let j = 0; j <= 9; j++) { // đốm cháy còn lại trên bàn
              const v = j / 9 * 0.8 + 0.1, [x, y] = tren(d, v * 0.82);
              if (v <= u && x > box.left && x < box.right && y > box.top && y < box.bottom) sang2(g, x, y, c * (0.7 + 0.15 * Math.sin(t * 19 + j * 2)), '255,120,15', 0.55 * mo);
            }
            if (u >= 1) return;
            const goc = Math.atan2(d.b.y - d.a.y, d.b.x - d.a.x) + Math.PI / 2, img = i ? lao : xoe;
            const cao = c * (i ? 5.6 : 5), vay = i ? 1 : 0.8 + 0.2 * Math.sin(t * 24);
            for (let k = 3; k; k--) chim(g, img, ...tren(d, Math.max(0, u - k * 0.06)), goc, cao, vay, 0.34 - k * 0.08, true);
            const [x, y] = tren(d, u);
            sang2(g, x, y, c * 3, '255,160,35', 0.75);
            chim(g, img, x, y, goc, cao, vay, 1);
          });
          // kết: một vòng lửa nổ từ giữa bàn lan ra, quét tới đâu đá bốc cháy tới đó
          const n = t - BUNG, om = hinh('ui/manh/lua-om.webp'), chan = hinh('ui/manh/lua-chan.webp'), ngon = hinh('ui/manh/lua-ngon.webp');
          if (n > 0 && om.naturalWidth && ngon.naturalWidth) {
            const xa = q => R * 1.05 * (1 - (1 - kep(q / 0.8)) ** 2);
            sang2(g, cx, cy, R * (0.3 + n * 0.5), '255,140,30', 0.9 * Math.max(0, 1 - n / 0.6));
            dan(g, 'fx-burst', cx, cy, R * (0.5 + n * 0.9), R * (0.5 + n * 0.9), n * 0.8, 0.7 * (1 - n / 0.4), true);
            // vòng lửa: nhiều ngọn lửa cao thấp chĩa ra ngoài, giữa để trống
            if (n < 0.95) {
              const ban = xa(n), mot = 1 - kep((n - 0.55) / 0.4);
              vong(g, cx, cy, ban, '255,90,10', 0.45 * mot, c * 0.8);
              for (let i = 0; i < 30; i++) {
                const goc = i / 30 * TAU + Math.sin(i * 7) * 0.08, cao = c * (1.7 + 0.8 * (i % 3) / 2) * (0.55 + 0.45 * kep(n / 0.25));
                g.save(); g.translate(cx + Math.cos(goc) * ban, cy + Math.sin(goc) * ban); g.rotate(goc + Math.PI / 2); g.globalAlpha = mot;
                khungLua(g, ngon, t + i * 0.137, -cao * 0.42, -cao * 0.78, cao * 0.84, cao);
                g.restore();
              }
            }
            // lửa bắt vào từng viên đá, cháy tiếp trên bàn
            for (const p of da) {
              const q = xa(n) - Math.hypot(p.x - cx, p.y - cy) - c * 0.4;
              if (q < 0) continue;
              const len = ease(q / (c * 1.5)), tat = 1 - ease((n - 0.8) / 0.35);
              g.globalAlpha = tat * len;
              if (p.img?.width) g.drawImage(p.img, p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
              const h = p.s * (0.45 + 0.55 * len); // lửa nhỏ bắt lên từ chân viên đá
              khungLua(g, chan, t * 0.65 + p.x * 0.013 + p.y * 0.007, p.x - p.s / 2, p.y + p.s * 0.52 - h, p.s, h);
              g.globalAlpha = 1;
            }
            toi(g, W, H, '255,215,150', 0.6 * Math.max(0, 1 - n / 0.16));
          }
          g.globalCompositeOperation = 'lighter'; // tàn lửa bay lên
          for (const p of than) {
            const u = t - p.tre;
            if (u <= 0 || u > 1.1) continue;
            g.globalAlpha = mo * (1 - u / 1.1); g.fillStyle = '#ffb02a';
            g.beginPath(); g.arc(p.x + Math.sin(u * 7 + p.v) * 9, p.y - p.v * u, p.r, 0, TAU); g.fill();
          }
          g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
        },
      };
    },

    // Rừng Gai (tranh ChatGPT): gai khổng lồ đâm ra từ bốn viền, rồi cả chùm trồi lên giữa bàn
    runggai(S) {
      const { c, cells, cx, cy, box, R } = S;
      const MOC = 0.45, BUNG = 1.6, day = hinh('ui/manh/gai-day.webp'), chum = hinh('ui/manh/gai-chum.webp');
      const sau = p => Math.min(p.x - box.left, box.right - p.x, p.y - box.top, box.bottom - p.y) / (R / 2);
      cells.forEach(p => { p.no = MOC + 0.2 + rnd(0, 0.65) + sau(p); });
      // [điểm gốc trên viền (0..1), dài, trễ]: bốn góc đâm chéo vào trước, giữa bốn cạnh theo sau
      const goc = [[0.02, 0.98, 0.82, 0], [0.98, 0.98, 0.76, 0.07], [0.98, 0.02, 0.8, 0.14], [0.02, 0.02, 0.72, 0.21],
        [0, 0.55, 0.52, 0.3], [1, 0.4, 0.56, 0.36], [0.6, 1.02, 0.44, 0.42], [0.4, -0.02, 0.46, 0.48]]
        .map(([u, v, dai, tre]) => [u, v, Math.atan2(0.5 - u, v - 0.5) + rnd(-0.16, 0.16), dai, tre]);
      const bui = Array.from({ length: 44 }, () => ({ x: rnd(box.left, box.right), y: rnd(box.top, box.bottom), v: rnd(30, 120), tre: rnd(0.5, 2.2), r: rnd(1.2, 3) }));
      // gốc dây cho tan dần, khỏi lộ vết cắt ngang
      let mem = null;
      const dayMem = () => {
        if (mem || !day.naturalWidth) return mem;
        const cv = document.createElement('canvas'); cv.width = day.naturalWidth; cv.height = day.naturalHeight;
        const x = cv.getContext('2d'); x.drawImage(day, 0, 0);
        const gr = x.createLinearGradient(0, cv.height * 0.72, 0, cv.height);
        gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, '#000');
        x.globalCompositeOperation = 'destination-out'; x.fillStyle = gr; x.fillRect(0, cv.height * 0.72, cv.width, cv.height * 0.28);
        return mem = cv;
      };
      // một dây gai trồi ra khỏi viền, ngọn ra trước, thân uốn lượn
      const moc = (g, x, y, a, dai, k, t, lat, alpha) => {
        const img = dayMem();
        if (!img || k <= 0 || alpha <= 0) return;
        const w = dai * img.width / img.height, n = 26, sh = img.height / n;
        g.save(); g.translate(x, y); g.rotate(a); g.scale(lat, 1); g.globalAlpha = alpha;
        g.beginPath(); g.rect(-dai, -dai * 1.3, dai * 2, dai * 1.3 + 2); g.clip();
        for (let i = 0; i < n; i++) {
          const len = 1 - i / n, yy = -dai * k + i * dai / n;
          if (yy > 0) break;
          g.drawImage(img, 0, i * sh, img.width, sh, -w / 2 + Math.sin(t * 7 - i * 0.3 + x) * w * 0.14 * len, yy, w, dai / n + 1.2);
        }
        g.restore();
      };
      return {
        dai: 3.2, keu: [['gai', MOC], ['gai', 1.0, 0.8], ['giam', BUNG, 0.9]],
        rung: t => t > BUNG ? 20 * Math.max(0, 1 - (t - BUNG) / 0.55) : t > MOC ? 6 : 0,
        ve(g, t, W, H) {
          const mo = 1 - ease((t - 2.65) / 0.5);
          toi(g, W, H, '2,20,6', 0.62 * ease(t / 0.3) * mo);
          sang2(g, cx, cy, R * 0.75, '90,240,40', 0.5 * ease((t - 0.3) / 0.7) * mo);
          for (const [u, v, a, dai, tre] of goc) {
            const x = box.left + u * R, y = box.top + v * R, k = ease((t - MOC - tre) / 0.3);
            sang2(g, x, y, c * 1.2, '150,255,60', (0.8 - 0.4 * k) * ease((t - MOC - tre + 0.25) / 0.2) * mo);
            const nhoi = 1 + 0.07 * Math.sin(Math.min(1, Math.max(0, t - MOC - tre - 0.3) / 0.25) * Math.PI);
            moc(g, x, y, a, R * dai * nhoi * (1 - 0.3 * ease((t - 2.65) / 0.5)), k, t, u > 0.5 ? -1 : 1, mo);
          }
          const n = t - BUNG;
          if (n > 0 && chum.naturalWidth) {
            const k = kep(n / 0.3), len = 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2; // vọt quá rồi thu về
            const w = R * 1.12 * (0.7 + 0.3 * len), h = w * chum.naturalHeight / chum.naturalWidth * len * (1 + 0.02 * Math.sin(t * 13));
            const chan = cy + R * 0.36;
            sang2(g, cx, chan - c, R * 0.55, '190,255,80', 0.9 * mo * (1 - ease((n - 0.4) / 0.8) * 0.5));
            g.save(); g.globalAlpha = mo; g.shadowColor = '#7dff2a'; g.shadowBlur = 26;
            g.drawImage(chum, cx - w / 2, chan - h, w, h);
            g.restore();
            toi(g, W, H, '220,255,170', 0.6 * Math.max(0, 1 - n / 0.18));
            for (const d of [0, 0.13]) { const q = (n - d) / 0.6; if (q > 0 && q < 1) vong(g, cx, chan - c * 0.5, R * (0.12 + q * 0.8), '190,255,120', 1 - q, 12 * (1 - q) + 2, 0.55); }
            if (n < 0.8) for (let i = 0; i < 26; i++) { const a = i * 2.4, d = R * (0.15 + n * 0.75) * (0.5 + (i % 5) / 8); dan(g, i % 2 ? 'bit-leaf1' : 'bit-leaf2', cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.8 + n * n * 70, c * 0.55, c * 0.45, a + t * 8, 1 - n / 0.8); }
          }
          g.globalCompositeOperation = 'lighter';
          for (const p of bui) {
            const u = t - p.tre;
            if (u <= 0 || u > 1) continue;
            g.globalAlpha = mo * (1 - u); g.fillStyle = '#c6ff6a';
            g.beginPath(); g.arc(p.x + Math.sin(u * 5 + p.v) * 7, p.y - p.v * u, p.r, 0, TAU); g.fill();
          }
          g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
        },
      };
    },

    // Hố Đen: đá bị hút xoáy vào tâm rồi nổ tung
    hoden(S) {
      const { c, cells, cx, cy, R } = S;
      const HUT = 0.6, NO = 2.05;
      cells.forEach(p => { const d = Math.hypot(p.x - cx, p.y - cy) / (R * 0.7); p.no = HUT + d * 0.55 + rnd(0, 0.08); p.im = true; }); // đá bị nhổ lên, không vỡ tại chỗ
      const bui = Array.from({ length: 130 }, () => ({ a: rnd(0, TAU), r: rnd(0.15, 1), v: rnd(0.5, 1.3), to: rnd(1, 3) }));
      const sao = Array.from({ length: 60 }, () => ({ x: Math.random(), y: Math.random(), r: rnd(0.6, 2) }));
      return {
        dai: 2.9, keu: [['hut', 0.15], ['giam', NO, 1]], rung: t => t > NO ? 30 * Math.max(0, 1 - (t - NO) / 0.6) : 9 * ease((t - 0.3) / 1.5),
        ve(g, t, W, H) {
          const mo = 1 - ease((t - NO) / 0.25), lon = c * (0.4 + 1.3 * ease(t / NO)) * mo;
          toi(g, W, H, '8,0,24', 0.66 * ease(t / 0.4) * (1 - ease((t - NO - 0.2) / 0.5)));
          g.fillStyle = `rgba(220,200,255,${0.8 * ease(t / 0.4) * mo})`;
          for (const s of sao) { const u = 1 - 0.75 * ease((t - 0.3) / NO) * 1; g.beginPath(); g.arc(cx + (s.x * W - cx) * u, cy + (s.y * H - cy) * u, s.r, 0, TAU); g.fill(); }
          if (mo) {
            const to = R * 1.3 * ease(t / 0.8) * (1 + 0.12 * ease((t - 1.3) / 0.7)) * (1 + 0.025 * Math.sin(t * 18)) * (0.3 + 0.7 * mo);
            sang2(g, cx, cy, to * 0.62, '150,60,255', 0.8 * mo);
            for (const [k, v, a] of [[1.18, 1.6, 0.4], [1, 3.4, 1]]) { // lớp ngoài quay chậm, lớp trong quay nhanh
              g.save(); g.translate(cx, cy); g.scale(1, 0.84); g.rotate(-t * v - t * t * 0.5);
              dan(g, tr('hoden'), 0, 0, to * k, to * k * 0.89, 0, a * mo);
              g.restore();
            }
          }
          for (const b of bui) {
            const u = (b.r - t * b.v * 0.55 % 1 + 1) % 1, a = b.a + (1 - u) * 5 + t * 1.5;
            if (mo) { g.fillStyle = `rgba(215,170,255,${(1 - u) * mo})`; g.beginPath(); g.arc(cx + Math.cos(a) * u * R * 0.75, cy + Math.sin(a) * u * R * 0.55, b.to, 0, TAU); g.fill(); }
          }
          // đá trên bàn xoáy vào lỗ
          for (const p of cells) {
            const u = kep((t - p.no) / 0.75);
            if (t < p.no || u >= 1) continue;
            const d = Math.hypot(p.x - cx, p.y - cy) * (1 - u * u), a = Math.atan2(p.y - cy, p.x - cx) + u * u * 4.5, s = p.s * (1 - 0.8 * u);
            dan(g, p.img, cx + Math.cos(a) * d, cy + Math.sin(a) * d, s, s, u * 7);
          }
          const u = t - NO;
          if (u > 0 && u < 0.7) {
            toi(g, W, H, '235,215,255', 0.9 * Math.max(0, 1 - u / 0.22));
            dan(g, 'fx-burst', cx, cy, R * (0.6 + u * 2.4), R * (0.6 + u * 2.4), u * 1.5, 1 - u / 0.7, true);
            for (const d of [0, 0.1]) vong(g, cx, cy, R * (0.1 + (u - d) * 1.5), '200,140,255', 1 - u / 0.7, 14 * (1 - u) + 2);
          }
        },
      };
    },

    // Sao Băng: một khối khổng lồ rực lửa rơi xuống, nổ tung nửa bàn
    saobang(S) {
      const { c, cells, cx, cy, box, R, tam } = S;
      const CHAM = 1.55;
      cells.forEach(p => { p.no = CHAM + 0.1 + Math.hypot(p.x - tam.x, p.y - tam.y) / (R * 3); });
      const nut = vetNut(box, tam.x, tam.y, 11, R * 0.65);
      const vun = Array.from({ length: 34 }, (_, i) => ({ a: rnd(0, TAU), v: rnd(120, 520), q: rnd(-10, 10), to: rnd(0.35, 0.95) * c, ten: i % 2 ? 'bit-rock1' : 'bit-rock2' }));
      return {
        dai: 3, keu: [['lua', 0.25], ['lua', 0.8], ['giam', CHAM, 1]],
        rung: t => t > CHAM ? 34 * Math.max(0, 1 - (t - CHAM) / 0.9) : 7 * ease((t - 0.4) / 1.1),
        ve(g, t, W, H) {
          const mo = 1 - ease((t - 2.45) / 0.5), u = kep((t - 0.25) / (CHAM - 0.25)), n = t - CHAM;
          toi(g, W, H, '35,6,2', 0.55 * ease(t / 0.3) * mo);
          if (n < 0) {
            // bóng báo điểm rơi
            vong(g, tam.x, tam.y, R * 0.45 * (1.4 - 0.4 * u), '255,90,30', ease(t / 0.4), 4, 0.6);
            sang2(g, tam.x, tam.y, R * 0.5 * u, '255,80,20', 0.6 * u);
            // quả thiên thạch: (x, y) là tâm hòn đá, đuôi lửa kéo về góc trên trái
            const d = 1 - u * u * 0.5 - u * 0.5, x = tam.x - d * R * 0.34, y = tam.y - d * H * 0.4, w = R * (0.95 + 0.45 * u), i = tr('saobang');
            sang2(g, x, y, w * 0.32, '255,110,20', 0.85);
            if (i.naturalWidth) {
              const h = w * i.naturalHeight / i.naturalWidth * (1 + 0.03 * Math.sin(t * 40));
              g.save(); g.translate(x, y); g.rotate(0.42); g.shadowColor = '#ff6a10'; g.shadowBlur = 30; g.drawImage(i, -w * 0.77, -h * 0.75, w, h); g.restore();
            }
            sang2(g, x, y, w * 0.14, '255,230,150', 0.5 + 0.2 * Math.sin(t * 31));
          } else {
            veNut(g, nut, n / 0.16, mo);
            sang2(g, tam.x, tam.y, R * 0.8, '255,120,20', Math.max(0, 1 - n / 1.3));
            toi(g, W, H, '255,235,190', 0.95 * Math.max(0, 1 - n / 0.25));
            if (n < 1.3) {
              chan(g, 'gaida', tam.x, tam.y + R * 0.22, R * (0.85 + 0.3 * ease(n / 0.3)), ease(n / 0.14), 1 - ease((n - 0.6) / 0.6));
              dan(g, 'fx-burst', tam.x, tam.y, R * (0.6 + n * 1.6), R * (0.6 + n * 1.6), n, 1 - n / 0.5, true);
              for (const d of [0, 0.13]) vong(g, tam.x, tam.y, R * (0.1 + (n - d) * 1.4), '255,210,130', 1 - n / 0.8, R * 0.08 * (1 - n) + 2, 0.65);
            }
            for (const v of vun) if (n < 1.1) dan(g, v.ten, tam.x + Math.cos(v.a) * v.v * n, tam.y + Math.sin(v.a) * v.v * n * 0.7 - 260 * n + 620 * n * n, v.to, v.to * 1.15, v.q * n, mo);
          }
        },
      };
    },

    // Thiên Lôi Trận: mây đen kéo tới, sét đánh dồn dập kín bàn
    thienloi(S) {
      const { c, cells, cx, cy, box, R } = S;
      const thuTu = [...cells].sort(() => Math.random() - 0.5);
      thuTu.forEach((p, i) => { p.no = i < thuTu.length - 6 ? 0.75 + i / Math.max(1, thuTu.length - 6) * 1.15 : 2.25; });
      const lat = thuTu.map(() => Math.random() < 0.5 ? -1 : 1);
      const troi = box.top - R * 0.05; // đáy mây, chỗ tia sét phóng ra
            const mua = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), v: rnd(1.4, 2.4) }));
      return {
        dai: 3.1, keu: [['set', 0.75, 0.6], ['set', 1.15, 0.6], ['set', 1.55, 0.7], ['set', 2.25, 1], ['giam', 2.25, 0.5]],
        rung: t => t > 2.25 ? 22 * Math.max(0, 1 - (t - 2.25) / 0.55) : t > 0.75 && t < 1.95 ? 6 : 0,
        ve(g, t, W, H) {
          const mo = 1 - ease((t - 2.6) / 0.45);
          toi(g, W, H, '8,8,34', 0.66 * ease(t / 0.35) * mo);
          g.strokeStyle = `rgba(170,200,255,${0.35 * mo})`; g.lineWidth = 1.2; g.beginPath();
          for (const m of mua) { const y = ((m.y + t * m.v) % 1) * H; g.moveTo(m.x * W, y); g.lineTo(m.x * W - 5, y + 22); }
          g.stroke();
          // tia sét trước, mây đè lên gốc tia
          thuTu.forEach((p, i) => {
            const k = (t - p.no + 0.05) / 0.3;
            if (k < 0 || k > 1) return;
            const a = (1 - k * k) * (Math.floor(t * 30) % 3 ? 1 : 0.55), to = p.no > 2 ? 1.5 : 1, y = p.y + c * 0.25;
            sang2(g, p.x, p.y, c * 1.2 * to, '255,225,90', a);
            const img = tr('set');
            if (img.naturalWidth) { const w = c * 3.1 * to; g.save(); g.globalAlpha = a; g.translate(p.x, y); g.scale(lat[i], 1); g.drawImage(img, -w / 2, troi - y, w, y - troi); g.restore(); }
          });
          if (t > 2.2 && t < 2.75) chan(g, 'set', cx, cy + R * 0.38, R * 1.1, (cy + R * 0.38 - troi) / (R * 1.1 * 591 / 720), 1 - ease((t - 2.4) / 0.35));
          const vao = ease(t / 0.6), mayRong = R * 0.62;
          for (const [dx, dy, to, huong] of [[-0.36, 0.02, 0.9, -1], [0.36, 0, 0.9, 1], [0, 0.07, 1.05, -1]]) {
            const x = cx + dx * R + huong * (1 - vao) * R + Math.sin(t * 2.4 + dx * 9) * c * 0.2;
            chan(g, 'may', x, troi + c * 1.1 + dy * R, mayRong * to * (1 + 0.04 * Math.sin(t * 9 + dy * 40)), 1, vao * mo, huong);
          }
          for (const d of [0.75, 1.3, 1.8, 2.25]) if (t > d) toi(g, W, H, '230,225,255', (d > 2 ? 0.8 : 0.28) * Math.max(0, 1 - (t - d) / 0.16));
          if (t > 2.25 && t < 2.9) vong(g, cx, cy, R * (0.2 + (t - 2.25)), '255,230,110', 1 - (t - 2.25) / 0.65, 10);
        },
      };
    },
  };

  /* ---------- khung chung ---------- */
  // ảnh đang hiện của một viên đá (CSS thay ảnh bằng `content`)
  function anhDa(el) {
    const i = el?.querySelector('img');
    if (!i) return null;
    const u = getComputedStyle(i).content.match(/url\("(.*?)"\)/)?.[1];
    return u ? Object.assign(new Image(), { src: u }) : i;
  }

  // `them`: { o: mọi ô trên bàn [{x, y, s}], cells: ô bị phá [{x, y, s, el, mau, kiem, dich}], toi: { me, foe }, den(phe) }
  // `vo(p)`: giấu viên đá thật đúng lúc nó vỡ; `giam()`: gọi một lần lúc viên đầu tiên vỡ.
  window.MANH.canh = function (id, wrap, view, giam, them) {
    const box = wrap.getBoundingClientRect(), R = box.width, c = them.cells[0]?.s ?? R / 7;
    const cells = them.cells.map(p => ({ ...p, img: anhDa(p.el) }));
    const S = { box, R, c, cx: box.left + R / 2, cy: box.top + box.height / 2, cells, o: them.o, tuPhai: them.tuPhai, dong: them.dong ?? [], matDich: them.toi.foe, tam: them.tam ?? { x: box.left + R / 2, y: box.top + box.height / 2 } };
    const canh = CANH[id](S), keu = tieng(), daKeu = new Set();
    const dauBay = Math.max(...cells.map(p => p.no)) + 0.3;
    cells.forEach(p => { p.tre = (p.x - box.left) / R * 0.3 + Math.random() * 0.12; p.cong = Math.random() * 2 - 1; });
    const het = Math.max(canh.dai, dauBay + 1.1);

    const rung = [];
    for (let t = 0; t <= het; t += 0.04) { const a = canh.rung(t); rung.push({ translate: `${rnd(-a, a) / 2}px ${rnd(-a, a) / 2}px`, offset: t / het }); }
    rung.push({ translate: '0px 0px', offset: 1 });
    const lac = view?.animate?.(rung, { duration: het * 1000 });

    // mỗi viên vỡ thành mảnh mang màu của nó
    const manh = cells.filter(p => !p.im).map(p => ({ p, bit: Array.from({ length: 7 }, () => ({ a: rnd(0, TAU), v: rnd(0.8, 3.2) * p.s, r: rnd(0.08, 0.2) * p.s, q: rnd(-9, 9) })) }));
    const daVo = new Set();
    let chamRoi = false;
    const vo = p => { if (daVo.has(p)) return; daVo.add(p); p.el.style.visibility = 'hidden'; if (!chamRoi) { chamRoi = true; giam(); } };
    const daToi = {};
    return dien(het, (g, t, W, H) => {
      for (const [ten, luc, to] of canh.keu) if (t >= luc && !daKeu.has(ten + luc)) { daKeu.add(ten + luc); keu(ten, to); }
      for (const p of cells) if (t >= p.no) vo(p);
      canh.ve(g, t, W, H);
      for (const { p, bit } of manh) {
        const u = (t - p.no) / 0.55;
        if (u < 0 || u > 1) continue;
        sang2(g, p.x, p.y, p.s * (0.5 + u), p.mau, 0.9 * (1 - u * 2));
        g.globalAlpha = 1 - u * u;
        for (const b of bit) {
          const x = p.x + Math.cos(b.a) * b.v * u * 0.55, y = p.y + Math.sin(b.a) * b.v * u * 0.55 + p.s * 2.2 * u * u;
          g.save(); g.translate(x, y); g.rotate(b.a + b.q * u);
          g.fillStyle = `rgb(${p.mau})`; g.beginPath(); g.moveTo(b.r, 0); g.lineTo(0, b.r * 0.7); g.lineTo(-b.r * 0.8, -b.r * 0.2); g.closePath(); g.fill();
          g.fillStyle = 'rgba(255,255,255,.65)'; g.beginPath(); g.moveTo(b.r, 0); g.lineTo(0, b.r * 0.3); g.lineTo(-b.r * 0.3, 0); g.closePath(); g.fill();
          g.restore();
        }
        g.globalAlpha = 1;
      }
      bayVe(g, t, dauBay, R, cells, them, daToi);
    }, () => { cells.forEach(vo); lac?.cancel(); });
  };
})();
