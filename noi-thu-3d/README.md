# Nối Thú 3D (Zoo Link 3D) — Giai đoạn 1

Game nối hình kiểu Onet / "Pikachu cổ điển" trên bàn gỗ 3D. Gió Xám đã hút hết màu của Khu Rừng; mỗi cặp thú được nối trả lại một chút màu và giải cứu một bạn thú về Vườn Thú.

## Chơi thử trên máy

Game dùng module JavaScript nên phải mở qua một máy chủ web nhỏ (mở thẳng file sẽ không chạy):

```bash
cd noi-thu-3d
npx http-server . -p 8080      # hoặc: python3 -m http.server 8080
```

Rồi mở `http://localhost:8080` trên trình duyệt (Chrome, Safari, Edge, Firefox).

## Có gì trong Giai đoạn 1

| Phần | Nội dung |
|---|---|
| Bàn 3D | Ô gỗ có độ dày, ánh sáng, bóng đổ; bàn nghiêng thật ở màn có trọng lực |
| Gió Xám | Khu rừng bắt đầu xám, màu và hoa trở lại theo tiến độ từng màn |
| 15 màn | Khu Rừng Xám, độ khó tăng dần, màn 15 là trùm Đám Mây Xám |
| Nhiệm vụ | Xoá hết bàn · Phá lồng · Nối đủ cặp của thú chỉ định |
| Ô đặc biệt | Đồng hồ (+10 giây) · Băng (nối 2 lần) · Đá chắn · Lồng · Ô xám lan (trùm) |
| Combo | Nối liên tiếp trong 3 giây: điểm nhân, mỗi lần nối là một nốt nhạc |
| Kỹ năng thú | Mèo Mun soi gợi ý (mở ở màn 2) · Voi phun nước phá đá/băng/lồng (màn 5) · Khỉ +15 giây (màn 9) |
| Năng lượng | Nối nhiều sẽ đầy thanh năng lượng → +1 lượt kỹ năng |
| Vườn Thú | Thú đã cứu chạy nhảy trong vườn 3D, chạm vào để chơi cùng |
| Khác | 3 sao mỗi màn, kỷ lục, song ngữ Việt/Anh, âm thanh + nhạc nền tự tổng hợp, rung, chất lượng đồ hoạ tự hạ khi máy chậm |

Mọi màn đều được **bộ tự giải** kiểm tra trước khi đưa cho người chơi, nên không có bàn bế tắc. Nếu hết nước đi, game tự xáo bàn.

## Đổi tên game, tên thú, bộ hình

Mọi thứ nằm trong `js/config.js`:

- `name`, `tagline`: tên game và khẩu hiệu (Việt/Anh).
- `atlas.src`: đường dẫn ảnh lưới 6 cột × 4 hàng chứa 24 con thú.
- `animals`: tên từng con theo đúng thứ tự trong ảnh (trái → phải, trên → dưới) và màu hạt nổ.

### Thêm bộ hình mới (ví dụ bộ thú len, thú gỗ)

1. Cho ChatGPT vẽ 24 con trên **nền trắng phẳng**, lưới 6 × 4, cùng thứ tự với bộ hiện tại.
2. Tách nền và đóng gói (cần Python 3 với Pillow, numpy, scipy):
   ```bash
   pip install pillow numpy scipy
   python3 tools/cat-hinh.py duong-dan/anh-chatgpt.png thu-muc-ra
   ```
   Lệnh tạo `thu-muc-ra/animals.webp` (nền trong suốt) và `preview.jpg` để xem trước.
3. Chép `animals.webp` vào `assets/` (đặt tên mới, ví dụ `animals-len.webp`) rồi sửa `atlas.src` trong `js/config.js`.

## Đổi màn chơi

`js/levels.js` — mỗi dòng là một màn:

```js
{ rescue: 'fox', rows: 6, cols: 6, types: 6, time: 180, ice: 0, stones: 0, cages: 0, clocks: 0,
  gravity: 'none' | 'down' | 'up' | 'left' | 'right', goal: 'clear' | 'cages' | 'collect',
  boss: { every: 9, max: 12 } }
```

Sau khi sửa, chạy kiểm tra để chắc mọi màn vẫn giải được:

```bash
node tests/model.test.mjs
```

## Cấu trúc thư mục

```
index.html          giao diện + CSS
js/main.js          điều khiển màn hình, thời gian, điểm, kỹ năng, lưu tiến trình
js/scene.js         toàn bộ phần 3D (Three.js)
js/model.js         luật chơi thuần: đường nối, trọng lực, ô đặc biệt, sinh bàn, bộ tự giải
js/levels.js        15 màn của Khu Rừng
js/config.js        tên game, bộ hình, kỹ năng
js/i18n.js          chữ Việt/Anh, câu chuyện từng bạn thú
js/audio.js         âm thanh tổng hợp bằng WebAudio
js/three.module.min.js  thư viện 3D đóng kèm (chạy không cần mạng)
assets/animals.webp bộ 24 thú (đã tách nền)
tools/cat-hinh.py   công cụ tách nền bộ hình mới
tests/              kiểm tra luật chơi
```

## Giấy phép thành phần

- Three.js r170 — MIT (`js/THREE-LICENSE.txt`), dùng thương mại được.
- Font Baloo 2, Nunito — SIL Open Font License, tải từ Google Fonts (khi không có mạng, game dùng font hệ thống).
- Âm thanh do code tạo ra, không dùng file âm thanh của ai.
- Hình thú do người dùng tạo bằng ChatGPT. Không dùng tên hay hình Pikachu/Pokémon khi phát hành.

## Lưu tiến trình

Tiến trình (sao, kỷ lục, thú đã cứu, cài đặt) lưu trong `localStorage` của trình duyệt, khoá `noithu3d-save-v1`. Xoá dữ liệu trình duyệt sẽ mất tiến trình.

## Bản APK Android

File cài sẵn: `dist/noi-thu-3d-1.0.apk` (chơi offline, không xin quyền nào).

Vỏ app nằm trong `android/` (một WebView nhỏ, tự viết, không dùng thư viện ngoài). Build lại sau khi sửa game:

```bash
ANDROID_HOME=/opt/android-sdk noi-thu-3d/android/build.sh
```

Cần JDK 17+ và Android SDK gồm `platforms;android-34`, `build-tools;34.0.0`.

**Chìa khoá ký app** (`android/ky-app/noithu3d.jks` + `mat-khau.txt`) không được đưa lên GitHub. Phải giữ lại đúng chìa khoá này: mất nó thì điện thoại không cho cài bản cập nhật đè lên bản cũ (phải gỡ ra, mất tiến trình) và không lên được Google Play với cùng app.

Khi ra bản mới: tăng `android:versionCode` (1 → 2 …) và `android:versionName` trong `android/AndroidManifest.xml`.
