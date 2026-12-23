// Khung chat dưới bàn đá: tin của hai bên và thông báo trận đấu.
// Đối thủ là máy nên chỉ đáp bằng câu soạn sẵn; chat với người thật cần máy chủ.
window.Chat = (() => {
  const log = document.querySelector('#chat-log'), form = document.querySelector('#chat-form'), input = document.querySelector('#chat-input');
  const pick = list => list[Math.floor(Math.random() * list.length)];
  let names = { me: 'Bạn', foe: 'Đối thủ' }, timer = 0, lastTalk = 0;
  let relay = null; // có khi đang chơi với người thật: gửi tin sang máy kia, máy không tự đáp

  const LINES = {
    start: ['Chơi đẹp nha!', 'Lên nào!', 'Mình không nương tay đâu.'],
    hurt: ['Ui da!', 'Đau đó nha!', 'Được lắm…', 'Chờ đấy!'],
    hit: ['Trúng chưa? 😝', 'Đỡ nổi không?', 'Hehe.', 'Ăn đòn này!'],
    ult: ['Xem chiêu đây! 🔥', 'Hết đường chạy!', 'Tạm biệt nhé!'],
    dodge: ['Trượt rồi 😎', 'Ngọc của mình xịn mà.'],
    win: ['Mình thắng! Đấu lại không?', 'Về ép ngọc thêm đi 😝'],
    lose: ['Hay đấy, mình thua.', 'Đấu lại đi, lần này mình không thua đâu!'],
    hello: ['Chào bạn 👋', 'Chào! Sẵn sàng chưa?'],
    praise: ['Cảm ơn, bạn cũng khá đấy.', 'Quá khen 😳'],
    taunt: ['Để xem ai khóc trước!', 'Nói ít đánh nhiều đi 😤'],
    other: ['Ừ ha.', 'Tập trung ghép đá đi kìa!', '😄', 'Gì cơ?', 'Đánh xong rồi nói chuyện nhé.'],
  };
  const MATCH = [[/chào|hello|\bhi\b|👋/i, 'hello'], [/hay|giỏi|đỉnh|👍|👏/i, 'praise'], [/gà|thua|yếu|chết|😝|😤/i, 'taunt']];

  function line(cls, who, text) {
    const p = document.createElement('p');
    p.className = cls;
    if (who) { const b = document.createElement('b'); b.textContent = who; p.append(b); }
    p.append(text); // chữ người chơi gõ chỉ được chèn dạng văn bản
    log.append(p);
    while (log.children.length > 60) log.firstChild.remove();
    log.scrollTop = log.scrollHeight;
  }
  const system = text => line('sys', '', text);
  // Đối thủ lên tiếng khi có chuyện; không nói liên tục cho đỡ phiền.
  function react(kind, chance = 1, force = false) {
    const now = performance.now();
    if (relay || Math.random() > chance || (!force && now - lastTalk < 5000)) return;
    lastTalk = now;
    clearTimeout(timer);
    timer = setTimeout(() => line('foe', names.foe, pick(LINES[kind])), 600 + Math.random() * 700);
  }
  function reset(me, foe) {
    names = { me, foe };
    clearTimeout(timer);
    log.replaceChildren();
    document.querySelector('#chat').classList.remove('open');
    lastTalk = 0;
  }
  function send(text) {
    text = text.trim().slice(0, 80);
    if (!text) return;
    line('me', names.me, text);
    if (relay) return relay(text);
    react((MATCH.find(([re]) => re.test(text)) || [0, 'other'])[1], 0.85, true);
  }
  form.onsubmit = e => { e.preventDefault(); send(input.value); input.value = ''; };
  document.querySelector('#chat-quick').onclick = e => {
    const b = e.target.closest('button');
    if (b) send(b.textContent);
  };
  // khung chat thu gọn để dành chỗ cho bàn đá; bấm 💬 mới mở ô nhập
  const box = document.querySelector('#chat');
  document.querySelector('#chat-toggle').onclick = () => { box.classList.toggle('open'); log.scrollTop = log.scrollHeight; };
  const online = fn => { relay = fn; };
  const hear = text => line('foe', names.foe, text);
  return { system, react, reset, send, online, hear };
})();
