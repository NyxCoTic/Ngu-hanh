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

  function frame(t) {
    const { list, W, H } = scene;
    g.clearRect(0, 0, W, H);
    const dim = Math.min(clamp(t / 0.12), 1 - clamp((t - T + 0.35) / 0.35));
    g.fillStyle = `rgba(5, 3, 26, ${0.3 * dim})`; g.fillRect(0, 0, W, H);
    for (const draw of list) draw(t);
  }
  function stop() {
    cancelAnimationFrame(raf);
    cv?.remove();
    scene = cv = null;
  }
  // Dựng cảnh của hệ `id` lên trên bàn chơi `wrap`; bản non (full=false) ít mảnh hơn.
  function play(id, wrap, full, shake, cells, cell) {
    stop();
    if (!cells?.length) return;
    cv = document.createElement('canvas');
    cv.className = 'ultfx';
    cv.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;z-index:7;pointer-events:none';
    const W = innerWidth, H = innerHeight, d = Math.min(2, devicePixelRatio || 1);
    cv.width = W * d; cv.height = H * d;
    g = cv.getContext('2d');
    g.scale(d, d);
    (wrap.closest('section') || document.body).appendChild(cv);
    const made = SCENES[id](wrap.getBoundingClientRect(), cell, cells);
    scene = { ...made, W, H };
    const mine = scene, start = performance.now(), hits = [...made.hits].sort((a, b) => a.at - b.at);
    const tick = now => {
      if (scene !== mine) return;
      const t = (now - start) / 1000;
      if (t >= T) return stop();
      while (hits.length && hits[0].at <= t) shake?.(wrap, hits.shift().power * (full ? 1 : 0.6));
      frame(t);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    setTimeout(() => { if (scene === mine) stop(); }, T * 1000 + 300); // tab ẩn thì rAF đứng, vẫn phải dọn
  }
  // dùng khi kiểm tra: dừng hoạt cảnh và vẽ đúng một thời điểm
  const still = t => { if (!scene) return false; cancelAnimationFrame(raf); frame(t); scene = { ...scene }; return true; };
  return { play, stop, still, T };
})();
