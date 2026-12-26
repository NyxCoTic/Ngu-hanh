// Mã sao lưu: gói tiến độ trong trình duyệt thành một đoạn chữ để mang sang máy khác. Không tài khoản, không máy chủ.
(() => {
  const DAU = 'NH1', HE = ['kim', 'moc', 'thuy', 'hoa', 'tho'];
  const NGOC = /^(power|crit|pierce|immune|reflect|absorb):[1-9]$/;
  const laBang = v => !!v && typeof v === 'object' && !Array.isArray(v);
  const toanSo = v => laBang(v) && Object.entries(v).every(([k, n]) => /^\w{1,24}$/.test(k) && (typeof n === 'boolean' || Number.isFinite(n)));
  const doc = s => { try { return JSON.parse(s); } catch { return undefined; } };
  // chỉ nhận đúng những mục game tự lưu, đúng dạng: mã lạ không nhét được gì khác vào máy
  const MUC = {
    'nguhanh.kho': s => {
      const d = doc(s);
      return laBang(d) && laBang(d.inv) && laBang(d.worn)
        && Object.entries(d.inv).every(([k, n]) => NGOC.test(k) && Number.isInteger(n) && n > 0 && n < 1e6)
        && Object.entries(d.worn).every(([h, l]) => HE.includes(h) && Array.isArray(l) && l.length <= 3 && l.every(k => NGOC.test(k)));
    },
    'nguhanh.nguthap': s => toanSo(doc(s)),
    'nguhanh.nhac': s => toanSo(doc(s)),
    'nguhanh.cap': s => toanSo(doc(s)),
    'nguhanh.chieu': s => /^[a-z]{0,12}$/.test(s),
    'nguhanh.daHoc': s => s === '1' || s === '0',
    'nguhanh.level': s => /^[a-z]{2,10}$/.test(s),
    'nguhanh.mute': s => s === '1' || s === '0',
  };
  const tong = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };

  function tao() {
    const goi = {};
    for (const k of Object.keys(MUC)) { const v = localStorage.getItem(k); if (v !== null && MUC[k](v)) goi[k] = v; }
    const than = btoa(JSON.stringify(goi));
    return `${DAU}-${than}-${tong(than)}`;
  }
  // trả về gói đã kiểm, hoặc null nếu mã sai hay thiếu
  function mo(ma) {
    const [dau, than, kiem, ...du] = String(ma).replace(/\s+/g, '').split('-');
    if (dau !== DAU || !than || du.length || than.length > 20000 || tong(than) !== kiem) return null;
    let goi;
    try { goi = doc(atob(than)); } catch { return null; }
    if (!laBang(goi)) return null;
    const muc = Object.entries(goi);
    return muc.length && muc.every(([k, v]) => Object.hasOwn(MUC, k) && typeof v === 'string' && MUC[k](v)) ? goi : null;
  }
  function khoiPhuc(goi) {
    for (const k of Object.keys(MUC)) k in goi ? localStorage.setItem(k, goi[k]) : localStorage.removeItem(k);
  }
  window.SaoLuu = { tao, mo, khoiPhuc };

  const kho = document.querySelector('#open-kho');
  if (!kho) return;
  const mo_ = document.createElement('button');
  mo_.type = 'button';
  mo_.id = 'open-saoluu';
  mo_.textContent = '💾 Sao lưu tiến độ';
  kho.after(mo_);

  const man = document.createElement('div');
  man.id = 'saoluu';
  man.hidden = true;
  man.setAttribute('role', 'dialog');
  man.setAttribute('aria-label', 'Sao lưu tiến độ');
  man.innerHTML = `<button type="button" class="ve">‹ Về</button>
    <h2>Sao lưu</h2>
    <p>Mã giữ ngọc, sao tháp và cài đặt của máy này. Cất mã vào Ghi chú, sang máy khác thì dán vào.</p>
    <button type="button" class="nut lay">Chép mã của tôi</button>
    <textarea class="ra" readonly rows="3" hidden aria-label="Mã sao lưu của bạn"></textarea>
    <h3>Đã có mã?</h3>
    <textarea class="vao" rows="3" placeholder="Dán mã vào đây" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Dán mã sao lưu"></textarea>
    <button type="button" class="nut phuc">Khôi phục</button>
    <p class="bao" aria-live="polite"></p>`;
  document.body.appendChild(man);

  const q = s => man.querySelector(s);
  const bao = t => { q('.bao').textContent = t; };
  let cho = null; // gói đang chờ bấm xác nhận
  const thoi = () => { cho = null; q('.phuc').textContent = 'Khôi phục'; };

  mo_.onclick = e => {
    e.stopPropagation();
    q('.ra').hidden = true;
    q('.vao').value = '';
    bao('');
    thoi();
    man.hidden = false;
  };
  q('.ve').onclick = () => { man.hidden = true; };
  q('.lay').onclick = async () => {
    const ra = q('.ra');
    try { ra.value = tao(); } catch { return bao('Trình duyệt đang chặn lưu trữ nên không lấy được mã.'); }
    ra.hidden = false;
    try { await navigator.clipboard.writeText(ra.value); bao('Đã chép mã. Dán vào Ghi chú để giữ.'); }
    catch { ra.select(); bao('Chưa tự chép được: giữ vào ô mã rồi chọn Sao chép.'); }
  };
  q('.vao').oninput = () => { thoi(); bao(''); };
  q('.phuc').onclick = () => {
    if (!cho) {
      cho = mo(q('.vao').value);
      if (!cho) return bao('Mã không đúng hoặc bị thiếu chữ.');
      q('.phuc').textContent = 'Bấm lần nữa để ghi đè';
      return bao('Tiến độ đang có trên máy này sẽ bị thay bằng tiến độ trong mã.');
    }
    try { khoiPhuc(cho); } catch { thoi(); return bao('Không lưu được trên trình duyệt này.'); }
    location.reload();
  };
})();
