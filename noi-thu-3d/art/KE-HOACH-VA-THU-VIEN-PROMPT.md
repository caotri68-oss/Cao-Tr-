# NỐI THÚ 3D — KẾ HOẠCH TRỌN BỘ & THƯ VIỆN PROMPT CHATGPT

Cập nhật: 25/12/2026 · Bản hiện tại: 1.4

---

## PHẦN 1 — KẾ HOẠCH TỪNG CHẶNG

Mỗi chặng xong đều: chụp kiểm tra trên khung Poco, build APK (cùng chìa khoá, cài đè giữ tiến trình), lưu Drive + GitHub, gửi phiếu giao hàng.

| Chặng | Nội dung | Hình cần | Trạng thái hình |
|---|---|---|---|
| 1.5 | Vườn Thú tranh vẽ · 3 khu nền (Đồng Cỏ 1–5, Thung Lũng Đá 6–10, Xứ Băng 11–15) · xếp lại màn cho khớp khu · huy hiệu khu trên bản đồ · chữ "Khu mới" · icon cáo mới | A1 | Đá, Băng, icon, huy hiệu: ĐÃ CÓ · Vườn Thú: cần vẽ lại (A1) |
| 1.6 | 6 biến cố (gió lốc, bướm vàng, lở đá, pha lê, bão tuyết, lửa trại) · 3 trùm có thanh máu (Quạ màn 5, Golem màn 10, Vua Mây màn 15) · 3 kỹ năng mới (Gấu ôm, Cánh cụt đóng băng giờ, Kỳ lân cầu vồng) · Thử thách hằng ngày | — | ĐÃ CÓ ĐỦ |
| 1.7 | Game nhỏ Lật thẻ (sau màn 5/10/15) · rương thưởng · tiền "Xu chân" + tim · Thú đi lạc trên bản đồ | — | ĐÃ CÓ ĐỦ |
| 1.8 | Trang trí Vườn Thú (đổi xu lấy đồ, đặt vào vườn) · Cho thú ăn mỗi ngày | — | ĐÃ CÓ ĐỦ |
| 2.0 | 5 khu mới × 5 màn = 25 màn (tổng 40 màn) · 15 thú mới · 5 trùm · 10 biến cố · 5 kỹ năng | B1–B13 | Cần vẽ |
| 2.1 | Album thú (thẻ, 3 cấp sao, phụ kiện cho thú) · 3 chế độ: Vô tận, Thư giãn, Bậc thầy · 30 thành tựu · nhiệm vụ tuần | C1–C4 | Cần vẽ |
| 2.2 | 5 sự kiện mùa tự bật theo ngày: Tết, Phục sinh, Hè, Trung Thu, Giáng sinh | D1–D6 | Cần vẽ |
| 2.3 | Chuẩn bị CH Play: ảnh bìa, ảnh chụp màn hình, trang chính sách quyền riêng tư, gói AAB | E1 | Cần vẽ |

**Không làm (trừ khi bạn yêu cầu riêng):** bảng xếp hạng online (cần máy chủ), quảng cáo, mua trong app.

### Nội dung khu mới (chặng 2.0)

| Khu | Màn | Thú mới cứu | Trùm | Biến cố | Kỹ năng mới |
|---|---|---|---|---|---|
| Bờ Biển | 16–20 | Cá heo, Hải cẩu, Sao biển | Sứa Ma Mãnh | Sóng đẩy cột · Vỏ sò ngọc trai (thưởng) | Cá heo: bong bóng phá 1 ô chướng ngại bất kỳ |
| Sa Mạc | 21–25 | Lạc đà, Thằn lằn, Nhím | Bọ Cạp Cát | Bão cát phủ ô · Ốc đảo (thưởng giờ) | Lạc đà: +1 lượt đảo bàn |
| Rừng Nấm Đêm | 26–30 | Cú mèo, Gấu mèo, Dơi con | Vua Nấm Độc | Bóng tối (chỉ thấy quanh nấm sáng) · Mạng nhện khoá ô | Cú mèo: hiện tất cả cặp 3 giây |
| Vườn Anh Đào | 31–35 | Gấu trúc đỏ, Vịt con, Sóc | Sâu Róm Tham Ăn | Cánh hoa bay (thưởng) · Chuông vàng x2 điểm | Gấu trúc đỏ: gió hoa xoá 2 cặp |
| Núi Lửa | 36–40 | Rồng con, Khủng long con, Phượng hoàng con | Núi Lửa Cáu Kỉnh, rồi trùm cuối Phù Thuỷ Mây Xám | Dung nham lan · Thiên thạch rơi | Rồng con: lửa phá cả 1 hàng chướng ngại |

