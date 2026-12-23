// Sân khấu 3D. Nếu không tải được Three.js hoặc máy không có WebGL thì giữ nguyên hình 2D.
(async () => {
  let THREE, renderer;
  try {
    THREE = await import('three');
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  } catch (err) {
    console.warn('Không bật được 3D, dùng hình 2D:', err.message);
    return;
  }
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stage = document.querySelector('#stage');
  const canvas = renderer.domElement;
  canvas.id = 'canvas3d';
  canvas.setAttribute('aria-label', 'Nhân vật 3D, kéo để xoay');
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const K = Kit3D(THREE), BUILD = Heroes3D(THREE, K);

  // Đá chính ở góc trên và các mảnh đá nhỏ quay quanh eo (không che mặt).
  function powerStones(h) {
    const group = new THREE.Group();
    const main = K.gem(h, 0.95);
    const halo = K.torus(0.5, 0.012, h.soft, { line: false, parent: main, mat: new THREE.MeshBasicMaterial({ color: h.soft }) });
    const shards = [0, 1, 2, 3].map(() => K.gem(h, 0.38));
    const dust = Array.from({ length: 14 }, () => K.glow(h.soft, 0.1, { star: true, opacity: 0.9 }));
    group.add(main, ...shards, ...dust);
    group.userData.update = t => {
      main.position.set(1.72, 3.62 + Math.sin(t * 1.7) * 0.13, -0.3);
      main.rotation.y = t * 1.3;
      halo.rotation.set(Math.PI / 2.4, t * 0.9, 0);
      shards.forEach((s, i) => {
        const a = t * 0.75 + i * Math.PI / 2;
        s.position.set(Math.cos(a) * 1.62, 0.95 + Math.sin(a) * 0.22 + Math.sin(t * 2 + i) * 0.08, Math.sin(a) * 1.15);
        s.rotation.y = t * 2 + i;
      });
      dust.forEach((d, i) => {
        const a = t * 0.75 - i * 0.17 - 0.2 + (i % 4) * Math.PI / 2;
        d.position.set(Math.cos(a) * 1.62, 0.95 + Math.sin(a) * 0.22 + Math.sin(i * 7) * 0.1, Math.sin(a) * 1.15);
        d.scale.setScalar(0.06 + 0.07 * Math.abs(Math.sin(t * 3 + i)));
      });
    };
    return group;
  }

  /* ---------- cảnh ---------- */
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  scene.add(new THREE.HemisphereLight('#ffffff', '#5a4570', 1.25));
  const sun = new THREE.DirectionalLight('#fff4e4', 1.45);
  sun.position.set(3, 7, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 6, bottom: -3 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);
  const rim = new THREE.DirectionalLight('#ffffff', 1.3);
  rim.position.set(-4, 3, -4);
  scene.add(rim);

  const base = new THREE.Group();
  scene.add(base);
  const std = o => new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.25, ...o });
  const topMat = std(), sideMat = std(), ringMat = new THREE.MeshBasicMaterial();
  const top = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.62, 0.22, 64), topMat);
  top.position.y = -0.11; top.receiveShadow = true;
  const bottom = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 2.0, 0.34, 8), sideMat);
  bottom.position.y = -0.39; bottom.receiveShadow = true;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.035, 8, 80), ringMat);
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.01;
  base.add(top, bottom, ring);

  const orbit = new THREE.Group();
  scene.add(orbit);

  let hero = null, fx = [], dir = 1, born = 0, yaw = 0, drag = null, time = 0;

  function make(h) {
    const g = new THREE.Group(), list = [];
    BUILD[h.id](g, h, list);
    return { g, list };
  }
  function dispose(obj) {
    obj.traverse(o => {
      if (!o.isSprite) o.geometry?.dispose();
      // vật liệu toon, kim loại và viền được dùng chung, chỉ huỷ vật liệu riêng
      if (o.material && !o.material.userData.shared) {
        o.material.map?.dispose();
        o.material.dispose();
      }
    });
  }
  function show(h, d = 1) {
    if (hero) { scene.remove(hero.g); if (!hero.vrm) dispose(hero.g); } // mô hình VRM được giữ lại
    const made = vrms.get(h.id) || make(h);
    hero = made; fx = made.list; dir = d; born = time; yaw = 0;
    scene.add(made.g);
    dispose(orbit); orbit.clear();
    orbit.add(powerStones(h));
    topMat.color.set(h.color); sideMat.color.set(h.deep); ringMat.color.set(h.soft);
  }

  function frame() {
    if (!stage.clientWidth) return;
    const t = still ? 0 : time;
    if (hero) {
      const k = still ? 1 : Math.min(1, (time - born) / 0.55), ease = 1 - (1 - k) ** 3;
      hero.g.rotation.y = yaw + dir * (1 - ease) * Math.PI * 1.2 + (drag ? 0 : Math.sin(t * 0.7) * 0.22);
      hero.g.scale.setScalar(0.6 + 0.4 * ease);
      hero.g.position.y = hero.vrm ? 0 : Math.abs(Math.sin(t * 2.2)) * 0.05;
      const H = hero.g.children.find(c => c.userData.blink);
      H?.userData.blink(!still && t % 4 > 3.85);
      if (H) H.rotation.z = Math.sin(t * 1.1) * 0.035;
      fx.forEach(f => f(t));
    }
    orbit.children[0]?.userData.update(t);
    ring.scale.setScalar(1 + Math.sin(t * 2) * 0.025);
    renderer.render(scene, camera);
  }

  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Lùi máy quay đủ để nhân vật vừa cả chiều cao lẫn chiều ngang.
    const half = Math.tan(camera.fov * Math.PI / 360);
    const d = Math.max(2.75 / half, 2.3 / (half * camera.aspect));
    camera.position.set(0, 1.75 + d * 0.2, d);
    camera.lookAt(0, 1.7, 0);
    camera.updateProjectionMatrix();
    frame();
  }

  /* ---------- ảnh đại diện chụp từ mô hình 3D ---------- */
  function portrait(h) {
    const vrm = vrms.get(h.id), made = vrm || make(h);
    const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 40);
    // mô hình VRM cao khoảng 6 đầu nên chụp gần hơn
    const y = vrm ? vrm.height * 0.87 : 2.3, far = vrm ? 2.7 : 6.6;
    cam.position.set(0, y + (vrm ? 0.05 : 0.25), far);
    cam.lookAt(0, y, 0);
    const hidden = [base, orbit, hero?.g].filter(Boolean);
    hidden.forEach(o => { o.visible = false; });
    const turned = made.g.rotation.y, parent = made.g.parent;
    made.g.rotation.y = 0; made.g.visible = true;
    scene.add(made.g);
    if (!vrm) made.list.forEach(f => f(0));
    renderer.setPixelRatio(1);
    renderer.setSize(200, 200, false);
    renderer.render(scene, cam);
    const img = new Image();
    img.alt = '';
    img.src = canvas.toDataURL();
    document.querySelector(`#roster [data-id="${h.id}"] .ava`).replaceChildren(img);
    made.g.rotation.y = turned;
    if (!parent) scene.remove(made.g);
    if (!vrm) dispose(made.g);
    hidden.forEach(o => { o.visible = true; });
  }

  const note = document.querySelector('#vrm-note');
  const vrms = VRMHeroes(THREE, id => {
    const h = HEROES.find(x => x.id === id);
    if (HEROES[current] === h) show(h);
    portrait(h);
    resize();
  });

  HEROES.forEach(portrait);
  stage.appendChild(canvas);
  document.body.classList.add('is3d');
  window.stage3d = { show, frame };
  show(HEROES[current]);
  new ResizeObserver(resize).observe(stage);
  resize();

  canvas.addEventListener('pointerdown', e => {
    drag = { x: e.clientX, yaw };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', e => { if (drag) { yaw = drag.yaw + (e.clientX - drag.x) * 0.012; if (still) frame(); } });
  canvas.addEventListener('pointerup', () => { drag = null; });
  canvas.addEventListener('pointercancel', () => { drag = null; });

  const picker = document.querySelector('#vrm-file');
  document.querySelector('#vrm-bar').hidden = false;
  document.querySelector('#vrm-pick').onclick = () => picker.click();
  async function use(file) {
    if (!file) return;
    const h = HEROES[current];
    note.textContent = 'Đang nạp mô hình...';
    try {
      await vrms.add(h.id, await file.arrayBuffer());
      note.textContent = `Đã gắn cho ${h.name}. Để giữ lâu dài, chép file vào models/${h.id}.vrm`;
    } catch (err) {
      note.textContent = 'Không nạp được: ' + err.message;
    }
  }
  picker.onchange = () => { use(picker.files[0]); picker.value = ''; };
  stage.addEventListener('dragover', e => e.preventDefault());
  stage.addEventListener('drop', e => { e.preventDefault(); use(e.dataTransfer.files[0]); });
  vrms.autoLoad(HEROES.map(h => h.id));
  window.stage3d.vrms = vrms;

  const clock = new THREE.Clock();
  if (!still) renderer.setAnimationLoop(() => { time += Math.min(clock.getDelta(), 0.05); frame(); });
})();
