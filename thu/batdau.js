// Màn "Chạm để bắt đầu": trình duyệt chỉ cho phát tiếng sau khi người chơi chạm, nên cú chạm đầu tiên mở luôn nhạc.
(() => {
  let en = false;
  try { en = localStorage.getItem('nguhanh.lang') === 'en'; } catch { /* bị chặn thì giữ tiếng Việt */ }
  const man = document.createElement('div');
  man.id = 'batdau';
  man.setAttribute('data-khong-dich', '');
  man.innerHTML = `<button type="button">${en ? 'Tap to start' : 'Chạm để bắt đầu'}</button>`;
  document.body.appendChild(man);
  // âm thanh (am.js) mở ở lúc nhấc tay, nên chỉ gỡ màn khi có click: cả cú chạm nằm trọn trên màn này
  man.addEventListener('click', () => {
    man.classList.add('di');
    setTimeout(() => man.remove(), 350);
  }, { once: true });
  man.querySelector('button').focus({ preventScroll: true });
})();