Thú dự phòng (dùng cho sự kiện và Album): Chuột hamster, Cừu, Lạc đà alpaca.

---

## PHẦN 2 — THƯ VIỆN PROMPT CHATGPT (25 hình)

### Quy tắc chung
1. **Mỗi hình một lần dán**, nên làm chung một cuộc trò chuyện với ChatGPT để giữ phong cách.
2. **Luôn đính kèm hình mẫu** (thư mục Drive "Hình mẫu cho ChatGPT"):
   - Tranh nền → đính kèm `tranh-nen-dong-co.png`
   - Tấm sticker đồ vật → đính kèm `mau-sticker-6-o.png`
   - Tấm thú mới / trùm → đính kèm `bo-thu-24.png`
   - Ảnh bìa CH Play → `logo.png` + `con-cao.png` + `tranh-nen-dong-co.png`
3. Sau mỗi prompt gõ thêm: **"Match the style of the attached image exactly."**
4. Lỗi thường gặp:
   - Hình dính nhau / lệch ô → *"Same image, but more space between items, keep each item fully inside its cell."*
   - Có chữ → *"Remove all text."*
   - Vẽ thú vào tranh nền → *"Remove all animals and characters."*
5. Đặt tên file khi gửi: dùng mã (A1, B3...) để mình xếp vào thư viện đúng chỗ.

---

### NHÓM A — cho chặng 1.5

**A1 · Vườn Thú (vẽ lại, hàng rào tròn trọn vẹn)** — đính kèm `tranh-nen-dong-co.png`
```
Vertical mobile game background 1080x2400, cozy cartoon animal sanctuary garden, soft painted 3D style of a cute casual mobile game (bright, saturated pastel colors, gentle sunlight, soft shadows). Camera from a low angle, about 25 degrees above the ground, so we see depth and the horizon at about 25% from the top (blue sky, fluffy clouds, distant green hills).
In the center, a large flat oval grass clearing surrounded by a low wooden picket fence. The fence must be a COMPLETE closed oval ring fully inside the image: it must NOT touch the left and right edges, leave about 8% grass margin on both sides. The oval looks wide and flattened: about 84% of the image width, from about 38% to 72% of the image height. The inside must be COMPLETELY EMPTY flat grass: no animals, no objects.
Outside the fence: small wooden animal house with red roof at the back left, little pond with lily pads at the back right, round fluffy trees and pines behind, flower bushes, a wooden water trough, mushrooms and stepping stones. Foreground (bottom 20%): low grass, flowers, a few round bushes that do not hide the clearing.
NO characters, NO animals, NO text.
```
Nếu vẫn bị cắt mép: *"Zoom out so the whole fence ring fits in the picture with grass visible on both sides."*

---

### NHÓM B — cho chặng 2.0 (5 khu mới)

**Mẫu chung cho tranh nền B1–B5** — đính kèm `tranh-nen-dong-co.png`, thay phần [MÔ TẢ]:
```
Vertical mobile game background 1080x2400, same soft painted cartoon 3D style as the attached image (bright, saturated, gentle light). [MÔ TẢ]. The CENTER of the image (from 30% to 80% height) must be a calm, simple area with low detail and a medium tone (not pure white, not too dark), because a game board with cream tiles will cover it. NO characters, NO animals, NO text.
```

**B1 · Bờ Biển** — [MÔ TẢ]:
```
A sunny tropical beach cove: turquoise sea and gentle waves at the top, white clouds, palm trees on both sides, a small wooden pier, seashells, starfish and colorful coral on the sand, a lighthouse far away; the center is smooth golden wet sand
```
**B2 · Sa Mạc** — [MÔ TẢ]:
```
A cute warm desert: orange sand dunes, rounded cacti with pink flowers, a small oasis with palm trees and blue water on one side, smooth sandstone rocks, hot-air balloon in a light sky; the center is smooth soft sand
```
**B3 · Rừng Nấm Đêm** — [MÔ TẢ]:
```
A magical forest at night: big glowing mushrooms in teal, pink and purple, fireflies, twisted friendly trees, a full moon and stars in a deep blue sky, soft blue mist; the center is a dark-teal mossy clearing (medium-dark but tiles must stay readable)
```
**B4 · Vườn Anh Đào** — [MÔ TẢ]:
```
A spring cherry blossom garden: pink sakura trees, falling petals, a little red wooden bridge over a stream, stone lanterns, soft green hills, pastel blue sky; the center is a calm light-green lawn sprinkled with a few petals
```
**B5 · Núi Lửa** — [MÔ TẢ]:
```
A friendly cartoon volcano land: a big smiling-shaped volcano with orange glow in the distance, dark rocks with glowing orange cracks, warm sunset sky in orange and purple, small lava rivers at the sides, crystal rocks; the center is a calm warm-grey rocky ground (not black)
```

