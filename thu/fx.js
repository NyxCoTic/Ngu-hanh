// Lớp hiệu ứng phủ toàn màn hình: đá nổ tung, kiếm bay, tuyệt chiêu, rung bàn.
window.FX = (() => {
  const canvas = document.createElement('canvas');
  canvas.id = 'fxc';
  document.body.appendChild(canvas);
  const g = canvas.getContext('2d');
  let W = 0, H = 0;
  function resize() {
    const ratio = Math.min(devicePixelRatio, 1.25); // hiệu ứng nhoè nhẹ không sao, đỡ giật hẳn
    W = innerWidth; H = innerHeight;
    canvas.width = W * ratio; canvas.height = H * ratio;
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
  }
  addEventListener('resize', resize);
  resize();

  const rnd = (a, b) => a + Math.random() * (b - a);
  const mid = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, left: r.left, top: r.top }; };

  /* ---------- bộ máy ---------- */
  let list = [], running = false, last = 0, shake = 0, shaken = null;
  // draw(k, t) với k từ 0 đến 1; end() gọi một lần khi xong.
  function add(dur, draw, end, delay = 0) {
    list.push({ age: -delay, dur, draw, end });
    wake();
  }
  function wake() {
    if (running) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(tick);
  }
  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    g.clearRect(0, 0, W, H);
    const current = list;
    list = [];
    for (const e of current) {
      e.age += dt;
      if (e.age < 0) { list.push(e); continue; }
      const k = Math.min(1, e.age / e.dur);
      g.save();
      e.draw(k, e.age);
      g.restore();
      if (k < 1) list.push(e);
      else e.end?.();
    }
    shake *= Math.pow(0.004, dt);
    if (shaken) {
      shaken.style.transform = shake > 0.4
        ? `translate(${rnd(-shake, shake)}px, ${rnd(-shake, shake)}px) rotate(${rnd(-shake, shake) * 0.12}deg)` : '';
    }
    if (list.length || shake > 0.4) requestAnimationFrame(tick);
    else { running = false; g.clearRect(0, 0, W, H); if (shaken) shaken.style.transform = ''; }
  }
  function quake(el, power) { shaken = el; shake = Math.min(22, Math.max(shake, power)); wake(); }
  function clear() { list = []; shake = 0; if (shaken) shaken.style.transform = ''; g.clearRect(0, 0, W, H); }

  /* ---------- hạt cơ bản ---------- */
  function glow(x, y, r, color, alpha = 1) {
    if (r <= 0) return;
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = alpha;
    g.drawImage(sprite(color), x - r, y - r, r * 2, r * 2);
  }
  const sprites = new Map();
  function sprite(color) {
    let c = sprites.get(color);
    if (c) return c;
    c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.35, color); gr.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    sprites.set(color, c);
    return c;
  }
  function star(x, y, r, rot, color) {
    g.translate(x, y); g.rotate(rot);
    g.fillStyle = color;
    g.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, d = i % 2 ? r * 0.28 : r;
      g.lineTo(Math.cos(a) * d, Math.sin(a) * d);
    }
    g.fill();
  }
  function ring(x, y, max, color, dur = 0.4, delay = 0, width = 7) {
    add(dur, k => {
      g.globalAlpha = 1 - k; g.strokeStyle = color; g.lineWidth = width * (1 - k) + 1;
      g.beginPath(); g.arc(x, y, max * (1 - (1 - k) ** 3), 0, 7); g.stroke();
    }, null, delay);
  }
  // Mảnh vỡ văng ra rồi rơi theo trọng lực.
  function debris(x, y, color, n, speed, size, delay = 0) {
    for (let i = 0; i < n; i++) {
      const a = rnd(0, 7), v = rnd(speed * 0.35, speed), vx = Math.cos(a) * v, vy = Math.sin(a) * v - speed * 0.45;
      const s = rnd(size * 0.5, size), spin = rnd(-14, 14), sharp = i % 3;
      add(rnd(0.45, 0.8), (k, t) => {
        const px = x + vx * t, py = y + vy * t + 700 * t * t;
        g.globalAlpha = 1 - k ** 3;
        if (!sharp) return star(px, py, s * (1 - k * 0.5), spin * t, '#fff');
        g.translate(px, py); g.rotate(spin * t);
        g.fillStyle = color; g.strokeStyle = '#ffffffaa'; g.lineWidth = 1;
        g.beginPath(); g.moveTo(0, -s); g.lineTo(s * 0.7, s * 0.2); g.lineTo(-s * 0.3, s * 0.8); g.closePath(); g.fill(); g.stroke();
      }, null, delay);
    }
  }
  function burst(x, y, color, size = 40, delay = 0, bits = 4) {
    add(0.28, k => glow(x, y, size * (0.5 + k), color, 0.8 * (1 - k)), null, delay);
    debris(x, y, color, bits, size * 5, size * 0.22, delay);
  }

  // Đá trên bàn nổ tung.
  function pieces(els, colorOf) {
    els.forEach((el, i) => {
      const p = mid(el);
      burst(p.x, p.y, colorOf(el), p.w * 0.55, i * 0.012, els.length > 8 ? 2 : 3);
    });
  }
  // Quét sáng cả hàng hoặc cả cột (ghép 4).
  function beam(el, board, horizontal, color) {
    const p = mid(el), b = mid(board);
    add(0.42, k => {
      g.globalCompositeOperation = 'lighter';
      const thick = p.w * 0.55 * (1 - k), len = Math.min(1, k * 3);
      for (const [mul, col, a] of [[1.6, color, 0.5], [0.8, color, 0.9], [0.3, '#ffffff', 1]]) {
        g.globalAlpha = a * (1 - k);
        g.fillStyle = col;
        const t = thick * mul;
        if (horizontal) g.fillRect(p.x - (p.x - b.left) * len, p.y - t / 2, b.w * len, t);
        else g.fillRect(p.x - t / 2, p.y - (p.y - b.top) * len, t, b.h * len);
      }
    });
  }
  // Ghép 5: sét nối từ tâm tới mọi viên cùng màu.
  function chain(from, els, color) {
    const a = mid(from);
    els.forEach((el, i) => { const b = mid(el); bolt(a.x, a.y, b.x, b.y, color, 0.32, i * 0.015, 3); });
    add(0.5, k => glow(a.x, a.y, 70 * Math.sin(k * Math.PI), color));
  }
  function bolt(x1, y1, x2, y2, color, dur = 0.35, delay = 0, width = 5) {
    const pts = Array.from({ length: 9 }, (_, i) => {
      const t = i / 8, j = i === 0 || i === 8 ? 0 : 18;
      return [x1 + (x2 - x1) * t + rnd(-j, j), y1 + (y2 - y1) * t + rnd(-j, j)];
    });
    add(dur, k => {
      if (Math.sin(k * 30) < -0.6) return;
      g.globalCompositeOperation = 'lighter';
      g.lineJoin = 'bevel';
      for (const [w, col] of [[width * 3, color], [width, '#ffffff']]) {
        g.globalAlpha = (1 - k) * (w > width ? 0.6 : 1);
        g.strokeStyle = col; g.lineWidth = w;
        g.beginPath(); pts.forEach(([x, y]) => g.lineTo(x, y)); g.stroke();
      }
    }, null, delay);
  }
  let word = null;
  function words(text, x, y, color, size = 34) {
    text = window.tr?.(text) ?? text;
    list = list.filter(e => e !== word); // chữ mới thay chữ cũ, không đè lên nhau
    add(0.95, k => {
      const pop = k < 0.2 ? k / 0.2 * 1.35 : Math.max(1, 1.35 - (k - 0.2) * 3);
      g.globalAlpha = Math.min(1, (1 - k) * 3);
      g.translate(x, y - k * 34); g.scale(pop, pop); g.rotate(-0.06);
      g.font = `900 ${size}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = '#3a1050'; g.strokeText(text, 0, 0);
      g.lineWidth = 3; g.strokeStyle = '#ffffff'; g.strokeText(text, 0, 0);
      g.fillStyle = color; g.fillText(text, 0, 0);
    });
    word = list[list.length - 1];
  }

  /* ---------- kiếm bay ---------- */
  function sword(size, color) {
    // mũi kiếm hướng theo trục x
    g.fillStyle = '#f4fbff'; g.strokeStyle = color; g.lineWidth = 2;
    g.beginPath(); g.moveTo(size, 0); g.lineTo(size * 0.68, -size * 0.13); g.lineTo(-size * 0.3, -size * 0.11);
    g.lineTo(-size * 0.3, size * 0.11); g.lineTo(size * 0.68, size * 0.13); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = color; g.fillRect(-size * 0.3, -size * 0.045, size * 0.95, size * 0.09);
    g.fillStyle = '#ffd23f';
    g.fillRect(-size * 0.4, -size * 0.3, size * 0.11, size * 0.6);
    g.fillRect(-size * 0.68, -size * 0.07, size * 0.3, size * 0.14);
    g.beginPath(); g.arc(-size * 0.72, 0, size * 0.11, 0, 7); g.fill();
  }
  // n thanh kiếm từ các điểm `from` lao vào phần tử `target`; onHit gọi khi thanh đầu chạm đích.
  let volley = 0;
  function swords(from, target, color, n, size, onHit) {
    const to = mid(target);
    let struck = false;
    // nổ dây chuyền thì không chồng cả đàn kiếm lên nhau: đợt sau sát đợt trước chỉ bay một thanh
    const now = performance.now();
    if (now - volley < 700) n = 1;
    volley = now;
    for (let i = 0; i < n; i++) {
      const a = from[i % from.length];
      const end = { x: to.x + rnd(-22, 22), y: to.y + rnd(-22, 18) };
      // bay vòng ra ngoài rồi bổ vào đích
      const c = { x: (a.x + end.x) / 2 + rnd(-150, 150), y: Math.min(a.y, end.y) + rnd(-130, 40) };
      const at = t => ({ x: (1 - t) ** 2 * a.x + 2 * (1 - t) * t * c.x + t * t * end.x, y: (1 - t) ** 2 * a.y + 2 * (1 - t) * t * c.y + t * t * end.y });
      add(0.5, k => {
        const t = k < 0.25 ? k * 0.3 : 0.075 + ((k - 0.25) / 0.75) ** 2 * 0.925; // khựng lại rồi phóng
        const p = at(t), q = at(Math.min(1, t + 0.02)), o = at(Math.max(0, t - 0.02));
        const angle = Math.atan2(q.y - o.y, q.x - o.x);
        for (let j = 1; j <= 2; j++) { const s = at(Math.max(0, t - j * 0.05)); g.save(); glow(s.x, s.y, size * 0.3 * (1 - j / 4), color, 0.4); g.restore(); }
        g.translate(p.x, p.y); g.rotate(angle);
        sword(size * Math.min(1, 0.4 + k * 3), color);
      }, () => {
        debris(end.x, end.y, color, 5, size * 4.5, size * 0.2); // không dùng burst: quầng tròn lộ trên khung vuông
        add(0.3, k => { g.globalAlpha = 1 - k; g.translate(end.x, end.y); g.rotate(rnd(-0.03, 0.03) + (end.x > a.x ? -0.5 : 0.5)); g.strokeStyle = '#ff2d2d'; g.lineWidth = 6 * (1 - k); g.beginPath(); g.moveTo(-size, -size * 0.6); g.lineTo(size, size * 0.6); g.stroke(); });
        if (!struck) { struck = true; onHit?.(); }
      }, i * 0.07);
    }
  }

  function shield(target) {
    const p = mid(target), r = p.w * 0.75;
    add(0.8, k => {
      g.translate(p.x, p.y);
      g.globalAlpha = 1 - k ** 2;
      g.strokeStyle = '#bfe9ff'; g.fillStyle = 'rgba(111,200,255,.28)'; g.lineWidth = 4;
      const s = r * Math.min(1, k * 7);
      g.beginPath();
      for (let i = 0; i < 6; i++) g.lineTo(Math.cos(i * Math.PI / 3 - Math.PI / 2) * s, Math.sin(i * Math.PI / 3 - Math.PI / 2) * s);
      g.closePath(); g.fill(); g.stroke();
    });
    ring(p.x, p.y, r * 1.6, '#bfe9ff', 0.5);
  }
  function sparkles(target, color) {
    const p = mid(target);
    for (let i = 0; i < 6; i++) {
      const x = p.x + rnd(-p.w / 2, p.w / 2), y = p.y + rnd(0, p.h / 2);
      add(rnd(0.5, 0.9), k => { g.globalAlpha = Math.sin(k * Math.PI); star(x, y - k * 60, 8, k * 4, color); }, null, i * 0.04);
    }
  }
  // Hai viên ngọc hệ bay đổi chỗ cho nhau.
  function exchange(a, b, colorA, colorB) {
    for (const [from, to, color, side] of [[a, b, colorA, -1], [b, a, colorB, 1]]) {
      const p = mid(from), q = mid(to);
      add(1, k => {
        for (let j = 0; j < 8; j++) {
          const t = Math.max(0, k - j * 0.025);
          g.save(); glow(p.x + (q.x - p.x) * t, p.y + Math.sin(t * Math.PI) * 90 * side, 30 - j * 3, color, 1 - j / 9); g.restore();
        }
      }, () => burst(q.x, q.y, color, 60));
    }
  }

  /* ---------- tuyệt chiêu: diễn ngay trên bàn đá ---------- */
  const ULT = {
    kim(b, board) {
      for (let i = 0; i < 9; i++) {
        const x = b.left + rnd(0.08, 0.92) * b.w, y = b.top + rnd(0.35, 0.95) * b.h, d = i * 0.1;
        bolt(x + rnd(-60, 60), -20, x, y, '#ffd21a', 0.34, d, 6);
        burst(x, y, '#ffd21a', 46, d);
        add(0.01, () => {}, () => quake(board, 13), d);
      }
    },
    hoa(b, board) {
      for (let i = 0; i < 13; i++) {
        const x = b.left + rnd(0.06, 0.94) * b.w, y = b.top + rnd(0.1, 0.92) * b.h, sx = x + rnd(120, 240), sy = y - rnd(420, 560);
        add(0.45, k => {
          const e = k * k;
          for (let j = 9; j >= 0; j--) {
            const t = Math.max(0, e - j * 0.028);
            g.save(); glow(sx + (x - sx) * t, sy + (y - sy) * t, 24 - j * 2, j < 2 ? '#ffd23f' : '#ff4a12', 1 - j / 11); g.restore();
          }
        }, () => { burst(x, y, '#ff6a1f', 62); debris(x, y, '#7a2a10', 6, 320, 10); quake(board, 16); }, i * 0.085);
      }
    },
    thuy(b, board) {
      add(1.5, (k, t) => {
        const cx = b.left - 80 + (b.w + 160) * k;
        g.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 18; i++) {
          const y = b.top + b.h - i * b.h / 17, r = 22 + i * 6;
          g.globalAlpha = 0.75 * Math.min(1, (1 - k) * 4);
          g.strokeStyle = i % 3 ? '#35b8ff' : '#e8fbff'; g.lineWidth = 7;
          const a = t * (16 - i * 0.4) + i;
          g.beginPath(); g.ellipse(cx + Math.sin(t * 8 + i * 0.6) * 12, y, r, r * 0.28, 0, a, a + 4.4); g.stroke();
        }
        if (Math.random() < 0.6) debris(cx + rnd(-60, 60), b.top + rnd(0, b.h), '#9fe4ff', 2, 260, 8);
      });
      quake(board, 12);
      add(0.01, () => {}, () => quake(board, 12), 0.6);
    },
    moc(b, board) {
      for (let i = 0; i < 6; i++) {
        const x = b.left + (i + 0.5) * b.w / 6, amp = rnd(24, 40) * (i % 2 ? 1 : -1);
        const point = t => [x + Math.sin(t * 7 + i) * amp * (1 - t * 0.3), b.top + b.h + 20 - t * (b.h + 30)];
        add(1.6, k => {
          const grow = Math.min(1, k / 0.45);
          g.globalAlpha = Math.min(1, (1 - k) * 4);
          g.lineCap = 'round';
          for (const [w, col] of [[15, '#4a2f14'], [8, '#3fbf5a']]) {
            g.strokeStyle = col; g.lineWidth = w;
            g.beginPath(); for (let t = 0; t <= grow; t += 0.04) g.lineTo(...point(t)); g.stroke();
          }
          g.fillStyle = '#7dea6a';
          for (let t = 0.12; t < grow; t += 0.16) {
            const [px, py] = point(t);
            g.beginPath(); g.ellipse(px + 11, py, 12, 6, -0.6, 0, 7); g.fill();
          }
        }, null, i * 0.05);
        burst(x, b.top + b.h * rnd(0.2, 0.8), '#5fe06a', 40, 0.55 + i * 0.05);
      }
      add(0.01, () => {}, () => quake(board, 14), 0.6);
    },
    tho(b, board) {
      const x = b.left + b.w / 2, floor = b.top + b.h;
      let hit = false;
      add(1.4, k => {
        const fall = Math.min(1, k / 0.35) ** 2, y = -200 + (floor + 200) * fall;
        g.globalAlpha = Math.min(1, (1 - k) * 3);
        g.translate(x, y);
        g.scale(b.w / 200, b.w / 200);
        g.fillStyle = '#9a6e3e'; g.strokeStyle = '#3d2712'; g.lineWidth = 3;
        g.beginPath(); [[-100, 0], [-72, -70], [-48, -58], [0, -150], [34, -86], [60, -104], [100, 0]].forEach(([px, py]) => g.lineTo(px, py)); g.closePath(); g.fill(); g.stroke();
        g.fillStyle = '#f4dfbf';
        g.beginPath(); [[0, -150], [20, -112], [6, -118], [-6, -104], [-20, -114]].forEach(([px, py]) => g.lineTo(px, py)); g.closePath(); g.fill();
        if (fall === 1 && !hit) {
          hit = true;
          quake(board, 22);
          for (let i = 0; i < 9; i++) burst(b.left + i * b.w / 8, floor - rnd(0, 60), '#d9a86a', 46);
          debris(x, floor - 20, '#8a6238', 36, 520, 16);
          ring(x, floor, b.w * 0.8, '#ffd98a', 0.6, 0, 14);
        }
      });
    },
  };
  const ult = (id, board) => ULT[id](mid(board), board);

  return { bolt, add, clear, quake, burst, pieces, beam, chain, words, swords, shield, sparkles, exchange, ult, mid, ring };
})();
