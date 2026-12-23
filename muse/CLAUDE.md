# Muse – Sổ gia đình (app cá nhân của Robert)
KHÔNG phải app AI Studio ở thư mục gốc repo (App.tsx, components/...) — không đụng.

## App làm gì (v3)
- 7 người (Bố/Mẹ/Chị/Em/Bà ngoại/Gia Linh 1/Gia Linh 2), mỗi người 1 NGĂN Meta AI ngay trong app
  (WebView hồ sơ riêng "muse0".."muse6" → đăng nhập tách biệt). Không cần cài trình duyệt.
- Sổ gia đình: tin theo chủ đề, mỗi tin chọn ai được biết + ngày hết hạn.
- App so sổ với "những gì Muse từng người đã nhận" → tự soạn gói tin Mới / Sửa / Quên.
- Đồng bộ: mở ngăn → fill.js điền vào ô chat → Robert bấm Gửi → fill.js thấy ô chat trống lại → sent()
  → đánh dấu ✅ → 3 giây sau mở người kế. KHÔNG tự bấm Gửi (đã chốt với Robert).
- Dự phòng: máy không có WebView MULTI_PROFILE → mở bằng trình duyệt riêng (intent://) như v2,
  quay lại app thì hỏi "Đã gửi chưa?".

## File
- index.html — MÃ NGUỒN DUY NHẤT của giao diện (APK + web). APP_VER + CHANGELOG ở đầu <script>.
- android/ — Gradle project (AGP 8.7.3, androidx.webkit 1.12.1, compile/target 34, min 24).
  src/main/java/.../MainActivity.java: ui WebView + ngăn Muse + thanh trên native, cầu nối MuseApp/MuseInner.
  fill.js: chạy trong trang Meta AI (tìm ô chat, điền, theo dõi đã gửi). Gradle copy index.html + fill.js vào assets.
- muse.apk — bản build mới nhất (ghi đè).  CHANGELOG.md — mỗi bản 1 dòng.

## Cầu nối
UI → native (MuseApp): multiProfile() copy(t) open(url) openMuse(i,name,color,text,auto) status(t) home() toast(t)
native → UI: museSent(i) museHome(i) museRefresh() museAway() museBackKey()
Meta AI page → native (MuseInner): filled(ok) sent()

## Dữ liệu (localStorage của ui, giữ nguyên tên khoá)
muse.cfg.v1 người · muse.log.v1 lần mở · muse.facts.v1 sổ [{id,topic,text,to[],exp,rev,upd,del}]
muse.sync.v1 {i:{factId:{rev,text}}} = Muse người i đã nhận gì · muse.pending.v1 ảnh chụp lúc điền
muse.pre.v1 câu mở đầu · muse.mode.v1 app|browser · muse.bak.v1 lần sao lưu · muse.mig.v3 đã chuyển tin v2
muse.msgs.v1 (tin v2, chỉ đọc khi chuyển, không xoá). Thông tin gia đình KHÔNG lên repo.

## Phiên bản
Cùng số ở: APP_VER (index.html), versionCode + versionName (android/build.gradle), CHANGELOG.md.

## Build
GRADLE=/đường/gradle ANDROID_SDK=... KEYSTORE=... KS_PASS=... android/build.sh
Keystore KHÔNG nằm trong repo (khoá v1–v3 cùng 1, SHA-256 b21a2459…). Mất khoá → bản sau phải gỡ app cũ.

## Chưa xác minh trên máy thật
Đăng nhập Facebook/Meta trong ngăn WebView; bộ chọn ô chat của meta.ai (fill.js có dự phòng: luôn chép tin).
