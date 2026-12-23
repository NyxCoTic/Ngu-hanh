// Năm nhân vật 3D. Mỗi hàm dựng vào nhóm g, hiệu ứng động đẩy vào fx.
window.Heroes3D = (THREE, K) => {
  const { S, toon, metal, glass, mesh, ball, capsule, cyl, cone, torus, poly, lathe, shell, plate, rod, lock, glow } = K;
  const SKIN = '#ffdcc4';
  const GOLD = '#f0bc45';
  const PI = Math.PI;

  const jewel = (color, r, o) => mesh(new THREE.OctahedronGeometry(r, 1), color,
    { line: false, mat: glass(color), ...o });

  // Lá có gân.
  function leaf(color, len, { at, rot = [0, 0, 0], parent, wide = 0.34 }) {
    const g = new THREE.Group();
    g.position.set(...at); g.rotation.set(...rot); parent.add(g);
    const w = len * wide;
    plate([[0, 0], [w * 1.5, len * 0.35, 0, len], [-w * 1.5, len * 0.35, 0, 0]], 0.03, color, { parent: g }, 0.012);
    for (const z of [-0.036, 0.036]) {
      rod([0, 0.03, z], [0, len * 0.82, z], 0.011, '#d8ffc4', g, 0.004, { line: false });
      for (const s of [-1, 1]) rod([0, len * 0.34, z], [s * w * 0.48, len * 0.55, z], 0.007, '#d8ffc4', g, 0.003, { line: false });
    }
    return g;
  }

  // Váy / vạt áo xếp nếp.
  function skirt(color, hem, g, { top = 0.34, bottom = 0.68, y = 0.6, height = 0.36, pleats = 12 } = {}) {
    const geo = new THREE.CylinderGeometry(top, bottom, height, 96, 4, true);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const down = 0.5 - p.getY(i) / height;
      const a = Math.atan2(p.getX(i), p.getZ(i));
      const k = 1 + 0.085 * down * Math.cos(a * pleats);
      p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k);
    }
    geo.computeVertexNormals();
    mesh(geo, color, { at: [0, y, 0], parent: g, mat: toon(color, { side: THREE.DoubleSide }) });
    const rim = [];
    for (let i = 0; i <= 96; i++) {
      const a = i / 96 * PI * 2, r = bottom * (1 + 0.085 * Math.cos(a * pleats));
      rim.push([Math.sin(a) * r, y - height / 2 + 0.02, Math.cos(a) * r]);
    }
    lock(rim, 0.028, hem, { parent: g, flat: 1, profile: 'tube', line: false });
  }

  function body(g, o) {
    for (const s of [-1, 1]) {
      capsule(0.145, 0.3, o.pants, { at: [s * 0.22, 0.44, 0], parent: g });
      ball(0.2, o.boot, { at: [s * 0.24, 0.16, 0.07], scale: [1, 0.82, 1.32], parent: g });
      ball(0.2, o.sole, { at: [s * 0.24, 0.07, 0.07], scale: [1.08, 0.34, 1.42], parent: g });
      cyl(0.19, 0.175, 0.14, o.boot, { at: [s * 0.23, 0.33, 0], parent: g });
      torus(0.19, 0.032, o.trim, { at: [s * 0.23, 0.4, 0], rot: [PI / 2, 0, 0], parent: g });
      jewel(o.gem, 0.05, { at: [s * 0.24, 0.24, 0.33], parent: g });
    }
    lathe([[0.001, 0.72], [0.4, 0.74], [0.37, 0.9], [0.29, 1.05], [0.34, 1.25], [0.3, 1.38], [0.12, 1.46], [0.001, 1.46]],
      o.shirt, { parent: g });
    torus(0.355, 0.062, o.belt, { at: [0, 0.83, 0], rot: [PI / 2, 0, 0], parent: g });
    torus(0.11, 0.028, o.trim, { at: [0, 0.83, 0.4], parent: g });
    jewel(o.gem, 0.085, { at: [0, 0.83, 0.41], scale: [1, 1, 0.6], parent: g });
    torus(0.2, 0.04, o.trim, { at: [0, 1.42, 0], rot: [PI / 2 + 0.2, 0, 0], parent: g });
    const hand = o.hand || SKIN;
    for (const s of [-1, 1]) {
      ball(0.17, o.shirt, { at: [s * 0.37, 1.27, 0], parent: g });
      rod([s * 0.37, 1.27, 0], [s * 0.72, 0.93, 0.13], 0.1, o.shirt, g, 0.175);
      const cuff = torus(0.165, 0.035, o.trim, { at: [s * 0.71, 0.94, 0.125], parent: g });
      cuff.quaternion.setFromUnitVectors(K.V(0, 0, 1), K.V(s * 0.35, -0.34, 0.13).normalize());
      ball(0.14, hand, { at: [s * 0.79, 0.85, 0.16], parent: g });
      ball(0.062, hand, { at: [s * 0.71, 0.88, 0.27], parent: g });
    }
  }

  function head(g, h, spec) {
    const H = new THREE.Group();
    H.position.y = 2.24;
    g.add(H);
    mesh(K.headGeo(1), SKIN, { parent: H });
    for (const s of [-1, 1]) {
      ball(0.17, SKIN, { at: [s * 1.02, -0.16, -0.02], scale: [0.55, 1, 0.75], parent: H });
      ball(0.075, '#ffbda8', { at: [s * 1.09, -0.17, 0.05], scale: [0.4, 1, 0.7], line: false, parent: H });
    }
    const faces = { open: K.faceTexture(h, spec), shut: K.faceTexture(h, spec, 'shut') };
    const open = faces.open, shut = faces.shut;
    const fm = new THREE.MeshBasicMaterial({ map: open, transparent: true, depthWrite: false });
    const geo = K.warp(new THREE.SphereGeometry(1.007, 64, 48, PI / 2 - 0.85, 1.7, PI / 2 - 0.6, 1.45));
    H.add(new THREE.Mesh(geo, fm));
    H.userData.blink = closed => { fm.map = closed ? shut : open; };
    H.userData.face = name => { fm.map = faces[name] ||= K.faceTexture(h, spec, name); };
    return H;
  }

  /* Tóc: chỏm, mảng sau, mái từng lọn, lọn mai, vệt bóng.
     bangs = [phương vị giữa đầu, phương vị ngọn, độ cao ngọn, bề rộng] */
  function hair(H, color, shine, { bangs = [], side = 1.0, back = 2.1, backWidth = 0 } = {}) {
    const squash = [1.04, 0.94, 0.99];
    shell(1.075, color, { parent: H, rot: [-0.12, 0, 0], scale: squash }, 0, PI * 2, 0, 0.92);
    shell(1.06, color, { parent: H, scale: squash }, PI / 2 + 1.12, PI * 2 - 2.24, 0.5, back - 0.5);
    for (const [mid, tip, el, w] of bangs) {
      lock([S(mid * 0.35, 1.42, 1.04), S(mid, 0.86, 1.15), S((mid + tip) / 2, 0.55, 1.15), S(tip, el, 1.06)],
        w, color, { parent: H, flat: 0.4 });
    }
    for (const s of [-1, 1]) {
      lock([S(s * 0.7, 1.05, 1.08), S(s * 1.02, 0.42, 1.15), S(s * 1.0, -0.2, 1.16), S(s * 0.88, -0.72 * side, 1.1)],
        0.17, color, { parent: H, flat: 0.45 });
    }
    for (let i = 0; i < backWidth; i++) {
      const a = PI - 1.55 + 3.1 * i / (backWidth - 1);
      lock([S(a, 0.55, 1.0), S(a, -0.1, 1.12), S(a * 1.01, -0.62, 1.08), S(a * 1.03, -0.98, 1.16)],
        0.3, color, { parent: H, flat: 0.4 });
    }
    const soft = new THREE.MeshBasicMaterial({ color: shine, transparent: true, opacity: 0.55 });
    for (const [a0, a1] of [[-0.95, -0.34], [-0.2, 0.0], [0.45, 0.8]]) {
      lock([S(a0, 0.76, 1.205), S((a0 + a1) / 2, 0.81, 1.215), S(a1, 0.8, 1.205)],
        0.042, shine, { parent: H, flat: 0.25, line: false, mat: soft });
    }
  }

  /* Áo choàng sau lưng. */
  function cape(g, color, trim, fx) {
    const geo = new THREE.CylinderGeometry(0.3, 0.72, 1.05, 48, 8, true, PI - 1.15, 2.3);
    const p = geo.attributes.position, base = p.array.slice();
    const m = mesh(geo, color, { at: [0, 0.84, -0.08], parent: g, line: false, mat: toon(color, { side: THREE.DoubleSide }) });
    rod([-0.28, 1.36, -0.16], [0.28, 1.36, -0.16], 0.04, trim, g);
    fx.push(t => {
      for (let i = 0; i < p.count; i++) {
        const down = 0.5 - base[i * 3 + 1] / 1.05;
        p.setZ(i, base[i * 3 + 2] + Math.sin(t * 2.4 + base[i * 3] * 5 - down * 3) * 0.09 * down - down * 0.08);
      }
      p.needsUpdate = true;
      m.geometry.computeVertexNormals();
    });
  }

  const sparkles = (parent, color, spots, fx) => {
    const list = spots.map(at => glow(color, 0.2, { parent, at, star: true }));
    fx.push(t => list.forEach((s, i) => s.scale.setScalar(Math.max(0, Math.sin(t * 2.6 + i * 2.1)) * 0.26)));
  };

  const BUILD = {
    kim(g, h, fx) {
      body(g, { pants: '#4a4263', boot: '#f6f2ff', sole: '#4a4263', shirt: '#fdfbff', belt: GOLD, trim: GOLD, buckle: GOLD, gem: '#7fd4ff' });
      skirt('#fdfbff', GOLD, g, { bottom: 0.64 });
      cape(g, '#5b4a92', GOLD, fx);
      for (const s of [-1, 1]) {
        plate([[0, 0], [s * 0.34, 0.1], [s * 0.22, -0.02], [s * 0.3, -0.1], [s * 0.1, -0.1]], 0.06, GOLD,
          { at: [s * 0.36, 1.4, 0.04], mat: metal(GOLD), parent: g });
      }
      plate([[0, -0.19], [0.13, 0], [0, 0.11], [-0.13, 0]], 0.04, GOLD, { at: [0, 1.2, 0.36], rot: [-0.12, 0, 0], mat: metal(GOLD), parent: g });
      jewel('#7fd4ff', 0.065, { at: [0, 1.21, 0.4], parent: g });

      const H = head(g, h, { mood: 'open', mouth: 'cat', brow: 'calm', spark: true, browColor: '#8f87ad' });
      const silver = '#e4e0f4';
      hair(H, silver, '#ffffff', {
        bangs: [[-0.75, -0.95, 0.04, 0.2], [-0.4, -0.52, 0.2, 0.21], [-0.05, 0.12, 0.25, 0.2], [0.35, 0.26, 0.3, 0.19], [0.72, 0.92, 0.08, 0.2]],
        side: 1.15, back: 2.0 });
      for (const s of [-1, 1]) {
        // hai dải tóc dài và nơ
        lock([S(s * 1.95, 0.35, 1.0), [s * 1.18, -0.35, -0.42], [s * 1.02, -1.15, -0.38], [s * 1.3, -1.82, -0.24]], 0.33, '#d6d1ec', { parent: H, flat: 0.5 });
        lock([S(s * 1.75, 0.2, 1.05), [s * 1.3, -0.5, -0.2], [s * 1.22, -1.1, -0.12], [s * 0.98, -1.55, 0.0]], 0.15, silver, { parent: H });
        const bow = new THREE.Group();
        bow.position.set(s * 1.02, 0.28, -0.3); bow.rotation.y = s * 1.2; H.add(bow);
        for (const k of [-1, 1]) {
          plate([[0, 0], [k * 0.34, 0.22, k * 0.34, 0], [k * 0.34, -0.22, 0, 0]], 0.07, '#5b4a92', { parent: bow });
          lock([[0, 0, 0.05], [k * 0.12, -0.24, 0.09], [k * 0.2, -0.52, 0.06]], 0.07, '#5b4a92', { parent: bow, profile: 'ribbon', flat: 0.25 });
        }
        jewel('#7fd4ff', 0.08, { at: [0, 0, 0.09], parent: bow });
      }
      // vương miện nhỏ đội lệch
      const crown = new THREE.Group();
      crown.position.set(0.28, 1.1, 0.02); crown.rotation.set(-0.05, 0, -0.24); H.add(crown);
      cyl(0.3, 0.33, 0.13, GOLD, { mat: metal(GOLD), parent: crown });
      torus(0.33, 0.025, '#fff0b8', { at: [0, -0.06, 0], rot: [PI / 2, 0, 0], parent: crown });
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * PI * 2, tall = i ? 0.22 : 0.34;
        cone(0.085, tall, GOLD, { at: [Math.sin(a) * 0.27, 0.06 + tall / 2, Math.cos(a) * 0.27], mat: metal(GOLD), parent: crown });
        ball(0.038, '#fff0b8', { at: [Math.sin(a) * 0.27, 0.08 + tall, Math.cos(a) * 0.27], parent: crown });
      }
      jewel('#7fd4ff', 0.08, { at: [0, 0.01, 0.33], parent: crown });

      // kiếm
      const sword = new THREE.Group();
      sword.position.set(0.8, 0.86, 0.24); sword.rotation.set(0.1, -0.12, -0.44); g.add(sword);
      cyl(0.055, 0.062, 0.4, '#4a3a7a', { parent: sword });
      for (let i = -3; i <= 3; i++) torus(0.062, 0.012, '#b9a8ff', { at: [0, i * 0.052, 0], rot: [PI / 2 + 0.25, 0, 0], line: false, parent: sword });
      poly(0.09, GOLD, { at: [0, -0.27, 0], mat: metal(GOLD), parent: sword });
      jewel('#7fd4ff', 0.055, { at: [0, -0.27, 0.085], parent: sword });
      for (const s of [-1, 1]) {
        plate([[0, 0.3], [s * 0.2, 0.4, s * 0.44, 0.34], [s * 0.34, 0.3, s * 0.36, 0.22], [s * 0.26, 0.24, s * 0.22, 0.16], [s * 0.12, 0.22, 0, 0.18]],
          0.08, GOLD, { mat: metal(GOLD), parent: sword });
      }
      jewel('#7fd4ff', 0.09, { at: [0, 0.27, 0.09], scale: [1, 1, 0.6], parent: sword });
      plate([[-0.085, 0.34], [-0.14, 0.62], [-0.105, 1.6], [0, 1.98], [0.105, 1.6], [0.14, 0.62], [0.085, 0.34]],
        0.035, '#dfefff', { mat: metal('#cfe6ff', { emissiveIntensity: 0.34 }), parent: sword }, 0.022);
      for (const z of [-0.043, 0.043]) {
        plate([[-0.025, 0.44], [-0.028, 1.45], [0, 1.66], [0.028, 1.45], [0.025, 0.44]], 0.006, '#7fd4ff',
          { at: [0, 0, z], line: false, mat: new THREE.MeshBasicMaterial({ color: '#8fe0ff' }), parent: sword }, 0.002);
      }
      glow('#8fdcff', 0.9, { parent: sword, at: [0, 1.15, 0], opacity: 0.3 }).scale.set(0.55, 2.1, 1);
      sparkles(sword, '#ffffff', [[0.02, 1.96, 0.05], [-0.14, 1.0, 0.08], [0.16, 0.6, 0.08]], fx);
    },

    moc(g, h, fx) {
      const green = '#4cb560', dark = '#2f8a48', wood = '#a0683a';
      body(g, { pants: '#a5e08c', boot: '#9a6438', sole: '#5c3a22', shirt: green, belt: '#8a5a33', trim: '#ffe27a', gem: '#ff9ec4' });
      skirt(dark, '#c8f5a8', g, { top: 0.36, bottom: 0.72, y: 0.62, height: 0.34, pleats: 9 });
      for (let i = 0; i < 9; i++) {
        const a = i / 9 * PI * 2;
        leaf(i % 2 ? '#6fd463' : '#57bd5b', 0.46, { at: [Math.sin(a) * 0.41, 0.82, Math.cos(a) * 0.41], rot: [PI - 0.55, a, 0], parent: g, wide: 0.3 });
      }
      for (const s of [-1, 1]) leaf('#6fd463', 0.36, { at: [s * 0.34, 1.38, 0.08], rot: [0.2, 0, -s * 1.75], parent: g });

      const H = head(g, h, { mood: 'open', mouth: 'open', brow: 'soft', browColor: '#6a3d22' });
      const brown = '#8f5630';
      hair(H, brown, '#e2aa78', {
        bangs: [[-0.7, -0.98, 0.02, 0.21], [-0.35, -0.55, 0.18, 0.22], [0.0, -0.14, 0.27, 0.2], [0.3, 0.42, 0.22, 0.21], [0.68, 0.98, 0.02, 0.21]],
        side: 1.3, back: 2.25, backWidth: 8 });
      for (const s of [-1, 1]) {
        // bím tóc tết
        const pts = [[1.0, -0.42, -0.02], [1.14, -0.68, 0.06], [1.12, -0.94, 0.14], [1.04, -1.18, 0.22], [0.96, -1.39, 0.28]];
        pts.forEach(([x, y, z], i) => ball(0.21 - i * 0.022, brown, { at: [s * x, y, z], scale: [1, 0.82, 1], rot: [0, 0, s * (i % 2 ? 0.45 : -0.45)], parent: H }));
        torus(0.09, 0.035, '#ff9ec4', { at: [s * 0.93, -1.52, 0.31], rot: [PI / 2, s * 0.3, 0], parent: H });
        lock([[s * 0.93, -1.53, 0.31], [s * 0.9, -1.7, 0.34], [s * 0.8, -1.84, 0.34]], 0.1, brown, { parent: H });
      }
      lock([S(0, 1.45, 1.02), [0.02, 1.34, 0.02], [0.16, 1.5, 0.04], [0.32, 1.42, 0.06]], 0.06, dark, { parent: H, flat: 1 });
      leaf('#6fd463', 0.62, { at: [0.03, 1.22, 0.02], rot: [0, 0, 0.95], parent: H, wide: 0.36 });
      leaf('#57c95c', 0.52, { at: [0.03, 1.22, 0.02], rot: [0, 0, -0.75], parent: H, wide: 0.36 });
      // vòng hoa
      const flower = (at, size, color) => {
        const f = new THREE.Group();
        f.position.set(...at); f.lookAt(at[0] * 3, at[1] * 2.2, at[2] * 3); H.add(f);
        for (let i = 0; i < 5; i++) {
          const a = i / 5 * PI * 2;
          ball(size, color, { at: [Math.cos(a) * size * 1.05, Math.sin(a) * size * 1.05, 0], scale: [1, 1, 0.45], parent: f });
        }
        ball(size * 0.7, '#ffe27a', { at: [0, 0, size * 0.45], parent: f });
      };
      flower(S(-0.86, 0.62, 1.22), 0.125, '#ff9ec4');
      flower(S(-1.18, 0.4, 1.2), 0.082, '#fff2f8');
      flower(S(-0.55, 0.84, 1.23), 0.07, '#fff2f8');
      leaf('#6fd463', 0.36, { at: S(-1.0, 0.72, 1.14), rot: [0, -0.8, 0.9], parent: H });

      // gậy gỗ xoắn, lõi ngọc trong vòng lá
      const staff = new THREE.Group();
      // xoay quanh bàn tay để đầu gậy chìa ra ngoài bím tóc
      const tilt = -0.17, hx = 0.82, hy = 0.85;
      staff.rotation.z = tilt;
      staff.position.set(hx - hx * Math.cos(tilt) + hy * Math.sin(tilt) + 0.03, hy - hx * Math.sin(tilt) - hy * Math.cos(tilt), 0.08);
      g.add(staff);
      const trunk = k => Array.from({ length: 24 }, (_, i) => {
        const t = i / 23;
        return [0.76 + t * 0.52 + Math.cos(t * 13 + k) * 0.042, 0.08 + t * 2.28, 0.22 + Math.sin(t * 13 + k) * 0.042];
      });
      for (const k of [0, PI]) lock(trunk(k), 0.05, wood, { parent: staff, flat: 1, profile: 'tube', center: [1, 1.2, 0] });
      for (const s of [-1, 1]) {
        lock([[1.27, 2.3, 0.22], [1.27 + s * 0.27, 2.46, 0.22], [1.3 + s * 0.3, 2.74, 0.22], [1.3 + s * 0.08, 2.9, 0.22]], 0.065, wood, { parent: staff, flat: 1, center: [1.3, 2.6, 0.22] });
        leaf('#6fd463', 0.44, { at: [1.28 + s * 0.24, 2.42, 0.22], rot: [0, 0, -s * 1.35], parent: staff });
        leaf('#8ee676', 0.34, { at: [1.3 + s * 0.29, 2.72, 0.22], rot: [0, 0, -s * 0.8], parent: staff });
      }
      const core = K.gem(h, 0.6);
      core.position.set(1.3, 2.63, 0.22); staff.add(core);
      lock(Array.from({ length: 30 }, (_, i) => {
        const t = i / 29;
        return [0.8 + t * 0.44 + Math.cos(t * 19) * 0.095, 0.3 + t * 1.8, 0.22 + Math.sin(t * 19) * 0.095];
      }), 0.018, '#57bd5b', { parent: staff, flat: 1, line: false, center: [1, 1.2, 0] });
      // lá rơi quanh người
      const falling = [0, 1, 2, 3, 4].map(i => leaf('#8ee676', 0.2, { at: [0, 0, 0], parent: g }));
      fx.push(t => {
        core.rotation.y = t * 1.6;
        falling.forEach((l, i) => {
          const k = (t * 0.16 + i / 5) % 1, a = i * 2.5 + t * 0.5;
          l.position.set(Math.cos(a) * 1.55, 3.0 - k * 2.9, Math.sin(a) * 0.9);
          l.rotation.set(t * 2 + i, t + i, t * 1.4);
        });
      });
    },

    thuy(g, h, fx) {
      const blue = '#2f7fd8', navy = '#2a55ad', foam = '#dff4ff', hairC = '#5cc8f8';
      body(g, { pants: foam, boot: navy, sole: '#1d3a70', shirt: blue, belt: foam, trim: '#8fe6ff', gem: '#7fe3ff' });
      skirt(blue, foam, g, { bottom: 0.78, y: 0.6, height: 0.44, pleats: 14 });
      skirt('#7fd0ff', '#ffffff', g, { top: 0.36, bottom: 0.64, y: 0.71, height: 0.22, pleats: 14 });
      cape(g, navy, '#8fe6ff', fx);
      for (const s of [-1, 1]) {
        plate([[0, 0], [s * 0.36, 0.02, s * 0.34, -0.2], [s * 0.14, -0.14, 0, -0.26]], 0.035, foam, { at: [0, 1.4, 0.3], rot: [-0.25, s * 0.3, 0], parent: g });
        ball(0.05, '#ffffff', { at: [s * 0.3, 1.21, 0.36], parent: g });
      }
      jewel('#7fe3ff', 0.1, { at: [0, 1.24, 0.38], scale: [0.85, 1.1, 0.6], parent: g });

      const H = head(g, h, { mood: 'sleepy', mouth: 'small', brow: 'soft', browColor: '#3f86b8' });
      hair(H, hairC, '#e8fbff', {
        bangs: [[-0.72, -0.98, 0.02, 0.21], [-0.38, -0.3, 0.2, 0.2], [0.0, 0.22, 0.24, 0.19], [0.34, 0.16, 0.2, 0.18], [0.7, 0.96, 0.02, 0.21]],
        side: 1.25, back: 2.05 });
      for (const s of [-1, 1]) {
        // đuôi tóc xoăn sóng
        const tail = (offset, width, color, radius) => lock(Array.from({ length: 16 }, (_, i) => {
          const t = i / 15, a = t * 10 + offset;
          return [s * (1.0 + Math.sin(t * PI) * 0.34 + t * 0.2 + Math.cos(a) * radius), 0.1 - t * 1.85, -0.22 + Math.sin(a) * radius];
        }), width, color, { parent: H, flat: 0.75, center: [s * 1.3, -0.8, -0.22] });
        tail(0, 0.28, hairC, 0.14);
        tail(2.4, 0.17, '#8fdcff', 0.2);
        tail(4.4, 0.11, '#3fa8e8', 0.22);
        ball(0.17, '#ffffff', { at: [s * 1.04, 0.16, -0.14], scale: [1, 0.8, 1], parent: H });
        jewel('#7fe3ff', 0.09, { at: [s * 1.14, 0.2, 0.0], parent: H });
        // khuyên tai giọt nước
        lathe([[0, -0.13], [0.065, -0.09], [0.06, -0.02], [0, 0.09]], '#7fe3ff', { at: [s * 1.1, -0.45, 0.03], mat: glass('#7fe3ff'), parent: H }, 14);
      }
      // nón phù thuỷ
      const hat = new THREE.Group();
      hat.position.set(0, 0.86, -0.12); hat.rotation.set(-0.24, 0, -0.1); H.add(hat);
      lathe([[0.55, 0.02], [0.95, -0.04], [1.24, 0.0], [1.22, 0.06], [0.92, 0.04], [0.6, 0.12]], navy, { mat: toon(navy, { side: THREE.DoubleSide }), parent: hat }, 64);
      torus(1.23, 0.028, '#8fe6ff', { at: [0, 0.03, 0], rot: [PI / 2, 0, 0], parent: hat });
      lathe([[0.64, 0.04], [0.53, 0.32], [0.4, 0.62], [0.36, 0.7]], navy, { parent: hat });
      lock([[0, 0.6, 0], [0.06, 0.95, 0], [0.28, 1.18, 0], [0.58, 1.14, 0], [0.7, 0.94, 0]], 0.38, navy,
        { parent: hat, flat: 1, center: [0.3, 0.6, 0], profile: 'hair' });
      torus(0.6, 0.075, '#8fe6ff', { at: [0, 0.17, 0], rot: [PI / 2, 0, 0], parent: hat });
      const star = [];
      for (let i = 0; i < 10; i++) {
        const a = i / 10 * PI * 2 + PI / 2, r = i % 2 ? 0.085 : 0.2;
        star.push([Math.cos(a) * r, Math.sin(a) * r]);
      }
      plate(star, 0.05, '#ffe27a', { at: [-0.22, 0.34, 0.6], rot: [-0.2, -0.3, 0], mat: metal('#ffe27a'), parent: hat });
      const charm = ball(0.085, '#ffe27a', { at: [0.72, 0.7, 0], mat: metal('#ffe27a'), parent: hat });
      rod([0.7, 0.94, 0], [0.72, 0.72, 0], 0.012, '#ffe27a', hat);
      glow('#fff3a8', 0.45, { parent: charm });

      // quả cầu nước với vòng xoáy
      const orb = new THREE.Group();
      orb.position.set(1.18, 1.1, 0.5); g.add(orb);
      ball(0.33, '#7fd8ff', { parent: orb, line: false, mat: glass('#6fd0ff', { flatShading: false, transparent: true, opacity: 0.55 }) });
      const inner = K.gem(h, 0.48); orb.add(inner);
      ball(0.075, '#ffffff', { at: [-0.13, 0.15, 0.27], line: false, parent: orb, mat: new THREE.MeshBasicMaterial({ color: '#ffffff' }) });
      const rings = [0, 1].map(i => torus(0.46 + i * 0.07, 0.016, i ? '#ffffff' : '#8fe6ff', { line: false, parent: orb }));
      const drops = [0.085, 0.065, 0.05, 0.04].map(r => ball(r, '#bfeaff', { parent: orb, line: false, mat: glass('#bfeaff', { flatShading: false }) }));
      fx.push(t => {
        orb.position.y = 1.1 + Math.sin(t * 2) * 0.09;
        inner.rotation.y = -t * 1.4;
        rings.forEach((r, i) => r.rotation.set(1.2 + i * 0.7 + Math.sin(t + i) * 0.25, t * (1.3 - i * 2.4), 0));
        drops.forEach((d, i) => d.position.set(Math.cos(t * 1.6 + i * 1.7) * 0.55, Math.sin(t * 2.2 + i) * 0.34, Math.sin(t * 1.6 + i * 1.7) * 0.55));
      });
    },

    hoa(g, h, fx) {
      const red = '#de3b2c', night = '#3b2a3e';
      body(g, { pants: night, boot: '#b42c1f', sole: night, shirt: red, belt: night, trim: GOLD, gem: '#ff7a2c', hand: '#c73a22' });
      for (const s of [-1, 1]) {
        rod([s * 0.21, 1.4, 0.24], [-s * 0.02, 1.0, 0.36], 0.036, GOLD, g);
        plate([[-0.14, 0], [0.14, 0], [0.19, -0.4], [0, -0.52], [-0.19, -0.4]], 0.04, red,
          { at: [s * 0.2, 0.8, 0.36], rot: [-0.2, s * 0.32, 0], parent: g });
        poly(0.07, GOLD, { at: [s * 0.22, 0.45, 0.46], scale: [1, 1.2, 0.4], mat: metal(GOLD), parent: g });
        // giáp tay
        const cuff = cyl(0.17, 0.15, 0.2, night, { at: [s * 0.69, 0.95, 0.12], parent: g });
        cuff.quaternion.setFromUnitVectors(K.V(0, 1, 0), K.V(-s * 0.35, 0.34, -0.13).normalize());
        jewel('#ff7a2c', 0.06, { at: [s * 0.78, 0.96, 0.29], parent: g });
        for (let k = -1; k <= 1; k++) ball(0.045, GOLD, { at: [s * 0.79 + k * 0.075, 0.86, 0.3], mat: metal(GOLD), parent: g });
      }
      // khăn quàng bay
      const scarf = [-1, 1].map(s => lock([[s * 0.1, 1.42, -0.2], [s * 0.55, 1.3, -0.5], [s * 0.85, 1.5, -0.55], [s * 1.3, 1.34, -0.5]], 0.17, '#ffb02e',
        { parent: g, flat: 0.18, profile: 'ribbon', center: [0, 0, 1] }));
      torus(0.24, 0.085, '#ffb02e', { at: [0, 1.43, 0], rot: [PI / 2 + 0.15, 0, 0], parent: g });

      const H = head(g, h, { mood: 'open', mouth: 'fang', brow: 'fierce', spark: true, browColor: '#b02a18' });
      const flameC = '#ff5630';
      hair(H, flameC, '#ffd08a', {
        bangs: [[-0.62, -0.9, 0.12, 0.2], [-0.2, -0.34, 0.26, 0.2], [0.16, 0.34, 0.22, 0.21], [0.62, 0.78, 0.16, 0.19]],
        side: 0.75, back: 1.95 });
      const spike = (az, el, az2, el2, len, w, color) =>
        lock([S(az, el, 0.96), S(az * 0.6 + az2 * 0.4, el * 0.55 + el2 * 0.45 + 0.08, 1.18 + len * 0.4), S(az2, el2, 1.14 + len)], w, color, { parent: H, flat: 0.55, profile: 'spike' });
      spike(0, 1.35, 0.5, 1.28, 0.6, 0.3, '#ff6a2c');
      for (const s of [-1, 1]) {
        spike(s * 0.9, 1.1, s * 1.35, 1.0, 0.55, 0.28, flameC);
        spike(s * 1.4, 0.8, s * 1.62, 0.5, 0.52, 0.27, '#f2421f');
        spike(s * 1.9, 0.45, s * 2.1, 0.12, 0.48, 0.28, '#e8341c');
        spike(s * 2.5, 0.8, s * 2.6, 0.55, 0.55, 0.3, flameC);
        spike(s * 0.45, 1.2, s * 0.75, 1.32, 0.42, 0.24, '#ff7a2c');
      }
      spike(PI, 0.85, PI, 0.45, 0.55, 0.34, '#f2421f');
      spike(PI, 0.2, PI, -0.2, 0.42, 0.3, '#e8341c');
      const band = torus(1.14, 0.06, GOLD, { at: [0, 0.6, -0.04], rot: [PI / 2 - 0.12, 0, 0], scale: [0.98, 0.95, 1], mat: metal(GOLD), parent: H });
      band.castShadow = false;
      plate([[0, -0.14], [0.12, 0], [0, 0.2], [-0.12, 0]], 0.05, GOLD, { at: [0, 0.73, 1.08], rot: [-0.35, 0, 0], mat: metal(GOLD), parent: H });
      jewel('#ff4a2c', 0.075, { at: [0, 0.74, 1.13], parent: H });

      // lửa ở hai nắm tay
      const flameMat = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false });
      for (const s of [-1, 1]) {
        const fire = new THREE.Group();
        fire.position.set(s * 0.79, 0.86, 0.16); g.add(fire);
        glow('#ff6a1f', 1.1, { parent: fire, at: [0, 0.2, 0], opacity: 0.55 });
        const tongues = [];
        [['#ff5a1f', 0.17, 0.62, 0.55], ['#ffa51f', 0.12, 0.48, 0.72], ['#ffe98a', 0.075, 0.3, 0.95]].forEach(([c, r, len, o], layer) => {
          for (let k = -1; k <= 1; k++) {
            const l = len * (k ? 0.68 : 1);
            const flame = lock([[0, 0, 0], [k * 0.14 + 0.05, l * 0.4, 0], [k * 0.16 - 0.04, l * 0.72, 0], [k * 0.2 + 0.02, l, 0]], r, c,
              { parent: fire, flat: 1, line: false, center: [0, 0, 1], mat: flameMat(c, o) });
            flame.castShadow = false;
            flame.position.z = layer * 0.05;
            tongues.push(flame);
          }
        });
        const embers = [0, 1, 2, 3].map(() => glow('#ffd45e', 0.13, { parent: fire, opacity: 0.95 }));
        fx.push(t => {
          tongues.forEach((m, i) => {
            const k = 1 + Math.sin(t * (8 + i % 3 * 2) + i * 1.3 + s) * 0.17;
            m.scale.set(2 - k, k, 1);
            m.rotation.z = Math.sin(t * 5 + i) * 0.09;
          });
          embers.forEach((e, i) => {
            const k = (t * 0.7 + i / 4) % 1;
            e.position.set(Math.sin(i * 3 + t * 3) * 0.22, 0.2 + k * 0.9, 0);
            e.material.opacity = 1 - k;
          });
        });
      }
      fx.push(t => scarf.forEach((m, i) => { m.rotation.z = Math.sin(t * 3 + i * PI) * 0.06; m.rotation.y = Math.sin(t * 2.2 + i) * 0.1; }));
    },

    tho(g, h, fx) {
      const clay = '#c48a45', leather = '#5c4130', stoneC = '#9d958c', amber = '#ffb52e';
      body(g, { pants: '#8a6a44', boot: leather, sole: '#33241a', shirt: clay, belt: leather, trim: GOLD, gem: amber, hand: stoneC });
      skirt('#a8733a', GOLD, g, { bottom: 0.62, y: 0.63, height: 0.3, pleats: 8 });
      lathe([[0.36, 0.95], [0.385, 1.1], [0.4, 1.26], [0.33, 1.38]], stoneC, { parent: g, mat: toon(stoneC, { side: THREE.DoubleSide }) });
      plate([[0, -0.22], [0.2, -0.02], [0.16, 0.16], [-0.16, 0.16], [-0.2, -0.02]], 0.05, GOLD, { at: [0, 1.14, 0.39], rot: [-0.08, 0, 0], mat: metal(GOLD), parent: g });
      jewel(amber, 0.1, { at: [0, 1.15, 0.45], scale: [1, 1.2, 0.6], parent: g });
      for (const s of [-1, 1]) {
        for (let k = 0; k < 3; k++) {
          ball(0.27 - k * 0.03, k % 2 ? '#8a827a' : stoneC, { at: [s * (0.46 + k * 0.08), 1.38 - k * 0.1, 0], scale: [1, 0.55, 1.1], parent: g });
        }
        jewel(amber, 0.075, { at: [s * 0.5, 1.5, 0.12], parent: g });
        torus(0.15, 0.04, leather, { at: [s * 0.79, 0.9, 0.16], rot: [PI / 2, s * 0.6, 0], parent: g });
      }

      const H = head(g, h, { mood: 'open', mouth: 'smile', brow: 'calm', browColor: '#4a2d1a' });
      const coffee = '#6b4428';
      hair(H, coffee, '#c99a6c', {
        bangs: [[-0.66, -0.92, 0.1, 0.2], [-0.26, -0.44, 0.24, 0.2], [0.14, 0.02, 0.22, 0.2], [0.55, 0.74, 0.18, 0.2]],
        side: 0.9, back: 1.95, backWidth: 6 });
      // mũ bảo hộ đá
      const helm = new THREE.Group();
      helm.position.set(0, 0.2, -0.04); helm.rotation.x = -0.22; H.add(helm);
      shell(1.2, clay, { parent: helm, scale: [1.02, 0.95, 1] }, 0, PI * 2, 0, 1.04);
      torus(1.05, 0.085, leather, { at: [0, 0.6, 0], rot: [PI / 2, 0, 0], parent: helm });
      torus(1.07, 0.028, GOLD, { at: [0, 0.69, 0], rot: [PI / 2, 0, 0], mat: metal(GOLD), parent: helm });
      for (let i = 0; i < 14; i++) {
        const a = i / 14 * PI * 2;
        ball(0.038, GOLD, { at: [Math.sin(a) * 1.13, 0.6, Math.cos(a) * 1.13], mat: metal(GOLD), parent: helm });
      }
      lock([S(0, 0.7, 1.21), S(0, 1.2, 1.2), [0, 1.17, 0], S(PI, 1.2, 1.2), S(PI, 0.7, 1.21)], 0.11, leather, { parent: helm, flat: 0.5, profile: 'ribbon' });
      plate([[0, -0.2], [0.17, 0.02], [0.08, 0.2], [-0.08, 0.2], [-0.17, 0.02]], 0.07, GOLD, { at: [0, 0.84, 0.88], rot: [-0.62, 0, 0], mat: metal(GOLD), parent: helm });
      jewel(amber, 0.1, { at: [0, 0.86, 0.95], scale: [1, 1.25, 0.6], parent: helm });
      for (const s of [-1, 1]) {
        lock([S(s * 1.45, 0.66, 1.18), [s * 1.42, 0.78, 0.06], [s * 1.56, 1.12, 0.14], [s * 1.36, 1.38, 0.2]], 0.16, '#efe2c4', { parent: helm, flat: 1, center: [s * 1.2, 1.0, 0] });
        torus(0.14, 0.032, leather, { at: [s * 1.33, 0.75, 0.08], rot: [0, PI / 2, s * 0.5], parent: helm });
      }

      // búa đá nạm tinh thể
      rod([0.02, 0.15, -0.8], [1.3, 2.7, -0.8], 0.095, '#8a5a33', g);
      for (let i = 0; i < 7; i++) {
        const k = 0.12 + i * 0.055;
        torus(0.105, 0.028, leather, { at: [0.02 + 1.28 * k, 0.15 + 2.55 * k, -0.8], rot: [PI / 2, -0.46, 0], line: false, parent: g });
      }
      const hammer = new THREE.Group();
      hammer.position.set(1.44, 2.96, -0.8); hammer.rotation.z = -0.47; g.add(hammer);
      plate([[-0.56, -0.3], [-0.42, -0.42], [0.42, -0.42], [0.56, -0.3], [0.56, 0.3], [0.42, 0.42], [-0.42, 0.42], [-0.56, 0.3]], 0.6, stoneC, { parent: hammer }, 0.07);
      for (const s of [-1, 1]) {
        plate([[-0.14, -0.48], [0.14, -0.48], [0.14, 0.48], [-0.14, 0.48]], 0.66, '#7d756d', { at: [s * 0.62, 0, 0], parent: hammer }, 0.055);
        plate([[-0.04, -0.52], [0.04, -0.52], [0.04, 0.52], [-0.04, 0.52]], 0.84, GOLD, { at: [s * 0.4, 0, 0], mat: metal(GOLD), parent: hammer }, 0.02);
        const spikeGem = [[0, 0.5, 0.2], [0, 0.35, 0.13]];
        spikeGem.forEach(([, len, r], i) => mesh(new THREE.ConeGeometry(r, len, 6), amber,
          { at: [s * (0.86 + (i ? 0.02 : 0.08)), i * 0.24 - 0.05, i * 0.1], rot: [0, 0, -s * (PI / 2 - i * 0.55)], mat: glass(amber), parent: hammer }));
      }
      torus(0.22, 0.045, GOLD, { at: [0, 0, 0.4], mat: metal(GOLD), parent: hammer });
      jewel(amber, 0.17, { at: [0, 0, 0.4], scale: [1, 1, 0.6], parent: hammer });
      glow(amber, 0.9, { parent: hammer, at: [0, 0, 0.55], opacity: 0.4 });
      sparkles(hammer, '#fff3c4', [[0.98, 0.26, 0.2], [-0.3, 0.36, 0.45], [-0.9, -0.1, 0.2]], fx);
      // đá vụn lơ lửng
      const rocks = [0.14, 0.1, 0.085, 0.07].map(r => poly(r, stoneC, { parent: g }));
      fx.push(t => rocks.forEach((r, i) => {
        r.position.set([-1.35, -1.5, 1.4, -1.1][i], [0.45, 1.25, 0.4, 0.95][i] + Math.sin(t * 1.8 + i * 1.6) * 0.14, [0.3, 0, 0.35, 0.6][i]);
        r.rotation.set(t * 0.6 + i, t * 0.8, 0);
      }));
    },
  };
  return BUILD;
};
