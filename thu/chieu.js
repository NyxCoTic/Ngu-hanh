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

  // đường gãy kiểu tia sét
  function duongSet(ax, ay, bx, by, lech) {
    let d = [[ax, ay], [bx, by]];
    for (let lan = 0; lan < 5; lan++, lech /= 2) {
      const moi = [d[0]];
      for (let i = 1; i < d.length; i++) moi.push([(d[i - 1][0] + d[i][0]) / 2 + rnd(-lech, lech), (d[i - 1][1] + d[i][1]) / 2 + rnd(-lech, lech) * 0.3], d[i]);
      d = moi;
    }
    return d;
  }
  function net(g, d, day, mau) {
    g.strokeStyle = mau; g.lineWidth = day;
    g.beginPath(); d.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.stroke();
  }
  // thanh kiếm vàng, mũi chúc xuống (mũi ở toạ độ 0,0)
  function kiem(g, x, y, c, goc, a) {
    if (a <= 0) return;
    g.save(); g.translate(x, y); g.rotate(goc); g.translate(0, -c * 0.55); g.globalAlpha = Math.min(1, a);
    g.shadowColor = '#ffd23f'; g.shadowBlur = 14;
    const gr = g.createLinearGradient(-c * 0.15, 0, c * 0.15, 0);
    gr.addColorStop(0, '#ffe58a'); gr.addColorStop(0.45, '#fff'); gr.addColorStop(0.55, '#ffd75e'); gr.addColorStop(1, '#c98a12');
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, c * 0.55); g.lineTo(c * 0.15, c * 0.24); g.lineTo(c * 0.11, -c * 0.55); g.lineTo(-c * 0.11, -c * 0.55); g.lineTo(-c * 0.15, c * 0.24); g.closePath(); g.fill();
    g.shadowBlur = 0; g.strokeStyle = '#fff'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, c * 0.5); g.lineTo(0, -c * 0.5); g.stroke();
    g.fillStyle = '#f2b326'; g.strokeStyle = '#7a4c10'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(-c * 0.4, -c * 0.46); g.quadraticCurveTo(0, -c * 0.82, c * 0.4, -c * 0.46); g.quadraticCurveTo(0, -c * 0.6, -c * 0.4, -c * 0.46); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#5b2d8f'; g.fillRect(-c * 0.055, -c * 0.95, c * 0.11, c * 0.3);
    g.fillStyle = '#ffd75e'; g.beginPath(); g.arc(0, -c, c * 0.1, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = '#7fe6ff'; g.beginPath(); g.arc(0, -c * 0.63, c * 0.065, 0, TAU); g.fill();
    g.restore();
  }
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

  // cắt riêng quả thiên thạch lớn nhất trong tranh lửa (đầu quả nằm ở giữa tấm cắt)
  let qua = null;
  function thienThach() {
    const i = hinh('fx-hoa');
    if (qua || !i.complete || !i.naturalWidth) return qua;
    const cv = document.createElement('canvas'), k = i.naturalWidth / 508;
    cv.width = cv.height = 540;
    const g = cv.getContext('2d');
    g.translate(270 - 350, 270 - 282);
    g.beginPath(); [[178, 18], [262, 15], [340, 100], [352, 188], [408, 245], [418, 315], [385, 356], [325, 352], [272, 300], [232, 205], [192, 100]].forEach(([x, y], n) => g[n ? 'lineTo' : 'moveTo'](x, y)); g.closePath();
    g.clip();
    g.drawImage(i, 0, 0, i.naturalWidth / k, i.naturalHeight / k);
    return qua = cv;
  }

  // tranh của Phượng Hoàng và Rừng Gai: tải sẵn cho kịp lúc diễn
  ['phuong-xoe', 'phuong-lao', 'lua-om', 'lua-chan', 'lua-ngon', 'gai-day', 'gai-chum'].forEach(n => hinh(`ui/manh/${n}.webp`));

  // một khung trong dải lửa động 16 khung: `pha` chạy theo giây
  const khungLua = (g, img, pha, x, y, w, h) => {
    const k = Math.floor(pha * 19) % 16, rong = img.naturalWidth / 16;
    g.drawImage(img, k * rong, 0, rong, img.naturalHeight, x, y, w, h);
  };

  /* ---------- chín cảnh ---------- */
  const CANH = {
    // Vạn Kiếm: kiếm mưa xuống cắm kín bàn rồi đồng loạt nổ
    vankiem(S) {
      const { c, cells, cx, box, R } = S;
      cells.forEach(p => { p.no = 1.95 + Math.random() * 0.12; p.cam = 0.45 + Math.random() * 1.15; });
      const phu = Array.from({ length: 34 }, () => ({ x: rnd(box.left - c, box.right + c), y: rnd(box.top, box.bottom + c), cam: rnd(0.3, 1.8), to: rnd(0.6, 1) }));
      const tatCa = [...cells.map(p => ({ x: p.x, y: p.y + c * 0.2, cam: p.cam, to: 1.15 })), ...phu].sort((a, b) => a.y - b.y);
      return {
        dai: 2.5, keu: [['kiem', 0.3], ['kiem', 1.0], ['giam', 1.95, 0.7]], rung: t => t > 1.9 ? 18 * Math.max(0, 1 - (t - 1.9) / 0.5) : t > 0.45 ? 4 : 0,
        ve(g, t, W, H) {
          toi(g, W, H, '18,10,40', 0.45 * ease(t / 0.2) * (1 - ease((t - 2.1) / 0.4)));
          sang2(g, cx, box.top - c, R * 0.8, '255,205,80', 0.8 * ease(t / 0.4) * (1 - ease((t - 1.6) / 0.4)));
          vong(g, cx, box.top - c * 0.4, R * 0.55 * ease(t / 0.4), '255,225,130', 1 - ease((t - 1.5) / 0.4), 4, 0.25);
          for (const k of tatCa) {
            const u = kep((t - k.cam + 0.24) / 0.24), mo = 1 - ease((t - 1.95) / 0.18);
            if (!u || !mo) continue;
            const xa = (1 - u * u) * H * 0.55, x = k.x + xa * 0.28, y = k.y - xa, goc = 0.27;
            if (u < 1) for (let j = 3; j; j--) kiem(g, x + j * c * 0.09, y - j * c * 0.33, c * k.to, goc, 0.16 * (4 - j));
            else { sang2(g, k.x, k.y, c * 0.6, '255,200,60', 0.7 * Math.max(0, 1 - (t - k.cam) / 0.25) + (t > 1.6 ? 0.55 * ease((t - 1.6) / 0.35) : 0)); }
            kiem(g, x, y, c * k.to, goc, mo);
          }
          const n = t - 1.95;
          if (n > 0 && n < 0.45) { toi(g, W, H, '255,240,180', 0.75 * Math.max(0, 1 - n / 0.2)); dan(g, 'fx-burst', cx, box.top + R / 2, R * (0.8 + n * 2), R * (0.8 + n * 2), n, 1 - n / 0.45, true); }
        },
      };
    },

    // Sóng Thần: con sóng ba lớp ập từ trái sang, quét ba hàng dưới
    songthan(S) {
      const { c, cells, box, R } = S;
      const day = Math.max(...cells.map(p => p.y)) + c * 0.6, dinh = Math.min(...cells.map(p => p.y)) - c * 0.7;
      const DAU = 0.55, QUA = 1.6, mui = t => box.left - c * 2 + (R + c * 5) * kep((t - DAU) / QUA);
      cells.forEach(p => { p.no = DAU + QUA * kep((p.x - box.left + c * 2) / (R + c * 5)) + rnd(0, 0.06); });
      const bot = Array.from({ length: 90 }, () => ({ x: rnd(0, 1), y: rnd(0, 1), r: rnd(1.5, 4.5), v: rnd(0.5, 1.5) }));
      return {
        dai: 2.9, keu: [['song', 0.2], ['giam', 0.9, 0.35]], rung: t => t > DAU && t < DAU + QUA ? 9 : 0,
        ve(g, t, W, H) {
          const mo = 1 - ease((t - 2.35) / 0.5), x = mui(t), cao = (day - dinh) * ease(t / 0.55);
          toi(g, W, H, '0,20,50', 0.4 * ease(t / 0.3) * mo);
          // nước vẽ thành từng cột mảnh, đậm ở đầu sóng rồi tan dần về sau và xuống chân
          for (const [lech, mau, a, pha] of [[c * 1.4, '8,70,190', 0.7, 0], [c * 0.5, '20,150,240', 0.62, 2], [-c * 0.5, '170,236,255', 0.45, 4]]) {
            const dau = x + lech;
            for (let px = dau - R * 0.95; px <= dau; px += 7) {
              const gan = 1 - (dau - px) / (R * 0.95), tren = day - cao * (0.45 + 0.55 * ease(gan)) * (1 + 0.14 * ease(1 - (dau - px) / (c * 1.6))) + Math.sin(px / 24 - t * 11 + pha) * c * 0.2;
              const gr = g.createLinearGradient(0, tren, 0, day + c * 0.7);
              gr.addColorStop(0, `rgba(235,252,255,${a * mo * gan})`); gr.addColorStop(0.14, `rgba(${mau},${a * mo * gan})`); gr.addColorStop(1, `rgba(${mau},0)`);
              g.fillStyle = gr; g.fillRect(px, tren, 7.6, day + c * 0.7 - tren);
            }
            g.strokeStyle = `rgba(210,245,255,${a * mo})`; g.lineWidth = c * 0.2; g.lineCap = 'round';
            g.beginPath(); g.moveTo(dau, day - cao); g.quadraticCurveTo(dau + c * 1.6, day - cao * 0.95, dau + c * 0.6, day - cao * 0.4); g.stroke();
          }
          if (t > 0.35) {
            for (const [dx, to] of [[0.3, 3.6], [-1.6, 2.7], [-3.3, 2.1]]) dan(g, 'fx-thuy', x + dx * c + Math.sin(t * 9 + to) * 6, day - cao * 0.55 - c * to * 0.15, c * to, c * to * (1 + 0.05 * Math.sin(t * 15)), Math.sin(t * 7 + to) * 0.08, mo);
          }
          g.fillStyle = `rgba(235,252,255,${0.9 * mo})`;
          for (const b of bot) {
            const px = x + c - b.x * R * 0.9, py = day - cao * (0.8 + b.y * 0.55) + Math.sin(t * 8 * b.v + b.y * 9) * 8;
            if (t > DAU) { g.beginPath(); g.arc(px, py, b.r, 0, TAU); g.fill(); }
          }
          sang2(g, x + c * 0.5, day - cao * 0.6, c * 2.4, '120,220,255', 0.6 * mo * ease(t / 0.4));
        },
      };
    },

    // Địa Chấn: ba đợt chấn động, đất nứt, núi đá trồi lên
    diachan(S) {
      const { c, cells, cx, cy, box, R } = S;
      const DOT = [0.55, 1.15, 1.8];
      cells.forEach(p => { const d = Math.hypot(p.x - cx, p.y - cy) / (R * 0.7); p.no = DOT[Math.min(2, d * 2.4 | 0)] + d * 0.15 + rnd(0, 0.08); });
      const nut = [vetNut(box, cx, cy, 8, R * 0.35), vetNut(box, cx, cy, 10, R * 0.6), vetNut(box, cx, cy, 12, R * 0.85)];
      const cot = [[0, 0, 4.2, 1.8], [-0.3, -0.22, 2.6, 1.15], [0.31, -0.18, 2.6, 1.15], [-0.28, 0.3, 3, 1.2], [0.28, 0.32, 3, 1.2]];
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
            sang2(g, x, y + c * 0.6, c * to * 0.6, '255,160,40', 0.7 * tan);
            dan(g, 'fx-tho', x, y + c * to * 0.5 * (1 - len) , c * to, c * to * len, 0, tan);
          });
          for (const v of vun) { const u = t - v.tu; if (u > 0 && u < 1) dan(g, v.ten, v.x + v.vx * u, v.y + v.vy * u + 900 * u * u, v.to, v.to * 1.15, v.q * u, mo); }
        },
      };
    },

    // Băng Phong: băng lan từ phía đối thủ phủ kín bàn, đóng luôn mặt họ, rồi vỡ choang
    bangphong(S) {
      const { c, cells, o, cx, cy, box, R, matDich } = S;
      const VO = 2.25, xa = p => Math.hypot(p.x - matDich.x, p.y - matDich.y);
      const gan = Math.min(...o.map(xa)), het = Math.max(...o.map(xa)), lan = p => 0.45 + 0.9 * (xa(p) - gan) / (het - gan || 1);
      cells.forEach(p => { p.no = VO + rnd(0, 0.1); });
      const tuyet = Array.from({ length: 110 }, () => ({ x: Math.random(), y: Math.random(), r: rnd(1, 3.4), v: rnd(0.1, 0.45) }));
      const gai = Array.from({ length: 22 }, (_, i) => ({ u: i / 22 + rnd(0, 0.03), cao: rnd(0.5, 1.4) * c, day: i % 2 === 0 }));
      return {
        dai: 3, keu: [['bang', 0.4], ['bang', 1.0, 0.7], ['vo', VO]], rung: t => t > VO ? 14 * Math.max(0, 1 - (t - VO) / 0.45) : t > 0.45 && t < 1.4 ? 2.5 : 0,
        ve(g, t, W, H) {
          const mo = 1 - ease((t - VO) / 0.2), tan = 1 - ease((t - 2.55) / 0.4);
          toi(g, W, H, '6,30,70', 0.45 * ease(t / 0.3) * tan);
          // luồng hàn khí từ mặt đối thủ thổi xuống bàn
          const h = ease((t - 0.15) / 0.3) * (1 - ease((t - 1.3) / 0.4));
          if (h) for (let i = 0; i < 40; i++) {
            const u = (t * 1.5 + i / 40) % 1, x = matDich.x + (cx - matDich.x) * u + Math.sin(i * 7 + t * 9) * R * 0.3 * u, y = matDich.y + (cy - matDich.y) * u;
            sang2(g, x, y, c * (0.3 + u), '170,230,255', 0.45 * h * (1 - u * 0.5));
          }
          for (const p of o) {
            const u = ease((t - lan(p)) / 0.22);
            if (!u || !mo) continue;
            const s = p.s * (1.45 - 0.35 * u);
            g.fillStyle = `rgba(150,220,255,${0.5 * u * mo})`;
            g.fillRect(p.x - s / 2 + 3, p.y - s / 2 + 3, s - 6, s - 6);
            dan(g, 'ui/o-bang.webp', p.x, p.y, s * 1.12, s * 1.12, 0, u * mo);
            sang2(g, p.x, p.y, c * 0.7, '220,248,255', Math.max(0, 1 - (t - lan(p)) / 0.3) * 0.8);
          }
          // gai băng mọc quanh viền bàn
          const moc = ease((t - 1.1) / 0.5) * mo;
          if (moc) for (const s of gai) {
            const x = box.left + s.u * R, y = s.day ? box.bottom + 4 : box.top - 4, huong = s.day ? -1 : 1, cao = s.cao * moc;
            const gr = g.createLinearGradient(x, y, x, y + huong * cao);
            gr.addColorStop(0, `rgba(90,180,245,${mo})`); gr.addColorStop(1, `rgba(240,252,255,${mo})`);
            g.fillStyle = gr; g.beginPath(); g.moveTo(x - c * 0.18, y); g.lineTo(x, y + huong * cao); g.lineTo(x + c * 0.18, y); g.closePath(); g.fill();
          }
          const dong = ease((t - 0.5) / 0.3) * (1 - ease((t - 2.6) / 0.3));
          if (dong) { sang2(g, matDich.x, matDich.y, matDich.w * 0.9, '150,220,255', 0.7 * dong); dan(g, 'ui/o-bang.webp', matDich.x, matDich.y, matDich.w * (1.5 - 0.3 * dong), matDich.w * (1.5 - 0.3 * dong), 0, dong); }
          if (t > VO) { toi(g, W, H, '220,245,255', 0.6 * Math.max(0, 1 - (t - VO) / 0.2)); vong(g, cx, cy, R * (0.2 + (t - VO)), '210,245,255', 1 - (t - VO) / 0.5, 12); }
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
            sang2(g, cx, cy, lon * 3.4, '150,60,255', 0.85);
            g.save(); g.translate(cx, cy); g.rotate(-0.25); g.scale(1, 0.5); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
            for (let i = 0; i < 18; i++) {
              const rr = lon * (1.15 + (i % 6) * 0.3), a = t * (7 - (i % 6)) + i * 2.1;
              g.strokeStyle = ['rgba(255,190,110,.8)', 'rgba(190,100,255,.8)', 'rgba(120,200,255,.7)'][i % 3]; g.lineWidth = 2 + (i % 3) * 2;
              g.beginPath(); g.arc(0, 0, rr, a, a + 1.7); g.stroke();
            }
            g.restore();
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
          if (mo) {
            g.fillStyle = '#05000d'; g.beginPath(); g.arc(cx, cy, lon, 0, TAU); g.fill();
            vong(g, cx, cy, lon, '255,210,160', 0.95 * mo, 3.5);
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
            // tranh vẽ quả lửa lao xuống chéo từ trên trái, nên cho rơi đúng hướng đó
            const d = 1 - u * u * u, x = tam.x - d * R * 0.62, y = tam.y - d * H * 0.7, to = c * (7 + 5 * u), nhay = 1 + 0.05 * Math.sin(t * 40);
            sang2(g, x, y, to * 0.42, '255,110,20', 0.8);
            for (let i = 7; i; i--) sang2(g, x - i * c * 0.55 + Math.sin(t * 30 + i) * 5, y - i * c * 0.82, to * (0.24 - i * 0.022), '255,90,10', 0.6 - i * 0.07);
            g.save(); g.shadowColor = '#ff6a10'; g.shadowBlur = 36; dan(g, thienThach(), x, y, to * nhay, to * nhay, 0.04); g.restore();
            sang2(g, x + c * 0.2, y + c * 0.2, to * 0.13, '255,230,150', 0.75);
          } else {
            veNut(g, nut, n / 0.16, mo);
            sang2(g, tam.x, tam.y, R * 0.8, '255,120,20', Math.max(0, 1 - n / 1.3));
            toi(g, W, H, '255,235,190', 0.95 * Math.max(0, 1 - n / 0.25));
            if (n < 0.8) {
              dan(g, 'fx-tho', tam.x, tam.y - c, R * (0.55 + n * 0.7), R * (0.55 + n * 0.7), 0, 1 - n / 0.8);
              dan(g, 'fx-hoa', tam.x, tam.y - c * 0.5, R * (0.6 + n), R * (0.6 + n), 0.75, 1 - n / 0.6, true);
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
      const tia = thuTu.map(p => duongSet(p.x + rnd(-c, c) * 1.5, box.top - R * 0.4, p.x, p.y, c * 1.4));
      const may = Array.from({ length: 26 }, (_, i) => ({ x: i / 26 + rnd(-0.03, 0.03), y: rnd(-1, 1), r: rnd(1.3, 2.4) }));
      const mua = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), v: rnd(1.4, 2.4) }));
      return {
        dai: 3.1, keu: [['set', 0.75, 0.6], ['set', 1.15, 0.6], ['set', 1.55, 0.7], ['set', 2.25, 1], ['giam', 2.25, 0.5]],
        rung: t => t > 2.25 ? 22 * Math.max(0, 1 - (t - 2.25) / 0.55) : t > 0.75 && t < 1.95 ? 6 : 0,
        ve(g, t, W, H) {
          const mo = 1 - ease((t - 2.6) / 0.45);
          toi(g, W, H, '8,8,34', 0.66 * ease(t / 0.35) * mo);
          for (const m of may) {
            const x = (m.x * 1.4 - 0.2) * W + Math.sin(t * 2 + m.r * 5) * 12, y = box.top - R * 0.16 + m.y * c * 0.8 - (1 - ease(t / 0.6)) * R * 0.4;
            sang(g, x, y, c * m.r * 1.5, '34,30,70', 0.95 * mo);
            if (Math.random() < 0.05) sang2(g, x, y, c * m.r, '190,170,255', 0.7 * mo);
          }
          g.strokeStyle = `rgba(170,200,255,${0.35 * mo})`; g.lineWidth = 1.2; g.beginPath();
          for (const m of mua) { const y = ((m.y + t * m.v) % 1) * H; g.moveTo(m.x * W, y); g.lineTo(m.x * W - 5, y + 22); }
          g.stroke();
          g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
          thuTu.forEach((p, i) => {
            const k = (t - p.no + 0.05) / 0.3;
            if (k < 0 || k > 1) return;
            const a = (1 - k) * (Math.floor(t * 30) % 3 ? 1 : 0.35), to = p.no > 2 ? 1.7 : 1;
            g.globalCompositeOperation = 'lighter';
            g.globalAlpha = a; g.shadowColor = '#ffc21a'; g.shadowBlur = 20;
            net(g, tia[i], 13 * to * (1 - k * 0.5), 'rgba(255,182,0,.45)'); net(g, tia[i], 5 * to, '#ffe04a'); net(g, tia[i], 2, '#fff');
            g.globalAlpha = 1; g.shadowBlur = 0; g.globalCompositeOperation = 'source-over';
            sang2(g, p.x, p.y, c * 1.2 * to, '255,225,90', a);
          });
          g.restore();
          thuTu.slice(-6).forEach(p => { const k = (t - 2.2) / 0.55; if (k > 0 && k < 1) dan(g, 'fx-kim', p.x, p.y - c * 1.6, c * 4, c * 4.2, 0, 1 - k, true); });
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
    const S = { box, R, c, cx: box.left + R / 2, cy: box.top + box.height / 2, cells, o: them.o, matDich: them.toi.foe, tam: them.tam ?? { x: box.left + R / 2, y: box.top + box.height / 2 } };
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
