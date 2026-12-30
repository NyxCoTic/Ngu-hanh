// Nhạc nền và hiệu ứng âm thanh (tệp trong am/, dựng bằng cg-nguon/am_thanh.py).
// Theo nút loa của game; nhạc đổi theo màn: ngoài trận một bài, trong trận một bài.
window.AM = (() => {
  const AC = window.AudioContext || window.webkitAudioContext;
  const FX = ['chon', 'doi', 'ghep', 'ngoc', 'chem', 'no', 'phep', 'thang', 'thua'];
  const TO = { chon: 0.5, doi: 0.5, ghep: 0.6, ngoc: 0.55, chem: 0.8, no: 0.9, phep: 0.75, thang: 0.9, thua: 0.85 };
  // nhạc từ Pixabay (nguồn ghi ở cg-nguon/nhac-goc/NGUON.md); mỗi lần vào màn, hết bài thì sang bài kế
  const NHAC = { menu: ['menu-3', 'menu-4', 'menu-1', 'menu-2'], tran: ['tran-1', 'tran-2', 'tran-3', 'tran-4'] };
  const luot = { menu: Math.random() * 2 | 0, tran: Math.random() * 4 | 0 };
  const NEN = 0.3;
  // tiếng tuyệt chiêu (sét, lửa, đá giậm...) ở ui/manh/; phát chung một bộ phát đã mở khoá, iPhone mới cho kêu
  const CHIEU = ['xuat', 'gam', 'giam', 'kiem', 'song', 'bang', 'vo', 'lua', 'gai', 'hut', 'set'];
  const buf = {}, last = {};
  let ctx = null, chung = null, bed = null, bai = null, dang = null, lang = 0, dangPhat = '';

  const tat = () => {
    const b = document.querySelector('#mute');
    if (b) return b.textContent === '🔇';
    try { return localStorage.getItem('nguhanh.mute') === '1'; } catch { return false; }
  };
  const tai = ten => (buf[ten] ??= fetch(ten.startsWith('ui/') ? `${ten}.mp3?v=1` : `am/${ten}.mp3?v=3`)
    .then(r => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.status))))
    .then(b => new Promise((ok, loi) => ctx.decodeAudioData(b, ok, loi)))
    .catch(() => null));

  function mo() {
    if (!ctx) {
      if (!AC) return false;
      // iPhone: cho phát cả khi máy đang gạt im lặng (đã có nút loa trong game để tắt)
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* máy không hỗ trợ */ }
      try { ctx = new AC(); } catch { return false; }
      chung = ctx.createGain();
      chung.connect(ctx.destination);
      bed = ctx.createGain();
      bed.connect(chung);
      FX.forEach(tai);
      CHIEU.forEach(t => tai(`ui/manh/${t}`));
    }
    if (ctx.state !== 'running' && !document.hidden) ctx.resume()?.catch?.(() => {});
    return true;
  }

  const nguon = (b, to, dich, rate = 1) => {
    const src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = b;
    src.playbackRate.value = rate;
    g.gain.value = to;
    src.connect(g).connect(dich);
    return { src, g };
  };

  function play(ten, rate = 1, to = 1) {
    if (!ctx || tat() || document.hidden) return;
    const now = performance.now();
    if (now - (last[ten] ?? -1e9) < 55) return; // nhiều đá nổ cùng lúc thì không chồng tiếng
    last[ten] = now;
    tai(ten).then(b => { if (b) nguon(b, TO[ten] * to, chung, rate).src.start(); });
  }

  function chieu(ten, to = 1) {
    if (!ctx || tat() || document.hidden) return;
    tai(`ui/manh/${ten}`).then(b => { if (b) nguon(b, to, chung).src.start(); });
  }

  function dung(giay = 0.6) {
    if (!dang) return;
    const { src, g } = dang, t = ctx.currentTime;
    dang = null;
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(g.gain.value, t);
    g.gain.linearRampToValueAtTime(0, t + giay);
    src.stop(t + giay + 0.05);
  }

  async function nhac(ten) {
    if (!ctx || bai === ten) return;
    bai = ten;
    dung();
    if (!ten) return;
    const bang = NHAC[ten], file = `nhac-${bang[luot[ten]++ % bang.length]}`;
    const b = await tai(file);
    delete buf[file]; // bản giải mã nặng, không giữ sau khi phát
    if (!b) { if (bai === ten) bai = null; return; } // tải hỏng thì lần chạm sau thử lại
    if (bai !== ten || dang) return;
    const n = nguon(b, 0, bed);
    n.g.gain.setValueAtTime(0, ctx.currentTime);
    n.g.gain.linearRampToValueAtTime(NEN, ctx.currentTime + 1.2);
    n.src.onended = () => { if (dang === n) { dang = null; bai = null; theoMan(); } };
    n.src.start();
    dang = n;
    dangPhat = file;
  }

  // màn đang mở quyết định bài nhạc
  const theoMan = () => {
    if (!ctx) return;
    if (chung) chung.gain.value = tat() ? 0 : 1;
    if (tat()) { bai = null; dung(0.15); return; }
    if (lang <= performance.now()) nhac(document.body.classList.contains('fighting') ? 'tran' : 'menu');
  };

  // hết trận: nhạc lặng đi cho tiếng thắng, thua
  function ket(win) {
    if (!ctx || tat()) return;
    lang = performance.now() + 5200;
    bai = null;
    dung(0.3);
    play(win ? 'thang' : 'thua');
    setTimeout(theoMan, 5300);
  }

  // điện thoại chỉ cho phát sau khi người chơi chạm vào màn hình
  const cham = e => {
    if (!mo()) return;
    if (e.type === 'pointerdown' && e.target.closest?.('button')) play('chon');
    setTimeout(theoMan, 0);
  };
  // Safari trên điện thoại chỉ mở tiếng lúc NHẤC ngón tay (touchend, pointerup, click), không tính lúc chạm xuống
  const moKhoa = () => {
    if (!mo() || ctx.state === 'running') return;
    const src = ctx.createBufferSource(); // phát một mẫu câm ngay trong lúc chạm để iOS mở hẳn
    src.buffer = ctx.createBuffer(1, 1, 22050);
    src.connect(ctx.destination);
    src.start();
    setTimeout(theoMan, 0);
  };
  for (const loai of ['pointerup', 'touchend', 'click']) addEventListener(loai, moKhoa, true);
  addEventListener('pointerdown', cham, true);
  addEventListener('keydown', cham, true);
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else ctx.resume()?.catch?.(() => {});
  });
  new MutationObserver(theoMan).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  const loa = document.querySelector('#mute');
  if (loa) new MutationObserver(theoMan).observe(loa, { childList: true, characterData: true, subtree: true });

  return { play, chieu, nhac, ket, get bai() { return bai; }, get phat() { return dang ? dangPhat : ''; }, get state() { return ctx?.state; } };
})();
