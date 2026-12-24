# HomeMind (thư mục muse/) – app của Robert: mở NHIỀU TÀI KHOẢN META AI trên 1 điện thoại
KHÔNG phải app AI Studio ở thư mục gốc repo (App.tsx, components/...) — không đụng.
Chỉ tiếng Việt. Robert tự bán cho người khác bằng cách GỬI FILE APK (KHÔNG Google Play), không mã kích hoạt.
MỤC ĐÍCH DUY NHẤT: mở Meta AI của từng người. Robert đã yêu cầu BỎ mọi thứ khác (Sổ gia đình, gửi tin,
nhóm, trợ lý khác, Google Play, trang giới thiệu, chính sách) — đừng thêm lại nếu Robert không yêu cầu.

## App làm gì (v6)
- Người không giới hạn, mỗi người 1 NGĂN Meta AI (WebView hồ sơ riêng, tên hồ sơ = `prof`) → đăng nhập tách biệt.
  Hồ sơ cũ "muse0".."muse6" giữ nguyên (không mất đăng nhập). Người mới: prof "hm…".
- Màn chính: quỹ đạo 3D (hoặc danh sách) · "Mở tiếp [tên]" · chấm xanh = đã đăng nhập (đoán từ cookie c_user / sess).
- Trong ngăn (thanh native): ← về · ⇄ chuyển người (hộp chọn native) · ⟳ tải lại.
- Giữ tên / ⋯: mở, đổi tên/màu, đăng xuất ngăn. Cài đặt: người (sửa, xếp ↑↓, xoá = xoá cả đăng nhập),
  3D Mạnh/Vừa/Tắt (hm.fx3d), Sáng/Tối, sao lưu danh sách người, Giới thiệu (hỗ trợ lấy từ cau-hinh.js).
- Không có MULTI_PROFILE → nhắc cập nhật Android System WebView, mở meta.ai bằng trình duyệt.

## File
- index.html — MÃ NGUỒN DUY NHẤT giao diện. APP_VER + CHANGELOG ở đầu <script>. Font nhúng: fonts/ (OFL).
- cau-hinh.js — tên người bán + liên hệ hỗ trợ (Robert sửa, build lại).
- android/ — Gradle (AGP 8.7.3, androidx.webkit 1.12.1, compile/target 34, min 24). Assets đồng bộ (Sync) từ muse/.
  2 flavor: family (cz.robert.muse – máy Robert) · ban (app.homemind.family – bản bán, danh sách trống).
- muse.apk — bản của Robert. ban/HomeMind.apk + ban/huong-dan-cai.txt — gửi cho khách.
- CHANGELOG.md — mỗi bản 1 dòng.

## Cầu nối
UI → native (MuseApp): multiProfile() api() copy(t) open(url) openChat(key,name,color) setPeople(json[{k,n,c}])
  deleteChat(key) loginState(jsonKeys) haptic() bars(color,light) toast(t)
native → UI: hmHome(key) hmOpened(key) hmLogin({key:bool}) museRefresh() museAway() museBackKey()

## Dữ liệu (localStorage của ui)
hm.people [{id,prof,name,color}] (trường cũ ai/url/mode có thể còn, bỏ qua) · hm.log · hm.theme · hm.fx3d · hm.homeView
Dữ liệu cũ (hm.facts, hm.sync, muse.*…) KHÔNG xoá, chỉ không dùng. Thông tin gia đình thật KHÔNG lên repo.

## Phiên bản
Cùng số ở: APP_VER (index.html), versionCode + versionName (android/build.gradle), CHANGELOG.md.

## Build
GRADLE=… ANDROID_SDK=… KEYSTORE=… KS_PASS=… android/build.sh → muse.apk + ban/HomeMind.apk
Keystore KHÔNG nằm trong repo (cùng 1 khoá cho mọi bản, SHA-256 b21a2459…). Mất khoá → khách phải gỡ app cũ mới cài bản mới.

## Chưa xác minh trên máy thật
Đăng nhập Facebook/Meta trong ngăn WebView; dấu "đã đăng nhập" (tên cookie là phỏng đoán).
