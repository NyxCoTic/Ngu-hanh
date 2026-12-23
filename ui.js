const $ = s => document.querySelector(s);
const byId = id => HEROES.find(h => h.id === id);
let current = 0;

// Vòng tương khắc: năm đá xếp theo ngôi sao, mũi tên chỉ hệ bị khắc.
function wheel(active) {
  const order = ['kim', 'moc', 'tho', 'thuy', 'hoa']; // hệ đứng sau bị hệ đứng trước khắc
  const pos = order.map((_, i) => {
    const a = (i * 72 - 90) * Math.PI / 180;
    return [60 + 44 * Math.cos(a), 60 + 44 * Math.sin(a)];
  });
  const arrows = order.map((id, i) => {
    const [x1, y1] = pos[i], [x2, y2] = pos[(i + 1) % 5];
    const len = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / len, uy = (y2 - y1) / len;
    const sx = x1 + ux * 15, sy = y1 + uy * 15, ex = x2 - ux * 15, ey = y2 - uy * 15;
    const on = id === active.id || order[(i + 1) % 5] === active.id;
    const color = on ? byId(id).color : '#ffffff40';
    return `<path d="M${sx} ${sy}L${ex} ${ey}" stroke="${color}" stroke-width="${on ? 3 : 2}"/>
      <path d="M${ex} ${ey}l${-ux * 7 - uy * 4} ${-uy * 7 + ux * 4}l${uy * 8} ${-ux * 8}z" fill="${color}"/>`;
  }).join('');
  const nodes = order.map((id, i) => {
    const h = byId(id), [x, y] = pos[i], on = id === active.id;
    return `<g data-id="${id}" class="node">
      <circle cx="${x}" cy="${y}" r="${on ? 14 : 11}" fill="${h.color}" stroke="${on ? '#fff' : '#0006'}" stroke-width="2"/>
      <text x="${x}" y="${y + 4.500}" text-anchor="middle" font-size="12" fill="#1b1230">${h.element}</text></g>`;
  }).join('');
  return `<svg viewBox="0 0 120 120" role="img" aria-label="Vòng tương khắc ngũ hành">${arrows}${nodes}</svg>`;
}

function chip(label, h) {
  return `<button data-id="${h.id}" style="--e:${h.color}">
    <small>${label}</small><span class="mini">${gem(h)}</span><b>${h.element}</b></button>`;
}

function show(i, dir = 1) {
  current = (i + HEROES.length) % HEROES.length;
  const h = HEROES[current];
  const root = document.documentElement.style;
  root.setProperty('--color', h.color);
  root.setProperty('--deep', h.deep);
  root.setProperty('--soft', h.soft);

  const box = $('#hero');
  box.innerHTML = chibi(h);
  box.style.setProperty('--from', dir * 40 + 'px');
  box.classList.remove('enter'); void box.offsetWidth; box.classList.add('enter');

  window.stage3d?.show(h, dir);
  $('#gem').innerHTML = gem(h);
  $('#orbit').innerHTML = gem(h);
  $('#name').textContent = h.name;
  $('#title').textContent = h.title;
  $('#tag-element').textContent = `Hệ ${h.element} · ${h.stone}`;
  $('#tag-role').textContent = h.role;
  $('#bio').textContent = h.bio;
  $('#beats').innerHTML = chip('Khắc chế', byId(h.beats));
  $('#weak').innerHTML = chip('Bị khắc bởi', HEROES.find(x => x.beats === h.id));
  $('#wheel').innerHTML = wheel(h);
  $('#motes').innerHTML = Array.from({ length: 14 }, (_, k) =>
    `<i style="left:${(k * 37) % 96 + 2}%;--d:${3 + (k % 5) * 0.6}s;--w:${(k % 7) * -0.7}s;--s:${5 + (k % 4) * 3}px"></i>`).join('');
  document.querySelectorAll('#roster button').forEach((b, k) => b.setAttribute('aria-pressed', k === current));
}

$('#roster').innerHTML = HEROES.map(h => `
  <button data-id="${h.id}" style="--e:${h.color}">
    <span class="ava">${avatar(h)}</span>
    <span class="mini">${gem(h)}</span>
    <b>${h.name}</b><small>${h.element}</small>
  </button>`).join('');

document.addEventListener('click', e => {
  const id = e.target.closest('[data-id]')?.dataset.id;
  if (!id) return;
  const i = HEROES.findIndex(h => h.id === id);
  if (i !== current) show(i, i > current ? 1 : -1);
});
$('#prev').onclick = () => show(current - 1, -1);
$('#next').onclick = () => show(current + 1, 1);
addEventListener('keydown', e => {
  if (document.body.matches('.fighting, .stocking')) return;
  if (e.key === 'ArrowLeft') show(current - 1, -1);
  if (e.key === 'ArrowRight') show(current + 1, 1);
});

show(0);
