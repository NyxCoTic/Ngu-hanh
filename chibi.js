// Nhân vật chibi và đá ngũ hành, vẽ hoàn toàn bằng SVG.
const INK = '#2a1b2e';
const SKIN = '#ffdcc2';

const HEROES = [
  { id: 'kim', element: 'Kim', name: 'Ngân Linh', title: 'Kiếm sĩ ánh bạc', role: 'Công kích',
    color: '#f2c14e', deep: '#8a6414', soft: '#fff3c4', stone: 'Kim Thạch', beats: 'moc',
    bio: 'Cô bé ít nói, coi thanh kiếm như bạn thân. Ra đòn nhanh, gọn và chính xác.' },
  { id: 'moc', element: 'Mộc', name: 'Diệp Nhi', title: 'Người giữ rừng', role: 'Hồi phục',
    color: '#5fc26a', deep: '#1f6b3a', soft: '#d8f7cf', stone: 'Mộc Thạch', beats: 'tho',
    bio: 'Lớn lên giữa rừng già, nói chuyện được với cây cỏ. Luôn chăm sóc đồng đội trước.' },
  { id: 'thuy', element: 'Thủy', name: 'Lam Miên', title: 'Phù thủy sóng biển', role: 'Khống chế',
    color: '#45b4f0', deep: '#1c5a99', soft: '#d3f1ff', stone: 'Thủy Thạch', beats: 'hoa',
    bio: 'Mơ màng và hay ngủ gật, nhưng khi tỉnh táo thì gọi được cả cơn sóng lớn.' },
  { id: 'hoa', element: 'Hỏa', name: 'Viêm Bảo', title: 'Võ sĩ lửa', role: 'Bùng nổ',
    color: '#ff6b45', deep: '#a3261a', soft: '#ffd9c2', stone: 'Hỏa Thạch', beats: 'kim',
    bio: 'Nóng nảy, hiếu thắng, tốt bụng. Càng đánh càng hăng, hai nắm đấm rực lửa.' },
  { id: 'tho', element: 'Thổ', name: 'Nham Đôn', title: 'Hộ vệ đá tảng', role: 'Phòng thủ',
    color: '#c99357', deep: '#6f4520', soft: '#f4dfbf', stone: 'Thổ Thạch', beats: 'thuy',
    bio: 'Chậm rãi và hiền lành. Vác chiếc búa đá to hơn người, đứng đâu vững đó.' },
];

/* ---------- đá sức mạnh ---------- */
const GEM_SHAPES = {
  kim: 'M50 6L86 30V70L50 94L14 70V30Z',
  moc: 'M50 4C80 20 92 46 82 68C74 86 60 94 50 96C40 94 26 86 18 68C8 46 20 20 50 4Z',
  thuy: 'M50 4C62 28 86 46 86 64C86 84 70 96 50 96C30 96 14 84 14 64C14 46 38 28 50 4Z',
  hoa: 'M54 4C54 24 84 36 84 64C84 84 68 96 50 96C30 96 16 82 16 64C16 50 24 40 30 34C30 46 36 50 40 50C34 30 44 14 54 4Z',
  tho: 'M30 10H72L92 42L82 82L52 94L18 84L8 46Z',
};

function gem(h) {
  const d = GEM_SHAPES[h.id];
  return `<svg viewBox="0 0 100 100" aria-hidden="true">
    <path d="${d}" fill="${h.color}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
    <path d="${d}" fill="${h.deep}" opacity=".45" transform="translate(50 56) scale(.66) translate(-50 -50)"/>
    <path d="${d}" fill="${h.soft}" opacity=".7" transform="translate(47 50) scale(.42) translate(-50 -50)"/>
    <ellipse cx="34" cy="34" rx="7" ry="11" fill="#fff" transform="rotate(35 34 34)"/>
    <circle cx="68" cy="74" r="4" fill="#fff" opacity=".8"/>
  </svg>`;
}

