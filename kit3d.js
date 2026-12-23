// Bộ dụng cụ dựng hình: khối, tóc, khuôn mặt, đá. Gọi sau khi Three.js đã tải.
window.Kit3D = THREE => {
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  /* ---------- vật liệu ---------- */
  const ramp = new THREE.DataTexture(new Uint8Array([132, 168, 205, 236, 250, 255]), 6, 1, THREE.RedFormat);
  ramp.magFilter = ramp.minFilter = THREE.LinearFilter;
  ramp.needsUpdate = true;
  const cache = new Map();
  const shared = m => { m.userData.shared = true; return m; };
  const toon = (color, extra = {}) => {
    const key = color + JSON.stringify(extra);
    if (!cache.has(key)) cache.set(key, shared(new THREE.MeshToonMaterial({ color, gradientMap: ramp, ...extra })));
    return cache.get(key);
  };
  const metal = (color, extra = {}) => {
    const key = 'm' + color + JSON.stringify(extra);
    if (!cache.has(key)) {
      cache.set(key, shared(new THREE.MeshStandardMaterial({
        color, metalness: 0.55, roughness: 0.28, emissive: color, emissiveIntensity: 0.16, ...extra })));
    }
    return cache.get(key);
  };
  const glass = (color, extra = {}) => new THREE.MeshPhysicalMaterial({
    color, emissive: color, emissiveIntensity: 0.3, roughness: 0.06, metalness: 0.15,
    clearcoat: 1, flatShading: true, ...extra });

  /* ---------- viền nét ---------- */
  const ink = shared(new THREE.MeshBasicMaterial({ color: '#3a2236', side: THREE.BackSide }));
  ink.onBeforeCompile = s => {
    s.vertexShader = 'attribute vec3 inkN;\n' + s.vertexShader.replace('#include <begin_vertex>',
      'vec3 transformed = position + inkN * 0.017;');
  };
  // Gộp pháp tuyến theo vị trí để viền không bị hở ở cạnh sắc.
  function addInkNormals(geo) {
    if (geo.attributes.inkN) return;
    const p = geo.attributes.position, n = geo.attributes.normal, sum = new Map();
    const key = i => `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    for (let i = 0; i < p.count; i++) {
      const k = key(i);
      if (!sum.has(k)) sum.set(k, V(0, 0, 0));
      sum.get(k).add(V(n.getX(i), n.getY(i), n.getZ(i)));
    }
    const out = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) sum.get(key(i)).clone().normalize().toArray(out, i * 3);
    geo.setAttribute('inkN', new THREE.BufferAttribute(out, 3));
  }

  function mesh(geo, color, { at = [0, 0, 0], rot = [0, 0, 0], scale, line = true, parent, mat } = {}) {
    const m = new THREE.Mesh(geo, mat || toon(color));
    m.position.set(...at);
    m.rotation.set(...rot);
    if (scale) m.scale.set(...scale);
    m.castShadow = true;
    if (line) { addInkNormals(geo); m.add(new THREE.Mesh(geo, ink)); }
    parent?.add(m);
    return m;
  }

  /* ---------- khối cơ bản ---------- */
  const ball = (r, c, o) => mesh(new THREE.SphereGeometry(r, 32, 24), c, o);
  const capsule = (r, len, c, o) => mesh(new THREE.CapsuleGeometry(r, len, 8, 20), c, o);
  const cyl = (rt, rb, h, c, o) => mesh(new THREE.CylinderGeometry(rt, rb, h, 32), c, o);
  const cone = (r, h, c, o) => mesh(new THREE.ConeGeometry(r, h, 24), c, o);
  const torus = (r, t, c, o) => mesh(new THREE.TorusGeometry(r, t, 14, 64), c, o);
  const poly = (r, c, o) => mesh(new THREE.DodecahedronGeometry(r, 0), c, o);
  const lathe = (profile, c, o, seg = 48) =>
    mesh(new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), seg), c, o);
  const shell = (r, c, o, phi0 = 0, phiLen = Math.PI * 2, th0 = 0, thLen = Math.PI / 2) =>
    mesh(new THREE.SphereGeometry(r, 48, 28, phi0, phiLen, th0, thLen), c,
      { line: false, mat: toon(c, { side: THREE.DoubleSide }), ...o });

  // Tấm phẳng có vát cạnh từ danh sách điểm [x, y] hoặc [cx, cy, x, y] (đường cong).
  function plate(points, depth, c, o, bevel = 0.025) {
    const s = new THREE.Shape();
    s.moveTo(...points[0]);
    for (const p of points.slice(1)) p.length === 4 ? s.quadraticCurveTo(...p) : s.lineTo(...p);
    const geo = new THREE.ExtrudeGeometry(s, {
      depth, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 14 });
    geo.translate(0, 0, -depth / 2);
    return mesh(geo, c, o);
  }

  function rod(a, b, r, color, parent, r2 = r, o = {}) {
    const va = V(...a), d = V(...b).sub(va);
    const m = cyl(r2, r, d.length(), color, { parent, ...o });
    m.position.copy(va).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
    return m;
  }

  /* ---------- lọn: ống cong thuôn nhọn, dùng cho tóc, ruy băng, dây leo ---------- */
  function lockGeo(points, width, flat, center, profile) {
    const curve = new THREE.CatmullRomCurve3(points.map(p => V(...p)));
    const N = 28, M = 14, pos = [], idx = [], mid = V(...center);
    let side = null;
    for (let i = 0; i <= N; i++) {
      const t = i / N, p = curve.getPoint(t), T = curve.getTangent(t).normalize();
      let out = p.clone().sub(mid);
      out.addScaledVector(T, -out.dot(T));
      if (out.lengthSq() < 1e-6) out = V(0, 0, 1);
      out.normalize();
      const B = V(0, 0, 0).crossVectors(T, out).normalize();
      if (side && B.dot(side) < 0) B.negate();
      side = B;
      const Nn = V(0, 0, 0).crossVectors(B, T).normalize();
      if (Nn.dot(out) < 0) Nn.negate();
      const r = width * profile(t);
      for (let j = 0; j < M; j++) {
        const a = j / M * Math.PI * 2;
        const q = p.clone().addScaledVector(B, Math.cos(a) * r).addScaledVector(Nn, Math.sin(a) * r * flat);
        pos.push(q.x, q.y, q.z);
      }
    }
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < M; j++) {
        const a = i * M + j, b = i * M + (j + 1) % M, c = a + M, d = b + M;
        idx.push(a, b, c, b, d, c);
      }
    }
    // Nếu các mặt quay vào trong thì đảo chiều.
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const probe = Math.floor(N / 2) * M, n = geo.attributes.normal;
    const radial = V(pos[probe * 3], pos[probe * 3 + 1], pos[probe * 3 + 2]).sub(curve.getPoint(0.5));
    if (radial.dot(V(n.getX(probe), n.getY(probe), n.getZ(probe))) < 0) {
      for (let k = 0; k < idx.length; k += 3) [idx[k + 1], idx[k + 2]] = [idx[k + 2], idx[k + 1]];
      geo.setIndex(idx);
      geo.computeVertexNormals();
    }
    return geo;
  }
  const PROFILE = {
    hair: t => Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, 0.16 + 0.84 * t))), 0.75),
    ribbon: t => Math.pow(Math.max(0, Math.sin(Math.PI * (0.02 + 0.96 * t))), 0.5),
    tube: () => 1,
    spike: t => Math.pow(1 - t, 0.85) * (0.8 + 0.2 * Math.sin(Math.PI * Math.min(1, t * 2.5))),
  };
  const lock = (points, width, color, { parent, flat = 0.45, center = [0, 0, 0], line = true, profile = 'hair', mat } = {}) =>
    mesh(lockGeo(points, width, flat, center, PROFILE[profile]), color,
      { parent, line, mat: mat || toon(color, { side: THREE.DoubleSide }) });
  // Toạ độ quanh đầu: phương vị, độ cao, bán kính.
  const S = (az, el, r = 1.1) => [Math.cos(el) * Math.sin(az) * r, Math.sin(el) * r, Math.cos(el) * Math.cos(az) * r];

  /* ---------- đầu má phính ---------- */
  function warp(geo) {
    const p = geo.attributes.position, v = V(0, 0, 0);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const y = v.y / v.length();
      const cheek = 1 + 0.085 * Math.exp(-(((y + 0.38) / 0.27) ** 2));
      const chin = y < -0.62 ? 1 - (-0.62 - y) * 0.2 : 1;
      p.setXYZ(i, v.x * 1.04 * cheek * chin, v.y * 0.93, v.z * 0.98 * (1 + (cheek - 1) * 0.35));
    }
    geo.computeVertexNormals();
    return geo;
  }
  function headGeo(r) {
    const geo = new THREE.SphereGeometry(r, 64, 48);
    geo.rotateY(-Math.PI / 2); // đường nối quay ra sau
    warp(geo);
    const n = geo.attributes.normal;
    for (let row = 0; row <= 48; row++) {
      const a = row * 65, b = a + 64;
      const m = V(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
      n.setXYZ(a, m.x, m.y, m.z); n.setXYZ(b, m.x, m.y, m.z);
    }
    return geo;
  }

  /* ---------- khuôn mặt ---------- */
  // face: 'open' | 'shut' | 'hurt' | 'happy' | 'angry' | 'ko'
  function faceTexture(h, spec, face = 'open') {
    if (face === 'angry') spec = { ...spec, brow: 'fierce', mouth: 'open', mood: 'open' };
    const closed = face === 'shut';
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 880;
    const g = c.getContext('2d');
    g.lineCap = g.lineJoin = 'round';
    const INK = '#3a1f2e';
    const oval = (x, y, rx, ry, fill) => { g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill(); };
    const curve = (pts, w, color = INK) => {
      g.strokeStyle = color; g.lineWidth = w; g.beginPath(); g.moveTo(pts[0], pts[1]);
      g.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]); g.stroke();
    };
    const vertical = (y0, y1, stops) => {
      const gr = g.createLinearGradient(0, y0, 0, y1);
      stops.forEach(([at, col]) => gr.addColorStop(at, col));
      return gr;
    };

    for (const s of [-1, 1]) {
      const x = 512 + s * 208, y = 420;
      // má hồng
      const bx = 512 + s * 318, by = 552;
      const blush = g.createRadialGradient(bx, by, 0, bx, by, 92);
      blush.addColorStop(0, 'rgba(255,105,125,.62)'); blush.addColorStop(1, 'rgba(255,105,125,0)');
      g.save(); g.translate(bx, by); g.scale(1, 0.62); g.translate(-bx, -by); oval(bx, by, 92, 92, blush); g.restore();
      for (let k = -1; k <= 1; k++) curve([bx + k * 24 - 6, by + 14, bx + k * 24, by, bx + k * 24 + 8, by - 14], 5, 'rgba(225,70,100,.55)');

      // lông mày
      const inner = x - s * 66, outer = x + s * 78;
      const brow = spec.browColor || INK;
      if (face === 'hurt') curve([outer, 282, x, 232, inner, 214], 18, brow);
      else if (spec.brow === 'fierce') curve([outer, 214, x, 228, inner, 278], 20, brow);
      else if (spec.brow === 'soft') curve([outer, 262, x, 232, inner, 240], 12, brow);
      else curve([outer, 250, x, 222, inner, 244], 13, brow);

      if (face === 'hurt') { // mắt nhắm nghiền > <
        curve([x + s * 84, 354, x + s * 4, 404, x - s * 66, 424], 28);
        curve([x - s * 66, 424, x + s * 4, 446, x + s * 84, 498], 28);
        oval(x + s * 108, 512, 20, 30, '#9fe4ff');
        continue;
      }
      if (face === 'happy') { curve([x - 96, 454, x, 318, x + 96, 454], 28); continue; }
      if (face === 'ko') { curve([x - 74, 358, x, 428, x + 74, 498], 28); curve([x + 74, 358, x, 428, x - 74, 498], 28); continue; }
      if (closed) {
        curve([x - 96, 418, x, 486, x + 96, 418], 24);
        curve([x + s * 90, 424, x + s * 112, 430, x + s * 128, 446], 11);
        continue;
      }
      const top = spec.mood === 'sleepy' ? 378 : 296;
      const shape = () => {
        g.beginPath();
        g.moveTo(x - 92, y - 6);
        g.bezierCurveTo(x - 90, y - 150, x + 90, y - 150, x + 92, y - 6);
        g.bezierCurveTo(x + 94, y + 90, x + 56, y + 122, x, y + 122);
        g.bezierCurveTo(x - 56, y + 122, x - 94, y + 90, x - 92, y - 6);
        g.closePath();
      };
      g.save();
      g.beginPath(); g.rect(x - 140, top, 280, 400); g.clip();
      shape(); g.fillStyle = vertical(y - 115, y + 120, [[0, '#d9d3ee'], [0.3, '#ffffff'], [1, '#ffffff']]); g.fill();
      g.clip();
      const ix = x - s * 6;
      oval(ix, y + 10, 76, 108, INK);
      oval(ix, y + 12, 68, 100, vertical(y - 90, y + 112, [[0, '#24101f'], [0.42, h.deep], [0.8, h.color], [1, h.soft]]));
      oval(ix, y + 2, 32, 46, '#1d0c18');
      g.strokeStyle = h.soft; g.lineWidth = 6; g.globalAlpha = 0.75;
      g.beginPath(); g.ellipse(ix, y + 16, 50, 76, 0, Math.PI * 0.18, Math.PI * 0.82); g.stroke();
      g.globalAlpha = 1;
      oval(ix - 28, y - 42, 27, 34, '#fff');
      oval(ix + 30, y + 58, 15, 17, '#fff');
      oval(ix + 40, y - 14, 8, 9, 'rgba(255,255,255,.9)');
      oval(ix - 26, y + 70, 7, 7, 'rgba(255,255,255,.75)');
      if (spec.spark) {
        g.fillStyle = '#fff';
        g.beginPath();
        const px = ix - 2, py = y + 78;
        g.moveTo(px, py - 24); g.quadraticCurveTo(px, py, px + 24, py); g.quadraticCurveTo(px, py, px, py + 24);
        g.quadraticCurveTo(px, py, px - 24, py); g.quadraticCurveTo(px, py, px, py - 24); g.fill();
      }
      g.restore();

      // mí trên, lông mi
      if (spec.mood === 'sleepy') {
        curve([x - 104, 392, x, 356, x + 104, 392], 26);
      } else {
        g.fillStyle = INK; g.beginPath();
        g.moveTo(x - s * 96, y - 58);
        g.bezierCurveTo(x - s * 60, y - 140, x + s * 66, y - 142, x + s * 102, y - 56);
        g.lineTo(x + s * 130, y - 68);
        g.lineTo(x + s * 104, y - 28);
        g.bezierCurveTo(x + s * 62, y - 108, x - s * 52, y - 108, x - s * 96, y - 58);
        g.fill();
        curve([x + s * 92, y - 82, x + s * 112, y - 96, x + s * 122, y - 112], 10);
        curve([x + s * 66, y - 104, x + s * 80, y - 122, x + s * 84, y - 138], 9);
        curve([x - s * 40, y - 132, x + s * 10, y - 146, x + s * 52, y - 132], 5, 'rgba(150,80,80,.45)');
      }
      curve([x + s * 30, y + 122, x + s * 72, y + 112, x + s * 88, y + 82], 8);
    }

    oval(512, 530, 9, 6, 'rgba(195,105,90,.7)');

    const fill = path => { g.beginPath(); path(); g.closePath(); g.fillStyle = '#a03248'; g.fill(); g.strokeStyle = INK; g.lineWidth = 10; g.stroke(); };
    if (face === 'hurt') {
      fill(() => { g.moveTo(446, 650); g.quadraticCurveTo(470, 556, 512, 594); g.quadraticCurveTo(554, 556, 578, 650); g.quadraticCurveTo(512, 622, 446, 650); });
    } else if (face === 'ko') {
      curve([456, 626, 486, 592, 512, 624], 13); curve([512, 624, 540, 656, 570, 618], 13);
    } else if (face === 'happy') {
      fill(() => { g.moveTo(444, 576); g.quadraticCurveTo(512, 592, 580, 576); g.quadraticCurveTo(566, 684, 512, 686); g.quadraticCurveTo(458, 684, 444, 576); });
      oval(512, 656, 36, 20, '#ff8d97');
    } else if (spec.mouth === 'open') {
      fill(() => { g.moveTo(462, 584); g.quadraticCurveTo(512, 596, 562, 584); g.quadraticCurveTo(552, 662, 512, 662); g.quadraticCurveTo(472, 662, 462, 584); });
      oval(512, 640, 26, 15, '#ff8d97');
    } else if (spec.mouth === 'fang') {
      fill(() => { g.moveTo(450, 582); g.quadraticCurveTo(512, 602, 574, 576); g.quadraticCurveTo(562, 658, 512, 660); g.quadraticCurveTo(466, 656, 450, 582); });
      g.fillStyle = '#fff'; g.beginPath(); g.moveTo(468, 590); g.lineTo(492, 594); g.lineTo(478, 620); g.fill();
      oval(518, 640, 26, 14, '#ff8d97');
    } else if (spec.mouth === 'small') {
      oval(512, 614, 26, 31, INK); oval(512, 614, 18, 23, '#a03248'); oval(512, 626, 11, 8, '#ff8d97');
    } else if (spec.mouth === 'cat') {
      curve([472, 600, 490, 632, 512, 604], 11);
      curve([512, 604, 534, 632, 552, 600], 11);
    } else {
      fill(() => { g.moveTo(466, 592); g.quadraticCurveTo(512, 604, 558, 592); g.quadraticCurveTo(512, 650, 466, 592); });
    }

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }

  /* ---------- ánh sáng loé ---------- */
  function sprite(draw) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    draw(c.getContext('2d'));
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  const glowTex = sprite(g => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.3, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  });
  const starTex = sprite(g => {
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(64, 0);
    for (const [x, y] of [[128, 64], [64, 128], [0, 64], [64, 0]]) g.quadraticCurveTo(64, 64, x, y);
    g.fill();
  });
  function glow(color, size, { parent, at = [0, 0, 0], opacity = 0.6, star = false } = {}) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({
      map: star ? starTex : glowTex, color, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    s.position.set(...at);
    s.scale.setScalar(size);
    parent?.add(s);
    return s;
  }

  /* ---------- đá sức mạnh ---------- */
  const PROFILES = {
    kim: [[[0, -0.42], [0.25, -0.17], [0.27, 0.13], [0.14, 0.27], [0, 0.42]], 6],
    moc: [[[0, -0.44], [0.16, -0.26], [0.29, 0], [0.19, 0.22], [0, 0.46]], 4],
    thuy: [[[0, -0.34], [0.19, -0.3], [0.28, -0.12], [0.23, 0.08], [0.1, 0.28], [0, 0.46]], 9],
    hoa: [[[0, -0.34], [0.23, -0.24], [0.27, -0.04], [0.14, 0.14], [0.12, 0.3], [0, 0.5]], 5],
    tho: [[[0, -0.34], [0.27, -0.2], [0.31, 0.12], [0.17, 0.31], [0, 0.34]], 5],
  };
  function gem(h, scale = 1) {
    const group = new THREE.Group();
    const [profile, seg] = PROFILES[h.id];
    const geo = new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), seg);
    const outer = new THREE.Mesh(geo, glass(h.color, { transparent: true, opacity: 0.86 }));
    const core = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: h.soft }));
    core.scale.setScalar(0.48);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 12),
      new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55 }));
    group.add(core, outer, edges);
    if (h.id === 'moc') group.children.forEach(m => m.scale.z *= 0.6);
    glow(h.color, 1.25, { parent: group, opacity: 0.55 });
    glow('#ffffff', 0.3, { parent: group, at: [-0.14, 0.18, 0.3], star: true, opacity: 0.95 });
    group.scale.setScalar(scale);
    return group;
  }

  return { V, S, toon, metal, glass, mesh, ball, capsule, cyl, cone, torus, poly, lathe, shell, plate, rod, lock,
    warp, headGeo, faceTexture, glow, gem };
};
