// Đọc mô hình VRM (xuất từ VRoid Studio) và cho đứng, thở, chớp mắt trên sân khấu.
window.VRMHeroes = (THREE, onChange) => {
  const HEIGHT = 3.45; // chiều cao trên sân khấu
  const models = new Map();
  let libs;

  const load = () => libs ||= Promise.all([
    import('three/addons/loaders/GLTFLoader.js'),
    import('@pixiv/three-vrm'),
  ]).catch(err => { libs = null; throw err; });

  async function add(id, buffer) {
    const [{ GLTFLoader }, { VRMLoaderPlugin, VRMUtils }] = await load();
    const loader = new GLTFLoader();
    loader.register(parser => new VRMLoaderPlugin(parser));
    const gltf = await loader.parseAsync(buffer, '');
    const vrm = gltf.userData.vrm;
    if (!vrm) throw new Error('File này không phải mô hình VRM.');

    VRMUtils.rotateVRM0(vrm); // bản 0.0 quay lưng, xoay lại cho quay mặt ra
    const flip = vrm.meta?.metaVersion === '0' ? -1 : 1;
    vrm.scene.traverse(o => { o.frustumCulled = false; if (o.isMesh) o.castShadow = true; });

    const box = new THREE.Box3().setFromObject(vrm.scene);
    const scale = HEIGHT / Math.max(0.01, box.max.y - box.min.y);
    const g = new THREE.Group(), fit = new THREE.Group();
    fit.scale.setScalar(scale);
    fit.position.y = -box.min.y * scale;
    fit.add(vrm.scene);
    g.add(fit);

    const bone = name => vrm.humanoid.getNormalizedBoneNode(name);
    const turn = (name, x = 0, y = 0, z = 0) => bone(name)?.rotation.set(x * flip, y, z * flip);
    let last = 0;
    // Tư thế nghỉ: hạ tay khỏi dáng chữ T, khuỷu hơi cong, thở nhẹ.
    const pose = t => {
      const breath = Math.sin(t * 1.8);
      turn('leftUpperArm', 0.05, 0, -1.17 - breath * 0.025);
      turn('rightUpperArm', 0.05, 0, 1.17 + breath * 0.025);
      turn('leftLowerArm', 0, -0.18, -0.12);
      turn('rightLowerArm', 0, 0.18, 0.12);
      turn('spine', breath * 0.012, 0, Math.sin(t * 0.8) * 0.02);
      turn('neck', -breath * 0.012, Math.sin(t * 0.6) * 0.09, 0);
      turn('head', 0, 0, Math.sin(t * 0.9) * 0.045);
      const k = t % 4.2;
      vrm.expressionManager?.setValue('blink', k > 4 ? Math.sin((k - 4) / 0.2 * Math.PI) : 0);
      vrm.expressionManager?.setValue('relaxed', 0.35);
      vrm.update(Math.min(Math.max(t - last, 0), 0.05)); // tóc và váy đung đưa
      last = t;
    };
    pose(0);

    remove(id);
    models.set(id, { g, list: [pose], vrm, height: HEIGHT, VRMUtils });
    onChange(id);
  }

  function remove(id) {
    const old = models.get(id);
    if (!old) return;
    models.delete(id);
    old.g.removeFromParent();
    old.VRMUtils.deepDispose(old.vrm.scene);
  }

  // Tự nạp models/<id>.vrm nếu có. Chỉ chạy được khi mở game qua máy chủ, không phải file://.
  async function autoLoad(ids) {
    if (!location.protocol.startsWith('http')) return;
    for (const id of ids) {
      try {
        const res = await fetch(`models/${id}.vrm`);
        if (res.ok) await add(id, await res.arrayBuffer());
      } catch (err) {
        console.warn(`Không nạp được models/${id}.vrm:`, err.message);
      }
    }
  }

  return { add, autoLoad, get: id => models.get(id) };
};
