// Quà đăng nhập 7 ngày và 3 nhiệm vụ mỗi ngày. Tiến độ lưu trên máy người chơi.
window.NGAY = (() => {
  const load = () => { try { return JSON.parse(localStorage.getItem('nguhanh.ngay')) || {}; } catch { return {}; } };
  const save = d => { try { localStorage.setItem('nguhanh.ngay', JSON.stringify(d)); } catch { /* không lưu được */ } };
  const homNay = () => new Date().toLocaleDateString('sv');
  // [số viên, cấp]; ngày thứ 7 thêm một trận mượn chiêu khủng
  const QUA = [[2, 1], [3, 1], [2, 2], [3, 2], [4, 2], [2, 3], [3, 3]];
  const VIEC = [
    { key: 'thang', ten: 'Thắng 2 trận', can: 2, qua: [3, 1] },
    { key: 'chieu', ten: 'Tung tuyệt chiêu 3 lần', can: 3, qua: [2, 1] },
    { key: 'man', ten: 'Qua 1 màn tháp', can: 1, qua: [1, 2] },
  ];
  // sang ngày mới thì làm lại nhiệm vụ; số ngày đã nhận quà thì giữ
  function doc() {
    const d = load();
    if (d.ngay !== homNay()) Object.assign(d, { ngay: homNay(), daNhan: false, viec: {}, lay: {} });
    d.tong ||= 0;
    return d;
  }
  const xem = go => (window.CG?.ad ?? (f => f()))(go);
  const homNayThu = d => (d.daNhan ? d.tong - 1 : d.tong) % 7;
  const chuQua = ([n, cap]) => `${n} ngọc cấp ${cap}`;

  function ghi(key) {
    const d = doc();
    d.viec[key] = (d.viec[key] || 0) + 1;
    save(d);
  }
  let vua = []; // ngọc vừa nhận, để khoe trên bảng
  function nhan(x2) {
    const d = doc();
    if (d.daNhan) return;
    const i = homNayThu(d), [n, cap] = QUA[i];
    d.daNhan = true;
    d.tong++;
    save(d);
    vua = Kho.tang(n * (x2 ? 2 : 1), cap);
    if (i === 6) {
      const khoa = window.MANH.CHIEU.filter(s => s.dmg);
      try { localStorage.setItem('nguhanh.muon', khoa[Math.floor(Math.random() * khoa.length)].id); } catch { /* bỏ qua */ }
    }
  }
  function lay(key) {
    const d = doc(), v = VIEC.find(x => x.key === key);
    if (d.lay[key] || (d.viec[key] || 0) < v.can) return;
    d.lay[key] = true;
    save(d);
    vua = Kho.tang(v.qua[0], v.qua[1]);
  }
  // có gì đang chờ nhận không
  const cho = () => { const d = doc(); return !d.daNhan || VIEC.some(v => !d.lay[v.key] && (d.viec[v.key] || 0) >= v.can); };

  function html() {
    const d = doc(), i = homNayThu(d);
    const moc = QUA.map((q, k) => `<li class="${k < i || k === i && d.daNhan ? 'xong' : k === i ? 'nay' : ''}">Ngày ${k + 1}<b>${q[0]} viên</b><small>cấp ${q[1]}${k === 6 ? '<br>+ chiêu' : ''}</small></li>`).join('');
    const viec = VIEC.map(v => {
      const co = Math.min(v.can, d.viec[v.key] || 0);
      return `<li><span>${v.ten}<small>${co}/${v.can} · thưởng ${chuQua(v.qua)}</small></span>${d.lay[v.key] ? '<em>Đã nhận ✓</em>' : `<button type="button" data-viec="${v.key}" ${co < v.can ? 'disabled' : ''}>Nhận</button>`}</li>`;
    }).join('');
    const ngoc = vua.length ? `<p class="vua">Vừa nhận: ${vua.map(g => `${Kho.GEMS[g.kind].name} cấp ${g.level}`).join(', ')}</p>` : '';
    return `<h3>Quà đăng nhập</h3><ol class="moc">${moc}</ol>
      ${d.daNhan ? '<p>Đã nhận quà hôm nay. Mai quay lại nhé!</p>' : `<button type="button" data-qua="1">🎁 Nhận quà: ${chuQua(QUA[i])}${i === 6 ? ' + mượn chiêu khủng' : ''}</button><button type="button" data-qua="2">📺 Xem quảng cáo, nhận gấp đôi</button>`}
      ${ngoc}<h3>Nhiệm vụ hôm nay</h3><ul class="viec">${viec}</ul>`;
  }
  // gắn nút bấm vào khung đã dựng; `veLai` vẽ lại cả bảng
  function gan(khung, veLai) {
    khung.querySelectorAll('[data-qua]').forEach(b => { b.onclick = () => b.dataset.qua === '2' ? xem(() => { nhan(true); veLai(); }) : (nhan(false), veLai()); });
    khung.querySelectorAll('[data-viec]').forEach(b => { b.onclick = () => { lay(b.dataset.viec); veLai(); }; });
  }
  return { ghi, cho, html, gan, don: () => { vua = []; } };
})();
