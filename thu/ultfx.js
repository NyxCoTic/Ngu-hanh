// Hiệu ứng tuyệt chiêu vẽ bằng canvas: từng mảnh bay, rơi, xoáy theo thời gian.
// Vẽ bằng canvas nên vẫn chuyển động khi máy bật "Giảm chuyển động" (style.css tắt hết animation CSS).
window.ULTFX = (() => {
  const T = 1.9; // tổng thời gian (giây)
  const imgs = {};
  const img = name => imgs[name] ||= Object.assign(new Image(), { src: window.FXIMG?.[name] ?? '' });
  Object.keys(window.FXIMG || {}).forEach(k => { if (!k.startsWith('pose-')) img(k); });

  let cv, g, raf = 0, scene = null;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = v => Math.max(0, Math.min(1, v));
  const ease = v => 1 - (1 - v) ** 3;
  const back = v => 1 + 2.7 * (v - 1) ** 3 + 1.7 * (v - 1) ** 2; // vọt quá rồi về

  function sprite(name, x, y, w, h = w, rot = 0, alpha = 1, add = false) {
    const i = img(name);
    if (!i.complete || !i.naturalWidth || alpha <= 0) return;
    g.save();
    g.globalAlpha = Math.min(1, alpha);
    g.globalCompositeOperation = add ? 'lighter' : 'source-over';
    g.translate(x, y); g.rotate(rot);
    g.drawImage(i, -w / 2, -h / 2, w, h);
    g.restore();
  }
  // cắt ảnh thành nhiều dải ngang, mỗi dải lắc một kiểu → ảnh tự uốn éo
  function wave(name, x, bottom, w, h, t, amp, grow = 1, alpha = 1) {
    const i = img(name);
    if (!i.complete || !i.naturalWidth || alpha <= 0 || grow <= 0) return;
    const n = 36, sh = i.naturalHeight / n;
    g.save();
    g.globalAlpha = Math.min(1, alpha);
    for (let k = Math.floor(n * (1 - grow)); k < n; k++) {
      const up = 1 - k / n; // 0 ở gốc, 1 ở ngọn
      const dx = Math.sin(t * 13 - k * 0.32) * amp * (0.25 + up);
      const sw = w * (1 + 0.09 * Math.sin(t * 9 + k * 0.45));
      g.drawImage(i, 0, k * sh, i.naturalWidth, sh, x - sw / 2 + dx, bottom - h + k * h / n, sw, h / n + 1.5);
    }
    g.restore();
  }
  function glow(x, y, r, color, alpha) {
    if (alpha <= 0 || r <= 0) return;
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, '#fff'); grd.addColorStop(0.25, color); grd.addColorStop(1, 'transparent');
    g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, alpha);
    g.fillStyle = grd; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore();
  }
  function ring(x, y, r, color, width, alpha, flat = 1) {
    if (alpha <= 0 || r <= 0) return;
    g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, alpha);
    g.strokeStyle = color; g.lineWidth = width * 0.35; g.globalAlpha *= 0.3; // gợn mờ, không thành vòng đặc
    g.beginPath(); g.ellipse(x, y, r, r * flat, 0, 0, 7); g.stroke(); g.restore();
  }
  // tia lửa văng ra rồi rơi xuống
  function sparks(x, y, color, count, speed, at, life = 0.6, gravity = 900) {
    const bits = Array.from({ length: count }, () => { const a = rnd(0, 7), v = rnd(0.3, 1) * speed; return [Math.cos(a) * v, Math.sin(a) * v - speed * 0.35, rnd(1.5, 4)]; });
    return t => {
      const k = t - at;
      if (k < 0 || k > life) return;
      g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = color; g.lineCap = 'round'; g.globalAlpha = 1 - k / life;
      for (const [vx, vy, w] of bits) {
        const px = x + vx * k, py = y + vy * k + gravity * k * k / 2;
        g.lineWidth = w;
        g.beginPath(); g.moveTo(px, py); g.lineTo(px - vx * 0.035, py - (vy + gravity * k) * 0.035); g.stroke();
      }
      g.restore();
    };
  }
  // vụ nổ tại chỗ: chớp, vòng sóng, tia lửa
  function boom(x, y, size, color, at) {
    const spray = sparks(x, y, color, 16, size * 3.2, at, 0.55);
    return t => {
      const k = (t - at) / 0.42;
      if (k < 0) return;
      if (k <= 1) {
        glow(x, y, size * (0.5 + ease(k)), color, 1 - k);
        ring(x, y, size * 1.5 * ease(k), color, 7 * (1 - k) + 1, 1 - k, 0.55);
      }
      spray(t);
    };
  }

  function lightning(x0, y0, x1, y1, width, alpha) {
    const path = (ax, ay, bx, by, jag) => {
      let pts = [[ax, ay], [bx, by]];
      for (let pass = 0; pass < 6; pass++, jag /= 2) {
        const next = [pts[0]];
        for (let i = 1; i < pts.length; i++) {
          next.push([(pts[i - 1][0] + pts[i][0]) / 2 + rnd(-jag, jag), (pts[i - 1][1] + pts[i][1]) / 2 + rnd(-jag, jag) * 0.3], pts[i]);
        }
        pts = next;
      }
      return pts;
    };
    const stroke = (pts, w, color) => { g.strokeStyle = color; g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
    g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, alpha); g.lineJoin = g.lineCap = 'round';
    const main = path(x0, y0, x1, y1, Math.abs(y1 - y0) * 0.14);
    g.shadowColor = '#ffc21a'; g.shadowBlur = 22;
    stroke(main, width * 2.4, '#ffb60066'); stroke(main, width, '#ffe04a'); stroke(main, width * 0.4, '#ffffff');
    for (let i = 0; i < 4; i++) {
      const [bx, by] = main[Math.floor(rnd(0.15, 0.85) * main.length)];
      stroke(path(bx, by, bx + rnd(-90, 90), by + rnd(30, 120), 26), width * 0.3, '#ffe889');
    }
    g.restore();
  }

  // `hits`: các ô sắp vỡ [{x, y, at}] (toạ độ màn hình, giây). Hiệu ứng giáng đúng vào đó và chỉ to cỡ vài ô,
  // để vẫn nhìn được đá nổ ở đâu.
  const groups = cells => { // các ô vỡ cùng lúc thành một cụm (sét, thiên thạch)
    const by = new Map();
    for (const h of cells) by.set(h.at, [...by.get(h.at) || [], h]);
    return [...by].map(([at, list]) => ({ at, x: list.reduce((s, h) => s + h.x, 0) / list.length, y: list.reduce((s, h) => s + h.y, 0) / list.length }));
  };
  const SCENES = {
    kim(R, c, cells) {
      const list = [], hits = [];
      for (const s of groups(cells)) {
        const hit = boom(s.x, s.y, c * 1.15, '#ffd23f', s.at);
        list.push(t => {
          const k = (t - s.at + 0.07) / 0.45;
          if (k >= 0 && k <= 1 && Math.floor(t * 28) % 4 !== 3) {
            lightning(s.x + rnd(-30, 30), 0, s.x, s.y, 9 * (1 - k * 0.5), 1 - k * k);
            glow(s.x, s.y, c * 1.3, '#ffd23f', 0.6 * (1 - k));
          }
          hit(t);
        });
        hits.push({ at: s.at, power: 14 });
      }
      return { list, hits };
    },
    hoa(R, c, cells) {
      const list = [], hits = [], ux = 0.64, uy = 0.77; // hướng bay khớp với đuôi lửa trong ảnh
      for (const s of groups(cells)) {
        const dur = 0.42, start = s.at - dur, dist = c * 8, x0 = s.x - ux * dist, y0 = s.y - uy * dist;
        const embers = Array.from({ length: 18 }, () => [rnd(0, 1), rnd(-1, 1), rnd(-1, 1), rnd(2, 5)]);
        list.push(t => {
          const k = (t - start) / dur;
          if (k < 0 || k > 1.7) return;
          g.save(); g.globalCompositeOperation = 'lighter';
          for (const [born, dx, dy, r] of embers) { // tàn lửa rớt lại dọc đường bay
            const age = k - born;
            if (age < 0 || age > 0.55) continue;
            const p = born * born;
            g.globalAlpha = 1 - age / 0.55;
            g.fillStyle = age < 0.2 ? '#ffd36b' : '#ff5a1f';
            g.beginPath(); g.arc(x0 + (s.x - x0) * p + dx * c * (0.2 + age), y0 + (s.y - y0) * p + dy * c * (0.2 + age) - age * 40, r * (1 - age), 0, 7); g.fill();
          }
          g.restore();
          if (k > 1) return;
          const p = k * k, px = x0 + (s.x - x0) * p, py = y0 + (s.y - y0) * p;
          glow(px, py, c * 1.1, '#ff7a1f', 0.75);
          sprite('bit-meteor', px - ux * c * 0.45, py - uy * c * 0.45, c * 2.3, c * 2.3, 0, 1);
        });
        list.push(boom(s.x, s.y, c * 1.25, '#ff7a1f', s.at));
        hits.push({ at: s.at, power: 14 });
      }
      return { list, hits };
    },
    thuy(R, c, cells) {
      const path = [...cells].sort((a, b) => a.at - b.at), first = path[0].at, last = path[path.length - 1].at;
      const lines = new Map(); // quét hai đường thì mỗi đường một cơn lốc
      for (const h of path) lines.set(h.line, [...lines.get(h.line) || [], h]);
      const drops = Array.from({ length: 22 }, () => ({ a: rnd(0, 7), h: rnd(0, 1), r: rnd(0.3, 0.75), v: rnd(8, 14), s: rnd(2, 4) }));
      const list = [...lines.values()].map(line => t => {
        if (t < first - 0.2 || t > last + 0.3) return;
        const fade = clamp((t - first + 0.2) / 0.15) * (1 - clamp((t - last - 0.05) / 0.25));
        let a = line[0], b = line[line.length - 1];
        for (let i = 1; i < line.length; i++) if (line[i].at >= t) { a = line[i - 1]; b = line[i]; break; }
        const k = clamp((t - a.at) / Math.max(0.001, b.at - a.at)), x = a.x + (b.x - a.x) * k, y = a.y + (b.y - a.y) * k;
        ring(x, y + c * 0.5, c * 1.1, '#7fe0ff', 4, fade, 0.3);
        wave('fx-thuy', x, y + c * 0.75, c * 2.1, c * 2.5, t, c * 0.12, 1, fade * 0.85);
        g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = fade;
        for (const d of drops) {
          const an = d.a + t * d.v, up = (d.h + t * 0.9) % 1, rad = c * d.r * (0.5 + up);
          g.fillStyle = d.s > 3 ? '#eaffff' : '#4fd2ff';
          g.beginPath(); g.ellipse(x + Math.cos(an) * rad, y + c * 0.75 - up * c * 2.2 + Math.sin(an) * rad * 0.25, d.s * 2.2, d.s * 0.8, -Math.cos(an) * 0.5, 0, 7); g.fill();
        }
        g.restore();
      });
      path.forEach((h, i) => { if (i % 2 === 0) list.push(boom(h.x, h.y, c * 0.55, '#4fd2ff', h.at)); });
      return { list, hits: [first, (first + last) / 2, last].map(at => ({ at, power: 9 })) };
    },
    moc(R, c, cells) {
      const list = [];
      for (const h of cells) {
        list.push(t => { // dây leo trồi lên đúng ô rồi rụt đi
          const k = t - (h.at - 0.2);
          if (k < 0 || k > 0.62) return;
          const fade = 1 - clamp((k - 0.4) / 0.22);
          glow(h.x, h.y + c * 0.35, c * 0.7, '#55e83a', 0.55 * fade);
          wave('fx-moc', h.x, h.y + c * 0.55, c * 1.25, c * 1.55, t + h.x, c * 0.07, ease(clamp(k / 0.22)), fade);
        });
        list.push(boom(h.x, h.y, c * 0.45, '#7dff3f', h.at));
      }
      const leaves = Array.from({ length: 26 }, (_, i) => ({ from: cells[i % cells.length], a: rnd(0, 7), v: rnd(3, 6), s: rnd(0.4, 0.75) * c, spin: rnd(-7, 7), name: i % 2 ? 'bit-leaf1' : 'bit-leaf2' }));
      list.push(t => {
        for (const l of leaves) {
          const k = t - l.from.at;
          if (k < 0 || k > 0.7) continue;
          const a = l.a + k * l.v, rad = c * 1.4 * ease(clamp(k / 0.45));
          sprite(l.name, l.from.x + Math.cos(a) * rad, l.from.y + Math.sin(a) * rad * 0.6 - c * k, l.s, l.s * (0.55 + 0.45 * Math.abs(Math.cos(t * 9 + l.a))), l.spin * k, clamp((0.7 - k) / 0.25));
        }
      });
      const times = cells.map(h => h.at);
      return { list, hits: [Math.min(...times), Math.max(...times)].map(at => ({ at, power: 10 })) };
    },
    tho(R, c, cells) {
      const S = R.width, list = [];
      const x = cells.reduce((s, h) => s + h.x, 0) / cells.length, y = cells.reduce((s, h) => s + h.y, 0) / cells.length;
      const slam = Math.min(...cells.map(h => h.at));
      const cracks = Array.from({ length: 9 }, (_, i) => {
        const a = i / 9 * Math.PI * 2 + rnd(-0.2, 0.2);
        return Array.from({ length: 6 }, (_, j) => [Math.cos(a) * j * c * 0.55 + rnd(-7, 7) * Math.min(1, j), Math.sin(a) * j * c * 0.45 + rnd(-7, 7) * Math.min(1, j)]);
      });
      list.push(t => { // đất nứt toác, ánh vàng chạy trong khe
        const k = clamp((t - slam) / 0.22), fade = 1 - clamp((t - slam - 0.5) / 0.35);
        if (!k || !fade) return;
        g.save(); g.translate(x, y); g.globalAlpha = fade; g.globalCompositeOperation = 'lighter'; g.lineJoin = 'round'; g.shadowColor = '#ffae1f'; g.shadowBlur = 14;
        for (const crack of cracks) {
          g.strokeStyle = '#ffd05a'; g.lineWidth = 4;
          g.beginPath(); crack.slice(0, 1 + Math.ceil(k * (crack.length - 1))).forEach(([px, py], i) => i ? g.lineTo(px, py) : g.moveTo(px, py)); g.stroke();
        }
        g.restore();
      });
      list.push(t => { // tảng núi giáng xuống, chạm đất là mờ đi để thấy đá vỡ
        const k = clamp((t - slam + 0.32) / 0.32), fade = 1 - clamp((t - slam - 0.06) / 0.22);
        if (!k || !fade) return;
        glow(x, y, c * 2.2, '#ffae1f', 0.55 * fade * k);
        sprite('fx-tho', x, y - c * 0.3 - (1 - k * k) * S * 0.7, c * 3.4, c * 3.4, 0, fade);
      });
      const rocks = Array.from({ length: 18 }, (_, i) => ({ vx: rnd(-190, 190), vy: -rnd(160, 420), s: rnd(0.35, 0.75) * c, spin: rnd(-9, 9), name: i % 2 ? 'bit-rock1' : 'bit-rock2' }));
      list.push(t => {
        const k = t - slam;
        if (k < 0 || k > 0.8) return;
        for (const r of rocks) sprite(r.name, x + r.vx * k, y + r.vy * k + 700 * k * k, r.s, r.s * 1.15, r.spin * k, clamp((0.8 - k) / 0.25));
      });
      for (let i = -2; i <= 2; i++) list.push(sparks(x + i * c, y + c, '#ffcf6b', 9, c * 7, slam + Math.abs(i) * 0.03, 0.6, 700));
      list.push(t => { const k = clamp((t - slam) / 0.5); if (k && k < 1) { ring(x, y, c * 4 * ease(k), '#ffe29a', 14 * (1 - k) + 2, 1 - k, 0.7); glow(x, y, c * 2.4, '#ffc24a', (1 - k) * 0.7); } });
      return { list, hits: [{ at: slam, power: 22 }, { at: slam + 0.2, power: 11 }] };
    },
  };

  // Chiêu phụ: hiệu ứng nhỏ cỡ một ô trên đúng các viên bị đổi. from = thẻ báo chiêu, own/foe = mặt hai bên.
  const lit = draw => { g.save(); g.globalCompositeOperation = 'lighter'; draw(); g.restore(); };
  // vật bay từ a tới b hơi vồng lên, kéo theo vệt sáng và bụi phép
  const fly = (a, b, at, dur, color, size, draw) => {
    const pos = k => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k - Math.sin(k * Math.PI) * 55 });
    const dust = Array.from({ length: 14 }, (_, i) => ({ k: i / 14, dx: rnd(-1, 1), dy: rnd(-1, 1), r: rnd(1.2, 3.2) }));
    return t => {
      const k = (t - at + dur) / dur;
      if (k < 0 || k > 1.45) return;
      lit(() => {
        g.lineCap = 'round';
        for (let i = 0; i < 10; i++) { // vệt đuôi thon dần
          const p = clamp(k - i * 0.035), q = clamp(k - (i + 1) * 0.035);
          if (p === q || p >= 1) continue;
          const u = pos(p), v = pos(q);
          g.globalAlpha = 0.7 * (1 - i / 10); g.strokeStyle = color; g.lineWidth = size * 0.34 * (1 - i / 10);
          g.beginPath(); g.moveTo(u.x, u.y); g.lineTo(v.x, v.y); g.stroke();
        }
        for (const d of dust) {
          const age = k - d.k;
          if (age < 0 || age > 0.45 || d.k > 1) continue;
          const u = pos(d.k);
          g.globalAlpha = 1 - age / 0.45; g.fillStyle = age < 0.15 ? '#fff' : color;
          g.beginPath(); g.arc(u.x + d.dx * size * (0.2 + age), u.y + d.dy * size * (0.2 + age) + age * age * 90, d.r, 0, 7); g.fill();
        }
      });
      if (k > 1) return;
      const u = pos(k), v = pos(Math.min(1, k + 0.02));
      draw(u.x, u.y, Math.atan2(v.y - u.y || b.y - a.y, v.x - u.x || b.x - a.x));
    };
  };
  // vòng phép xoay dưới mục tiêu: hai vòng, vạch khắc và ngôi sao sáu cánh
  const sigil = (x, y, r, color, at, life, flat = 1) => t => {
    const k = (t - at) / life;
    if (k < 0 || k > 1) return;
    const a = Math.min(1, k * 5, (1 - k) * 3), R = r * back(clamp(k * 3));
    lit(() => {
      g.translate(x, y); g.scale(1, flat); g.strokeStyle = color; g.shadowColor = color; g.shadowBlur = 10; g.globalAlpha = a;
      g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, R, 0, 7); g.stroke();
      g.lineWidth = 1.2; g.beginPath(); g.arc(0, 0, R * 0.74, 0, 7); g.stroke();
      g.rotate(t * 3);
      g.beginPath();
      for (let i = 0; i < 16; i++) { const q = i / 16 * Math.PI * 2; g.moveTo(Math.cos(q) * R * 0.78, Math.sin(q) * R * 0.78); g.lineTo(Math.cos(q) * R * 0.96, Math.sin(q) * R * 0.96); }
      g.stroke();
      g.rotate(-t * 5.5);
      g.beginPath();
      for (let s = 0; s < 2; s++) for (let i = 0; i <= 3; i++) { const q = (i * 2 / 3 + s / 3) * Math.PI; g[i ? 'lineTo' : 'moveTo'](Math.cos(q) * R * 0.72, Math.sin(q) * R * 0.72); }
      g.stroke();
    });
  };
  // cú chạm: chớp sao bốn cánh, sóng lan và tia bắn
  const impact = (x, y, c, color, at) => {
    const spray = sparks(x, y, color, 22, c * 4.2, at, 0.6, 700);
    return t => {
      const k = (t - at) / 0.45;
      if (k < 0) return;
      if (k <= 1) {
        glow(x, y, c * (0.45 + ease(k) * 0.5), color, 1 - k);
        lit(() => {
          g.translate(x, y); g.rotate(0.3 + k * 0.6); g.globalAlpha = 1 - k; g.fillStyle = '#fff'; g.shadowColor = color; g.shadowBlur = 12;
          const L = c * 1.15 * ease(clamp(k * 2.2)), w = c * 0.09 * (1 - k);
          for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(-w, 0); g.lineTo(0, L * (i % 2 ? 0.7 : 1)); g.lineTo(w, 0); g.fill(); }
          g.strokeStyle = color; g.lineWidth = 6 * (1 - k) + 0.5;
          g.beginPath(); g.arc(0, 0, c * 0.95 * ease(k), 0, 7); g.stroke();
          g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, c * 0.62 * ease(k), 0, 7); g.stroke();
        });
      }
      spray(t);
    };
  };
  // hạt nhỏ bay lên từ một điểm (tàn lửa, bong bóng, phấn hoa, bụi vàng)
  const rise = (x, y, c, colors, at, count, life = 0.8) => {
    const bits = Array.from({ length: count }, (_, i) => ({ dx: rnd(-0.55, 0.55), dy: rnd(-0.1, 0.45), v: rnd(0.8, 2), r: rnd(1.5, 3.6), w: rnd(0, 7), born: rnd(0, 0.35), color: colors[i % colors.length] }));
    return t => lit(() => {
      for (const b of bits) {
        const k = (t - at - b.born) / life;
        if (k < 0 || k > 1) continue;
        g.globalAlpha = Math.min(1, k * 6, (1 - k) * 2); g.fillStyle = b.color; g.shadowColor = b.color; g.shadowBlur = 8;
        g.beginPath(); g.arc(x + b.dx * c + Math.sin(t * 7 + b.w) * c * 0.1, y + b.dy * c - b.v * c * k, b.r * (1 - k * 0.5), 0, 7); g.fill();
      }
    });
  };
  // lưỡi lửa bập bùng
  const flames = (x, y, c, at, life) => t => {
    const k = (t - at) / life;
    if (k < 0 || k > 1) return;
    const a = Math.min(1, k * 5, (1 - k) * 2.5);
    lit(() => {
      for (const [dx, h, w, phase] of [[-0.28, 0.72, 0.2, 0], [0.26, 0.82, 0.22, 2.1], [0, 1.15, 0.3, 4.2]]) {
        for (const [scale, color] of [[1, '#ff3d0e'], [0.66, '#ff9a1f'], [0.36, '#fff0a8']]) {
          const bx = x + dx * c, by = y + c * 0.45, hh = c * h * scale * (0.85 + 0.2 * Math.sin(t * 17 + phase + scale * 3)), ww = c * w * scale, sway = Math.sin(t * 11 + phase) * c * 0.14 * scale;
          g.globalAlpha = a * 0.85; g.fillStyle = color;
          g.beginPath(); g.moveTo(bx - ww, by);
          g.quadraticCurveTo(bx - ww * 1.1, by - hh * 0.5, bx + sway, by - hh);
          g.quadraticCurveTo(bx + ww * 1.1, by - hh * 0.5, bx + ww, by);
          g.quadraticCurveTo(bx, by + ww * 0.7, bx - ww, by);
          g.fill();
        }
      }
    });
  };
  // thanh kiếm vàng: lưỡi có sống, chắn kiếm cong khảm ngọc, chuôi quấn
  function blade(x, y, c, alpha) {
    g.save(); g.translate(x, y); g.globalAlpha = alpha; g.shadowColor = '#ffd23f'; g.shadowBlur = 18;
    const grd = g.createLinearGradient(-c * 0.15, 0, c * 0.15, 0);
    grd.addColorStop(0, '#ffe58a'); grd.addColorStop(0.45, '#ffffff'); grd.addColorStop(0.55, '#ffd75e'); grd.addColorStop(1, '#c98a12');
    g.fillStyle = grd; g.beginPath(); g.moveTo(0, c * 0.55); g.lineTo(c * 0.15, c * 0.24); g.lineTo(c * 0.11, -c * 0.55); g.lineTo(-c * 0.11, -c * 0.55); g.lineTo(-c * 0.15, c * 0.24); g.closePath(); g.fill();
    g.shadowBlur = 0; g.strokeStyle = '#fff'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, c * 0.5); g.lineTo(0, -c * 0.5); g.stroke();
    g.fillStyle = '#f2b326'; g.strokeStyle = '#7a4c10'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(-c * 0.38, -c * 0.46); g.quadraticCurveTo(-c * 0.18, -c * 0.72, 0, -c * 0.68); g.quadraticCurveTo(c * 0.18, -c * 0.72, c * 0.38, -c * 0.46); g.quadraticCurveTo(c * 0.16, -c * 0.56, 0, -c * 0.52); g.quadraticCurveTo(-c * 0.16, -c * 0.56, -c * 0.38, -c * 0.46); g.fill(); g.stroke();
    g.fillStyle = '#5b2d8f'; g.fillRect(-c * 0.055, -c * 0.95, c * 0.11, c * 0.28);
    g.fillStyle = '#ffd75e'; g.beginPath(); g.arc(0, -c, c * 0.1, 0, 7); g.fill(); g.stroke();
    g.fillStyle = '#7fe6ff'; g.beginPath(); g.arc(0, -c * 0.61, c * 0.065, 0, 7); g.fill();
    g.restore();
  }
  const SKILL = {
    kim(c, cells, { list, from }) { // kiếm ánh sáng giáng xuống từng viên được rèn
      list.push(sigil(from.x, from.y, c * 1.3, '#ffd23f', 0, 1.1));
      cells.forEach((h, i) => {
        const at = 0.45 + i * 0.14;
        list.push(sigil(h.x, h.y, c * 0.72, '#ffd23f', at - 0.38, 1.1));
        list.push(t => {
          const k = clamp((t - at + 0.24) / 0.24), fade = 1 - clamp((t - at - 0.4) / 0.25);
          if (!k || !fade) return;
          const y = h.y - (1 - k * k) * c * 3 - c * 0.05;
          if (k < 1) for (let j = 3; j > 0; j--) blade(h.x, y - j * c * 0.34, c, 0.18 * (4 - j)); // bóng mờ kéo theo
          blade(h.x, y, c, fade);
        });
        list.push(impact(h.x, h.y, c, '#ffd23f', at));
        list.push(t => { // hai vết chém chéo
          const k = (t - at) / 0.3;
          if (k < 0 || k > 1) return;
          lit(() => {
            g.globalAlpha = 1 - k; g.strokeStyle = '#fff6c4'; g.lineCap = 'round'; g.lineWidth = 5 * (1 - k); g.shadowColor = '#ffd23f'; g.shadowBlur = 12;
            const L = c * 1.2 * ease(clamp(k * 2.5));
            for (const s of [1, -1]) { g.beginPath(); g.moveTo(h.x - L * s * 0.7, h.y - L * 0.7); g.lineTo(h.x + L * s * 0.7, h.y + L * 0.7); g.stroke(); }
          });
        });
        list.push(rise(h.x, h.y, c, ['#fff2a8', '#ffd23f'], at, 9));
      });
    },
    hoa(c, cells, { list, from, foe }) { // cầu lửa gài vào bàn, một quả lao sang địch
      list.push(sigil(from.x, from.y, c * 1.3, '#ff7a1f', 0, 1.1));
      [...cells, foe].forEach((h, i) => {
        const at = 0.55 + i * 0.1, big = i === cells.length ? 1.35 : 1;
        list.push(sigil(h.x, h.y, c * 0.7 * big, '#ff6a1f', at - 0.4, 1.15));
        list.push(fly(from, h, at, 0.45, '#ff6a1f', c * big, (x, y, a) => {
          glow(x, y, c * 0.75 * big, '#ff7a1f', 0.9);
          sprite('bit-meteor', x - Math.cos(a) * c * 0.3, y - Math.sin(a) * c * 0.3, c * 1.35 * big, c * 1.35 * big, a - 0.88, 1);
        }));
        list.push(impact(h.x, h.y, c * big, '#ff6a1f', at));
        list.push(flames(h.x, h.y, c * big, at + 0.02, 0.85));
        list.push(rise(h.x, h.y, c * big, ['#ffd36b', '#ff5a1f', '#fff'], at, 14));
      });
    },
    thuy(c, cells, { list, from, foe }) { // mũi tên nước bắn sang địch, đá hoá nước thì toé sóng
      list.push(sigil(from.x, from.y, c * 1.3, '#4fd2ff', 0, 1.2));
      list.push(sigil(foe.x, foe.y, c * 1.1, '#4fd2ff', 0.25, 1.35));
      for (let i = 0; i < 5; i++) {
        const at = 0.65 + i * 0.11, to = { x: foe.x + (i - 2) * c * 0.15, y: foe.y + (i % 2 - 0.5) * c * 0.36 };
        list.push(fly({ x: from.x + (i % 2) * c * 0.4, y: from.y - i * c * 0.24 }, to, at, 0.48, '#4fd2ff', c, (x, y, a) => {
          g.save(); g.translate(x, y); g.rotate(a); g.shadowColor = '#2fc8ff'; g.shadowBlur = 18; g.lineCap = 'round';
          g.strokeStyle = '#8fe6ff'; g.lineWidth = c * 0.1; g.beginPath(); g.moveTo(-c * 0.9, 0); g.lineTo(0, 0); g.stroke();
          g.strokeStyle = '#eaffff'; g.lineWidth = c * 0.035; g.stroke();
          g.fillStyle = '#eaffff'; g.beginPath(); g.moveTo(c * 0.46, 0); g.quadraticCurveTo(c * 0.08, -c * 0.1, -c * 0.12, -c * 0.27); g.lineTo(c * 0.04, 0); g.lineTo(-c * 0.12, c * 0.27); g.quadraticCurveTo(c * 0.08, c * 0.1, c * 0.46, 0); g.fill();
          g.fillStyle = '#4fd2ff'; // lông đuôi
          for (const s of [1, -1]) { g.beginPath(); g.moveTo(-c * 0.66, 0); g.lineTo(-c * 1.02, s * c * 0.2); g.lineTo(-c * 0.86, 0); g.fill(); }
          g.restore();
        }));
        list.push(impact(to.x, to.y, c * 0.8, '#4fd2ff', at));
      }
      cells.forEach((h, i) => {
        const at = 0.42 + i * 0.13;
        list.push(sigil(h.x, h.y, c * 0.68, '#4fd2ff', at - 0.35, 1.05));
        list.push(impact(h.x, h.y, c * 0.85, '#4fd2ff', at));
        list.push(t => { // vương miện nước bắn lên
          const k = (t - at) / 0.55;
          if (k < 0 || k > 1) return;
          lit(() => {
            g.globalAlpha = 1 - k; g.fillStyle = '#bff1ff'; g.shadowColor = '#2fc8ff'; g.shadowBlur = 8;
            for (let j = 0; j < 9; j++) {
              const q = j / 8 - 0.5, px = h.x + q * c * 1.8 * ease(k), py = h.y + c * 0.25 - Math.sin(k * Math.PI) * c * (1.05 - Math.abs(q));
              g.beginPath(); g.ellipse(px, py, c * 0.055, c * 0.13 * (1 - k * 0.6), q * 1.6, 0, 7); g.fill();
            }
          });
          ring(h.x, h.y + c * 0.3, c * ease(k), '#bff1ff', 14 * (1 - k) + 2, 1, 0.45);
        });
        list.push(rise(h.x, h.y, c, ['#bff1ff', '#4fd2ff'], at, 8, 0.9));
      });
    },
    moc(c, cells, { list, from, foe }) { // dây leo nở hoa ở viên mới rồi quấn lấy địch
      const vine = (h, at, size, life) => t => {
        const k = t - at;
        if (k < 0 || k > life) return;
        const fade = 1 - clamp((k - life + 0.25) / 0.25);
        glow(h.x, h.y, size * 0.6, '#55e83a', 0.5 * fade);
        wave('fx-moc', h.x, h.y + size * 0.5, size * 0.85, size, t + h.x, c * 0.07, ease(clamp(k / 0.3)), fade);
      };
      const bloom = (h, r, at) => t => { // hoa hồng nhạt bung cánh
        const k = (t - at) / 0.75;
        if (k < 0 || k > 1) return;
        g.save(); g.translate(h.x, h.y); g.rotate(k * 1.5); g.globalAlpha = Math.min(1, (1 - k) * 3); g.shadowColor = '#ff9fd0'; g.shadowBlur = 8;
        const R = r * back(clamp(k * 2.2));
        g.fillStyle = '#ffc4e4';
        for (let i = 0; i < 5; i++) { g.rotate(Math.PI * 0.4); g.beginPath(); g.ellipse(0, -R * 0.55, R * 0.3, R * 0.5, 0, 0, 7); g.fill(); }
        g.fillStyle = '#ffe14a'; g.beginPath(); g.arc(0, 0, R * 0.22, 0, 7); g.fill();
        g.restore();
      };
      const leaves = (h, r, at) => t => {
        const k = (t - at) / 0.8;
        if (k < 0 || k > 1) return;
        for (let i = 0; i < 6; i++) {
          const a = i / 6 * Math.PI * 2 + k * 4, d = r * (0.35 + ease(k));
          sprite(i % 2 ? 'bit-leaf1' : 'bit-leaf2', h.x + Math.cos(a) * d, h.y + Math.sin(a) * d * 0.65, c * 0.5, c * 0.38, a + 1.6, Math.min(1, (1 - k) * 2.5));
        }
      };
      list.push(sigil(from.x, from.y, c * 1.3, '#7dff3f', 0, 1.1));
      cells.forEach((h, i) => {
        const at = 0.35 + i * 0.13;
        list.push(sigil(h.x, h.y, c * 0.7, '#7dff3f', at - 0.3, 1.2));
        list.push(vine(h, at, c * 1.55, 1.1), impact(h.x, h.y, c * 0.75, '#7dff3f', at + 0.05), leaves(h, c * 0.75, at), bloom({ x: h.x + c * 0.26, y: h.y - c * 0.3 }, c * 0.3, at + 0.25));
      });
      list.push(sigil(foe.x, foe.y, c * 1.3, '#7dff3f', 0.35, 1.55));
      list.push(fly(from, foe, 0.7, 0.5, '#7dff3f', c, (x, y, a) => { glow(x, y, c * 0.5, '#7dff3f', 0.9); sprite('bit-leaf1', x, y, c * 0.9, c * 0.68, a * 3, 1); }));
      list.push(vine(foe, 0.7, c * 2.5, 1.15), impact(foe.x, foe.y, c * 1.2, '#7dff3f', 0.72), leaves(foe, c * 1.2, 0.7));
      for (const [dx, dy, d] of [[-0.8, -0.5, 0.95], [0.75, 0.2, 1.05], [-0.3, 0.75, 1.15]]) list.push(bloom({ x: foe.x + dx * c, y: foe.y + dy * c }, c * 0.34, d));
    },
    tho(c, cells, { list, from, own }) { // đá tảng trồi lên che viên bài, khiên lục giác quanh mình
      list.push(sigil(from.x, from.y, c * 1.3, '#ffc24a', 0, 1.1));
      cells.forEach((h, i) => {
        const at = 0.42 + i * 0.13;
        list.push(sigil(h.x, h.y + c * 0.3, c * 0.75, '#ffc24a', at - 0.35, 1.1, 0.55));
        list.push(fly(from, { x: h.x, y: h.y + c * 0.3 }, at - 0.1, 0.3, '#ffc24a', c * 0.7, (x, y) => glow(x, y, c * 0.35, '#ffc24a', 0.9)));
        list.push(t => {
          const k = clamp((t - at + 0.2) / 0.2), fade = 1 - clamp((t - at - 0.45) / 0.3);
          if (!k || !fade) return;
          for (const [dx, s, name] of [[-0.34, 0.6, 'bit-rock2'], [0.34, 0.55, 'bit-rock2'], [0, 1.1, 'bit-rock1']]) sprite(name, h.x + dx * c, h.y + (1 - back(k)) * c * 0.9 + (1 - s) * c * 0.4, c * s * k, c * s * 1.1 * k, dx * 0.6, fade);
        });
        list.push(impact(h.x, h.y, c * 0.8, '#ffc24a', at));
        list.push(t => { // bụi đất cuộn hai bên
          const k = (t - at) / 0.6;
          if (k < 0 || k > 1) return;
          g.save(); g.fillStyle = '#c99b63';
          for (let j = 0; j < 8; j++) {
            const side = j % 2 ? 1 : -1, d = (0.3 + (j >> 1) * 0.22) * c * ease(k) * 1.6;
            g.globalAlpha = 0.5 * (1 - k); g.beginPath(); g.arc(h.x + side * d, h.y + c * 0.42 - (j >> 1) * c * 0.06 * k, c * (0.12 + 0.14 * k), 0, 7); g.fill();
          }
          g.restore();
        });
        list.push(rise(h.x, h.y, c, ['#ffe29a', '#ffc24a'], at, 8));
      });
      list.push(t => { // khiên lục giác ghép mảnh hiện lên quanh mặt
        const k = (t - 0.35) / 1.3;
        if (k < 0 || k > 1) return;
        const a = Math.min(1, k * 4, (1 - k) * 3), R = c * 1.35 * back(clamp(k * 2.5));
        glow(own.x, own.y, c * 1.6, '#ffc24a', 0.55 * a);
        lit(() => {
          g.translate(own.x, own.y); g.shadowColor = '#ffc24a'; g.shadowBlur = 14; g.strokeStyle = '#ffe29a'; g.lineJoin = 'round';
          const hex = r => { g.beginPath(); for (let i = 0; i < 6; i++) { const q = i / 3 * Math.PI - Math.PI / 2; g[i ? 'lineTo' : 'moveTo'](Math.cos(q) * r, Math.sin(q) * r); } g.closePath(); };
          g.globalAlpha = a * 0.22; g.fillStyle = '#ffd36b'; hex(R); g.fill();
          g.globalAlpha = a; g.lineWidth = 3.5; hex(R); g.stroke(); g.lineWidth = 1.4; hex(R * 0.72); g.stroke();
          g.beginPath(); for (let i = 0; i < 6; i++) { const q = i / 3 * Math.PI - Math.PI / 2; g.moveTo(Math.cos(q) * R * 0.72, Math.sin(q) * R * 0.72); g.lineTo(Math.cos(q) * R, Math.sin(q) * R); } g.stroke();
          g.globalAlpha = a * 0.8; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, R * 1.18, t * 5, t * 5 + 1.3); g.stroke(); g.beginPath(); g.arc(0, 0, R * 1.18, t * 5 + Math.PI, t * 5 + Math.PI + 1.3); g.stroke();
        });
      });
      list.push(impact(own.x, own.y, c * 1.2, '#ffc24a', 0.55));
    },
  };

  function frame(t) {
    const { list, W, H, veil } = scene;
    g.clearRect(0, 0, W, H);
    const dim = Math.min(clamp(t / 0.12), 1 - clamp((t - T + 0.35) / 0.35));
    g.fillStyle = `rgba(5, 3, 26, ${veil * dim})`; g.fillRect(0, 0, W, H);
    for (const draw of list) draw(t);
  }
  function stop() {
    cancelAnimationFrame(raf);
    cv?.remove();
    scene = cv = null;
  }
  // Dựng cảnh của hệ `id` lên trên bàn chơi `wrap`; bản non (full=false) ít mảnh hơn.
  function canvas(wrap) {
    stop();
    cv = document.createElement('canvas');
    cv.className = 'ultfx';
    cv.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;z-index:7;pointer-events:none';
    const W = innerWidth, H = innerHeight, d = Math.min(2, devicePixelRatio || 1);
    cv.width = W * d; cv.height = H * d;
    g = cv.getContext('2d');
    g.scale(d, d);
    (wrap.closest('section') || document.body).appendChild(cv);
    return { W, H };
  }
  function play(id, wrap, full, shake, cells, cell) {
    stop();
    if (!cells?.length) return;
    const size = canvas(wrap);
    scene = { ...SCENES[id](wrap.getBoundingClientRect(), cell, cells), ...size, veil: 0.3, end: T };
    run(wrap, full, shake);
  }
  function skill(id, wrap, cells, cell, points) {
    const size = canvas(wrap), list = [];
    SKILL[id](cell, cells, { list, ...points });
    scene = { list, hits: [], ...size, veil: 0, end: 2.1 };
    run(wrap, true);
  }
  function run(wrap, full, shake) {
    const mine = scene, start = performance.now(), hits = [...mine.hits].sort((a, b) => a.at - b.at);
    const tick = now => {
      if (scene !== mine) return;
      const t = (now - start) / 1000;
      if (t >= mine.end) return stop();
      while (hits.length && hits[0].at <= t) shake?.(wrap, hits.shift().power * (full ? 1 : 0.6));
      frame(t);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    setTimeout(() => { if (scene === mine) stop(); }, T * 1000 + 300); // tab ẩn thì rAF đứng, vẫn phải dọn
  }
  // dùng khi kiểm tra: dừng hoạt cảnh và vẽ đúng một thời điểm
  const still = t => { if (!scene) return false; cancelAnimationFrame(raf); frame(t); scene = { ...scene }; return true; };
  return { play, skill, stop, still, T };
})();
