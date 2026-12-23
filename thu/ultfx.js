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

  const SCENES = {
    kim(R, n) {
      const S = R.width, floor = R.top + R.height * 0.9, list = [], hits = [];
      const strikes = Array.from({ length: n(6) }, (_, i) => ({ at: 0.05 + i * 0.12, x: R.left + S * rnd(0.08, 0.92), y: R.top + R.height * rnd(0.35, 0.95), w: rnd(4, 7) }));
      strikes.push({ at: 0.85, x: R.left + S / 2, y: floor, w: 14, big: true });
      for (const s of strikes) {
        const hit = boom(s.x, s.y, S * (s.big ? 0.5 : 0.16), '#ffd23f', s.at);
        const life = s.big ? 0.55 : 0.2;
        list.push(t => {
          const k = (t - s.at) / life;
          if (k >= 0 && k <= 1 && Math.floor(t * 28) % 4 !== 3) {
            lightning(s.x + rnd(-30, 30), 0, s.x, s.y, s.w * (1 - k * 0.6), 1 - k * k);
            if (s.big) sprite('fx-kim', s.x, s.y - S * 0.55, S * 1.15, S * 1.2, 0, 0.9 * (1 - k), true);
          }
          hit(t);
        });
        hits.push({ at: s.at, power: s.big ? 18 : 6 });
      }
      return { list, hits };
    },
    hoa(R, n) {
      const S = R.width, list = [], hits = [], ux = 0.64, uy = 0.77; // hướng bay khớp với đuôi lửa trong ảnh
      const fall = (at, x, y, size, dur) => {
        const dist = S * 1.25, x0 = x - ux * dist, y0 = y - uy * dist;
        const embers = Array.from({ length: n(22) }, () => [rnd(0, 1), rnd(-1, 1), rnd(-1, 1), rnd(2, 6)]);
        list.push(t => {
          const k = (t - at) / dur;
          if (k < 0 || k > 1.9) return;
          g.save(); g.globalCompositeOperation = 'lighter';
          for (const [born, dx, dy, r] of embers) { // tàn lửa rớt lại dọc đường bay
            const age = k - born;
            if (age < 0 || age > 0.6) continue;
            const p = born * born;
            g.globalAlpha = 1 - age / 0.6;
            g.fillStyle = age < 0.2 ? '#ffd36b' : '#ff5a1f';
            g.beginPath(); g.arc(x0 + (x - x0) * p + dx * size * (0.1 + age), y0 + (y - y0) * p + dy * size * (0.1 + age) - age * 40, r * (1 - age), 0, 7); g.fill();
          }
          g.restore();
          if (k > 1) return;
          const p = k * k, px = x0 + (x - x0) * p, py = y0 + (y - y0) * p;
          glow(px, py, size * 0.55, '#ff7a1f', 0.7);
          sprite('bit-meteor', px - ux * size * 0.2, py - uy * size * 0.2, size * (1 + 0.08 * Math.sin(t * 40)), size, 0, 1);
        });
        list.push(boom(x, y, size * 0.75, '#ff7a1f', at + dur));
        hits.push({ at: at + dur, power: size > S * 0.4 ? 20 : 7 });
      };
      for (let i = 0; i < n(12); i++) fall(i * 0.075, R.left + S * rnd(0.1, 1), R.top + R.height * rnd(0.25, 0.95), S * rnd(0.17, 0.3), rnd(0.38, 0.5));
      fall(0.55, R.left + S * 0.55, R.top + R.height * 0.72, S * 0.75, 0.55);
      return { list, hits };
    },
    thuy(R, n) {
      const S = R.width, floor = R.top + R.height, list = [];
      const drops = Array.from({ length: n(60) }, () => ({ a: rnd(0, 7), h: rnd(0, 1), r: rnd(0.25, 0.62), v: rnd(7, 13), s: rnd(2, 6) }));
      list.push(t => {
        const k = clamp(t / 1.55), grow = ease(clamp(t / 0.4)), fade = 1 - clamp((t - 1.45) / 0.3);
        const x = R.left + S * (0.5 + 0.34 * Math.sin(k * Math.PI * 2.2 - Math.PI / 2) * (1 - k * 0.4));
        const w = S * (0.55 + 0.35 * k), h = R.height * 1.1;
        const orbit = front => {
          g.save(); g.globalCompositeOperation = 'lighter';
          for (const d of drops) {
            const a = d.a + t * d.v, up = (d.h + t * 0.55) % 1;
            if ((Math.sin(a) > 0) !== front) continue;
            const rad = w * d.r * (0.35 + up * 0.75);
            g.globalAlpha = fade * grow * (front ? 0.95 : 0.45);
            g.fillStyle = d.s > 4 ? '#eaffff' : '#4fd2ff';
            g.beginPath(); g.ellipse(x + Math.cos(a) * rad, floor - up * h + Math.sin(a) * rad * 0.22, d.s * 2.4, d.s * 0.8, -Math.cos(a) * 0.5, 0, 7); g.fill();
          }
          g.restore();
        };
        ring(x, floor - 12, w * 0.55 * grow, '#7fe0ff', 4, fade * 0.8, 0.22);
        orbit(false);
        wave('fx-thuy', x, floor + 14, w, h * grow, t, S * 0.055, 1, fade);
        orbit(true);
      });
      list.push(boom(R.left + S / 2, floor - R.height * 0.35, S * 0.55, '#4fd2ff', 1.05));
      return { list, hits: [0.25, 0.55, 0.85, 1.05].map(at => ({ at, power: at > 1 ? 16 : 6 })) };
    },
    moc(R, n) {
      const S = R.width, floor = R.top + R.height, list = [];
      const vine = (at, x, w, h) => list.push(t => {
        const grow = ease(clamp((t - at) / 0.38)), fade = 1 - clamp((t - 1.5) / 0.35);
        if (t < at) return;
        glow(x, floor, w * 0.55, '#55e83a', 0.55 * fade);
        wave('fx-moc', x, floor + 8, w, h, t + at * 3, S * 0.022, grow, fade);
      });
      vine(0.05, R.left + S * 0.14, S * 0.42, R.height * 0.62);
      vine(0.17, R.left + S * 0.86, S * 0.42, R.height * 0.66);
      vine(0.3, R.left + S * 0.32, S * 0.38, R.height * 0.5);
      vine(0.4, R.left + S * 0.7, S * 0.38, R.height * 0.54);
      vine(0.6, R.left + S * 0.5, S * 0.95, R.height * 1.12);
      const leaves = Array.from({ length: n(38) }, (_, i) => ({ at: rnd(0, 0.9), a: rnd(0, 7), r: rnd(0.15, 0.6), v: rnd(3, 6), s: rnd(0.07, 0.15) * S, spin: rnd(-7, 7), name: i % 2 ? 'bit-leaf1' : 'bit-leaf2' }));
      list.push(t => {
        for (const l of leaves) {
          const k = t - l.at;
          if (k < 0 || k > 1.1) continue;
          const a = l.a + k * l.v, rad = S * l.r * ease(clamp(k / 0.5));
          sprite(l.name, R.left + S / 2 + Math.cos(a) * rad, floor - R.height * 0.95 * k + Math.sin(a) * rad * 0.35, l.s, l.s * (0.55 + 0.45 * Math.abs(Math.cos(t * 9 + l.a))), l.spin * k, clamp((1.1 - k) / 0.3));
        }
      });
      list.push(boom(R.left + S / 2, floor - R.height * 0.45, S * 0.5, '#7dff3f', 0.95));
      return { list, hits: [0.1, 0.35, 0.6, 0.95].map(at => ({ at, power: at > 0.9 ? 15 : 7 })) };
    },
    tho(R, n) {
      const S = R.width, floor = R.top + R.height * 0.96, list = [], slam = 0.62;
      const cracks = Array.from({ length: 9 }, (_, i) => {
        const a = i / 9 * Math.PI * 2 + rnd(-0.2, 0.2);
        return Array.from({ length: 7 }, (_, j) => [Math.cos(a) * j * S * 0.11 + rnd(-12, 12) * Math.min(1, j), Math.sin(a) * j * S * 0.038 + rnd(-6, 6) * Math.min(1, j)]);
      });
      list.push(t => { // đất nứt toác, ánh vàng chạy trong khe
        const k = clamp((t - slam) / 0.22), fade = 1 - clamp((t - 1.45) / 0.4);
        if (!k || !fade) return;
        g.save(); g.translate(R.left + S / 2, floor); g.globalAlpha = fade; g.globalCompositeOperation = 'lighter'; g.lineJoin = 'round'; g.shadowColor = '#ffae1f'; g.shadowBlur = 16;
        for (const c of cracks) {
          g.strokeStyle = '#ffd05a'; g.lineWidth = 5;
          g.beginPath(); c.slice(0, 1 + Math.ceil(k * (c.length - 1))).forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke();
        }
        g.restore();
      });
      const erupt = (at, count, power) => Array.from({ length: count }, (_, i) => ({ at: at + rnd(0, 0.1), x: R.left + S * rnd(0.05, 0.95), vx: rnd(-170, 170), vy: -rnd(0.5, 1) * power, s: rnd(0.08, 0.2) * S, spin: rnd(-9, 9), name: i % 2 ? 'bit-rock1' : 'bit-rock2' }));
      const rocks = [...erupt(0.02, n(12), R.height * 2), ...erupt(slam, n(24), R.height * 2.8)];
      const drawRocks = front => t => rocks.forEach((r, i) => {
        const k = t - r.at;
        if (i % 2 !== front || k < 0 || k > 1.2) return;
        sprite(r.name, r.x + r.vx * k, floor + r.vy * k + R.height * 2.6 * k * k, r.s, r.s * 1.15, r.spin * k, clamp((1.2 - k) / 0.25));
      });
      list.push(drawRocks(0));
      list.push(t => {
        const k = clamp((t - slam + 0.16) / 0.26), fade = 1 - clamp((t - 1.5) / 0.35);
        if (!k) return;
        const w = S * 1.08, h = R.height * 1.12 * back(k);
        glow(R.left + S / 2, floor, S * 0.7, '#ffae1f', 0.6 * fade);
        sprite('fx-tho', R.left + S / 2 + (t > slam && t < slam + 0.35 ? rnd(-7, 7) : 0), floor - h * 0.44, w, h, 0, fade);
      });
      list.push(drawRocks(1));
      for (let i = -3; i <= 3; i++) list.push(sparks(R.left + S * (0.5 + i * 0.14), floor, '#ffcf6b', n(10), S * 1.6, slam + Math.abs(i) * 0.03, 0.7, 700));
      list.push(t => { const k = clamp((t - slam) / 0.5); if (k && k < 1) { ring(R.left + S / 2, floor, S * 0.9 * ease(k), '#ffe29a', 14 * (1 - k) + 2, 1 - k, 0.3); glow(R.left + S / 2, floor, S * 0.6, '#ffc24a', (1 - k) * 0.8); } });
      return { list, hits: [{ at: 0.05, power: 8 }, { at: slam, power: 22 }, { at: slam + 0.2, power: 12 }] };
    },
  };

  function frame(t) {
    const { list, W, H } = scene;
    g.clearRect(0, 0, W, H);
    const dim = Math.min(clamp(t / 0.12), 1 - clamp((t - T + 0.35) / 0.35));
    g.fillStyle = `rgba(5, 3, 26, ${0.62 * dim})`; g.fillRect(0, 0, W, H);
    for (const draw of list) draw(t);
  }
  function stop() {
    cancelAnimationFrame(raf);
    cv?.remove();
    scene = cv = null;
  }
  // Dựng cảnh của hệ `id` lên trên bàn chơi `wrap`; bản non (full=false) ít mảnh hơn.
  function play(id, wrap, full, shake) {
    stop();
    cv = document.createElement('canvas');
    cv.className = 'ultfx';
    cv.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;z-index:7;pointer-events:none';
    const W = innerWidth, H = innerHeight, d = Math.min(2, devicePixelRatio || 1);
    cv.width = W * d; cv.height = H * d;
    g = cv.getContext('2d');
    g.scale(d, d);
    (wrap.closest('section') || document.body).appendChild(cv);
    const made = SCENES[id](wrap.getBoundingClientRect(), count => Math.max(1, Math.round(count * (full ? 1 : 0.55))));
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
