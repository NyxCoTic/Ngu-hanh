// Avatar 3D trong thẻ đấu sĩ (đổi nét mặt, giật lùi khi trúng đòn) và ảnh đá 3D cho bàn ghép.
// Không tải được Three.js hoặc máy không có WebGL thì game dùng hình phẳng như cũ.
window.Avatar3D = async () => {
  const THREE = await import('three');
  const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js');
  const K = Kit3D(THREE), BUILD = Heroes3D(THREE, K);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const SIZE = 160; // thẻ đấu sĩ chỉ rộng 56px

  function gemImages() {
    const snap = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    snap.setSize(144, 144, false);
    snap.toneMapping = THREE.ACESFilmicToneMapping;
    const s = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(snap);
    s.environment = pmrem.fromScene(new RoomEnvironment(), 0.02).texture;
    const key = new THREE.DirectionalLight('#ffffff', 3.4); key.position.set(-4, 5, 2.5); s.add(key);
    const back = new THREE.DirectionalLight('#ffd9a0', 1.1); back.position.set(3, -3, 2); s.add(back);
    const cam = new THREE.OrthographicCamera(-1.08, 1.08, 1.08, -1.08, 0.1, 20);
    cam.position.z = 6;
    // mỗi hệ một kiểu cắt để nhìn hình là nhận ra, không chỉ dựa vào màu
    const CUT = {
      kim: { sides: 8, turn: Math.PI / 8 }, moc: { sides: 6, turn: 0, wide: 0.88 },
      thuy: { sides: 20, turn: 0 }, hoa: { sides: 3, turn: 0, size: 1.2, down: -0.18 },
      tho: { sides: 4, turn: Math.PI / 4, size: 1.14 },
    };
    const COLOR = { kim: '#ffc61a', moc: '#1fc95a', thuy: '#1e90ff', hoa: '#ff3322', tho: '#b9652a' };
    const out = {};
    for (const h of HEROES) {
      const cut = CUT[h.id];
      // mặt bàn phẳng quay về người xem, xung quanh vát hai tầng
      const profile = [[0.001, -0.5], [1, 0], [0.5, 0.62], [0.001, 0.68]].map(([x, y]) => new THREE.Vector2(x, y));
      const geo = new THREE.LatheGeometry(profile, cut.sides).toNonIndexed();
      geo.computeVertexNormals();
      const gem = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({
        color: COLOR[h.id], emissive: COLOR[h.id], emissiveIntensity: 0.1, envMapIntensity: 0.8, metalness: 0.3, roughness: 0.18,
        clearcoat: 1, flatShading: true, side: THREE.DoubleSide }));
      gem.rotation.set(Math.PI / 2, cut.turn, 0, 'XYZ');
      const holder = new THREE.Group();
      holder.add(gem);
      holder.scale.set((cut.wide || 1) * (cut.size || 1), cut.size || 1, 1);
      holder.position.y = cut.down || 0;
      holder.rotation.set(-0.24, 0.2, 0);
      s.add(holder);
      const shine = K.glow('#ffffff', 0.85, { at: [-0.34, 0.36, 1.2], opacity: 0.95, star: true });
      holder.add(shine);
      snap.render(s, cam);
      out[h.id] = snap.domElement.toDataURL();
      s.remove(holder);
      geo.dispose(); gem.material.dispose();
    }
    pmrem.dispose();
    snap.dispose();
    snap.forceContextLoss();
    return out;
  }

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setSize(SIZE, SIZE, false);
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 40);
  camera.position.set(0, 2.45, 7.7);
  camera.lookAt(0, 2.3, 0);

  const list = {};
  function dispose(obj) {
    obj.traverse(o => {
      if (!o.isSprite) o.geometry?.dispose();
      if (o.material && !o.material.userData.shared) { o.material.map?.dispose(); o.material.dispose(); }
    });
  }
  function mount(side, h, holder) {
    const old = list[side];
    if (old?.h === h) { if (!holder.contains(old.canvas)) holder.replaceChildren(old.canvas); old.hold = null; old.until = 0; return; }
    if (old) dispose(old.scene);
    const scene = new THREE.Scene(), body = new THREE.Group(), fx = [];
    scene.add(new THREE.HemisphereLight('#fff6ff', '#6a4a90', 1.35));
    const sun = new THREE.DirectionalLight('#fff0dc', 1.5); sun.position.set(2, 5, 6); scene.add(sun);
    BUILD[h.id](body, h, fx);
    scene.add(body);
    let head = null;
    body.traverse(o => { if (o.userData.face) head = o; });
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = SIZE;
    holder.replaceChildren(canvas);
    list[side] = { h, scene, body, head, fx, canvas, g: canvas.getContext('2d'), dir: side === 'me' ? 1 : -1, mood: null, until: 0, hold: null, kick: 0 };
  }
  // Đổi nét mặt trong `ms` mili giây; ms = 0 là giữ luôn (thắng, gục).
  function feel(side, mood, ms = 700) {
    const a = list[side];
    if (!a) return;
    if (!ms) { a.hold = mood; a.until = 0; return; }
    a.mood = mood;
    a.until = performance.now() + ms;
  }
  function hit(side, heavy) {
    const a = list[side];
    if (!a) return;
    a.kick = heavy ? 1.4 : 1;
    feel(side, 'hurt', heavy ? 1100 : 750);
  }

  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    // đứng yên thì 10 hình/giây là đủ; đang biểu cảm mới vẽ dày hơn
    const busy = Object.values(list).some(a => a.kick > 0.05 || now < a.until || a.hold);
    if (now - last < (busy ? 40 : 100)) return;
    const dt = Math.min(0.1, (now - last) / 1000), t = now / 1000;
    last = now;
    for (const a of Object.values(list)) {
      if (!a.canvas.isConnected || !a.canvas.clientWidth) continue;
      a.kick *= Math.pow(0.012, dt);
      const mood = a.hold || (now < a.until ? a.mood : null);
      a.head?.userData.face(mood || ((t + a.dir) % 3.6 > 3.45 ? 'shut' : 'open'));
      const shake = Math.sin(t * 55) * a.kick * 0.14;
      a.body.rotation.set(-a.kick * 0.18, a.dir * 0.3 + Math.sin(t * 1.3 + a.dir) * 0.09, (mood === 'ko' ? a.dir * 0.28 : 0) + shake * 0.5);
      a.body.position.set(shake, (mood === 'happy' ? Math.abs(Math.sin(t * 8)) * 0.18 : Math.sin(t * 2 + a.dir) * 0.035) - (mood === 'ko' ? 0.15 : 0), -a.kick * 0.35);
      a.fx.forEach(fn => fn(t));
      renderer.render(a.scene, camera);
      a.g.clearRect(0, 0, SIZE, SIZE);
      a.g.drawImage(renderer.domElement, 0, 0);
    }
  }
  requestAnimationFrame(frame);

  return { gems: gemImages(), mount, feel, hit };
};
