// Trợ lực: những thứ người chơi tự bấm xem quảng cáo để nhận. Bản không gắn quảng cáo thì nhận luôn.
window.TROLUC = (() => {
  const RUONG_NGAY = 5;
  const doc = key => { try { return localStorage.getItem(key); } catch { return null; } };
  const ghi = (key, v) => { try { localStorage.setItem(key, v); } catch { /* không lưu được */ } };
  const xem = go => (window.CG?.ad ?? (f => f()))(go);
  const homNay = () => new Date().toLocaleDateString('sv');
  const daMo = () => { const [ngay, n] = (doc('nguhanh.ruong') || '').split(':'); return ngay === homNay() ? +n : 0; };
  // trận thắng kế tiếp được gấp đôi ngọc: hỏi một lần là dùng mất
  const x2 = () => { if (doc('nguhanh.x2') !== '1') return false; ghi('nguhanh.x2', ''); return true; };

  let man = null, qua = '', the = 'qua';
  function open() {
    man ??= document.body.appendChild(Object.assign(document.createElement('div'), { id: 'troluc' }));
    const bac = Math.min(window.battle.TUNE.capMax, window.MANH.cap()), con = RUONG_NGAY - daMo(), doi = doc('nguhanh.x2') === '1';
    man.innerHTML = `<button type="button" class="ve">‹ Về</button><h2>Quà & Trợ lực</h2>
      <nav><button type="button" data-the="qua" aria-pressed="${the === 'qua'}">Quà & nhiệm vụ</button><button type="button" data-the="luc" aria-pressed="${the === 'luc'}">Trợ lực</button></nav>
      <section ${the === 'qua' ? '' : 'hidden'}>${window.NGAY.html()}</section>
      <section ${the === 'luc' ? '' : 'hidden'}><p>Cấp ${window.MANH.cap()}: trong tháp được cộng <b>+${Math.round((bac - 1) * window.battle.TUNE.capHp * 100)}% máu, +${Math.round((bac - 1) * window.battle.TUNE.capGiap)} giáp</b>${bac >= window.battle.TUNE.capMax ? ' (tối đa)' : ''}.</p>
      <button type="button" data-a="ruong" ${con ? '' : 'disabled'}>📺 Mở rương ngọc<small>6 viên cấp 2, có Sinh Lực và Thiết Giáp · hôm nay còn ${con} lần</small></button>
      <button type="button" data-a="x2" ${doi ? 'disabled' : ''}>📺 ${doi ? 'Đã bật gấp đôi ngọc ✓' : 'Gấp đôi ngọc'}<small>cho lần nhận ngọc thắng trận kế tiếp</small></button>
      <button type="button" data-a="muon">📺 Mượn chiêu khủng<small>chọn chiêu chưa mở, dùng 1 trận</small></button>
      <button type="button" data-a="kho">💎 Khảm ngọc<small>lắp ngọc vừa nhận cho nhân vật</small></button>
      <div class="qua">${qua}</div></section>`;
    man.querySelectorAll('[data-the]').forEach(b => { b.onclick = () => { the = b.dataset.the; open(); }; });
    man.hidden = false;
    man.querySelector('.ve').onclick = dong;
    window.NGAY.gan(man, open);
    man.querySelectorAll('[data-a]').forEach(b => { b.onclick = () => lam[b.dataset.a](); });
  }
  const dong = () => { qua = ''; window.NGAY.don(); man.hidden = true; };
  const lam = {
    ruong: () => xem(() => {
      if (daMo() >= RUONG_NGAY) return;
      ghi('nguhanh.ruong', `${homNay()}:${daMo() + 1}`);
      const gom = new Map();
      for (const d of Kho.ruong()) gom.set(d.kind, (gom.get(d.kind) ?? 0) + 1);
      qua = `<p>Nhận được:</p>${[...gom].map(([k, n]) => `<figure>${Kho.orb(k, 2)}<figcaption>${Kho.GEMS[k].name} ×${n}</figcaption></figure>`).join('')}`;
      open();
    }),
    x2: () => xem(() => { ghi('nguhanh.x2', '1'); open(); }),
    muon: () => { dong(); window.MANH.open(); },
    kho: () => { dong(); document.querySelector('#leo-map')?.remove(); Kho.open(document.querySelector('#roster [aria-pressed="true"]')?.dataset.id); },
  };
  return { xem, open, x2 };
})();
