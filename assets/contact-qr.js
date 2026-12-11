/* 联系二维码：从卫瓴取智能码，取不到就显示页面里原来的静态码。
   - 没用卫瓴手册里的 qrcode-custom-comp 脚本，直接调它背后的取码接口。那个脚本要等
     访客上报（marketing_track/track）成功才取码，2026-12-11 实测上报接口一直 503，码永远出不来。
   - 二维码要露出时才取，卫瓴每取一次就分出一个新码；同一次访问只取一次。
   - 传给卫瓴的只有当前页面网址，没有来源和停留时长。
   用法：window.JZContactQr.show(img) */
(function () {
  if (window.JZContactQr) return;

  var API = 'https://scrm-wx.weiling.cn/client_v2/live_code/select_code';
  var WL_ID = 'wpW2WmDAAAJTiOeDOb7LlMNAXvLgYmYw';
  // 必须是字符串：这个数超过 JS 整数精度，写成数字会变成另一个 id
  var WL_QRCODE_ID = '2130977280968159232';
  var TIMEOUT = 4000;
  var pending = null;

  function load() {
    if (pending) return pending;
    pending = new Promise(function (resolve, reject) {
      setTimeout(function () { reject(new Error('timeout')); }, TIMEOUT);
      fetch(API + '?corp_id=' + WL_ID + '&code_channel_id=' + WL_QRCODE_ID + '&url=' + encodeURIComponent(location.href), { credentials: 'include' })
        .then(function (r) { return r.json(); })
        .then(function (res) {
          var url = res && res.code === 200 && res.data && res.data.qr_code;
          if (!url) throw new Error('no qr_code');
          var probe = new Image();
          probe.onload = function () { resolve(url); };
          probe.onerror = function () { reject(new Error('image load failed')); };
          probe.src = url;
        }).catch(reject);
    });
    return pending;
  }

  function show(img) {
    if (!img || img.getAttribute('data-wl-qr')) return;
    img.setAttribute('data-wl-qr', 'loading');
    // 取码期间先盖住静态码，免得访客刚扫到一半码换了
    img.style.opacity = '0';
    load().then(function (url) {
      img.src = url;
      img.setAttribute('data-wl-qr', 'live');
    }).catch(function (e) {
      img.setAttribute('data-wl-qr', 'fallback');
      if (window.console) console.warn('[contact-qr] 用静态码兜底：' + e.message);
    }).then(function () { img.style.opacity = ''; });
  }

  window.JZContactQr = { show: show };
})();
