# Tạo Đơn Hàng Nhanh

App đặt hàng cá nhân, chạy trên Poco (APK dạng WebView, `../android-app`). KHÔNG phải app học tiếng Séc ở thư mục gốc, không đụng app đó.

- `catalog.js`: tên dùng trong ĐƠN GỬI ĐI. Người dùng muốn giữ nguyên chữ cũ, kể cả lỗi chính tả. Đổi tên ở đây còn làm mất số đang nhập dở.
- `display.js`: tên Séc chuẩn, nhóm và màu, chỉ để hiển thị; cùng thứ tự với `variants` trong catalog.
- `img/`: ảnh của các cửa hàng, bị .gitignore vì repo công khai. Tạo lại bằng `tools/make-images.py` từ file zip ảnh gốc người dùng đang giữ.
- Khoá localStorage (`orderDraft.v1`, `orderHistory.v1`, `customVariants.v1`) không được đổi: đổi là mất dữ liệu trên máy.
- Không đổi `android-app/debug.keystore`: khác khoá thì không cài đè được.
- 1 paleta = 40 balení (suy ra từ đơn mẫu 11.10.2026).
- Kiểm tra: `node order-app/test/summary.test.cjs`. Mỗi bản: tăng `APP_VER`, cập nhật `NEWS` và CHANGELOG.md.
