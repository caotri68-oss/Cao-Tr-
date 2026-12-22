# Tạo Đơn Hàng Nhanh (Android)

App Android bọc trang `../order-app` trong một WebView; trang nằm trong APK nên chạy được khi không có mạng.

- APK build ra ở `out/TaoDonHangNhanh.apk` (package `com.caotri.donhang`, minSdk 21, targetSdk 34). Thư mục này không lên repo vì APK chứa ảnh của các cửa hàng. `dist/` chỉ còn bản v1 cũ, không có ảnh.
- Build lại: `./build.sh` (cần `aapt dalvik-exchange zipalign apksigner libandroid-23-java`, cài bằng apt)
- Mỗi lần giao bản mới: tăng `APP_VER` và `NEWS` trong `../order-app/index.html`; `build.sh` tự lấy số bản từ đó.
- Ảnh: chạy `../order-app/tools/make-images.py <thư mục ảnh gốc>` trước khi build.
- `debug.keystore` là khoá debug dùng chung (mật khẩu `android`) chỉ để cài thủ công; các bản sau cần ký cùng khoá thì mới cài đè được.
