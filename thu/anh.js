// Bản tiếng Anh: dịch chữ ngay trên trang (và chữ vẽ lên canvas qua window.tr). Chỉ chạy khi đã chọn EN.
// Mỗi mục là [câu tiếng Việt, câu tiếng Anh]; {} là chỗ thay đổi, bên tiếng Anh gọi lại bằng {0}, {1}...
(() => {
  let lang;
  try { lang = localStorage.getItem('nguhanh.lang'); } catch { /* bị chặn thì giữ tiếng Việt */ }
  if (lang !== 'en') return;
  document.documentElement.lang = 'en';
  document.title = 'Five Elements Chibi';

  const TU = [
    // nhân vật
    ['Ngân Linh', 'Ngan Linh'], ['Diệp Nhi', 'Diep Nhi'], ['Lam Miên', 'Lam Mien'], ['Viêm Bảo', 'Viem Bao'], ['Nham Đôn', 'Nham Don'],
    ['Kim', 'Metal'], ['Mộc', 'Wood'], ['Thủy', 'Water'], ['Hỏa', 'Fire'], ['Thổ', 'Earth'],
    ['Kiếm sĩ ánh bạc', 'Silver Swordmaiden'], ['Người giữ rừng', 'Forest Keeper'], ['Phù thủy sóng biển', 'Sea Witch'], ['Võ sĩ lửa', 'Flame Fighter'], ['Hộ vệ đá tảng', 'Stone Guardian'],
    ['Công kích', 'Attacker'], ['Hồi phục', 'Healer'], ['Khống chế', 'Controller'], ['Bùng nổ', 'Burster'], ['Phòng thủ', 'Defender'],
    ['Kim Thạch', 'Metal Stone'], ['Mộc Thạch', 'Wood Stone'], ['Thủy Thạch', 'Water Stone'], ['Hỏa Thạch', 'Fire Stone'], ['Thổ Thạch', 'Earth Stone'],
    ['Cô bé ít nói, coi thanh kiếm như bạn thân. Ra đòn nhanh, gọn và chính xác.', 'A quiet girl whose sword is her best friend. Fast, clean and precise.'],
    ['Lớn lên giữa rừng già, nói chuyện được với cây cỏ. Luôn chăm sóc đồng đội trước.', 'Raised in the old forest, she talks with plants and always looks after her friends first.'],
    ['Mơ màng và hay ngủ gật, nhưng khi tỉnh táo thì gọi được cả cơn sóng lớn.', 'Dreamy and often dozing, but wide awake she can call a giant wave.'],
    ['Nóng nảy, hiếu thắng, tốt bụng. Càng đánh càng hăng, hai nắm đấm rực lửa.', 'Hot-headed, competitive and kind. The longer the fight, the hotter his fists burn.'],
    ['Chậm rãi và hiền lành. Vác chiếc búa đá to hơn người, đứng đâu vững đó.', 'Slow and gentle. Carries a stone hammer bigger than himself and never budges.'],
    ['Vòng tương khắc ngũ hành', 'Five elements counter wheel'], ['{}, hệ {}', '{0}, {1}'], ['Hệ {} · {}', '{0} element · {1}'],
    ['Khắc chế', 'Strong against'], ['Bị khắc bởi', 'Weak against'], ['Tương khắc', 'Counters'],
    // trang chính cũ
    ['Danh sách nhân vật', 'Heroes'], ['Nhân vật trước', 'Previous hero'], ['Nhân vật sau', 'Next hero'], ['↻ Kéo để xoay', '↻ Drag to rotate'],
    ['Vào trận', 'Fight'], ['Kho đồ', 'Inventory'], ['Kho đồ · Khảm và ép ngọc', 'Inventory · Socket and forge'], ['Bản thử luật mới · Chọn chiến binh', 'New rules · Choose your hero'],
    ['Ngũ Hành Chibi', 'Five Elements Chibi'], ['Trận đấu', 'Battle'],
    // chat
    ['Bạn', 'You'], ['Đối thủ', 'Rival'], ['Trò chuyện và diễn biến', 'Chat and battle log'], ['Mở hoặc đóng khung chat', 'Open or close chat'],
    ['Nhập tin nhắn...', 'Type a message...'], ['Tin nhắn', 'Message'], ['Gửi', 'Send'], ['Chào', 'Hi'], ['Hay đấy', 'Nice'], ['Gà quá', 'Too easy'],
    ['Chơi đẹp nha!', 'Play fair!'], ['Lên nào!', "Let's go!"], ['Mình không nương tay đâu.', "I won't go easy."], ['Đau đó nha!', 'That hurt!'], ['Được lắm…', 'Not bad…'],
    ['Chờ đấy!', 'Just wait!'], ['Trúng chưa? 😝', 'Got you! 😝'], ['Đỡ nổi không?', 'Can you take it?'], ['Ăn đòn này!', 'Take this!'], ['Xem chiêu đây! 🔥', 'Watch this! 🔥'],
    ['Hết đường chạy!', 'Nowhere to run!'], ['Tạm biệt nhé!', 'Bye bye!'], ['Trượt rồi 😎', 'Missed me 😎'], ['Ngọc của mình xịn mà.', 'My gems are just that good.'],
    ['Mình thắng! Đấu lại không?', 'I win! Rematch?'], ['Về ép ngọc thêm đi 😝', 'Go forge more gems 😝'], ['Hay đấy, mình thua.', 'Well played, you got me.'],
    ['Đấu lại đi, lần này mình không thua đâu!', "Rematch! I won't lose this time!"], ['Chào bạn 👋', 'Hello 👋'], ['Chào! Sẵn sàng chưa?', 'Hi! Ready?'], ['Cảm ơn, bạn cũng khá đấy.', "Thanks, you're not bad either."],
    ['Quá khen 😳', "You're too kind 😳"], ['Để xem ai khóc trước!', "Let's see who cries first!"], ['Nói ít đánh nhiều đi 😤', 'Less talk, more fight 😤'], ['Ừ ha.', 'Yeah.'],
    ['Tập trung ghép đá đi kìa!', 'Focus on your gems!'], ['Gì cơ?', 'What?'], ['Đánh xong rồi nói chuyện nhé.', "Let's talk after the fight."],
    // ngọc khảm
    ['Hút Giáp', 'Armor Drain'], ['Bạo Kích', 'Critical'], ['Xuyên Giáp', 'Piercing'], ['Miễn Kháng', 'Ward'], ['Phản Đòn', 'Reflect'], ['Phong Ấn', 'Seal'], ['Sinh Lực', 'Vitality'], ['Thiết Giáp', 'Iron Armor'],
    ['mỗi nhát kiếm rút {}% giáp địch về mình', 'each sword hit steals {0}% of foe armor'], ['+{}% sát thương kiếm', '+{0}% sword damage'], ['đòn đánh bỏ qua {}% giáp địch', 'hits ignore {0}% of foe armor'],
    ['giảm {}% sát thương tuyệt chiêu và Thủy Tiễn', '-{0}% damage from ultimates and Water Arrow'], ['dội lại {}% sát thương', 'reflects {0}% damage'], ['mỗi nhát kiếm rút {} mana địch', 'each sword hit drains {0} foe mana'],
    ['+{}% máu tối đa', '+{0}% max HP'], ['+{} giáp tối đa, vào trận đầy', '+{0} max armor, full at start'],
    // kho đồ
    ['Khảm ngọc', 'Socket Gems'], ['Đang khảm cho', 'Socketing'], ['Ép ngọc', 'Forge'], ['Về', 'Back'], ['Kho trống. Đánh trận để kiếm thêm ngọc.', 'No gems yet. Win battles to earn some.'], ['Ô trống', 'Empty'],
    ['Bấm ngọc trong kho để khảm, bấm ngọc đang khảm để gỡ.', 'Tap a gem to socket it; tap a socketed gem to remove it.'], ['Tự khảm ngọc tốt nhất', 'Auto-socket best gems'],
    ['Chọn một loại ngọc trong kho. Cần 3 viên cùng loại, cùng cấp.', 'Pick a gem. You need 3 of the same kind and level.'], ['Ngọc đã đạt cấp tối đa.', 'This gem is at max level.'],
    ['Cấp {} → {}: {} → <b>{}</b><br>Tỉ lệ thành công <b>{}%</b>. Xịt mất 2 viên, giữ 1.', 'Level {0} → {1}: {2} → <b>{3}</b><br>Success rate <b>{4}%</b>. Failure loses 2 gems, keeps 1.'],
    ['Cấp {} → {}', 'Level {0} → {1}'], ['Tỉ lệ thành công', 'Success rate'], ['Còn thiếu {} viên', 'Need {0} more'], ['Tự ép tất cả (xịt mất 2 viên)', 'Forge all (failure loses 2)'],
    ['Trước', 'Prev'], ['Sau ›', 'Next ›'], ['‹ Trước', '‹ Prev'], ['Thành công! {} cấp {}: {}', 'Success! {0} level {1}: {2}'], ['Xịt rồi! Mất 2 viên.', 'Failed! Lost 2 gems.'],
    ['Đã khảm {} cấp {}.', 'Socketed {0} level {1}.'], ['Hết ô trống: gỡ một viên trước đã.', 'No empty socket: remove a gem first.'], ['Đã gỡ ngọc về kho.', 'Gem returned to inventory.'],
    ['Đã khảm bộ ngọc tốt nhất đang có.', 'Socketed your best gems.'], ['Kho chưa có ngọc nào.', 'You have no gems yet.'], ['Đã ép {} lượt: {} thành công, {} xịt.', 'Forged {0} times: {1} succeeded, {2} failed.'],
    ['Đá khảm của {}', "{0}'s socketed gems"], ['Chưa khảm đá nào.', 'No gems socketed.'], ['{} — đang bị phong ấn', '{0} — sealed'], ['{} cấp {}', '{0} lv{1}'], ['Gỡ {}', 'Remove {0}'],
    // nối mạng
    ['không tải được phần kết nối', 'could not load the network module'], ['Không thấy chủ phòng. Người mời hãy mở lại trang game, giữ nguyên màn mã phòng, rồi bấm link lần nữa.', 'Host not found. Ask your friend to reopen the game, stay on the room code screen, then tap the link again.'],
    ['Không nối được tới trạm chuyển tiếp. Đổi mạng (wifi hoặc 4G) rồi thử lại.', 'Cannot reach the relay server. Switch networks (Wi-Fi or mobile data) and try again.'],
    ['Phòng này đã đủ hai người.', 'This room is full.'], ['Đối thủ đã rời phòng.', 'Your rival left the room.'], ['Hai máy bị lệch trận. Hãy tải lại trang ở cả hai máy rồi tạo phòng mới.', 'The two games went out of sync. Reload on both devices and create a new room.'],
    ['Hai máy dùng hai bản game khác nhau. Hãy tải lại trang.', 'The two devices run different versions. Please reload.'], ['Đối thủ mất kết nối quá lâu.', 'Your rival was disconnected for too long.'],
    // quà, nhiệm vụ, trợ lực
    ['Thắng 2 trận', 'Win 2 battles'], ['Tung tuyệt chiêu 3 lần', 'Cast 3 ultimates'], ['Qua 1 màn tháp', 'Clear 1 tower stage'], ['{} ngọc cấp {}', '{0} gems lv {1}'], ['+ chiêu', '+ skill'],
    ['Ngày {}', 'Day {0}'], ['{} viên', '{0} gems'], ['cấp {}', 'level {0}'], ['Đã nhận ✓', 'Claimed ✓'], ['Nhận', 'Claim'], ['{}/{} · thưởng {}', '{0}/{1} · reward {2}'],
    ['Vừa nhận: {}', 'Received: {0}'], ['Đã nhận quà hôm nay. Mai quay lại nhé!', "Today's gift claimed. Come back tomorrow!"], ['+ mượn chiêu khủng', '+ borrow a mega skill'],
    ['Nhận quà: {}', 'Claim gift: {0}'], ['{} + mượn chiêu khủng', '{0} + borrow a mega skill'], ['Xem quảng cáo, nhận gấp đôi', 'Watch an ad, get double'], ['Nhiệm vụ hôm nay', "Today's missions"],
    ['(tối đa)', '(max)'],
    ['Cấp {}: trong tháp được cộng <b>+{}% máu, +{} giáp</b>.', 'Level {0}: in towers you get <b>+{1}% HP, +{2} armor</b>.'], ['Cấp {}: trong tháp được cộng <b>+{}% máu, +{} giáp</b> (tối đa).', 'Level {0}: in towers you get <b>+{1}% HP, +{2} armor</b> (max).'], ['Cấp {}: trong tháp được cộng', 'Level {0}: in towers you get'], ['+{}% máu, +{} giáp', '+{0}% HP, +{1} armor'], ['6 viên cấp 2, có Sinh Lực và Thiết Giáp', '6 level-2 gems with Vitality and Iron Armor'], ['6 gems lv{}, có Sinh Lực và Thiết Giáp', '6 gems lv{0} with Vitality and Iron Armor'], ['hôm nay còn {} lần', '{0} left today'], ['Đã bật gấp đôi ngọc ✓', 'Double gems is on ✓'], ['Gấp đôi ngọc', 'Double gems'], ['Quà & Trợ lực', 'Gifts & Boosts'], ['Quà & nhiệm vụ', 'Gifts & Missions'], ['Trợ lực', 'Boosts'],
    ['Mở rương ngọc', 'Open gem chest'], ['6 viên cấp 2, có Sinh Lực và Thiết Giáp · hôm nay còn {} lần', '6 level-2 gems with Vitality and Iron Armor · {0} left today'],
    ['cho lần nhận ngọc thắng trận kế tiếp', 'for your next win'], ['Mượn chiêu khủng', 'Borrow mega skill'], ['chọn chiêu chưa mở, dùng 1 trận', 'try a locked skill for 1 battle'],
    ['lắp ngọc vừa nhận cho nhân vật', 'equip your new gems'], ['Nhận được:', 'You got:'], ['{} ×{}', '{0} ×{1}'],
    // tháp
    ['Kéo viên <b>kiếm</b> lên để xếp 3 viên. Kiếm là đòn đánh.', 'Drag a <b>sword</b> to line up 3. Swords are your attack.'], ['Ghép đá <b>đúng hệ của bạn</b> để tích <b>Nộ</b>.', 'Match gems of <b>your element</b> to build <b>Rage</b>.'],
    ['Đủ mana rồi. Bấm <b>chiêu nhỏ</b> bên trái.', 'Mana is ready. Tap the <b>skill</b> on the left.'], ['Nộ đã đầy. Bấm <b>tuyệt chiêu</b> ở giữa, rồi làm theo chỉ dẫn trên cùng.', 'Rage is full. Tap the <b>ultimate</b> in the middle and follow the hint on top.'],
    ['Bỏ qua ⏭', 'Skip ⏭'], ['Bạn đã nắm cách chơi!', 'You know how to play!'], ['Chơi với bạn', 'Play with a friend'], ['Đánh tiếp', 'Keep fighting'],
    ['<b>Rương báu</b>: lượt sau, ghép đá ngay cạnh rương để mở.', '<b>Treasure chest</b>: next turn, match gems right next to it to open.'],
    ['<b>Tranh đoạt</b>: ghép thật nhanh, ai nhiều kiếm hơn thì chém.', '<b>Clash</b>: match fast; whoever gets more swords strikes.'], ['Đối thủ <b>dựng khiên</b>: ghép 4 kiếm trở lên để phá.', 'Your rival <b>raised a shield</b>: match 4+ swords to break it.'],
    ['🎁 <b>Rương báu</b>: lượt sau, ghép đá ngay cạnh rương để mở.', '🎁 <b>Treasure chest</b>: next turn, match gems right next to it to open.'],
    ['⚡ <b>Tranh đoạt</b>: ghép thật nhanh, ai nhiều kiếm hơn thì chém.', '⚡ <b>Clash</b>: match fast; whoever gets more swords strikes.'], ['🛡️ Đối thủ <b>dựng khiên</b>: ghép 4 kiếm trở lên để phá.', '🛡️ Your rival <b>raised a shield</b>: match 4+ swords to break it.'],
    ['Tháp Kim', 'Metal Tower'], ['Kim Kiếm Khách', 'Metal Swordmaster'], ['Tháp Thủy', 'Water Tower'], ['Thủy Long Sứ', 'Water Dragon Envoy'], ['Tháp Mộc', 'Wood Tower'], ['Thanh Mộc Hiền Giả', 'Greenwood Sage'],
    ['Tháp Hỏa', 'Fire Tower'], ['Liệt Hỏa Chiến Thần', 'Blaze War God'], ['Tháp Thổ', 'Earth Tower'], ['Đại Địa Tôn Giả', 'Earth Lord'], ['Ngũ Hành Chí Tôn', 'Master of Five Elements'],
    ['Thiên Hạ Đệ Nhất', 'Best Under Heaven'], ['Vô Địch Thiên Hạ', 'World Champion'], ['Tháp Ngũ Hành', 'Five Towers'],
    ['Địch giáp dày, mỗi lượt đắp thêm', 'Armored foe, gains more each turn'], ['Địch tự hồi máu', 'Foe regenerates'], ['Bàn gài lửa, ghép trúng mất máu', 'Fire traps: matching them hurts'],
    ['Đá hoá cứng, không đổi chỗ được', 'Petrified gems cannot be swapped'], ['Mỗi lượt ít giây hơn', 'Fewer seconds per turn'], ['Chiêu nhỏ của bạn bị phong', 'Your skill is sealed'],
    ['Hộp quà: ghép cạnh hộp để mở, coi chừng bẫy', 'Gift boxes: match next to one to open, beware traps'], ['Ô băng: không kéo được, ghép trúng để phá', "Ice: can't be moved, match it to break"], ['Bom: phá trong 3 lượt, không thì nổ', 'Bombs: clear within 3 turns or they explode'],
    ['Giáp dày', 'Heavy armor'], ['Hồi máu', 'Regeneration'], ['Bàn gài lửa', 'Fire traps'], ['Đá khoá cứng', 'Petrified gems'], ['Ít giây', 'Less time'], ['Phong chiêu nhỏ', 'Skill sealed'], ['Hộp quà', 'Gift boxes'], ['Ô băng', 'Ice tiles'], ['Bom nổ chậm', 'Time bombs'],
    ['Bàn chữ thập', 'Cross board'], ['Bàn kim cương', 'Diamond board'], ['Bàn hai đảo', 'Twin islands'], ['Bàn vòng tròn', 'Ring board'],
    ['🛡️ Mới: <b>giáp</b>, <b>mana</b> và <b>chiêu nhỏ</b> bên trái.', '🛡️ New: <b>armor</b>, <b>mana</b> and the <b>skill</b> on the left.'], ['⚡ Mới: thanh <b>Khí thế</b> đầy thì hai bên tranh đoạt.', '⚡ New: a full <b>Momentum</b> bar starts a clash.'],
    ['✋ Mới: <b>Dựng khiên</b> để đỡ đòn mạnh.', '✋ New: <b>Raise Shield</b> to block big hits.'], ['🎁 Mới: <b>rương báu</b> và các bàn đá đặc biệt.', '🎁 New: <b>treasure chests</b> and special boards.'],
    ['Còn {} lượt', '{0} turns left'], ['⌛ Còn {} lượt', '⌛ {0} turns left'], ['★ Thắng · ★ Còn từ nửa máu · ★ Xong trong {} lượt', '★ Win · ★ Half HP or more · ★ Within {0} turns'],
    ['<b>Mở rương sao của {}!</b>', '<b>{0} star chest opened!</b>'], ['🎁 <b>Mở rương sao của {}!</b>', '🎁 <b>{0} star chest opened!</b>'], ['<b>Phần thưởng:</b>', '<b>Rewards:</b>'], ['Phần thưởng:', 'Rewards:'],
    ['Danh hiệu mới<b class="hieu">{}</b>', 'New title<b class="hieu">{0}</b>'], ['Danh hiệu mới', 'New title'],
    ['Hết lượt mà địch vẫn còn đứng.', 'Out of turns and the foe still stands.'], ['Chưa qua được. Thử đổi nhân vật khắc hệ địch và tính kỹ từng nước.', "Not yet. Try a hero that counters the foe's element and plan each move."],
    ['Lên màn {} ›', 'Stage {0} ›'], ['Sang tháp khác ›', 'Another tower ›'], ['Đánh lại', 'Retry'], ['Về tháp', 'Back to tower'], ['Chọn nhân vật', 'Choose hero'], ['Qua màn {}!', 'Stage {0} clear!'], ['Thất bại', 'Defeat'],
    ['‹ Về', '‹ Back'], ['{}/{} ★ · {}/{} màn', '{0}/{1} ★ · {2}/{3} stages'], ['Danh hiệu của bạn<b>{}</b>', 'Your title<b>{0}</b>'], ['Danh hiệu của bạn', 'Your title'], ['Chinh phục đỉnh tháp để nhận danh hiệu', 'Conquer a tower to earn a title'],
    ['Đấu lại màn 100', 'Replay stage 100'], ['Thách đấu ngay màn 100<small>Thắng là nhận danh hiệu {}</small>', 'Challenge stage 100 now<small>Win to become {0}</small>'], ['Thách đấu ngay màn 100', 'Challenge stage 100 now'], ['Thắng là nhận danh hiệu {}', 'Win to become {0}'],
    ['Qua cả 5 tháp: <b>{}</b><br>Đủ {} ★: <b>{}</b>', 'Clear all 5 towers: <b>{0}</b><br>Get {1} ★: <b>{2}</b>'], ['Màn {}', 'Stage {0}'], ['Còn {} ★ nữa để mở rương', '{0} more ★ to open a chest'],
    ['Ghép đá để hạ địch. Đầy nộ thì bấm <b>tuyệt chiêu</b>.', 'Match gems to beat the foe. With full rage, tap your <b>ultimate</b>.'], ['Đã biết chơi · mở hết', 'I know the game · unlock all'], ['Trùm', 'Boss'],
    ['<b>Màn {}</b> · hạ địch trong <b>{} lượt</b>', '<b>Stage {0}</b> · beat the foe within <b>{1} turns</b>'], ['<b>Màn {} · Trùm</b> · hạ địch trong <b>{} lượt</b>', '<b>Stage {0} · Boss</b> · beat the foe within <b>{1} turns</b>'],
    ['<b>Màn {}</b> · hạ địch trong <b>{} lượt</b><br>{}', '<b>Stage {0}</b> · beat the foe within <b>{1} turns</b><br>{2}'],
    // chiêu khủng
    ['Vạn Kiếm', 'Sword Storm'], ['lốc kiếm: kiếm lao xuống phá mọi đá kiếm, kiếm cộng vào đòn', 'flying swords break every sword gem and add to your hit'],
    ['Sóng Thần', 'Tsunami'], ['quét một cụm 3 hàng bất kỳ, 3 lượt sau sóng tự cuốn thêm 1 hàng bất kỳ; dập lửa địch, gỡ cháy', 'sweeps 3 rows, then 1 more row 3 turns later; puts out fire'],
    ['Địa Chấn', 'Earthquake'], ['nứt cả bàn, đánh vỡ nửa giáp địch', 'cracks the whole board and breaks half of foe armor'],
    ['Băng Phong', 'Ice Age'], ['mưa băng: vỡ một mảng hình thoi, đóng băng đá xung quanh, địch mất lượt kế tiếp', 'ice rain shatters and freezes gems; the foe skips a turn'],
    ['Phượng Hoàng', 'Phoenix'], ['phá hai đường chéo, cả bàn hoá đá lửa: 3 lượt địch ghép đá là bị thiêu', 'breaks both diagonals; for 3 turns the foe burns when matching'],
    ['Rừng Gai', 'Thorn Forest'], ['gai siết từ viền vào, địch không hồi máu được', 'thorns close in; the foe cannot heal'],
    ['Hố Đen', 'Black Hole'], ['hút đá giữa bàn, địch mất mana và nửa nộ', 'swallows the middle; the foe loses mana and half rage'],
    ['Sao Băng', 'Meteor'], ['phá nửa bàn, đánh xuyên giáp', 'breaks half the board and pierces armor'],
    ['Thiên Lôi Trận', 'Thunder Field'], ['sét đánh kín bàn, địch choáng', 'lightning covers the board and stuns the foe'],
    ['Thần Long Giáng Thế', 'Dragon Descent'], ['rồng giậm chân, nát cả bàn đá', 'a giant dragon stomps and shatters the board'],
    ['Cấp {}', 'Level {0}'], ['Đỉnh cả 5 tháp', 'Clear all 5 towers'], ['Đỉnh tháp {}', 'Clear tower {0}'], ['<b>LÊN CẤP!</b>', '<b>LEVEL UP!</b>'], ['LÊN CẤP!', 'LEVEL UP!'],
    ['Học được {}!', 'Learned {0}!'], ['<b>Học được {}!</b>', '<b>Learned {0}!</b>'], ['+{} điểm · Cấp {} ({}/{})', '+{0} XP · Level {1} ({2}/{3})'], ['+{} điểm', '+{0} XP'],
    ['Đang mượn 1 trận ✓', 'Borrowed for 1 battle ✓'], ['Mượn 1 trận', 'Borrow once'], ['Sắp có', 'Coming soon'], ['Đang mang ✓', 'Equipped ✓'], ['Mang theo', 'Equip'], ['Chiêu khủng', 'Mega skills'],
    ['Cấp {} · {}/{} điểm. Lắp một chiêu vào ô tuyệt chiêu: chiêu này thay tuyệt chiêu gốc, đủ 16 nộ thì tung.', 'Level {0} · {1}/{2} XP. Equip one skill to replace your ultimate; cast it at 16 rage.'],
    ['Đấu với bạn qua mạng chưa dùng được chiêu khủng.', 'Mega skills are not available in online matches yet.'],
    // trong trận
    ['Rời trận', 'Leave'], ['❮ Rời trận', '❮ Leave'], ['Tua nhanh', 'Fast forward'], ['Toàn màn hình', 'Full screen'], ['Âm thanh', 'Sound'], ['Tạm dừng', 'Pause'], ['Luật chơi', 'How to Play'],
    ['hồi máu', 'healing'], ['đầy mana và thêm nộ', 'mana and extra rage'], ['giáng một đòn', 'a direct hit'], ['giáp', 'armor'], ['chặn hồi máu', 'blocks healing'], ['hút bớt máu tối đa', 'lowers max HP'], ['dập bớt nộ', 'drains rage'],
    ['nộ', 'rage'], ['nung chảy giáp', 'melts armor'], ['máu tối đa', 'max HP'], ['chặn mana', 'blocks mana'],
    ['Thiên Lôi Phạt', 'Thunder Strike'], ['đánh xuyên giáp', 'pierces armor'], ['sét đánh các cụm 4 ô ở những chỗ bạn chạm', 'lightning hits 4-cell groups where you tap'],
    ['Vạn Mộc Giảo Sát', 'Root Bind'], ['trói đối thủ mất lượt', 'binds the foe to skip a turn'], ['rễ cây quấn từng viên cùng loại với viên bạn chạm (quấn kiếm thì chỉ tính sát thương tối đa 2 viên)', 'roots wrap every gem of the type you tap (swords count for at most 2 hits)'],
    ['Cuồng Phong Trận', 'Cyclone'], ['cuốn sạch mana đối thủ', 'takes all foe mana'], ['gió lốc quét ngang, dọc hoặc chéo theo hướng bạn kéo', 'a whirlwind sweeps the line you drag'],
    ['Mưa Thiên Thạch', 'Meteor Rain'], ['thiêu cháy thêm 3 lượt', 'burns for 3 more turns'], ['thiên thạch rơi vào những chỗ bạn chạm, mỗi viên 4 ô', 'meteors fall where you tap, 4 cells each'],
    ['Thái Sơn Áp Đỉnh', 'Mountain Crush'], ['làm đối thủ choáng', 'stuns the foe'], ['núi đá đè một vùng tròn ở vị trí bạn chọn', 'a mountain drops on the circle you pick'],
    ['Kiếm Sắc: kiếm bỏ qua một nửa giáp địch', 'Sharp Blade: swords ignore half of foe armor'], ['Sinh Sôi: đầu mỗi lượt tự hồi máu', 'Regrowth: heals at the start of each turn'], ['Biển Mana: chứa được nhiều mana hơn hẳn', 'Mana Sea: holds far more mana'],
    ['Lửa Lan: kiếm trúng máu là đối thủ cháy 1 lượt, mất 8 máu (xuyên giáp)', 'Wildfire: a sword hit on health burns the foe for 8 (pierces armor)'], ['Địa Giáp: vào trận có sẵn giáp, giáp mòn chậm một nửa', 'Earth Armor: starts with armor that wears off half as fast'],
    ['Kiếm Sắc', 'Sharp Blade'], ['Sinh Sôi', 'Regrowth'], ['Biển Mana', 'Mana Sea'], ['Lửa Lan', 'Wildfire'], ['Địa Giáp', 'Earth Armor'],
    ['Ảnh Kiếm', 'Blade Echo'], ['nhát kiếm kế tiếp gấp đôi, rèn 3 viên đá thành kiếm', 'next sword strike deals double; forges 3 gems into swords'],
    ['Dây Leo Trói', 'Vine Snare'], ['trói đối thủ, họ mất lượt kế; mọc thêm 4 đá lá', 'binds the foe to skip a turn; grows 4 leaf gems'],
    ['Thủy Tiễn', 'Water Arrow'], ['đốt tới 12 mana, mỗi mana gây 2,5 sát thương, hút thêm 3 mana địch; cuốn 1 đá hệ địch thành đá nước', 'burns up to 12 mana (2.5 damage each), drains 3 foe mana, turns 1 foe gem into water'],
    ['Thiêu Đốt', 'Ignite'], ['đối thủ cháy 8 máu mỗi lượt, trong 3 lượt; gài lửa 4 viên, họ ghép trúng mất 8 máu mỗi viên', 'foe burns 8 HP a turn for 3 turns; 4 gems are trapped with fire (8 damage each)'],
    ['Kim Cang Thể', 'Stone Body'], ['+25 giáp và dội lại 40% sát thương trong 3 lượt; hoá đá 4 viên, đối thủ không đổi chỗ được trong 1 lượt', '+25 armor and 40% reflect for 3 turns; petrifies 4 gems for 1 turn'],
    ['Dễ', 'Easy'], ['Vừa', 'Normal'], ['Khó', 'Hard'], ['đi nước ngẫu hứng', 'plays by instinct'], ['biết chọn nước hay', 'picks good moves'], ['tính kỹ, hay đón chiêu', 'plans ahead and counters you'],
    ['Kiếm', 'Sword'], ['Rương báu', 'Treasure chest'], ['Rương báu đã tan, không ai mở được.', 'The chest vanished; nobody opened it.'], ['RƯƠNG BÁU!', 'TREASURE CHEST!'],
    ['Rương báu xuất hiện ({}). Lượt sau mở được: ghép đá ngay cạnh nó.', 'A chest appeared ({0}). Open it next turn by matching next to it.'], ['{} MỞ RƯƠNG!', '{0} CHEST OPENED!'], ['{} mở rương báu: {}.', '{0} opened the chest: {1}.'],
    ['đầy nộ', 'full rage'], ['thêm 3 lượt', '3 extra turns'], ['một viên ngọc khảm', 'a socket gem'], ['BẪY, mất giáp và máu', 'TRAP: lose armor and HP'], ['ngọc {}', '{0} gem'],
    ['HỘP BẪY!', 'TRAP BOX!'], ['{} mở hộp quà: {}.', '{0} opened a gift box: {1}.'], ['BOM NỔ!', 'BOOM!'], ['{} quả bom phát nổ!', '{0} bombs exploded!'], ['Hết nước đi, bày lại đá!', 'No moves left, reshuffling!'],
    ['Ghép đá cạnh rương để mở!', 'Match next to the chest to open it!'], ['Ghép đá cạnh hộp để mở!', 'Match next to the box to open it!'], ['Đóng băng! Ghép trúng nó để phá', 'Frozen! Match it to break it'], ['Đá bị hoá cứng!', 'This gem is petrified!'],
    ['ĐÓNG BĂNG, MẤT LƯỢT!', 'FROZEN, TURN LOST!'], ['BỊ TRÓI, MẤT LƯỢT!', 'BOUND, TURN LOST!'], ['THÊM LƯỢT!', 'EXTRA TURN!'], ['Sóng Thần còn dội lại, cuốn một hàng đá cho {}!', 'The tsunami returns and sweeps a row for {0}!'], ['Lửa trên bàn đã tàn.', 'The fire on the board died out.'],
    ['Chọn vị trí bạn muốn tấn công', 'Pick where to strike'], ['Kéo để chọn hướng di chuyển của cơn lốc', 'Drag to aim the cyclone'], ['Chạm một viên đá để rễ cây quấn các viên cùng loại', 'Tap a gem to root every gem of that type'],
    ['Chạm từng chỗ để thả sét', 'Tap to drop lightning'], ['Chạm từng chỗ để thả thiên thạch', 'Tap to drop meteors'], ['còn {} cụm', '{0} strikes left'], ['{}s · hết giờ rơi ngẫu nhiên', '{0}s · random on timeout'],
    ['{} được thêm lượt!', '{0} gets an extra turn!'], ['NGON!', 'NICE!'], ['TUYỆT!', 'GREAT!'], ['ĐỈNH!', 'AWESOME!'], ['SIÊU CẤP!', 'SUPER!'], ['BÙNG NỔ!', 'EXPLOSIVE!'],
    ['{} ghép đá lửa, bị thiêu: {} viên.', '{0} matched fire gems and burned: {1}.'], ['{} ghép trúng lửa gài: {} viên.', '{0} hit fire traps: {1}.'], ['BỊ THIÊU ĐỐT!', 'BURNED!'], ['GIẪM LỬA!', 'FIRE TRAP!'], ['PHÁ KHIÊN!', 'SHIELD BROKEN!'],
    ['{} ghép 4 kiếm phá khiên của {}.', "{0} matched 4 swords and broke {1}'s shield."], ['{} CHÍ MẠNG!', '{0} CRIT!'], ['{} phản!', '{0} reflected!'], ['CHOÁNG!', 'STUNNED!'], ['{} bị choáng: lượt tới không dùng được chiêu.', '{0} is stunned: no skills next turn.'],
    ['{} (chạm trần)', '{0} (capped)'], ['trần', 'cap'], ['Đã chạm trần!', 'Damage cap!'], ['Đỡ được!', 'Blocked!'], ['+{} máu', '+{0} HP'], ['HẾT GIỜ, MẤT LƯỢT!', "TIME'S UP, TURN LOST!"], ['{} hết giờ, mất lượt.', '{0} ran out of time.'],
    ['⏸ Tạm dừng', '⏸ Paused'], ['▶ Chơi tiếp', '▶ Resume'], ['Chơi tiếp', 'Resume'], ['Trận đấu đang đứng yên.', 'The battle is frozen.'], ['{} đã tạm dừng. Tự chơi tiếp sau {} giây.', '{0} paused. Resumes in {1} seconds.'],
    ['DỰNG KHIÊN!', 'SHIELD UP!'], ['{} dựng khiên tới lượt sau: mọi đòn đánh vào chỉ còn {}%. Ghép 4 kiếm trở lên thì phá được.', '{0} raised a shield: incoming hits deal only {1}%. Match 4+ swords to break it.'],
    ['{} · bản non', '{0} · half power'], ['{} với toàn bộ nộ!', '{0} with full rage!'], ['{} khi mới tích một nửa.', '{0} at half rage.'], ['Khiên đỡ!', 'Shielded!'], ['Khiên của {} đỡ tuyệt chiêu: chặn phần lớn sát thương và mọi hiệu ứng kèm theo.', "{0}'s shield blocked the ultimate: most damage and all effects."],
    ['{} dùng {}: {}.', '{0} used {1}: {2}.'], ['Khí thế {} bùng nổ, tranh đoạt! Cùng một bàn xuất phát, ghép gì hưởng nấy.', "{0}'s momentum bursts: clash! Same board, keep what you match."], ['GHÉP!', 'GO!'], ['TRANH ĐOẠT', 'CLASH'], ['⚡ TRANH ĐOẠT ⚡', '⚡ CLASH ⚡'],
    ['Ghép gì hưởng nấy · Ai nhiều kiếm hơn thì chém', 'Keep what you match · More swords strikes'], ['Hết giờ! Chờ đối thủ...', "Time's up! Waiting for rival..."], ['HOÀ!', 'DRAW!'], ['Kiếm bằng nhau {} – {}, không ai chém được.', 'Swords tied {0} – {1}: no strike.'], ['Kiếm {} – {}: {} chém phần chênh.', 'Swords {0} – {1}: {2} strikes the difference.'],
    ['Khí thế', 'Momentum'], ['NỔI GIẬN!', 'ENRAGED!'], ['{} nổi giận: kiếm đánh mạnh gấp {} cho tới khi gỡ lại.', '{0} is enraged: swords hit x{1} until catching up.'], ['Kết thúc', 'Finished'], ['GHÉP NHANH!', 'MATCH FAST!'], ['Đang xem', 'Watching'],
    ['bị phong', 'sealed'], ['đốt {} = {}', 'burn {0} = {1}'], ['cần {} nộ', 'need {0} rage'], ['bản non', 'half power'], ['Có khiên', 'Shielded'], ['Dựng khiên', 'Raise Shield'], ['đánh · {} tích nộ', 'attack · {0} fills rage'], ['⚔️ đánh · {} tích nộ · {} khoá địch', '⚔️ attack · {0} fills rage · {1} locks foe'],['{} khoá địch', '{0} locks foe'],
    // luật chơi
    ['Cơ bản', 'Basics'], ['Đá', 'Gems'], ['Chiêu', 'Skills'], ['Khắc hệ', 'Elements'], ['Ký hiệu', 'Symbols'], ['Tướng', 'Heroes'], ['Đã hiểu', 'Got it'], ['Mục tiêu', 'Goal'], ['Mỗi lượt', 'Each turn'], ['Rương báu 🎁', 'Treasure chest 🎁'],
    ['Mục tiêu, lượt chơi và điều kiện thắng.', 'Goal, turns and how to win.'], ['Các loại đá và hiệu ứng ghép.', 'Gem types and their effects.'], ['Chiêu thức và cách dùng.', 'Skills and how to use them.'], ['Kim, Mộc, Thổ, Thủy, Hỏa khắc nhau.', 'How the five elements counter.'], ['Ý nghĩa các biểu tượng trong trận.', 'What the battle icons mean.'], ['Đặc điểm của 5 chiến binh.', 'The five heroes.'],
    ['Đổi chỗ hai viên đá cạnh nhau để xếp <b>3 viên cùng loại</b> trở lên. Đánh cho đối thủ <b>hết máu</b> là thắng.', 'Swap two neighbouring gems to line up <b>3 or more of a kind</b>. Bring your rival to <b>0 HP</b> to win.'],
    ['Đi lần lượt, mỗi lượt <b>30 giây</b>, hết giờ là mất lượt.', 'Take turns, <b>30 seconds</b> each; run out and you lose the turn.'], ['Đứng quá 8 giây, hai viên ghép được sẽ nhấp nháy gợi ý.', 'After 8 idle seconds a possible move blinks.'],
    ['Ghép 4 viên được <b>đi thêm</b>. Ghép 5 viên thì chí mạng và làm đối thủ choáng.', 'Match 4 for an <b>extra turn</b>. Match 5 for a critical hit that stuns.'],
    ['Thỉnh thoảng rương hiện trên bàn, khoá lượt đầu rồi mở được trong {} lượt. <b>Ghép đá ngay cạnh rương</b> để lấy thưởng ghi trên góc: ❤️ hồi {}% máu, ⚡ đầy mana thêm {} nộ, 💥 đánh {}% máu đối thủ.', 'Sometimes a chest appears, locked for one turn, then open for {0} turns. <b>Match right next to it</b> to get the prize in its corner: ❤️ heal {1}% HP, ⚡ full mana and {2} rage, 💥 hit the rival for {3}% HP.'],
    ['<b>Đá {}</b>: được {}.', '<b>{0} gem</b>: {1}.'], ['<b>Kiếm</b>: cách đánh chính.', '<b>Sword</b>: your main attack.'],
    ['Đá nào ai ghép cũng được hưởng. Ghép đá <b>đúng hệ mình</b> thì gấp đôi và tích thêm <b>Nộ</b>.', 'Anyone benefits from any gem. Matching <b>your own element</b> doubles it and builds <b>Rage</b>.'],
    ['Ba nút chiêu', 'Three skill buttons'], ['<b>Chiêu nhỏ</b> (trái): tốn mana.', '<b>Skill</b> (left): costs mana.'],
    ['<b>Tuyệt chiêu</b> (giữa): {} nộ tung bản nhỏ ({}% máu), {} nộ tung bản lớn ({}% máu). Chiêu còn phá một vùng đá: mỗi viên kiếm trong vùng cộng {} sát thương, đá màu vẫn cho lợi ích. Xem từng hệ ở tab Tướng.', '<b>Ultimate</b> (middle): {0} rage casts the small version ({1}% HP), {2} rage the big one ({3}% HP). It also breaks an area: each sword there adds {4} damage and colored gems still pay out. See the Heroes tab.'],
    ['<b>Dựng khiên</b> (phải, {} mana): cả hai cùng thấy. Tới lượt sau của bạn, mọi đòn đánh vào bạn chỉ còn {}% và tuyệt chiêu mất hiệu ứng kèm theo. Khiên không dội đòn. Đối thủ ghép 4 kiếm trở lên thì phá khiên.', '<b>Raise Shield</b> (right, {0} mana): both players see it. Until your next turn, hits deal only {1}% and ultimates lose their effects. Matching 4+ swords breaks it.'],
    ['<b>Trần sát thương:</b> một lượt chỉ lấy được tối đa {} máu của đối thủ, dù chuỗi nổ dài đến đâu.', '<b>Damage cap:</b> one turn takes at most {0} HP, however long the chain.'], ['<b>Phá đá bằng tuyệt chiêu:</b> đá cùng hệ mình bị phá không cho gì; chuỗi nổ sau đó không nạp nộ.', '<b>Breaking gems with ultimates:</b> your own element gives nothing and the following chain adds no rage.'],
    ['Tranh đoạt', 'Clash'], ['Thanh <b>Khí thế</b> ({}) đầy, bị đánh càng đau nạp càng nhanh, thì hai bên cùng ghép 10 giây. Ai nhiều kiếm hơn chém phần chênh (tối đa {}% máu). Đá màu được hưởng {}%. Lúc này không dùng được chiêu.', 'When the <b>Momentum</b> bar ({0}) fills (faster when you take heavy hits), both match for 10 seconds. More swords strikes the difference (up to {1}% HP). Colored gems pay {2}%. No skills during a clash.'],
    ['{} {#} giáp, {#} mana', '{0}: {1} armor, {2} mana'], ['<b>{}</b> khắc {}: {}.', '<b>{0}</b> counters {1}: {2}.'],
    ['Vào trận, giáp đầy sẵn còn mana có một nửa. Mức tối đa mỗi hệ: {}. Bên khắc hệ được thêm {} giáp và {} mana vào mức tối đa.', 'You start with full armor and half mana. Maximums: {0}. The countering side gets +{1} max armor and +{2} max mana.'],
    ['Khắc hệ đối thủ thì kiếm mạnh thêm {}%, và ghép màu khắc hệ sẽ khoá một thứ của họ:', "Countering your rival makes swords {0}% stronger, and matching the countering color locks one of their resources:"],
    ['Giáp', 'Armor'], ['30 giáp là giảm 30% sát thương, tối đa {}%. Mỗi đòn trúng làm giáp mòn đi.', '30 armor cuts damage by 30%, up to {0}%. Each hit wears armor down.'], ['Nổi Giận', 'Enrage'], ['Máu còn lại thua đối thủ từ {}% trở lên thì kiếm đánh mạnh gấp {}.', 'When you trail by {0}% HP or more, swords hit x{1}.'],
    ['Ngọc khảm', 'Socket gems'], ['Luôn có tác dụng, không may rủi. Mỗi nhát kiếm: 💥 thêm sát thương, 🗡️ xuyên bớt giáp, 🧲 rút bớt giáp địch về mình, 🔒 rút mana địch. 🛡️ giảm sát thương tuyệt chiêu và Thủy Tiễn, 🔁 dội đòn.', 'Always active, no luck. Per sword hit: 💥 more damage, 🗡️ armor piercing, 🧲 steal armor, 🔒 drain mana. 🛡️ cuts ultimate and Water Arrow damage, 🔁 reflects.'],
    ['Trên thẻ', 'On the hero card'], ['Thanh vàng 🛡 là giáp · ♨️ đang cháy · 🚫 không hồi máu được · ✋ đang có khiên.', 'Yellow bar 🛡 is armor · ♨️ burning · 🚫 cannot heal · ✋ shielded.'],
    ['Trạng thái xấu', 'Bad states'], ['😵 choáng: không dùng được chiêu · 🥱 vừa tung chiêu: lượt sau kiếm yếu đi · 🌿 trói: mất lượt.', '😵 stunned: no skills · 🥱 just cast: weaker swords next turn · 🌿 bound: skip a turn.'],
    ['<b>{}</b> · Hệ {} (khắc {})<br> <b>Nội tại</b>: {}.<br>{} <b>{}</b> ({} mana): {}.<br>{} <b>{}</b>: {}; {}.', '<b>{0}</b> · {1} (counters {2})<br> <b>Passive</b>: {3}.<br>{4} <b>{5}</b> ({6} mana): {7}.<br>{8} <b>{9}</b>: {10}; {11}.'],
    // chọn chế độ, phòng
    ['Chọn chế độ', 'Choose mode'], ['{} · hệ {}<br><b>{}</b>', '{0} · {1}<br><b>{2}</b>'], ['Đấu với máy', 'Play vs AI'], ['Đối thủ ngẫu nhiên', 'Random rival'], ['5 tháp · 100 màn', '5 towers · 100 stages'], ['Tạo hoặc nhập mã phòng', 'Create or enter a room code'],
    ['Hướng dẫn', 'Tutorial'], ['Xem máy đấu', 'Watch AI battle'], ['✕ Đóng', '✕ Close'], ['Đóng', 'Close'], ['Độ khó:', 'Difficulty:'], ['Vào đấu với mình một trận!', 'Come battle me!'], ['Đã chép link, dán vào tin nhắn', 'Link copied, paste it into a message'], ['Nhấn giữ link bên dưới để chép', 'Press and hold the link below to copy'],
    ['{} · Hệ {}', '{0} · {1}'], ['Mời bạn', 'Invite a friend'], ['Gửi link qua Zalo, Messenger', 'Send the link by chat'], ['Phòng chờ', 'Lobby'], ['Mã phòng <strong>{}</strong>', 'Room code <strong>{0}</strong>'], ['Mã phòng', 'Room code'],
    ['Đủ hai người rồi!', 'Both players are here!'], ['Chờ chủ phòng bấm Bắt đầu…', 'Waiting for the host to start…'], ['Đang chờ bạn vào… Giữ trang này mở nhé.', 'Waiting for your friend… Keep this page open.'], ['Chọn tướng của bạn', 'Pick your hero'], ['Đã sẵn sàng', 'Ready'], ['Sẵn sàng', 'Ready'], ['Chưa sẵn sàng', 'Not ready'], ['Chờ bạn sẵn sàng', 'Waiting for friend'], ['Bạn ấy đã sẵn sàng, bấm Bắt đầu!', 'Your friend is ready, press Start!'], ['Chờ bạn ấy bấm Sẵn sàng…', 'Waiting for your friend to be ready…'], ['Đã sẵn sàng. Chờ chủ phòng bấm Bắt đầu…', 'Ready. Waiting for the host to start…'], ['Chọn tướng rồi bấm Sẵn sàng.', 'Pick a hero, then press Ready.'], ['Bắt đầu', 'Start'], ['Rời phòng', 'Leave room'],
    ['Bạn dùng <b>{}</b>. Một người tạo phòng, người kia nhập mã.', 'You play <b>{0}</b>. One creates a room, the other enters the code.'], ['MÃ PHÒNG', 'ROOM CODE'], ['Tạo phòng', 'Create room'], ['Vào phòng', 'Join room'], ['Mã phòng gồm 5 ký tự.', 'A room code has 5 characters.'], ['Quay lại', 'Go back'], ['Huỷ', 'Cancel'],
    ['Đang vào phòng…', 'Joining…'], ['Đang tạo phòng…', 'Creating room…'], ['Chờ một chút.', 'One moment.'], ['Đối thủ muốn đấu lại.', 'Your rival wants a rematch.'], ['<b>Đối thủ muốn đấu lại.</b>', '<b>Your rival wants a rematch.</b>'], ['Đối thủ đang im lặng (mất mạng hoặc tắt màn hình?).', 'Your rival is silent (offline or screen off?).'],
    ['Mất kết nối', 'Disconnected'], ['Về màn chính', 'Main menu'], ['Không tải được phần kết nối. Kiểm tra mạng rồi thử lại.', 'Could not load the network module. Check your connection.'], ['Khán giả', 'Spectator'],
    ['<b>KHẮC HỆ!</b>+{} giáp · +{} mana', '<b>ELEMENT COUNTER!</b>+{0} armor · +{1} mana'], ['KHẮC HỆ!', 'ELEMENT COUNTER!'], ['{} khắc hệ đối thủ: thêm {} giáp và {} mana tối đa.', '{0} counters the rival: +{1} max armor and +{2} max mana.'],
    ['Máy đấu máy: {} gặp {}. Đoán xem ai chơi kiểu bào, ai dồn nộ.', 'AI vs AI: {0} meets {1}.'], ['bạn đi trước', 'you move first'], ['đối thủ đi trước', 'rival moves first'], ['Chơi với bạn: {}. Bấm ? để xem luật.', 'Friend match: {0}. Tap ? for rules.'], ['Ghép ⚔️ để đánh, ghép đá hệ mình để tích nộ. Bấm ? để xem luật.', 'Match ⚔️ to attack, your element to build rage. Tap ? for rules.'],
    ['{} thắng.', '{0} wins.'], ['Xem trận nữa', 'Watch another'], ['Tôi vào đánh', 'Let me play'], ['{} đã hạ {}.', '{0} beat {1}.'], ['{} đã thắng.', '{0} won.'], ['<b>Nhặt được:</b>', '<b>Loot:</b>'], ['Nhặt được:', 'Loot:'], ['Đấu lại', 'Rematch'], ['Chờ đối thủ', 'Waiting for rival'], ['Trận mới bắt đầu khi cả hai cùng bấm Đấu lại.', 'A new match starts when both tap Rematch.'],
    ['Thoát phòng', 'Exit room'], ['Chơi lại', 'Play again'], ['Đối thủ khác', 'New rival'], ['{} thắng!', '{0} wins!'], ['Chiến thắng!', 'Victory!'], ['Trên iPhone: mở bằng Safari, bấm <b>Chia sẻ</b> rồi <b>Thêm vào MH chính</b>.', 'On iPhone: open in Safari, tap <b>Share</b>, then <b>Add to Home Screen</b>.'], ['Đã rõ', 'OK'],
    ['Rời trận?', 'Leave battle?'], ['Trận đang đánh sẽ bị huỷ.', 'This battle will be lost.'], ['Trận đang đánh sẽ bị huỷ và bạn thoát khỏi phòng.', 'This battle will be lost and you will leave the room.'],
    // bảng thông tin
    ['Thông tin', 'Info'], ['Đá khắc hệ đối thủ sẽ khoá một thứ của họ; kiếm khắc hệ đánh mạnh hơn.', "Countering gems lock your rival's resources; countering swords hit harder."], ['Nhân vật', 'Heroes'], ['Chiêu thức', 'Skills'], ['Nội tại', 'Passive'], ['luôn bật', 'always on'], ['{} nộ', '{0} rage'],
    ['Lấy {}% máu, {}. Đủ {} nộ tung được bản non {}% máu.', 'Takes {0}% HP, {1}. At {2} rage, a half version takes {3}% HP.'], ['lấy {}% máu, {}; đủ {} nộ tung được bản non {}% máu', 'takes {0}% HP, {1}; at {2} rage a half version takes {3}% HP'],
    ['Tới lượt sau, mọi đòn chỉ còn {}%. Ghép 4 kiếm phá được.', 'Until next turn hits deal only {0}%. 4 swords break it.'], ['tới lượt sau, mọi đòn chỉ còn {}%; ghép 4 kiếm phá được', 'until next turn hits deal only {0}%; 4 swords break it'],
    ['Hệ {} · khắc <b style="{}">{}</b> · sợ <b style="{}">{}</b>', '{0} · beats <b style="{1}">{2}</b> · fears <b style="{3}">{4}</b>'], ['Máu', 'HP'], ['Đánh', 'Attack'], ['Máu tối đa', 'Max HP'], ['Nộ', 'Rage'],
    // sao lưu
    ['Sao lưu', 'Save code'], ['Sao lưu tiến độ', 'Back up progress'], ['Mã giữ ngọc, sao tháp và cài đặt của máy này. Cất mã vào Ghi chú, sang máy khác thì dán vào.', 'The code keeps your gems, tower stars and settings. Save it in your notes and paste it on another device.'],
    ['Chép mã của tôi', 'Copy my code'], ['Mã sao lưu của bạn', 'Your save code'], ['Đã có mã?', 'Have a code?'], ['Dán mã vào đây', 'Paste code here'], ['Dán mã sao lưu', 'Paste save code'], ['Khôi phục', 'Restore'],
    ['Trình duyệt đang chặn lưu trữ nên không lấy được mã.', 'Your browser blocks storage, so no code is available.'], ['Đã chép mã. Dán vào Ghi chú để giữ.', 'Code copied. Paste it into your notes.'], ['Chưa tự chép được: giữ vào ô mã rồi chọn Sao chép.', 'Copy failed: press and hold the code and choose Copy.'], ['Mã không đúng hoặc bị thiếu chữ.', 'The code is wrong or incomplete.'],
    ['Bấm lần nữa để ghi đè', 'Tap again to overwrite'], ['Tiến độ đang có trên máy này sẽ bị thay bằng tiến độ trong mã.', 'Progress on this device will be replaced by the code.'], ['Không lưu được trên trình duyệt này.', 'This browser cannot save.'],
  ];

  const gon = s => s.replace(/\s+/g, ' ').trim();
  const thoat = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const dung = new Map(), mau = [];
  for (const [vi, en] of TU) {
    const k = gon(vi); // {#} là chỗ chỉ nhận con số
    if (!/\{#?\}/.test(k)) dung.set(k, en);
    else mau.push({ re: new RegExp('^' + k.split(/(\{#?\})/).map(p => p === '{}' ? '(.+?)' : p === '{#}' ? '([\\d.]+)' : thoat(p)).join('') + '$', 's'), en, nang: k.replace(/\{#?\}/g, '').length });
  }
  mau.sort((a, b) => b.nang - a.nang); // câu dài, cụ thể được thử trước

  const nho = new Map();
  function dich(s, sau = 0, nguyen = false) { // nguyen: chỉ nhận khi khớp trọn câu
    if (dung.has(s)) return dung.get(s);
    if (sau > 5 || !/\p{L}/u.test(s)) return null;
    for (const m of mau) {
      const r = m.re.exec(s);
      if (r) return m.en.replace(/\{(\d+)\}/g, (_, i) => tr(r[+i + 1], sau + 1));
    }
    if (nguyen) return null;
    // biểu tượng đứng đầu câu: giữ lại, dịch phần sau
    const dau = /^([^\p{L}\p{N}<+(]+?\s*)(?=[\p{L}<+(\d])/u.exec(s);
    if (dau) { const x = dich(s.slice(dau[1].length), sau + 1); if (x !== null) return dau[1] + x; }
    const duoi = /(\s*[^\p{L}\p{N}>.!?)%…"]+)$/u.exec(s);
    if (duoi && duoi.index) { const x = dich(s.slice(0, duoi.index), sau + 1); if (x !== null) return x + duoi[1]; }
    // danh sách và nhiều câu liền nhau: dịch từng phần
    for (const cat of [/( · )/, /((?<=[.!?…]) )/, /(, )/]) {
      const p = s.split(cat);
      if (p.length < 3) continue;
      let co = false;
      const ra = p.map((x, i) => { if (i % 2) return x; const y = dich(x, sau + 1); if (y !== null) co = true; return y ?? x; });
      if (co) return ra.join('');
    }
    return null;
  }
  function tr(s, sau = 0) {
    if (typeof s !== 'string') return s;
    const k = gon(s);
    if (!k) return s;
    let x = sau ? undefined : nho.get(k);
    if (x === undefined) { x = dich(k, sau); if (!sau && nho.size < 4000) nho.set(k, x); }
    return x === null ? s : s.match(/^\s*/)[0] + x + s.match(/\s*$/)[0];
  }
  window.tr = tr;

  const IN_DONG = /^(B|STRONG|BR|EM|SMALL)$/;
  const THUOC = ['aria-label', 'placeholder', 'title'];
  function quet(n) {
    if (n.nodeType === 3) {
      const x = tr(n.nodeValue);
      if (x !== n.nodeValue) n.nodeValue = x;
      return;
    }
    if (n.nodeType !== 1 || n.nodeName === 'SCRIPT' || n.nodeName === 'STYLE' || n.nodeName === 'TEXTAREA' && n.value) return;
    for (const a of THUOC) {
      const v = n.getAttribute(a);
      if (v) { const x = tr(v); if (x !== v) n.setAttribute(a, x); }
    }
    // câu có chữ đậm xen giữa: dịch nguyên câu, không dịch từng mẩu
    const con = n.children;
    if (con.length && [...con].every(c => IN_DONG.test(c.nodeName) && !c.children.length)) {
      const k = gon(n.innerHTML), x = dich(k, 0, true);
      if (x !== null) { n.innerHTML = x; return; }
    }
    for (const c of [...n.childNodes]) quet(c);
  }

  // chữ nằm trong CSS
  const css = document.createElement('style');
  css.textContent = `
    #battle#battle .fighter > .nu > span::before { content: "🔥Rage "; }
    #battle#battle .fighter > .mo b::before { content: "⚡" !important; }
    #battle#battle.duel .casts > #timer span::before { content: "MATCH FAST!"; }
    .fighter.bound::after { content: "🌿 Bound"; }`;

  addEventListener('DOMContentLoaded', () => document.head.appendChild(css));
  if (document.readyState !== 'loading') document.head.appendChild(css);
  quet(document.body);
  new MutationObserver(ds => {
    for (const d of ds) {
      if (d.type === 'childList') { d.addedNodes.forEach(quet); if (d.addedNodes.length && d.target.nodeType === 1) quet(d.target); }
      else if (d.type === 'characterData') quet(d.target);
      else quet(d.target);
    }
  }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: THUOC });
})();
