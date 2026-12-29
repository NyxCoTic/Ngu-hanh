// Lớp hiệu ứng vẽ bằng PixiJS (card đồ hoạ). Cùng các hàm với fx.js và thay window.FX khi sẵn sàng;
// máy không chạy được WebGL, hoặc mở trang với ?fx=cu, thì vẫn dùng fx.js như cũ.
(() => {
  const OLD = window.FX;
  if (!OLD || /[?&]fx=cu\b/.test(window.location.search)) return;

  const tag = document.createElement('script');
  tag.src = 'pixi.min.js?v=8.24.0';
  tag.onload = () => boot().catch(err => console.warn('Không bật được PixiJS, dùng hiệu ứng cũ:', err));
  document.head.appendChild(tag);

  async function boot() {
    const P = window.PIXI;
    const app = new P.Application();
    await app.init({
      preference: 'webgl', backgroundAlpha: 0, antialias: true, autoStart: false, autoDensity: true,
      resolution: Math.min(devicePixelRatio, 1.5), width: innerWidth, height: innerHeight,
    });
    const canvas = app.canvas, stage = app.stage;
    canvas.id = 'fxp';
    // không ghi đè cssText: PixiJS đã đặt chiều rộng/cao CSS của canvas trong đó
    Object.assign(canvas.style, { position: 'fixed', left: 0, top: 0, pointerEvents: 'none', zIndex: 8 });
    document.body.appendChild(canvas);
    addEventListener('resize', () => { app.renderer.resize(innerWidth, innerHeight); app.render(); });

    const rnd = (a, b) => a + Math.random() * (b - a);
    const mid = OLD.mid;

    /* ---------- bộ máy ---------- */
    let list = [], running = false, last = 0, shake = 0, shaken = null;
    const drop = o => { if (o && !o.destroyed) o.destroy({ children: true, context: true }); };
    // obj hiện ra khi hết delay; step(k, t) với k từ 0 đến 1; end() gọi một lần khi xong.
    function add(dur, obj, step, end, delay = 0) {
      if (obj) { obj.visible = false; stage.addChild(obj); }
      list.push({ age: -delay, dur, obj, step, end });
      wake();
    }
    const later = (delay, fn) => add(0.01, null, null, fn, delay);
    function wake() {
      if (running) return;
      running = true;
      last = performance.now();
      requestAnimationFrame(tick);
    }
    function tick(now) {
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      const current = list;
      list = [];
      for (const e of current) {
        if (e.dead) continue;
        e.age += dt;
        if (e.age < 0) { list.push(e); continue; }
        const k = Math.min(1, e.age / e.dur);
        if (e.obj) e.obj.visible = true;
        e.step?.(k, e.age);
        if (k < 1) list.push(e);
        else { drop(e.obj); e.end?.(); }
      }
      shake *= Math.pow(0.004, dt);
      if (shaken) {
        shaken.style.transform = shake > 0.4
          ? `translate(${rnd(-shake, shake)}px, ${rnd(-shake, shake)}px) rotate(${rnd(-shake, shake) * 0.12}deg)` : '';
      }
      app.render();
      if (list.length || shake > 0.4) requestAnimationFrame(tick);
      else running = false;
    }
    function quake(el, power) { shaken = el; shake = Math.min(22, Math.max(shake, power)); wake(); }
    function clear() {
      for (const e of list) { e.dead = true; drop(e.obj); }
      list = []; shake = 0;
      if (shaken) shaken.style.transform = '';
      for (const o of stage.removeChildren()) drop(o);
      app.render();
    }

    /* ---------- hình mẫu dùng chung, vẽ một lần rồi nhuộm màu ---------- */
    function paint(size, draw) {
      const c = document.createElement('canvas');
      c.width = c.height = size;
      draw(c.getContext('2d'), size / 2);
      return P.Texture.from(c);
    }
    const poly = (x, pts) => { x.beginPath(); pts.forEach(([a, b]) => x.lineTo(a, b)); x.closePath(); };
    const STAR = paint(64, (x, m) => {
      x.fillStyle = '#fff';
      poly(x, Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4, d = i % 2 ? m * 0.24 : m; return [m + Math.cos(a) * d, m + Math.sin(a) * d]; }));
      x.fill();
    });
    const SHARD = paint(64, x => {
      x.fillStyle = '#fff'; x.strokeStyle = '#ffffff'; x.lineWidth = 3;
      poly(x, [[32, 3], [55, 38], [23, 58]]); x.fill(); x.stroke();
    });
    const glows = new Map();
    function glowTexture(color) {
      let t = glows.get(color);
      if (!t) {
        t = paint(128, (x, m) => {
          const gr = x.createRadialGradient(m, m, 0, m, m, m);
          gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.35, color); gr.addColorStop(1, 'rgba(0,0,0,0)');
          x.fillStyle = gr; x.fillRect(0, 0, m * 2, m * 2);
        });
        glows.set(color, t);
      }
      return t;
    }
    function sprite(texture, tint = 0xffffff, light = false) {
      const s = new P.Sprite(texture);
      s.anchor.set(0.5);
      s.tint = tint;
      if (light) s.blendMode = 'add';
      return s;
    }
    const glow = color => sprite(glowTexture(color), 0xffffff, true);
    const at = (o, x, y, size) => { o.position.set(x, y); if (size !== undefined) o.width = o.height = Math.max(0, size); return o; };
    const shape = light => { const g = new P.Graphics(); if (light) g.blendMode = 'add'; return g; };
    const flat = pts => pts.flat();

    /* ---------- hạt cơ bản ---------- */
    function flash(x, y, r, color, dur = 0.28, delay = 0, alpha = 0.85) {
      const s = glow(color);
      add(dur, s, k => { at(s, x, y, r * 2 * (0.5 + k)); s.alpha = alpha * (1 - k); }, null, delay);
    }
    // Sóng là một quầng sáng mềm: viền ngoài gắt, đuôi phía trong tan dần (không phải nét tròn đặc).
    const waves = new Map();
    function waveTexture(color) {
      let t = waves.get(color);
      if (!t) {
        t = paint(256, (x, m) => {
          const band = (stops, paintColor) => {
            const gr = x.createRadialGradient(m, m, 0, m, m, m);
            stops.forEach(([at, a]) => gr.addColorStop(at, a ? paintColor : 'rgba(0,0,0,0)'));
            x.fillStyle = gr; x.fillRect(0, 0, m * 2, m * 2);
          };
          x.globalAlpha = 0.55; band([[0, 0], [0.5, 0], [0.9, 1], [1, 0]], color);
          x.globalAlpha = 0.9; band([[0, 0], [0.82, 0], [0.91, 1], [0.98, 0]], color);
          x.globalAlpha = 1; band([[0, 0], [0.885, 0], [0.915, 1], [0.945, 0]], '#ffffff');
          // vết đứt ngẫu nhiên để vòng không đều như vẽ bằng com-pa
          x.globalCompositeOperation = 'destination-out';
          for (let i = 0; i < 46; i++) {
            const a = rnd(0, 7), w = rnd(0.015, 0.09);
            x.globalAlpha = rnd(0.25, 0.7);
            x.beginPath(); x.moveTo(m, m); x.arc(m, m, m, a, a + w); x.fill();
          }
        });
        waves.set(color, t);
      }
      return t;
    }
    function ring(x, y, max, color, dur = 0.4, delay = 0) {
      const s = sprite(waveTexture(color), 0xffffff, true);
      s.rotation = rnd(0, 7);
      add(dur, s, k => {
        at(s, x, y, max * 2.2 * (0.12 + 0.88 * (1 - (1 - k) ** 4)));
        s.alpha = (1 - k) ** 1.4;
      }, null, delay);
    }
    // Gợn nước lúc chiêu giáng xuống: chỉ vài viền sáng rất mờ, phần méo là do bàn đá tự gợn.
    function shock(x, y, r) {
      for (let i = 0; i < 3; i++) {
        const s = sprite(waveTexture('#cfe8ff'), 0xffffff, true);
        add(0.75, s, k => {
          at(s, x, y, r * 2.4 * (0.08 + 0.92 * (1 - (1 - k) ** 2)));
          s.alpha = (0.2 - i * 0.045) * (1 - k);
        }, null, i * 0.14);
      }
    }
    // Mảnh vỡ văng ra rồi rơi theo trọng lực.
    function debris(x, y, color, n, speed, size, delay = 0) {
      for (let i = 0; i < n; i++) {
        const a = rnd(0, 7), v = rnd(speed * 0.35, speed), vx = Math.cos(a) * v, vy = Math.sin(a) * v - speed * 0.45;
        const s = rnd(size * 0.5, size), spin = rnd(-14, 14), sharp = i % 3;
        const o = sprite(sharp ? SHARD : STAR, sharp ? color : 0xffffff, !sharp);
        add(rnd(0.45, 0.8), o, (k, t) => {
          at(o, x + vx * t, y + vy * t + 700 * t * t, s * 2 * (1 - k * 0.5));
          o.rotation = spin * t;
          o.alpha = 1 - k ** 3;
        }, null, delay);
      }
    }
    // Tia lửa vụn bắn nhanh, kéo dài theo hướng bay.
    function sparks(x, y, color, n, speed, delay = 0) {
      for (let i = 0; i < n; i++) {
        const a = rnd(0, 7), v = rnd(speed * 0.5, speed * 1.4), o = glow(color);
        o.rotation = a;
        add(rnd(0.22, 0.42), o, (k, t) => {
          const d = v * t * (1 - k * 0.45);
          o.position.set(x + Math.cos(a) * d, y + Math.sin(a) * d + 300 * t * t);
          o.width = 30 * (1 - k) + 2; o.height = 7 * (1 - k) + 1;
        }, null, delay);
      }
    }
    function burst(x, y, color, size = 40, delay = 0, bits = 4) {
      flash(x, y, size * 1.15, color, 0.3, delay);
      flash(x, y, size * 0.6, '#ffffff', 0.16, delay);
      debris(x, y, color, bits + 1, size * 5, size * 0.22, delay);
      sparks(x, y, color, bits + 1, size * 7, delay);
    }
    // Đá trên bàn nổ tung.
    function pieces(els, colorOf) {
      els.forEach((el, i) => {
        const p = mid(el), color = colorOf(el);
        burst(p.x, p.y, color, p.w * 0.55, i * 0.012, els.length > 8 ? 2 : 3);
        if (els.length <= 8) ring(p.x, p.y, p.w * 0.75, color, 0.32, i * 0.012, 4);
      });
    }
    // Quét sáng cả hàng hoặc cả cột (ghép 4).
    function beam(el, board, horizontal, color) {
      const p = mid(el), b = mid(board), g = shape(true);
      add(0.42, g, k => {
        const thick = p.w * 0.6 * (1 - k), len = Math.min(1, k * 3);
        g.clear();
        for (const [mul, col, a] of [[1.6, color, 0.45], [0.8, color, 0.9], [0.3, '#ffffff', 1]]) {
          const t = thick * mul;
          if (horizontal) g.rect(p.x - (p.x - b.left) * len, p.y - t / 2, b.w * len, t);
          else g.rect(p.x - t / 2, p.y - (p.y - b.top) * len, t, b.h * len);
          g.fill({ color: col, alpha: a * (1 - k) });
        }
      });
      for (let i = 0; i < 7; i++) {
        const t = (i + 0.5) / 7;
        sparks(horizontal ? b.left + b.w * t : p.x, horizontal ? p.y : b.top + b.h * t, color, 3, 190, Math.abs(i - 3) * 0.03);
      }
    }
    function bolt(x1, y1, x2, y2, color, dur = 0.35, delay = 0, width = 5) {
      const pts = Array.from({ length: 11 }, (_, i) => {
        const t = i / 10, j = i === 0 || i === 10 ? 0 : 18;
        return [x1 + (x2 - x1) * t + rnd(-j, j), y1 + (y2 - y1) * t + rnd(-j, j)];
      });
      const g = shape(true);
      for (const [w, col, a] of [[width * 4, color, 0.25], [width * 2, color, 0.65], [width * 0.8, '#ffffff', 1]]) {
        g.moveTo(...pts[0]);
        pts.slice(1).forEach(q => g.lineTo(...q));
        g.stroke({ width: w, color: col, alpha: a, join: 'bevel', cap: 'round' });
      }
      add(dur, g, k => { g.alpha = Math.sin(k * 30) < -0.6 ? 0.15 : 1 - k; }, null, delay);
    }
    // Ghép 5: sét nối từ tâm tới mọi viên cùng màu.
    function chain(from, els, color) {
      const a = mid(from);
      els.forEach((el, i) => {
        const b = mid(el);
        bolt(a.x, a.y, b.x, b.y, color, 0.32, i * 0.015, 3);
        flash(b.x, b.y, b.w * 0.6, color, 0.3, i * 0.015);
      });
      const s = glow(color);
      add(0.5, s, k => at(s, a.x, a.y, 150 * Math.sin(k * Math.PI)));
    }

    let word = null;
    function words(text, x, y, color, size = 34) {
      text = window.tr?.(text) ?? text;
      if (word) { word.dead = true; drop(word.obj); } // chữ mới thay chữ cũ, không đè lên nhau
      const style = (fill, stroke, width) => ({ fontFamily: 'system-ui, sans-serif', fontWeight: '900', fontSize: size, fill, stroke: { color: stroke, width, join: 'round' }, padding: 12 });
      const box = new P.Container();
      for (const s of [style('#3a1050', '#3a1050', 9), style(color, '#ffffff', 3)]) {
        const t = new P.Text({ text, style: s });
        t.anchor.set(0.5);
        box.addChild(t);
      }
      box.rotation = -0.06;
      add(0.95, box, k => {
        box.scale.set(k < 0.2 ? k / 0.2 * 1.35 : Math.max(1, 1.35 - (k - 0.2) * 3));
        box.alpha = Math.min(1, (1 - k) * 3);
        box.position.set(x, y - k * 34);
        box.zIndex = 10;
      });
      word = list[list.length - 1];
      stage.sortableChildren = true;
    }

    /* ---------- kiếm bay ---------- */
    function sword(size, color) {
      const g = shape(); // mũi kiếm hướng theo trục x
      g.poly(flat([[size, 0], [size * 0.68, -size * 0.13], [-size * 0.3, -size * 0.11], [-size * 0.3, size * 0.11], [size * 0.68, size * 0.13]]))
        .fill('#f4fbff').stroke({ width: 2, color });
      g.rect(-size * 0.3, -size * 0.045, size * 0.95, size * 0.09).fill(color);
      g.rect(-size * 0.4, -size * 0.3, size * 0.11, size * 0.6).rect(-size * 0.68, -size * 0.07, size * 0.3, size * 0.14).circle(-size * 0.72, 0, size * 0.11).fill('#ffd23f');
      return g;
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
        const path = t => ({ x: (1 - t) ** 2 * a.x + 2 * (1 - t) * t * c.x + t * t * end.x, y: (1 - t) ** 2 * a.y + 2 * (1 - t) * t * c.y + t * t * end.y });
        const box = new P.Container(), blade = sword(size, color);
        const trail = Array.from({ length: 7 }, () => glow(color));
        box.addChild(...trail, blade);
        add(0.5, box, k => {
          const t = k < 0.25 ? k * 0.3 : 0.075 + ((k - 0.25) / 0.75) ** 2 * 0.925; // khựng lại rồi phóng
          const p = path(t), q = path(Math.min(1, t + 0.02)), o = path(Math.max(0, t - 0.02));
          trail.forEach((s, j) => { const h = path(Math.max(0, t - (j + 1) * 0.028)); at(s, h.x, h.y, size * 0.75 * (1 - j / 9)); s.alpha = 0.55 * (1 - j / 8); });
          blade.position.set(p.x, p.y);
          blade.rotation = Math.atan2(q.y - o.y, q.x - o.x);
          blade.scale.set(Math.min(1, 0.4 + k * 3));
        }, () => {
          debris(end.x, end.y, color, 6, size * 4.5, size * 0.2); // không dùng burst: quầng tròn lộ trên khung vuông
          sparks(end.x, end.y, color, 7, size * 8);
          const slash = shape();
          slash.moveTo(-size, -size * 0.6).lineTo(size, size * 0.6).stroke({ width: 6, color: '#ff2d2d', cap: 'round' });
          slash.position.set(end.x, end.y);
          slash.rotation = end.x > a.x ? -0.5 : 0.5;
          add(0.3, slash, k => { slash.alpha = 1 - k; slash.scale.set(1 + k * 0.3, 1 - k * 0.7); });
          if (!struck) { struck = true; onHit?.(); }
        }, i * 0.07);
      }
    }

    function shield(target) {
      const p = mid(target), r = p.w * 0.75, g = shape();
      const hex = Array.from({ length: 6 }, (_, i) => [Math.cos(i * Math.PI / 3 - Math.PI / 2) * r, Math.sin(i * Math.PI / 3 - Math.PI / 2) * r]);
      g.poly(flat(hex)).fill({ color: '#6fc8ff', alpha: 0.28 }).stroke({ width: 4, color: '#bfe9ff' });
      g.position.set(p.x, p.y);
      add(0.8, g, k => { g.alpha = 1 - k ** 2; g.scale.set(Math.min(1, k * 7)); });
      ring(p.x, p.y, r * 1.6, '#bfe9ff', 0.5);
    }
    function sparkles(target, color) {
      const p = mid(target);
      for (let i = 0; i < 10; i++) {
        const x = p.x + rnd(-p.w / 2, p.w / 2), y = p.y + rnd(0, p.h / 2), s = sprite(STAR, color, true), size = rnd(10, 20);
        add(rnd(0.5, 0.9), s, k => { at(s, x, y - k * 60, size); s.rotation = k * 4; s.alpha = Math.sin(k * Math.PI); }, null, i * 0.035);
      }
    }
    // Một chùm đuôi sáng chạy theo đường point(t), t từ 0 đến 1.
    function comet(dur, color, size, n, gap, point, ease, end, delay = 0) {
      const box = new P.Container();
      const dots = Array.from({ length: n }, (_, j) => glow(typeof color === 'function' ? color(j) : color));
      box.addChild(...dots.slice().reverse());
      add(dur, box, k => {
        const e = ease(k);
        dots.forEach((s, j) => { const [x, y] = point(Math.max(0, e - j * gap)); at(s, x, y, size * (1 - j / (n + 1))); s.alpha = 1 - j / (n + 2); });
      }, end, delay);
    }
    // Hai viên ngọc hệ bay đổi chỗ cho nhau.
    function exchange(a, b, colorA, colorB) {
      for (const [from, to, color, side] of [[a, b, colorA, -1], [b, a, colorB, 1]]) {
        const p = mid(from), q = mid(to);
        comet(1, color, 60, 12, 0.018, t => [p.x + (q.x - p.x) * t, p.y + Math.sin(t * Math.PI) * 90 * side], k => k, () => burst(q.x, q.y, color, 60));
      }
    }

    /* ---------- tuyệt chiêu: diễn ngay trên bàn đá (dùng khi không có ultfx.js) ---------- */
    const ULT = {
      kim(b, board) {
        for (let i = 0; i < 9; i++) {
          const x = b.left + rnd(0.08, 0.92) * b.w, y = b.top + rnd(0.35, 0.95) * b.h, d = i * 0.1;
          bolt(x + rnd(-60, 60), -20, x, y, '#ffd21a', 0.34, d, 6);
          burst(x, y, '#ffd21a', 46, d);
          ring(x, y, 60, '#ffe680', 0.35, d);
          later(d, () => quake(board, 13));
        }
      },
      hoa(b, board) {
        for (let i = 0; i < 13; i++) {
          const x = b.left + rnd(0.06, 0.94) * b.w, y = b.top + rnd(0.1, 0.92) * b.h, sx = x + rnd(120, 240), sy = y - rnd(420, 560);
          comet(0.45, j => (j < 3 ? '#ffd23f' : '#ff4a12'), 54, 12, 0.025, t => [sx + (x - sx) * t, sy + (y - sy) * t], k => k * k,
            () => { burst(x, y, '#ff6a1f', 62); debris(x, y, '#7a2a10', 6, 320, 10); ring(x, y, 70, '#ffb13f'); quake(board, 16); }, i * 0.085);
        }
      },
      thuy(b, board) {
        const g = shape(true);
        add(1.5, g, (k, t) => {
          const cx = b.left - 80 + (b.w + 160) * k, alpha = 0.75 * Math.min(1, (1 - k) * 4);
          g.clear();
          for (let i = 0; i < 18; i++) {
            const y = b.top + b.h - i * b.h / 17, r = 22 + i * 6, a = t * (16 - i * 0.4) + i, x = cx + Math.sin(t * 8 + i * 0.6) * 12;
            for (let s = 0; s <= 14; s++) {
              const q = a + s * 4.4 / 14;
              g[s ? 'lineTo' : 'moveTo'](x + Math.cos(q) * r, y + Math.sin(q) * r * 0.28);
            }
            g.stroke({ width: 7, color: i % 3 ? '#35b8ff' : '#e8fbff', alpha, cap: 'round' });
          }
          if (Math.random() < 0.6) debris(cx + rnd(-60, 60), b.top + rnd(0, b.h), '#9fe4ff', 2, 260, 8);
        });
        quake(board, 12);
        later(0.6, () => quake(board, 12));
      },
      moc(b, board) {
        for (let i = 0; i < 6; i++) {
          const x = b.left + (i + 0.5) * b.w / 6, amp = rnd(24, 40) * (i % 2 ? 1 : -1);
          const point = t => [x + Math.sin(t * 7 + i) * amp * (1 - t * 0.3), b.top + b.h + 20 - t * (b.h + 30)];
          const box = new P.Container(), g = shape(), leaves = [];
          box.addChild(g);
          for (let t = 0.12; t < 1; t += 0.16) {
            const [px, py] = point(t), leaf = shape();
            leaf.ellipse(0, 0, 12, 6).fill('#7dea6a');
            leaf.position.set(px + 11, py); leaf.rotation = -0.6;
            box.addChild(leaf); leaves.push([t, leaf]);
          }
          add(1.6, box, k => {
            const grow = Math.min(1, k / 0.45);
            box.alpha = Math.min(1, (1 - k) * 4);
            g.clear();
            for (const [w, col] of [[15, '#4a2f14'], [8, '#3fbf5a']]) {
              g.moveTo(...point(0));
              for (let t = 0.04; t <= grow; t += 0.04) g.lineTo(...point(t));
              g.stroke({ width: w, color: col, cap: 'round', join: 'round' });
            }
            leaves.forEach(([t, leaf]) => { leaf.visible = t < grow; });
          }, null, i * 0.05);
          burst(x, b.top + b.h * rnd(0.2, 0.8), '#5fe06a', 40, 0.55 + i * 0.05);
        }
        later(0.6, () => quake(board, 14));
      },
      tho(b, board) {
        const x = b.left + b.w / 2, floor = b.top + b.h, rock = shape();
        rock.poly(flat([[-100, 0], [-72, -70], [-48, -58], [0, -150], [34, -86], [60, -104], [100, 0]])).fill('#9a6e3e').stroke({ width: 3, color: '#3d2712' });
        rock.poly(flat([[0, -150], [20, -112], [6, -118], [-6, -104], [-20, -114]])).fill('#f4dfbf');
        rock.scale.set(b.w / 200);
        let hit = false;
        add(1.4, rock, k => {
          const fall = Math.min(1, k / 0.35) ** 2;
          rock.position.set(x, -200 + (floor + 200) * fall);
          rock.alpha = Math.min(1, (1 - k) * 3);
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

    const api = { bolt, shock, clear, quake, burst, pieces, beam, chain, words, swords, shield, sparkles, exchange, ult, mid, ring, engine: 'pixi' };
    OLD.clear();
    window.FX = api;
    // điện thoại thu hồi card đồ hoạ (chuyển app lâu) thì quay về bộ cũ
    canvas.addEventListener('webglcontextlost', () => { window.FX = OLD; canvas.remove(); });
  }
})();
