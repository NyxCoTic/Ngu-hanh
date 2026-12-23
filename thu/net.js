// Chơi hai máy qua mã phòng. Hai máy chạy cùng một trận (cùng hạt giống ngẫu nhiên) và chỉ gửi nhau nước đi;
// chủ phòng xếp thứ tự các nước nên hai bên không lệch nhau. Kết nối thẳng giữa hai máy bằng PeerJS (WebRTC).
window.Net = (() => {
  const PROTO = 103, PREFIX = 'nguhanh-thu-', ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const LIB = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';

  let loading = null;
  const loadLib = () => loading ||= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = LIB;
    s.onload = resolve;
    s.onerror = () => { loading = null; s.remove(); reject(new Error('không tải được PeerJS')); };
    document.head.appendChild(s);
  });

  // Đường truyền thật. `code` rỗng nghĩa là tạo phòng.
  async function peerLink(code, on) {
    await loadLib();
    const host = !code;
    const room = code || Array.from(crypto.getRandomValues(new Uint8Array(5)), n => ABC[n % ABC.length]).join('');
    const peer = host ? new Peer(PREFIX + room) : new Peer();
    let conn = null;
    const wire = c => {
      conn = c;
      c.on('open', on.open);
      c.on('data', on.data);
      c.on('close', () => on.fail('Đối thủ đã rời phòng.'));
      c.on('error', () => on.fail('Đường truyền bị lỗi.'));
    };
    peer.on('open', () => {
      if (host) on.code(room);
      else wire(peer.connect(PREFIX + room, { reliable: true, serialization: 'json' }));
    });
    if (host) peer.on('connection', c => {
      if (conn) c.on('open', () => c.close()); // phòng đủ hai người
      else wire(c);
    });
    peer.on('error', e => on.fail(e.type === 'peer-unavailable' ? 'Không tìm thấy phòng này.' : `Không kết nối được (${e.type}).`));
    return { host, send: d => { if (conn?.open) conn.send(d); }, close: () => peer.destroy() };
  }

  /* ---------- mọi thứ nhận từ máy kia đều phải kiểm lại ---------- */
  const heroOk = id => HEROES.some(h => h.id === id);
  const cleanGear = list => (Array.isArray(list) ? list : []).slice(0, Kho.SOCKETS)
    .filter(g => g && Object.hasOwn(Kho.GEMS, g.kind) && Number.isInteger(g.level) && g.level >= 1 && g.level <= 9)
    .map(g => ({ kind: g.kind, level: g.level }));
  const cell = p => Array.isArray(p) && p.length === 2 && p.every(n => Number.isInteger(n) && n >= 0 && n < 7);
  const points = n => Number.isInteger(n) && n >= 0 && n <= 300;
  function cleanCmd(cmd) {
    if (!cmd || !['move', 'ult', 'guard', 'skill', 'score', 'pick'].includes(cmd.c)) return null;
    if (cmd.c === 'score') return points(cmd.n) ? { c: 'score', n: cmd.n } : null;
    if (cmd.c === 'pick') return cmd.n === 0 || cmd.n === 1 ? { c: 'pick', n: cmd.n } : null;
    if (cmd.c !== 'move') return { c: cmd.c };
    return cell(cmd.a) && cell(cmd.b) ? { c: 'move', a: [...cmd.a], b: [...cmd.b] } : null;
  }

  // Một phòng: bắt tay, hàng đợi nước đi, chat, đấu lại, so khớp. `open` là hàm mở đường truyền.
  async function session(open, me, on) {
    let link = null, queue = [], waiter = null, over = false, rival = null, wants = false, rivalWants = false;
    let count = 0, mine = [], theirs = [], seen = Date.now(), warned = false, connected = false, playing = false;

    const push = cmd => { if (waiter) { const w = waiter; waiter = null; w(cmd); } else queue.push(cmd); };
    const flush = () => { queue = []; if (waiter) { const w = waiter; waiter = null; w(null); } };
    const close = () => { if (over) return; over = true; clearInterval(beat); flush(); link?.close(); };
    const fail = why => { if (over) return; close(); on.lost(why); };
    const begin = game => {
      flush();
      count = 0; mine = []; theirs = []; wants = rivalWants = false; playing = true;
      on.start(game);
    };
    function deal() { // chỉ chủ phòng gọi
      const game = { seed: crypto.getRandomValues(new Int32Array(1))[0], heroes: [me.hero, rival.hero], gear: [me.gear(), rival.gear] };
      link.send({ k: 'start', ...game });
      begin(game);
    }
    const compare = n => {
      if (mine[n] === undefined || theirs[n] === undefined || mine[n] === theirs[n]) return;
      fail('Hai máy bị lệch trận. Hãy tải lại trang ở cả hai máy rồi tạo phòng mới.');
    };
    function data(m) {
      if (over || !m || typeof m !== 'object') return;
      seen = Date.now(); warned = false;
      if (m.k === 'hello' && link.host && !playing) {
        if (m.v !== PROTO) return fail('Hai máy dùng hai bản game khác nhau. Hãy tải lại trang.');
        if (!heroOk(m.hero)) return;
        rival = { hero: m.hero, gear: cleanGear(m.gear) };
        deal();
      } else if (m.k === 'start' && !link.host && Array.isArray(m.heroes) && m.heroes.every(heroOk) && Number.isInteger(m.seed) && Array.isArray(m.gear)) {
        begin({ seed: m.seed, heroes: m.heroes.slice(0, 2), gear: [cleanGear(m.gear[0]), cleanGear(m.gear[1])] });
      } else if (m.k === 'req' && link.host && playing) {
        const cmd = cleanCmd(m.cmd);
        if (cmd) { cmd.side = 'foe'; link.send({ k: 'cmd', cmd }); push(cmd); }
      } else if (m.k === 'cmd' && !link.host && playing) {
        const cmd = cleanCmd(m.cmd);
        if (cmd) push({ ...cmd, side: m.cmd.side === 'foe' ? 'foe' : 'me' });
      } else if (m.k === 'live' && points(m.n)) {
        on.score(m.n);
      } else if (m.k === 'chat' && typeof m.text === 'string') {
        on.chat(m.text.slice(0, 80));
      } else if (m.k === 'again' && playing) {
        rivalWants = true;
        if (link.host) { rival.gear = cleanGear(m.gear); if (wants) return deal(); }
        on.again();
      } else if (m.k === 'hash' && Number.isInteger(m.n)) {
        theirs[m.n] = m.h;
        compare(m.n);
      }
    }

    // nhịp tim: máy kia khoá màn hình hay rớt mạng thì không phải lúc nào cũng báo đóng
    const beat = setInterval(() => {
      if (!connected) return;
      link?.send({ k: 'ping' });
      const gap = Date.now() - seen;
      if (gap > 90000) fail('Đối thủ mất kết nối quá lâu.');
      else if (gap > 15000 && !warned) { warned = true; on.quiet(); }
    }, 4000);

    link = await open({
      code: on.code,
      data,
      fail,
      open: () => {
        connected = true; seen = Date.now();
        if (!link.host) link.send({ k: 'hello', v: PROTO, hero: me.hero, gear: me.gear() });
      },
    });

    return {
      host: link.host,
      close,
      submit(cmd) {
        if (over) return;
        if (!link.host) return link.send({ k: 'req', cmd });
        const full = { ...cmd, side: 'me' };
        link.send({ k: 'cmd', cmd: full });
        push(full);
      },
      next: () => over ? Promise.resolve(null) : queue.length ? Promise.resolve(queue.shift()) : new Promise(r => { waiter = r; }),
      check(h) {
        if (over) return;
        const n = ++count;
        mine[n] = h;
        link.send({ k: 'hash', n, h });
        compare(n);
      },
      chat: text => { if (!over) link.send({ k: 'chat', text }); },
      live: n => { if (!over) link.send({ k: 'live', n: Math.min(300, n) }); },
      again() {
        if (over) return;
        wants = true;
        if (link.host && rivalWants) return deal();
        link.send({ k: 'again', gear: me.gear() });
      },
    };
  }

  return { session, join: (code, me, on) => session(handlers => peerLink(code, handlers), me, on) };
})();
