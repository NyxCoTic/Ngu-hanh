// Chơi hai máy qua mã phòng. Hai máy chạy cùng một trận (cùng hạt giống ngẫu nhiên) và chỉ gửi nhau nước đi;
// chủ phòng xếp thứ tự các nước nên hai bên không lệch nhau. Tin đi qua một trạm chuyển tiếp công cộng (MQTT qua
// WebSocket) nên hai máy khác mạng (4G, wifi công ty) vẫn gặp nhau được. Trạm này ai cũng dùng được: đừng gửi điều riêng tư.
window.Net = (() => {
  const PROTO = 111, PREFIX = 'nguhanh-thu/', ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const LIB = 'https://cdn.jsdelivr.net/npm/mqtt@5.10.1/dist/mqtt.min.js', BROKER = 'wss://broker.emqx.io:8084/mqtt';
  const KNOCK = 2000, GIVE_UP = 90000;

  let loading = null;
  const loadLib = () => loading ||= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = LIB;
    s.onload = resolve;
    s.onerror = () => { loading = null; s.remove(); reject(new Error('không tải được phần kết nối')); };
    document.head.appendChild(s);
  });
  const random = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), v => ABC[v % ABC.length]).join('');

  // Đường truyền thật. `code` rỗng nghĩa là tạo phòng.
  async function relayLink(code, on) {
    await loadLib();
    const host = !code, room = code || random(5), me = 'nh-' + random(14);
    const inbox = PREFIX + room + (host ? '/h' : '/g'), outbox = PREFIX + room + (host ? '/g' : '/h');
    let rival = null, ready = false, closed = false, seq = 0, last = 0, knock = null;
    const forget = () => { rival = null; last = 0; };
    // phiên giữ lại (clean: false): rớt mạng chốc lát thì trạm giữ tin chờ mình nối lại
    const client = mqtt.connect(BROKER, { clientId: me, clean: false, reconnectPeriod: 1000, connectTimeout: 10000 });
    const post = m => client.publish(outbox, JSON.stringify({ id: me, ...m }), { qos: 1 });
    const stop = () => { closed = true; clearInterval(knock); clearTimeout(limit); };
    const drop = why => { if (closed) return; stop(); client.end(true); on.fail(why); };
    const limit = setTimeout(() => {
      if (host && ready) return; // chủ phòng chờ bao lâu cũng được
      drop(ready || client.connected ? 'Không thấy chủ phòng. Người mời hãy mở lại trang game, giữ nguyên màn mã phòng, rồi bấm link lần nữa.'
        : 'Không nối được tới trạm chuyển tiếp. Đổi mạng (wifi hoặc 4G) rồi thử lại.');
    }, GIVE_UP);

    client.on('connect', () => client.subscribe(inbox, { qos: 1 }, err => {
      if (err || closed) return;
      if (host && !ready) { ready = true; on.code(room); }
      if (!host && !rival) {
        post({ join: 1 });
        knock ||= setInterval(() => { if (client.connected && !rival) post({ join: 1 }); }, KNOCK);
      }
    }));
    client.on('message', (topic, bytes) => {
      if (closed || topic !== inbox) return;
      let m;
      try { m = JSON.parse(String(bytes)); } catch { return; }
      if (!m || typeof m.id !== 'string') return;
      if (host && m.join) {
        if (rival && rival !== m.id) return post({ full: m.id }); // phòng đủ hai người
        const first = !rival;
        rival = m.id;
        post({ ok: m.id });
        if (first) on.open();
      } else if (!host && !rival && m.ok === me) {
        rival = m.id; clearInterval(knock); clearTimeout(limit); on.open();
      } else if (!host && !rival && m.full === me) {
        drop('Phòng này đã đủ hai người.');
      } else if (m.id === rival) {
        if (m.bye) { if (host && on.gone?.()) return forget(); return drop('Đối thủ đã rời phòng.'); }
        if (Number.isInteger(m.n) && m.n > last) { last = m.n; on.data(m.d); } // tin gửi lặp thì bỏ
      }
    });
    client.on('error', e => console.warn(e)); // tự nối lại, hết giờ mới báo

    return {
      host, forget,
      send: d => { if (rival && !closed) post({ n: ++seq, d }); },
      close() {
        if (closed) return;
        if (rival) post({ bye: 1 });
        stop();
        client.end(false);
      },
    };
  }

  /* ---------- mọi thứ nhận từ máy kia đều phải kiểm lại ---------- */
  const heroOk = id => HEROES.some(h => h.id === id);
  const cleanGear = list => (Array.isArray(list) ? list : []).slice(0, Kho.SOCKETS)
    .filter(g => g && Object.hasOwn(Kho.GEMS, g.kind) && Number.isInteger(g.level) && g.level >= 1 && g.level <= 9)
    .map(g => ({ kind: g.kind, level: g.level }));
  const cell = p => Array.isArray(p) && p.length === 2 && p.every(n => Number.isInteger(n) && n >= 0 && n < 7);
  const points = n => Number.isInteger(n) && n >= 0 && n <= 300;
  function cleanCmd(cmd) {
    if (!cmd || !['move', 'ult', 'guard', 'skill', 'duel', 'haul', 'pass'].includes(cmd.c)) return null;
    if (cmd.c === 'haul') return Array.isArray(cmd.n) && cmd.n.length === 6 && cmd.n.every(points) ? { c: 'haul', n: cmd.n.slice() } : null;
    if (cmd.c === 'pass') return Number.isInteger(cmd.n) && cmd.n >= 0 ? { c: 'pass', n: cmd.n } : null;
    // Kim/Hỏa: danh sách các cụm đã chạm
    if (cmd.c === 'ult' && Array.isArray(cmd.at) && cmd.at.length >= 1 && cmd.at.length <= 4 && cmd.at.every(p => Array.isArray(p) && p.length === 2 && cell(p))) return { c: 'ult', at: cmd.at.map(p => [...p]) };
    if (cmd.c === 'ult' && Array.isArray(cmd.at) && cell(cmd.at.slice(0, 2)) && [0, 1, 2, 3, 4, 5, 6, 7].includes(cmd.at[2])) return { c: 'ult', at: cmd.at.slice(0, 3) };
    if (cmd.c !== 'move') return { c: cmd.c };
    return cell(cmd.a) && cell(cmd.b) ? { c: 'move', a: [...cmd.a], b: [...cmd.b] } : null;
  }

  // Một phòng: bắt tay, hàng đợi nước đi, chat, đấu lại, so khớp. `open` là hàm mở đường truyền.
  async function session(open, me, on) {
    let link = null, queue = [], waiter = null, over = false, rival = null, wants = false, rivalWants = false;
    let count = 0, mine = [], theirs = [], seen = Date.now(), warned = false, connected = false, playing = false;
    let ready = false; // khách đã bấm Sẵn sàng trong phòng chờ chưa

    const push = cmd => { if (waiter) { const w = waiter; waiter = null; w(cmd); } else queue.push(cmd); };
    const flush = () => { queue = []; if (waiter) { const w = waiter; waiter = null; w(null); } };
    const close = () => { if (over) return; over = true; clearInterval(beat); flush(); link?.close(); };
    const fail = why => { if (over) return; close(); on.lost(why); };
    const roster = () => ({ k: 'lobby', heroes: [me.hero, rival.hero], ready });
    const lobby = () => { if (!over && !playing) on.lobby?.({ host: link.host, mine: me.hero, rival: rival?.hero ?? null, ready }); };
    const gone = () => { // người khách rời khi chưa đấu
      if (over || playing) return false;
      rival = null; connected = false; warned = false; ready = false; lobby();
      return true;
    };
    const begin = game => {
      flush();
      count = 0; mine = []; theirs = []; wants = rivalWants = false; playing = true; ready = false;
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
        ready = false;
        link.send(roster());
        lobby();
      } else if (m.k === 'pick' && link.host && !playing && rival && heroOk(m.hero)) {
        rival = { hero: m.hero, gear: cleanGear(m.gear) };
        link.send(roster());
        lobby();
      } else if (m.k === 'ready' && link.host && !playing && rival) {
        ready = !!m.on;
        link.send(roster());
        lobby();
      } else if (m.k === 'lobby' && !link.host && !playing && Array.isArray(m.heroes) && m.heroes.every(heroOk)) {
        rival = { hero: m.heroes[0] };
        ready = !!m.ready;
        lobby();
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
      } else if (m.k === 'pause' && playing) {
        on.pause?.(!!m.on);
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
      if (gap > 90000) { if (link.host && gone()) link.forget?.(); else fail('Đối thủ mất kết nối quá lâu.'); }
      else if (gap > 15000 && !warned) { warned = true; on.quiet(); }
    }, 4000);

    link = await open({
      code: on.code,
      data,
      fail,
      gone,
      open: () => {
        connected = true; seen = Date.now();
        if (!link.host) link.send({ k: 'hello', v: PROTO, hero: me.hero, gear: me.gear() });
      },
    });

    return {
      host: link.host,
      close,
      pick(hero) { // đổi tướng trong phòng chờ
        if (over || playing || !heroOk(hero)) return;
        me.hero = hero;
        if (!link.host) link.send({ k: 'pick', hero, gear: me.gear() });
        else if (rival) link.send(roster());
        lobby();
      },
      start() { if (!over && !playing && link.host && rival && ready) deal(); },
      setReady(on) { // khách báo sẵn sàng; chủ phòng chỉ bắt đầu được sau đó
        if (over || playing || link.host || !rival) return;
        ready = !!on;
        link.send({ k: 'ready', on: ready });
        lobby();
      },
      submit(cmd) {
        if (over) return;
        if (!link.host) return link.send({ k: 'req', cmd });
        const full = { ...cmd, side: 'me' };
        link.send({ k: 'cmd', cmd: full });
        push(full);
      },
      // chủ phòng bỏ lượt thay khi máy khách hết giờ mà không tự báo
      skip(n) {
        if (over || !link.host) return;
        const cmd = { c: 'pass', n, side: 'foe' };
        link.send({ k: 'cmd', cmd });
        push(cmd);
      },
      next: () => over ? Promise.resolve(null) : queue.length ? Promise.resolve(queue.shift()) : new Promise(r => { waiter = r; }),
      check(h) {
        if (over) return;
        const n = ++count;
        mine[n] = h;
        link.send({ k: 'hash', n, h });
        compare(n);
      },
      pause: v => { if (!over) link.send({ k: 'pause', on: v }); },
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

  return { session, join: (code, me, on) => session(handlers => relayLink(code, handlers), me, on) };
})();