/* ---------- phần chung của chibi ---------- */
const P = (d, fill, extra = '') =>
  `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" ${extra}/>`;
const L = (d, color = INK, w = 4) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

function eye(x, iris, mood) {
  if (mood === 'sleepy') {
    return `<g class="eye">
      <ellipse cx="${x}" cy="152" rx="15" ry="17" fill="#fff"/>
      <ellipse cx="${x}" cy="155" rx="11" ry="13" fill="${iris}"/>
      <ellipse cx="${x}" cy="157" rx="6" ry="8" fill="${INK}"/>
      <circle cx="${x - 4}" cy="150" r="4" fill="#fff"/>
      <path d="M${x - 17} 146Q${x} 136 ${x + 17} 146V134H${x - 17}Z" fill="${SKIN}"/>
      ${L(`M${x - 17} 146Q${x} 139 ${x + 17} 146`, INK, 5)}
    </g>`;
  }
  return `<g class="eye">
    <ellipse cx="${x}" cy="150" rx="15" ry="19" fill="#fff"/>
    <ellipse cx="${x}" cy="152" rx="12" ry="16" fill="${iris}"/>
    <ellipse cx="${x}" cy="154" rx="7" ry="10" fill="${INK}"/>
    <circle cx="${x - 5}" cy="144" r="5" fill="#fff"/>
    <circle cx="${x + 5}" cy="160" r="2.5" fill="#fff"/>
    ${L(`M${x - 17} 140Q${x} 126 ${x + 17} 140`, INK, 5)}
  </g>`;
}

function face(h, { mood, mouth, brow }) {
  const mouths = {
    smile: L('M138 180Q150 190 162 180'),
    open: P('M136 178Q150 176 164 178Q160 196 150 196Q140 196 136 178Z', '#8c2f3a') +
      '<path d="M142 190q8-7 16 0q-8 6-16 0z" fill="#ff8a8a"/>',
    small: `<ellipse cx="150" cy="182" rx="6" ry="7" fill="#8c2f3a" stroke="${INK}" stroke-width="3"/>`,
    flat: L('M142 182Q150 186 158 182'),
  };
  const brows = {
    calm: L('M100 124Q114 118 128 124') + L('M172 124Q186 118 200 124'),
    fierce: L('M100 118L128 128', INK, 6) + L('M200 118L172 128', INK, 6),
    soft: L('M102 122Q114 120 126 126') + L('M198 122Q186 120 174 126'),
  };
  return `${eye(116, h.deep, mood)}${eye(184, h.deep, mood)}${brows[brow]}${mouths[mouth]}
    <ellipse cx="95" cy="174" rx="12" ry="7" fill="#ff8f8f" opacity=".55"/>
    <ellipse cx="205" cy="174" rx="12" ry="7" fill="#ff8f8f" opacity=".55"/>`;
}

const head = () =>
  P('M68 132C68 80 104 56 150 56S232 80 232 132C232 184 200 208 150 208S68 184 68 132Z', SKIN) +
  P('M70 142q-14-4-12 12t18 14', SKIN) + P('M230 142q14-4 12 12t-18 14', SKIN);

const legs = (pants, boot) =>
  P('M122 268h24v40h-24z', pants) + P('M154 268h24v40h-24z', pants) +
  P('M118 298h30v20q0 8-8 8h-28q-8 0-6-8q2-10 12-20z', boot) +
  P('M182 298h-30v20q0 8 8 8h28q8 0 6-8q-2-10-12-20z', boot);

const arm = (side, sleeve, hand = SKIN) => side < 0
  ? P('M118 212Q92 220 88 250L106 258Q112 238 126 232Z', sleeve) +
    `<circle cx="95" cy="260" r="13" fill="${hand}" stroke="${INK}" stroke-width="4"/>`
  : P('M182 212Q208 220 212 250L194 258Q188 238 174 232Z', sleeve) +
    `<circle cx="205" cy="260" r="13" fill="${hand}" stroke="${INK}" stroke-width="4"/>`;

