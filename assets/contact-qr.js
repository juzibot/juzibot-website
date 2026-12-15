/* 联系二维码 + 访客上报：按卫瓴《扫码加微组件技术部署手册（自定义）》接入。
   - 页面一打开就初始化卫瓴脚本，它会上报页面网址、标题、来源，之后每 5 秒报一次停留时长（最多 5 分钟）。
   - 二维码要露出时才取码：卫瓴每取一次就分出一个新码，同一次访问只取一次。
   - 卫瓴脚本要等上报成功才取码，上报失败时不会回调，
     所以自己计时，超时就显示页面里原来的静态码。
   - 测试要用有界面的真实浏览器：卫瓴按 User-Agent 拦无头浏览器和命令行，上报接口会回 503。
   用法：window.JZContactQr.show(img) */
(function () {
  if (window.JZContactQr) return;

  var SDK_URL = 'https://material.weiling.cn/h5/willing-third-party-js/v1/qrcode-custom-comp-v1.min.js';
  var WL_ID = 'wpW2WmDAAAJTiOeDOb7LlMNAXvLgYmYw';
  // 必须是字符串：这个数超过 JS 整数精度，写成数字会变成另一个 id
  var WL_QRCODE_ID = '2130977280968159232';
  var TIMEOUT = 8000;

  var sdk = new Promise(function (resolve, reject) {
    var s = document.createElement('script');
    s.id = 'wlQRCS';
    s.src = SDK_URL;
    s.async = true;
    s.onerror = function () { reject(new Error('sdk load failed')); };
    s.onload = function () {
      try {
        window.wlQrcodeCustomComp.init({ wl_id: WL_ID });
        resolve(window.wlQrcodeCustomComp);
      } catch (e) { reject(e); }
    };
    document.head.appendChild(s);
  });
  sdk.catch(function () {}); // 没打开二维码的页面不用报错

  var pending = null;
  function load() {
    if (pending) return pending;
    pending = new Promise(function (resolve, reject) {
      var timer = setTimeout(function () { reject(new Error('timeout')); }, TIMEOUT);
      sdk.then(function (comp) {
        comp.getQrCodeUrl({ wl_qrcode_id: WL_QRCODE_ID }, function (res) {
          var url = res && res.data && res.data.qr_code;
          if (!url) { reject(new Error('no qr_code')); return; }
          clearTimeout(timer); // 码已经拿到，只差下图，慢网多等一会儿也比退回旧码好
          var probe = new Image();
          probe.onload = function () { resolve(url); };
          probe.onerror = function () { reject(new Error('image load failed')); };
          probe.src = url;
        });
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
