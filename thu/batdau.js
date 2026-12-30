// Màn "Chạm để bắt đầu": trình duyệt chỉ cho phát tiếng sau khi người chơi chạm, nên cú chạm đầu tiên mở luôn nhạc.
(() => {
  let en = false;
  try { en = localStorage.getItem('nguhanh.lang') === 'en'; } catch { /* bị chặn thì giữ tiếng Việt */ }
  const man = document.createElement('div');
  man.id = 'batdau';
  man.setAttribute('data-khong-dich', '');
  man.innerHTML = `<button type="button">${en ? 'Tap to start' : 'Chạm để bắt đầu'}</button>`;
  // âm thanh (am.js) mở ở lúc nhấc tay, nên chỉ gỡ màn khi có click: cả cú chạm nằm trọn trên màn này
  man.addEventListener('click', () => {
    man.classList.add('di');
    setTimeout(() => man.remove(), 350);
  }, { once: true });
  const mo = () => { document.body.appendChild(man); man.querySelector('button').focus({ preventScroll: true }); };
  // màn chờ che khung cũ: đợi tranh trang chủ tải xong rồi gỡ, cùng lúc mới hiện "Chạm để bắt đầu"
  const cho = document.getElementById('cho');
  if (!cho) return mo();
  let xong = false;
  const go = () => { if (xong) return; xong = true; mo(); cho.remove(); };
  const tranh = new Image();
  const coTranh = new Promise(ok => { tranh.onload = tranh.onerror = ok; });
  tranh.src = `ui/moi2/${matchMedia('(orientation: landscape)').matches ? 'ngang-' : ''}chu.webp`;
  // đợi cả tranh lẫn phông chữ, không thì lộ khung trống chưa có chữ
  Promise.all([coTranh, document.fonts.ready]).then(() => setTimeout(go, 250));
  setTimeout(go, 8000);
})();