**B6, B7, B8 · 15 thú mới (3 tấm, mỗi tấm 3×2)** — đính kèm `bo-thu-24.png`
```
Sticker sheet 3x2 on pure white background, EXACTLY the same style as the attached animal head sheet: front-facing cute round animal HEAD only (no body), big shiny eyes, happy expression, soft glossy 3D vinyl-toy look, same size and proportions as the attached heads. Each head centered in its own cell with lots of padding, must not touch, no text. Animals in order: [DANH SÁCH]
```
- **B6** [DANH SÁCH]: `1) dolphin, 2) baby seal, 3) starfish with a face, 4) camel, 5) green lizard, 6) hedgehog`
- **B7** [DANH SÁCH]: `1) owl, 2) raccoon, 3) baby bat, 4) red panda, 5) yellow duckling, 6) squirrel`
- **B8** [DANH SÁCH]: `1) baby dragon (green, tiny horns), 2) baby dinosaur (blue), 3) baby phoenix chick (orange-red feathers), 4) hamster, 5) fluffy sheep, 6) alpaca`

**B9, B10 · 6 trùm (2 tấm 3×2: hàng trên mặt bình thường, hàng dưới mặt thua)** — đính kèm `bo-thu-24.png`
```
Sticker sheet 3x2 on pure white background, same glossy 3D vinyl-toy style as the attached image, cute and funny (not scary, for kids), each character centered in its own cell with lots of padding, must not touch, no text. Top row = normal mischievous face, bottom row = the same character defeated with dizzy swirl eyes and little stars. Column order: [DANH SÁCH]
```
- **B9** [DANH SÁCH]: `1) a pink jellyfish with a tiny pirate hat, 2) a cute sandy-orange scorpion with round tail, 3) a fat red mushroom king with white spots and a small crown`
- **B10** [DANH SÁCH]: `1) a chubby green caterpillar with a leaf in its mouth, 2) a small grumpy volcano with a face and smoke on top, 3) a grey cloud witch with a purple witch hat and a tiny wand`

**B11, B12 · 10 biến cố khu mới (2 tấm 3×2)** — đính kèm `mau-sticker-6-o.png`
```
Sticker sheet 3x2 on pure white background, same glossy 3D vinyl-toy style as the attached image, each item centered in its own cell with lots of padding, items must not touch, no text: [DANH SÁCH]
```
- **B11**: `1) a curling blue sea wave, 2) an open seashell with a shiny pearl, 3) a swirling sandstorm cloud, 4) a small oasis with palm tree and water, 5) a glowing teal mushroom, 6) a white spider web`
- **B12**: `1) a swirl of pink cherry blossom petals, 2) a shiny golden bell with a red ribbon, 3) a cute orange lava blob with a face, 4) a small flaming meteor rock, 5) a horseshoe magnet, 6) a big glass jar of glowing fireflies`

**B13 · 5 hiệu ứng kỹ năng mới (1 tấm 3×2)** — đính kèm `mau-sticker-6-o.png`
```
Sticker sheet 3x2 on pure white background, same glossy 3D vinyl-toy style as the attached image, each item centered with lots of padding, must not touch, no text: 1) a big shiny soap bubble with a rainbow reflection, 2) a golden sand hourglass, 3) a pair of glowing yellow owl eyes in a dark circle, 4) a swirl of wind with pink flower petals, 5) a round dragon fireball with orange and yellow flames, 6) a sparkling four-leaf clover.
```

---

### NHÓM C — cho chặng 2.1 (Album, chế độ chơi, thành tựu)

