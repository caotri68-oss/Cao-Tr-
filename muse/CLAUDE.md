# HomeMind Family (thư mục muse/) – app của Robert, sẽ bán cho người Việt
KHÔNG phải app AI Studio ở thư mục gốc repo (App.tsx, components/...) — không đụng.
Chỉ tiếng Việt. Bán đứt (app trả phí), không bản miễn phí, không giới hạn tính năng.

## App làm gì (v5)
- Thành viên không giới hạn, mỗi người 1 NGĂN trợ lý AI trong app (WebView hồ sơ riêng, tên hồ sơ = `prof`)
  → đăng nhập tách biệt. Trợ lý: Meta AI / ChatGPT / Gemini / Copilot / Claude / URL tự nhập.
  Hồ sơ cũ v3 "muse0".."muse6" được giữ (prof) → không mất đăng nhập. Người mới: prof "hm…".
- Nhóm (Người lớn, Các con…) để chọn người nhận. Tin: aud {all} | {groups[], people[]}.
- Sổ gia đình → so với sync[pid] → gói Mới / Sửa / Quên → fill.js điền → người dùng bấm Gửi → sent().
  KHÔNG tự bấm Gửi, KHÔNG dùng Accessibility (đã chốt với Robert).
- Trí tuệ trên máy: smartParse() đoán chủ đề / ngày hết hạn / người nhận từ câu gõ. score() = % đồng bộ.
- 3D toàn app (v5), mức hm.fx3d = strong|mid|off (null = tự chọn theo máy, tự hạ khi < 30 khung hình/giây):
  quỹ đạo (orbit) + nền sao (sky canvas) + độ nghiêng máy (tilt, chỉ strong); thẻ .t3d nổi theo ngón tay;
  thành viên = thẻ lật (.flip, mặt sau có Mở/Sửa); chuyển màn .enter; sóng sáng orbit.celebrate() sau khi đồng bộ.
  off → giao diện phẳng, Nhà thành lưới 2D. Sáng/tối/theo máy.
- Dự phòng: không có MULTI_PROFILE hoặc chọn "Bằng trình duyệt" → intent:// tới trình duyệt riêng, quay lại hỏi "Đã gửi chưa?".

## File
- index.html — MÃ NGUỒN DUY NHẤT giao diện. APP_VER + CHANGELOG ở đầu <script>. Font nhúng: fonts/ (OFL).
- android/ — Gradle (AGP 8.7.3, androidx.webkit 1.12.1, compile/target 34, min 24).
  2 flavor: family (cz.robert.muse – máy Robert, cài đè v1–v3) · store (app.homemind.family – Google Play).
  MainActivity.java: ui WebView + ngăn trợ lý (HashMap theo key) + thanh trên native. fill.js: điền & theo dõi gửi.
- muse.apk — bản family mới nhất. store/ — .aab/.apk bản store, privacy.html, listing.md, ảnh cửa hàng.
- CHANGELOG.md — mỗi bản 1 dòng.

## Cầu nối
UI → native (MuseApp): multiProfile() api() copy(t) open(url) openChat(key,name,color,url,text,auto)
  deleteChat(key) status(t) home() haptic() bars(color,light) toast(t)
native → UI: hmSent(key) hmHome(key) museRefresh() museAway() museBackKey()
trang AI → native (MuseInner): filled(ok) sent()

## Dữ liệu (localStorage của ui)
hm.people [{id,prof,name,color,ai,url,mode,pkg}] · hm.groups [{id,name,members[]}]
hm.facts [{id,topic,text,aud,exp,rev,upd,del}] · hm.sync {pid:{factId:{rev,text}}} · hm.pend · hm.pre
hm.theme · hm.fx3d · hm.onb · hm.bak · hm.log · hm.mig4 (đã chuyển từ v3) · hm.v3backup (bản gốc khoá muse.*)
Khoá cũ muse.*.v1 KHÔNG bị xoá. Thông tin gia đình thật KHÔNG lên repo (ảnh cửa hàng dùng dữ liệu mẫu).

## Phiên bản
Cùng số ở: APP_VER (index.html), versionCode + versionName (android/build.gradle), CHANGELOG.md.

## Build
GRADLE=… ANDROID_SDK=… KEYSTORE=… KS_PASS=… android/build.sh  → muse.apk + store/homemind-family.{apk,aab}
Keystore KHÔNG nằm trong repo (khoá v1–v4 cùng 1, SHA-256 b21a2459…). Mất khoá → bản family sau phải gỡ app cũ.

## Chưa xác minh trên máy thật
Đăng nhập trong ngăn WebView (Meta, OpenAI, Microsoft; Google thường chặn WebView), bộ chọn ô chat
từng trang (fill.js luôn chép tin để dán tay), Google Play có duyệt hay không.