/* ---------- từng nhân vật ---------- */
const PARTS = {
  kim: h => ({
    face: { mood: 'open', mouth: 'flat', brow: 'calm' },
    back:
      P('M76 110C40 150 36 232 62 268C70 240 84 232 92 236C78 200 82 160 96 130Z', '#e9e6f2') +
      P('M224 110C260 150 264 232 238 268C230 240 216 232 208 236C222 200 218 160 204 130Z', '#e9e6f2'),
    body:
      legs('#4a4263', '#e8b63c') +
      P('M122 202h56l18 76q-46 16-92 0z', '#fbfaff') +
      P('M150 204l-22 4 22 34 22-34z', '#e8b63c') +
      P('M113 246q37 10 74 0l3 14q-40 12-80 0z', '#e8b63c') +
      '<circle cx="150" cy="255" r="7" fill="#fff3c4" stroke="#2a1b2e" stroke-width="3"/>' +
      arm(-1, '#fbfaff'),
    front:
      // kiếm
      `<g class="weapon" transform="rotate(17 205 260)">${P('M226 44l14 18-22 168-18-4z', '#e6f2ff')}${L('M230 62l-18 158', '#9fc4e8', 3)}
        ${P('M188 220l54 12-4 14-54-12z', '#e8b63c')}${P('M205 236l16 3-6 40-16-3z', '#4a4263')}
        <circle cx="206" cy="282" r="9" fill="#e8b63c" stroke="${INK}" stroke-width="4"/></g>` +
      arm(1, '#fbfaff'),
    hair:
      P('M64 140C52 70 100 40 150 40S248 70 236 140C226 112 214 100 204 98C206 110 200 118 192 122C192 106 182 94 170 88C160 112 128 126 100 124C104 116 108 110 112 104C92 108 74 122 64 140Z', '#f6f4fb') +
      L('M150 52Q116 60 98 88', '#c9c3dc') +
      P('M104 54l8-30 18 18 20-28 20 28 18-18 8 30q-46-14-92 0z', '#e8b63c') +
      '<circle cx="150" cy="40" r="6" fill="#7fd4ff" stroke="#2a1b2e" stroke-width="3"/>',
  }),

  moc: h => ({
    face: { mood: 'open', mouth: 'open', brow: 'soft' },
    back:
      P('M150 46C66 46 38 130 58 206C40 214 46 244 72 240C92 262 118 232 110 208L190 208C182 232 208 262 228 240C254 244 260 214 242 206C262 130 234 46 150 46Z', '#7a4a2a'),
    body:
      legs('#8fd07a', '#8a5a33') +
      P('M122 202h56l22 74l-18 10l-14-10l-18 12l-18-12l-14 10l-18-10z', '#4caf5c') +
      P('M122 202q28 36 56 0l-10-4h-36z', '#d8f7cf') +
      P('M116 244q34 10 68 0l3 12q-37 12-74 0z', '#8a5a33') +
      arm(-1, '#4caf5c'),
    front:
      // gậy mầm cây
      `<g class="weapon" transform="rotate(19 205 260)">${P('M214 104q14 4 10 24q-10 30-8 60q2 60-6 138l-12-2q4-76 4-136q0-34 6-62q-8-16 6-22z', '#a8713f')}
        ${P('M215 108q-32-4-36-38q32-2 36 38z', '#7ddc6a')}${P('M217 108q4-40 44-44q-4 38-44 44z', '#5fc26a')}
        <circle cx="216" cy="110" r="13" fill="#ff9ec4" stroke="${INK}" stroke-width="4"/>
        <circle cx="216" cy="110" r="4" fill="#ffe27a"/></g>` +
      arm(1, '#4caf5c'),
    hair:
      P('M66 140C56 74 100 46 150 46S244 74 234 140C220 118 206 108 190 104C184 116 170 120 160 118C166 108 166 100 164 92C144 118 100 128 82 122C78 128 70 134 66 140Z', '#8d5a34') +
      L('M150 58Q120 64 100 90', '#b87d4f') +
      P('M148 50C130 20 96 22 92 26C98 50 124 60 148 50Z', '#7ddc6a') +
      P('M150 50C158 16 192 12 198 14C198 40 176 58 150 50Z', '#5fc26a') +
      L('M106 30Q130 36 147 49M190 20Q166 30 152 49', '#2f7a45', 3) +
      '<g stroke="#2a1b2e" stroke-width="3"><circle cx="86" cy="94" r="9" fill="#ff9ec4"/><circle cx="86" cy="94" r="3" fill="#ffe27a"/></g>',
  }),

  thuy: h => ({
    face: { mood: 'sleepy', mouth: 'small', brow: 'soft' },
    back:
      P('M78 108C30 112 18 170 40 204C52 224 34 244 18 246C50 278 96 252 86 214C76 180 84 150 98 130Z', '#4fc0f5') +
      P('M222 108C270 112 282 170 260 204C248 224 266 244 282 246C250 278 204 252 214 214C224 180 216 150 202 130Z', '#4fc0f5'),
    body:
      legs('#d3f1ff', '#2f6fb0') +
      P('M124 202h52q4 40 30 78q-28 18-56 4q-28 14-56-4q26-38 30-78z', '#2f7fd0') +
      L('M100 272q14 10 26 0t24 0t24 0t26 0', '#d3f1ff', 5) +
      P('M120 200q30 40 60 0l8 14q-38 46-76 0z', '#d3f1ff') +
      '<circle cx="150" cy="230" r="8" fill="#7fe3ff" stroke="#2a1b2e" stroke-width="3"/>' +
      arm(-1, '#2f7fd0'),
    front:
      arm(1, '#2f7fd0') +
      `<g class="weapon"><circle cx="232" cy="232" r="30" fill="#8fdcff" opacity=".85" stroke="${INK}" stroke-width="4"/>
        ${L('M214 236q8-14 18-4t18-4', '#fff', 5)}
        <circle cx="220" cy="218" r="7" fill="#fff"/><circle cx="264" cy="200" r="9" fill="#bfeaff" stroke="${INK}" stroke-width="3"/>
        <circle cx="246" cy="180" r="5" fill="#bfeaff" stroke="${INK}" stroke-width="3"/></g>`,
    hair:
      P('M66 142C54 72 100 44 150 44S246 72 234 142C222 120 212 108 198 102Q188 122 168 116Q170 108 170 100Q146 124 122 116Q124 108 126 102Q92 110 66 142Z', '#63cdfa') +
      L('M140 56Q108 64 92 92', '#c5efff') +
      // nón phù thủy
      P('M78 82C100 66 130 62 150 62S200 66 222 82C214 58 200 50 186 48C182 20 208 2 238 14C222 -10 160 -8 126 42C106 48 86 62 78 82Z', '#2b5fb8') +
      P('M80 80q70-30 140 0l-6-18q-64-24-128 0z', '#7fe3ff') +
      P('M150 30l6 12 13 2-10 9 3 13-12-7-12 7 3-13-10-9 13-2z', '#fff3a8'),
  }),

  hoa: h => ({
    face: { mood: 'open', mouth: 'open', brow: 'fierce' },
    back:
      P('M76 150L34 134L66 116L32 80L76 82L68 36L110 60L124 8L150 48L184 6L192 58L240 34L226 84L270 82L234 118L266 138L224 150Z', '#e8402a'),
    body:
      legs('#3a2a3a', '#a3261a') +
      P('M120 202h60l12 68q-42 14-84 0z', '#d8382a') +
      P('M134 202l16 42 16-42z', SKIN) +
      L('M134 204l16 42l16-42', '#ffd45e', 6) +
      P('M112 248q38 12 76 0l3 14q-41 14-82 0z', '#3a2a3a') +
      P('M166 258l20 36-16 2-14-34z', '#3a2a3a') +
      arm(-1, '#d8382a', '#ffb02e'),
    front:
      arm(1, '#d8382a', '#ffb02e') +
      `<g class="weapon">${[[95, 262], [205, 262]].map(([x, y]) =>
        P(`M${x} ${y - 46}q6 16 18 22q14 10 8 30q-6 18-26 18t-26-18q-4-16 8-26q2 10 8 10q-6-18 10-36z`, '#ff8a1f', 'opacity=".92"') +
        `<path d="M${x} ${y - 14}q14 12 8 22q-8 10-18 2q-6-10 10-24z" fill="#ffe27a"/>` +
        `<circle cx="${x}" cy="${y}" r="12" fill="#c9341f" stroke="${INK}" stroke-width="4"/>`).join('')}</g>`,
    hair:
      P('M68 138C58 90 84 58 116 52L108 80L140 46L142 76L172 44L174 78L204 56L200 84C226 90 240 112 232 140L208 106L202 122L182 98L170 118L156 96L136 120L130 100L100 122L102 104Z', '#ff5a2c') +
      L('M116 66l-6 16M150 62v14M182 62l-2 16', '#ffc04d', 5) +
      P('M70 112q80-30 160 0l-2 12q-78-26-156 0z', '#ffd45e'),
  }),

  tho: h => ({
    face: { mood: 'open', mouth: 'smile', brow: 'calm' },
    back:
      // búa đá vác sau lưng
      `<g class="weapon" transform="translate(26 -22) rotate(6 180 220)">${P('M206 122l16 8-70 160-16-8z', '#8a5a33')}
        ${P('M188 62l66 14 26 34-12 48-40 14-56-24-4-50z', '#a89f94')}
        ${L('M196 96l26 16-6 30M246 90l-12 30 30 8', '#6d665e', 4)}
        ${P('M214 116l14-6 10 12-8 14-14-6z', '#f2b84b')}</g>`,
    body:
      legs('#8a6a44', '#5a4030') +
      P('M110 202h80l12 74q-52 18-104 0z', '#b9813f') +
      P('M122 210h56l-4 36q-24 16-48 0z', '#8f8a80') +
      P('M150 218l10 12-10 14-10-14z', '#f2b84b') +
      P('M102 250q48 14 96 0l3 14q-51 16-102 0z', '#5a4030') +
      P('M112 200q-30-4-32 26q20 8 38-6z', '#8f8a80') +
      P('M188 200q30-4 32 26q-20 8-38-6z', '#8f8a80') +
      arm(-1, '#b9813f', '#8f8a80'),
    front: arm(1, '#b9813f', '#8f8a80'),
    hair:
      P('M72 130q-4 30 8 46l8-36zM228 130q4 30-8 46l-8-36z', '#5b3a22') +
      P('M64 126C58 70 102 42 150 42S242 70 236 126C206 108 178 104 150 104S94 108 64 126Z', '#c99357') +
      P('M62 128q88-38 176 0l-4 12q-84-34-168 0z', '#8a6a44') +
      P('M150 46q14 26 0 56q-14-30 0-56z', '#8a6a44') +
      P('M150 66l14 14-14 16-14-16z', '#f2b84b') +
      L('M92 74l14 10-4 10M204 68l-10 14 12 8', '#8a6a44', 3),
  }),
};

function chibi(h) {
  const p = PARTS[h.id](h);
  return `<svg viewBox="-20 -26 340 364" role="img" aria-label="${h.name}, hệ ${h.element}">
    <ellipse cx="150" cy="326" rx="78" ry="10" fill="#000" opacity=".28"/>
    <g class="bob">${p.back}${p.body}${p.front}
      <g class="headg">${head()}${face(h, p.face)}${p.hair}</g>
    </g>
  </svg>`;
}

// Ảnh đại diện: cắt riêng phần đầu.
const avatar = h => chibi(h).replace('viewBox="-20 -26 340 364"', 'viewBox="50 20 200 200"');