Tất cả đính kèm `mau-sticker-6-o.png`, dùng chung đầu câu:
```
Sticker sheet 3x2 on pure white background, same glossy 3D vinyl-toy style as the attached image, each item centered in its own cell with lots of padding, items must not touch, no text: [DANH SÁCH]
```
- **C1 · Phụ kiện cho thú**: `1) a small red beret hat, 2) a striped knitted scarf, 3) a pink bow ribbon, 4) round sunglasses, 5) a flower crown, 6) a Vietnamese conical straw hat (nón lá)`
- **C2 · Album**: `1) an empty card frame with bronze border and empty center, 2) the same card frame with silver border, 3) the same card frame with gold border and sparkles, 4) an empty grey star, 5) a filled shiny gold star, 6) a closed photo album book with a paw print on the cover`
- **C3 · Biểu tượng chế độ chơi**: `1) an infinity symbol made of shiny gold with small stars (endless mode), 2) a cup of tea with a leaf and steam (relax mode), 3) a golden trophy cup with a star (master mode), 4) a wooden board with a checklist and green ticks (missions), 5) a colorful pennant flag on a pole (events), 6) a small shop stall with a striped awning (shop)`
- **C4 · Thành tựu**: `1) a bronze medal with a paw print and ribbon, 2) a silver medal with a paw print and ribbon, 3) a gold medal with a paw print and ribbon, 4) a big gold trophy with a laurel, 5) a red target with an arrow in the center, 6) a lightning bolt badge (speed)`

---

### NHÓM D — cho chặng 2.2 (sự kiện mùa)

D1–D5 dùng chung đầu câu của nhóm C, đính kèm `mau-sticker-6-o.png`:
- **D1 · Tết**: `1) a yellow apricot blossom branch (hoa mai), 2) a pink peach blossom branch (hoa đào), 3) a red lucky money envelope with gold pattern (no text), 4) a square banh chung rice cake wrapped in green leaves and string, 5) a round red paper lantern with gold tassel, 6) a little red firecracker string (cute, safe looking)`
- **D2 · Phục sinh**: `1) a pink painted egg with dots, 2) a blue painted egg with stripes, 3) a yellow painted egg with zigzag, 4) a wicker basket with colorful eggs, 5) a headband with bunny ears, 6) a carrot with green leaves`
- **D3 · Hè**: `1) a strawberry ice cream cone, 2) a striped beach ball, 3) a sandcastle with a little flag, 4) a palm tree on a tiny island, 5) a colorful surfboard, 6) a yellow rubber duck float ring`
- **D4 · Trung Thu**: `1) a five-pointed star lantern (đèn ông sao) red and yellow, 2) a carp fish lantern, 3) a round mooncake with a flower pattern, 4) a big glowing full moon, 5) a cute lion dance head (múa lân) in red and gold, 6) a small paper lotus lantern`
- **D5 · Giáng sinh**: `1) a red Santa hat, 2) a wrapped gift box with a big bow, 3) a small decorated Christmas tree, 4) a red and white candy cane, 5) a smiling snowman, 6) a shiny gold star ornament`

**D6 · Tranh nền Tết (tuỳ chọn)** — đính kèm `tranh-nen-dong-co.png`, dùng mẫu tranh nền B, [MÔ TẢ]:
```
A Vietnamese Lunar New Year village garden: yellow apricot and pink peach blossom trees, red lanterns hanging, a small tiled-roof house with red decorations, kumquat trees in pots, warm spring sunshine; the center is a calm light-green courtyard lawn
```

---

### NHÓM E — cho chặng 2.3 (CH Play)

**E1 · Ảnh bìa CH Play 1024×500** — đính kèm `logo.png` + `con-cao.png` + `tranh-nen-dong-co.png`
```
Google Play feature graphic 1024x500, the cozy meadow background from the attached image, the game logo "Nối Thú 3D" on the left exactly as in the attached logo, and on the right several cute animal head stickers (fox, cat, bunny, bear, elephant, panda) peeking happily from behind a wooden game board with tiles, bright and cheerful, keep all Vietnamese accents exactly.
```
Ảnh chụp màn hình CH Play: mình tự chụp từ game, không cần vẽ.

---

## PHẦN 3 — THỨ TỰ VẼ GỢI Ý

1. **A1** (để xong chặng 1.5)
2. **B1–B13** (chặng 2.0, phần lớn nhất)
3. **C1–C4**
4. **D1** Tết trước (gần Tết nhất), sau đó D2–D6
5. **E1** khi sắp phát hành

Tổng: **25 hình**. Hình nào xong gửi hình đó, ghi mã kèm theo.
