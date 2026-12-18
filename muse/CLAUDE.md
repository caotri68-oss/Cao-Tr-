# Muse – Ai dùng? (app cá nhân của Robert)
KHÔNG phải app AI Studio ở thư mục gốc repo (App.tsx, components/...) — không đụng.

## App làm gì
1 màn hình, 4 nút (Bố/Mẹ/Chị/Em). Bấm → mở https://www.meta.ai trong trình duyệt RIÊNG của người đó
(intent://...;package=<trình duyệt>), nhờ vậy mỗi người giữ đăng nhập Meta riêng. Không lưu mật khẩu.

## File
- index.html — MÃ NGUỒN DUY NHẤT (web + APK dùng chung). APP_VER + CHANGELOG ở đầu <script>.
- android/ — vỏ WebView: AndroidManifest.xml (versionCode/versionName), MainActivity.java (bắt intent://), build.sh.
- muse.apk — bản build mới nhất (ghi đè mỗi lần build).
- CHANGELOG.md — mỗi bản 1 dòng.

## Phiên bản
Cùng số ở: APP_VER (index.html), versionCode + versionName (AndroidManifest.xml), CHANGELOG.md.

## Build
ANDROID_SDK=... KEYSTORE=... KS_PASS=... android/build.sh
Keystore KHÔNG nằm trong repo. Keystore v1 được tạo trên máy chủ Claude (phiên tạm) → nếu mất,
bản sau phải gỡ app cũ rồi cài lại (mất nhật ký, không mất gì quan trọng).

## Dữ liệu
localStorage: muse.cfg.v1 (tên + trình duyệt), muse.log.v1 (30 lần dùng gần nhất). Giữ nguyên tên khoá.
