# Muse – Ai dùng? (app cá nhân của Robert)
KHÔNG phải app AI Studio ở thư mục gốc repo (App.tsx, components/...) — không đụng.

## App làm gì
1 màn hình, 7 nút (Bố/Mẹ/Chị/Em/Bà ngoại/Gia Linh 1/Gia Linh 2). Bấm → mở https://www.meta.ai trong trình duyệt RIÊNG của người đó
(intent://...;package=<trình duyệt>), nhờ vậy mỗi người giữ đăng nhập Meta riêng. Không lưu mật khẩu.

## File
- index.html — MÃ NGUỒN DUY NHẤT (web + APK dùng chung). APP_VER + CHANGELOG ở đầu <script>.
- android/ — vỏ WebView: AndroidManifest.xml (versionCode/versionName), MainActivity.java (bắt intent://), build.sh.
- muse.apk — bản build mới nhất (ghi đè mỗi lần build).
- CHANGELOG.md — mỗi bản 1 dòng.

## Phiên bản
Cùng số ở: APP_VER (index.html), versionCode + versionName (AndroidManifest.xml), CHANGELOG.md.


## Dữ liệu
localStorage (giữ nguyên tên khoá): muse.cfg.v1 (tên + trình duyệt, v1 có 4 người → tự bù lên 7),
muse.log.v1 (30 lần mở), muse.msgs.v1 (tin gia đình: to/done = chỉ số người), muse.chain.v1 (đang gửi dây chuyền),
muse.pre.v1 (câu mở đầu), muse.draft.v1 (bản nháp). Thông tin gia đình KHÔNG lên repo.

## Gửi dây chuyền
JS gọi MuseApp.copy/open (Java Bridge). MainActivity.onPause → museAway(), onResume → museRefresh() → đánh dấu ✅,
APK tự mở người kế sau 3 giây; bản web cần 1 cú bấm (trình duyệt chặn intent không có cú bấm).
Không tự gõ/gửi vào Meta AI (không dùng Trợ năng) — đã chốt với Robert.

## Build
ANDROID_SDK=... KEYSTORE=... KS_PASS=... android/build.sh
Keystore KHÔNG nằm trong repo. Keystore v1 được tạo trên máy chủ Claude (phiên tạm) → nếu mất,
bản sau phải gỡ app cũ rồi cài lại (mất nhật ký, không mất gì quan trọng).
Cần build-tools 35 (d8 của 34 lỗi với class do JDK 21 biên dịch). v1 và v2 cùng khoá ký (SHA-256 b21a2459…).
