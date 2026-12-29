// Phản hồi khi bấm: nút lún xuống, loé sáng đúng chỗ chạm, rung nhẹ (máy nào cho phép)
(() => {
  const css = document.createElement('style');
  css.textContent = `
  button:not(.cham):not(#board *):active { scale: .93; filter: brightness(1.35) saturate(1.2); }
  #moi#moi .cham:active { background: radial-gradient(closest-side, #fff9, #ffe56655 60%, transparent); }
  .nhay { position: fixed; z-index: 99999; pointer-events: none; border-radius: 999px; transform: translate(-50%, -50%);
    background: radial-gradient(closest-side, #fffd, #ffe566aa 45%, #ff9d2e55 75%, transparent); mix-blend-mode: screen; animation: nhay .45s ease-out forwards; }
  @keyframes nhay { from { opacity: 1; scale: .55; } 40% { opacity: .95; } to { opacity: 0; scale: 1.25; } }`;
  document.head.appendChild(css);
  document.addEventListener('pointerdown', e => {
    const b = e.target.closest?.('button, [role="button"]');
    if (!b || b.disabled || b.closest('#board')) return;
    const r = b.getBoundingClientRect(), n = document.createElement('div');
    n.className = 'nhay';
    Object.assign(n.style, { left: `${r.left + r.width / 2}px`, top: `${r.top + r.height / 2}px`, width: `${Math.min(r.width * 1.1, 420)}px`, height: `${Math.min(r.height * 1.25, 260)}px` });
    document.documentElement.appendChild(n); // ngoài body để màn hình vẽ lại không xoá mất
    setTimeout(() => n.remove(), 460);
    try { navigator.vibrate?.(12); } catch { /* không rung được */ }
  }, true);
})();
