/* Chạy bên trong trang trợ lý AI (Meta AI, ChatGPT, Gemini, Claude, Copilot…) của 1 thành viên. Chỗ giữ chỗ ở dòng cuối được app thay bằng chuỗi JSON của tin.
   1) Tìm ô chat (chờ tối đa 20 giây: trang đang tải / chưa đăng nhập)
   2) Điền tin vào ô chat (không bấm Gửi)
   3) Theo dõi: ô chat có chữ rồi trống lại = người dùng đã bấm Gửi -> MuseInner.sent() */
(function (T) {
  var SEL = [
    '#prompt-textarea[contenteditable="true"]',          // ChatGPT
    'rich-textarea .ql-editor[contenteditable="true"]',  // Gemini
    'div.ProseMirror[contenteditable="true"]',           // Claude và trình soạn ProseMirror
    'div[contenteditable="true"][role="textbox"]',       // Meta AI (Lexical) và nhiều trang khác
    'textarea',                                          // Copilot, trang dùng ô textarea thường
    'div[contenteditable="true"]'
  ];
  function box() {
    for (var s = 0; s < SEL.length; s++) {
      var all = document.querySelectorAll(SEL[s]);
      for (var k = all.length - 1; k >= 0; k--) {
        var r = all[k].getBoundingClientRect();
        if (r.width > 40 && r.height > 10) return all[k];
      }
    }
    return null;
  }
  function val(e) {
    if (!e) return '';
    return String(e.tagName === 'TEXTAREA' ? e.value : e.innerText || '').trim();
  }
  if (window.__museWatch) clearInterval(window.__museWatch);
  var tries = 0;
  (function look() {
    var el = box();
    if (!el) {
      if (++tries > 40) { MuseInner.filled(false); return; }
      setTimeout(look, 500);
      return;
    }
    el.focus();
    if (el.tagName === 'TEXTAREA') {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(el, T);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    } else {
      document.execCommand('selectAll', false, null);
      document.execCommand('insertText', false, T);
    }
    var ok = val(el).length >= Math.min(10, T.length);
    MuseInner.filled(ok);
    if (!ok) return;
    var t0 = Date.now(), seen = false;
    window.__museWatch = setInterval(function () {
      var n = val(box()).length;
      if (n >= 10) seen = true;
      if (seen && n < 3) { clearInterval(window.__museWatch); MuseInner.sent(); }
      if (Date.now() - t0 > 900000) clearInterval(window.__museWatch);
    }, 600);
  })();
})(__TEXT__);
