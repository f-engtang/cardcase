/* 卡匣 · 界面与交互 */
(function () {
  var S = CC.store;
  var U = CC.util;
  var esc = U.esc;
  var state = null;

  // ── 图标 ────────────────────────────────────────────────
  var ICONS = {
    eye: '<path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/>',
    sun: '<circle cx="12" cy="12" r="4.5"/><line x1="12" y1="1.5" x2="12" y2="4"/><line x1="12" y1="20" x2="12" y2="22.5"/><line x1="4.2" y1="4.2" x2="6" y2="6"/><line x1="18" y1="18" x2="19.8" y2="19.8"/><line x1="1.5" y1="12" x2="4" y2="12"/><line x1="20" y1="12" x2="22.5" y2="12"/><line x1="4.2" y1="19.8" x2="6" y2="18"/><line x1="18" y1="6" x2="19.8" y2="4.2"/>',
    moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
    cloud: '<path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/>',
    edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>',
    search: '<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
    grip: '<circle cx="9" cy="6" r="1.5"/><circle cx="15" cy="6" r="1.5"/><circle cx="9" cy="12" r="1.5"/><circle cx="15" cy="12" r="1.5"/><circle cx="9" cy="18" r="1.5"/><circle cx="15" cy="18" r="1.5"/>',
    card: '<rect x="1.5" y="4" width="21" height="16" rx="3"/><line x1="1.5" y1="9.5" x2="22.5" y2="9.5"/>',
    graph: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.6" y1="13.5" x2="15.4" y2="17.5"/><line x1="15.4" y1="6.5" x2="8.6" y2="10.5"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><polyline points="22,6 12,13 2,6"/>',
    phone: '<rect x="6" y="2" width="12" height="20" rx="2.5"/><line x1="11" y1="18" x2="13" y2="18"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    undo: '<polyline points="9 14 4 9 9 4"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/>',
    sparkle: '<path d="M12 3l1.9 5.6L19.5 10l-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.4L12 3z"/>',
    layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
    palette: '<path d="M12 2a10 10 0 1 0 0 20c1.4 0 2.4-1 2.4-2.2 0-.6-.2-1.1-.5-1.5-.3-.4-.5-.9-.5-1.4 0-1.2 1-2.2 2.2-2.2H18a4 4 0 0 0 4-4c0-4.4-4.5-8.7-10-8.7z"/><circle cx="7.5" cy="11.5" r="1"/><circle cx="10.5" cy="7.5" r="1"/><circle cx="15" cy="7.5" r="1"/>'
  };

  function icon(name, size) {
    var s = size || 18;
    var fill = name === "grip" ? ' fill="currentColor" stroke="none"' : '';
    return '<svg class="ico" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"' + fill + '>' + (ICONS[name] || "") + "</svg>";
  }

  // ── 应用状态 ────────────────────────────────────────────
  var APP_VERSION = "1.3.24"; // 与 sw.js 的 VERSION 同步，设置页可见，便于确认是否已更新
  var App = {
    view: "wallet",
    walletIndex: 0,
    acctQuery: "",
    acctFilter: "all",
    acctMode: "list", // 账号页布局：list / grid（网格↔列表丝滑重排）
    graphFocus: null,
    bannerDismissed: false
  };
  var syncPwd = ""; // 仅存于当前页面内存
  var morph = null; // CC.layoutmorph 控制器

  // PC 宽屏（≥960px）三栏交互：卡片保持展开、滚轮/点击切卡；窄屏保持原三段式。
  // 放在模块顶层，供 init 与 resize 回调共用（此前定义在 init 内，resize 回调引用会抛 ReferenceError）。
  function isWide() { return window.innerWidth >= 960; }
  function applyDesktopMode() {
    if (!CC.walletfan) return;
    var wide = isWide();
    CC.walletfan.setDesktop(wide);
    if (wide && App.view === "wallet" && CC.walletfan.phase === 0) {
      CC.walletfan.expand();
    }
  }

  // ── 小工具 ──────────────────────────────────────────────
  function readableInk(hex) {
    var c = String(hex || "#4C6FFF").replace("#", "");
    if (c.length === 3) c = c.split("").map(function (x) { return x + x; }).join("");
    var r = parseInt(c.slice(0, 2), 16) || 0, g = parseInt(c.slice(2, 4), 16) || 0, b = parseInt(c.slice(4, 6), 16) || 0;
    var lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return lum > 0.62 ? "#111318" : "#ffffff";
  }
  function pickColor(seed) {
    var palette = ["#4C6FFF", "#0E9F8A", "#E2643B", "#8B5CF6", "#E0457B", "#D99A1E", "#2E9BD6", "#3F4756", "#12A150", "#C2410C"];
    var h = 0, s = String(seed || "x");
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return palette[h % palette.length];
  }
  // 把上传的图片压缩为 dataURL（最大边 640px，WebP/JPEG q0.82），避免 localStorage 容量溢出
  function compressImageFile(file, cb) {
    if (!file || !/^image\//.test(file.type)) { cb(""); return; }
    var reader = new FileReader();
    reader.onerror = function () { cb(""); };
    reader.onload = function () {
      var img = new Image();
      img.onerror = function () { cb(""); };
      img.onload = function () {
        try {
          var max = 640, w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
          var scale = Math.min(1, max / Math.max(w, h));
          var cw = Math.max(1, Math.round(w * scale)), ch = Math.max(1, Math.round(h * scale));
          var cv = document.createElement("canvas");
          cv.width = cw; cv.height = ch;
          var ctx = cv.getContext("2d");
          // 透明背景填白，避免 JPEG 透明区域变黑
          ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, cw, ch);
          ctx.drawImage(img, 0, 0, cw, ch);
          var out;
          try { out = cv.toDataURL("image/webp", 0.82); } catch (e) { out = ""; }
          if (!out || out.indexOf("data:image/webp") !== 0) out = cv.toDataURL("image/jpeg", 0.82);
          cb(out);
        } catch (e) { cb(""); }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function siteIco(site, cls) {
    var color = site.siteColor || site.color || "#5B6472";
    var ink = site.siteInk || site.ink || readableInk(color);
    var abbr = site.siteAbbr || site.abbr || "?";
    var fav = "";
    var dom = site.siteDomain || site.domain;
    if (state.settings.useFavicon && dom) {
      fav = '<img class="fav" src="https://icons.duckduckgo.com/ip3/' + encodeURIComponent(dom) + '.ico" alt="" loading="lazy" onerror="this.remove()">';
    }
    return '<span class="site-ico ' + (cls || "") + '" style="--c:' + esc(color) + ';--ink:' + esc(ink) + '"><span class="abbr">' + esc(abbr) + "</span>" + fav + "</span>";
  }

  // ── 主题 ────────────────────────────────────────────────
  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "dark" ? "#08090D" : "#F2F3F8");
    var btn = document.getElementById("btnTheme");
    if (btn) btn.innerHTML = icon(theme === "dark" ? "sun" : "moon", 18);
  }
  function setThemeWithReveal(theme, ev) {
    if (state.settings.theme === theme) return;
    var apply = function () { state.settings.theme = theme; applyTheme(theme); S.save(); };
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (typeof document.startViewTransition !== "function" || reduce) { apply(); return; }
    var x = ev && ev.clientX != null ? ev.clientX : window.innerWidth - 44;
    var y = ev && ev.clientY != null ? ev.clientY : 44;
    var r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    var tr = document.startViewTransition(apply);
    tr.ready.then(function () {
      document.documentElement.animate(
        { clipPath: ["circle(0px at " + x + "px " + y + "px)", "circle(" + r + "px at " + x + "px " + y + "px)"] },
        { duration: 560, easing: "cubic-bezier(.4,0,.2,1)", pseudoElement: "::view-transition-new(root)" }
      );
    }).catch(function () {});
  }

  // ── Toast ───────────────────────────────────────────────
  function toast(msg, opts) {
    opts = opts || {};
    var root = document.getElementById("toastRoot");
    if (!root) return;
    while (root.children.length >= 3) root.firstChild.remove();
    var el = document.createElement("div");
    el.className = "toast" + (opts.type ? " " + opts.type : "");
    el.innerHTML = '<span class="toast-msg">' + esc(msg) + "</span>" +
      (opts.action ? '<button class="toast-act" type="button">' + esc(opts.action.label) + "</button>" : "");
    if (opts.action) {
      el.querySelector(".toast-act").addEventListener("click", function () { dismiss(); opts.action.fn(); });
    }
    root.appendChild(el);
    requestAnimationFrame(function () { el.classList.add("show"); });
    var timer = setTimeout(dismiss, opts.duration || (opts.action ? 6000 : 2800));
    function dismiss() {
      clearTimeout(timer);
      el.classList.remove("show");
      setTimeout(function () { el.remove(); }, 240);
    }
  }
  function doUndo() {
    var label = S.undo();
    if (label) toast("已撤销：" + label);
  }
  function togglePrivacy() {
    S.update(function (s) { s.settings.privacy = !s.settings.privacy; }, { undo: false });
    toast(state.settings.privacy ? "隐私模式已开启，截图分享更安心" : "隐私模式已关闭");
  }
  function toggleTheme(ev) {
    setThemeWithReveal(state.settings.theme === "dark" ? "light" : "dark", ev);
  }

  // ── 顶部栏 / 横幅 ───────────────────────────────────────
  function syncTopbar() {
    var bp = document.getElementById("btnPrivacy");
    if (bp) {
      bp.innerHTML = icon(state.settings.privacy ? "eyeOff" : "eye", 18);
      bp.classList.toggle("on", !!state.settings.privacy);
      bp.title = state.settings.privacy ? "关闭隐私模式" : "开启隐私模式";
    }
    var bt = document.getElementById("btnTheme");
    if (bt) bt.innerHTML = icon(state.settings.theme === "dark" ? "sun" : "moon", 18);
    var bs = document.getElementById("btnSync");
    if (bs) bs.innerHTML = icon("cloud", 18);
    document.body.classList.toggle("privacy", !!state.settings.privacy);
    renderBanner();
  }
  function renderBanner() {
    var el = document.getElementById("banner");
    if (!el) return;
    if (state.sample && !App.bannerDismissed) {
      el.hidden = false;
      el.innerHTML = '<div class="banner-txt"><strong>现在展示的是示例数据</strong><span>一键清除，然后添加你自己的邮箱和手机号</span></div>' +
        '<button class="btn primary sm" data-act="clear-sample" type="button">清除示例</button>' +
        '<button class="icon-btn sm" data-act="dismiss-banner" type="button" aria-label="关闭">' + icon("x", 15) + "</button>";
    } else {
      el.hidden = true;
      el.innerHTML = "";
    }
  }

  // ── 视图调度 ────────────────────────────────────────────
  var VIEW_ORDER = ["wallet", "accounts", "graph", "settings"];
  // 切页时序取自液态玻璃底栏的参考实现（Pages / Motion.select）：
  // 旧页 0→131ms 退出（缩放 1-0.064、位移 ∓20px、0→90ms 模糊到 5px）；
  // 新页 46ms 起 85ms 淡入，67→164ms 模糊 3.6px→0。ramp = smoothstep = cubic-bezier(1/3,0,2/3,1)。
  function playViewTurn(prev, next) {
    if (prev === next) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var oldEl = document.getElementById("view-" + prev);
    var newEl = document.getElementById("view-" + next);
    var dir = (VIEW_ORDER.indexOf(next) > VIEW_ORDER.indexOf(prev)) ? 1 : -1;
    var smooth = "cubic-bezier(0.3333, 0, 0.6667, 1)";
    if (!newEl || !newEl.animate) return;
    if (oldEl) {
      oldEl.classList.add("leaving");
      var a1 = oldEl.animate([
        { opacity: 1, transform: "scale(1) translateX(0px)" },
        { opacity: 0, transform: "scale(0.936) translateX(" + (-dir * 20) + "px)" }
      ], { duration: 131, easing: smooth, fill: "forwards" });
      var a2 = oldEl.animate([{ filter: "blur(0px)" }, { filter: "blur(5px)" }], { duration: 90, easing: smooth, fill: "forwards" });
      // 结束后必须取消（而不是只移除 class），否则 forwards 填充会把该视图永久留在退场末态
      a1.onfinish = function () {
        oldEl.classList.remove("leaving");
        a1.cancel();
        a2.cancel();
      };
      a1.oncancel = function () { oldEl.classList.remove("leaving"); };
    }
    newEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 85, delay: 46, easing: smooth, fill: "backwards" });
    newEl.animate([{ filter: "blur(3.6px)" }, { filter: "blur(0px)" }], { duration: 97, delay: 67, easing: smooth, fill: "backwards" });
  }
  function setView(v) {
    var prev = App.view;
    App.view = v;
    renderView();
    window.scrollTo(0, 0);
    playViewTurn(prev, v);
  }
  function renderView() {
    var v = App.view;
    document.querySelectorAll(".view").forEach(function (el) {
      el.classList.toggle("active", el.id === "view-" + v);
    });
    document.querySelectorAll(".lg-tab").forEach(function (b) {
      b.classList.toggle("active", b.dataset.view === v);
    });
    if (CC.glassbar) CC.glassbar.setActive(v);
    if (CC.walletfan) CC.walletfan.setActive(v === "wallet");
    if (v === "wallet") renderWallet();
    else if (v === "accounts") renderAccounts();
    else if (v === "graph") renderGraph();
    else if (v === "settings") renderSettings();
  }

  // ── 身份归属识别：手机号运营商 / 邮箱服务商 ──────────────
  var CARRIER_PREFIX = {
    "中国电信": ["133", "149", "153", "162", "173", "177", "180", "181", "189", "190", "191", "193", "199"],
    "中国移动": ["134", "135", "136", "137", "138", "139", "147", "148", "150", "151", "152", "157", "158", "159", "165", "172", "178", "182", "183", "184", "187", "188", "195", "197", "198"],
    "中国联通": ["130", "131", "132", "145", "146", "155", "156", "166", "167", "171", "175", "176", "185", "186", "196"],
    "中国广电": ["192"]
  };
  var CARRIER_170 = {
    "1700": "中国电信", "1701": "中国电信", "1702": "中国电信",
    "1703": "中国移动", "1705": "中国移动", "1706": "中国移动",
    "1704": "中国联通", "1707": "中国联通", "1708": "中国联通", "1709": "中国联通"
  };
  var MAIL_PROVIDERS = {
    "gmail.com": "Gmail", "googlemail.com": "Gmail",
    "outlook.com": "Outlook", "outlook.cn": "Outlook", "hotmail.com": "Outlook", "hotmail.co.uk": "Outlook", "live.com": "Outlook", "msn.com": "Outlook",
    "qq.com": "QQ邮箱", "foxmail.com": "QQ邮箱",
    "163.com": "网易邮箱", "126.com": "网易邮箱", "yeah.net": "网易邮箱", "188.com": "网易邮箱",
    "139.com": "139邮箱", "189.cn": "天翼邮箱",
    "sina.com": "新浪邮箱", "sina.cn": "新浪邮箱", "sohu.com": "搜狐邮箱",
    "aliyun.com": "阿里邮箱", "alibaba-inc.com": "阿里邮箱",
    "icloud.com": "iCloud", "me.com": "iCloud", "mac.com": "iCloud",
    "yahoo.com": "Yahoo", "yahoo.co.jp": "Yahoo", "yahoo.co.uk": "Yahoo",
    "proton.me": "Proton", "protonmail.com": "Proton", "pm.me": "Proton",
    "fastmail.com": "Fastmail", "gmx.com": "GMX", "gmx.net": "GMX", "gmx.de": "GMX",
    "zoho.com": "Zoho", "zoho.eu": "Zoho", "yandex.com": "Yandex", "yandex.ru": "Yandex",
    "tuta.com": "Tuta", "tutanota.com": "Tuta", "hey.com": "HEY", "aol.com": "AOL",
    "naver.com": "Naver", "daum.net": "Daum", "hanmail.net": "Daum",
    "mail.ru": "Mail.ru", "web.de": "Web.de", "t-online.de": "T-Online"
  };

  function phoneCarrier(v) {
    var d = String(v || "").replace(/[^\d]/g, "");
    if (d.length === 13 && d.indexOf("86") === 0) d = d.slice(2);
    if (d.length !== 11) return "";
    var p4 = d.slice(0, 4), p3 = d.slice(0, 3);
    if (p4.charAt(0) === "1" && p4.charAt(1) === "7" && p4.charAt(2) === "0") return CARRIER_170[p4] || "";
    for (var name in CARRIER_PREFIX) {
      if (CARRIER_PREFIX[name].indexOf(p3) >= 0) return name;
    }
    return "";
  }

  function identityProvider(it) {
    if (!it) return "";
    if (it.type === "phone") return phoneCarrier(it.value) || "SIM";
    var v = String(it.value || "");
    var at = v.lastIndexOf("@");
    var dom = at >= 0 ? v.slice(at + 1).toLowerCase().trim() : "";
    if (!dom) return "EMAIL";
    return MAIL_PROVIDERS[dom] || dom;
  }

  // 归属名 → 内置站点库 id（用于卡片品牌背景）。图标库里没有的归属不在此表，
  // 保持原来的 @ / SIM 水印，不做品牌背景（离线、无依赖）。
  var PROVIDER_SITE = {
    "Gmail": "gmail", "Outlook": "outlook", "QQ邮箱": "qqmail",
    "网易邮箱": "mail163", "iCloud": "icloud", "Proton": "proton",
    "Fastmail": "fastmail", "Zoho": "zoho", "阿里邮箱": "aliyunmail", "天翼邮箱": "189",
    "中国移动": "10086", "中国联通": "10010", "中国电信": "189"
  };
  function identityBrand(it) {
    if (!it) return null;
    var name = identityProvider(it);
    var id = PROVIDER_SITE[name];
    var site = id && CC.SITE_MAP ? CC.SITE_MAP.get(id) : null;
    var vec = CC.BRAND_LOGOS && CC.BRAND_LOGOS[name];
    var custom = it.logoUrl || "";
    // 有自定义图 / 矢量 Logo 即可作为品牌背景（即使站点库无条目）；否则需站点库提供域名/徽标
    if (!site && !vec && !custom) return null;
    return {
      name: name,
      color: site ? site.color : "#5B6472",
      ink: site ? site.ink : "#ffffff",
      abbr: site ? site.abbr : (it.type === "phone" ? "SIM" : "@"),
      domain: site ? site.domain : "",
      custom: custom
    };
  }
  function brandBgHTML(brand) {
    var vec = CC.BRAND_LOGOS && CC.BRAND_LOGOS[brand.name];
    var logo = "";
    var cls = "idcard-brand";
    if (brand.custom) {
      // 用户自定义图片：最高优先级，铺满做半透明背景（dataURL 或图片 URL）
      cls += " has-logo is-custom";
      logo = '<img class="brand-logo brand-custom" src="' + esc(brand.custom) + '" alt="" ' +
        'onload="this.parentNode.classList.add(\'has-logo\')" onerror="this.parentNode.classList.remove(\'has-logo\');this.style.display=\'none\'">';
    } else if (vec) {
      // 内置矢量 Logo：无限清晰、无锯齿、离线可用。每段 path 可用自己的 fill（Google 四色）。
      cls += " has-logo is-vector";
      var paths = (vec.paths || [{ d: vec.d }]).map(function (p) {
        // 每段都显式写 fill：彩色 path 用自带色，单色 path 用品牌色（避免 CSS fill 覆盖）
        return '<path d="' + esc(p.d) + '" fill="' + esc(p.fill || brand.color) + '"/>';
      }).join("");
      logo = '<svg class="brand-vector" viewBox="' + esc(vec.box) + '" aria-hidden="true">' + paths + "</svg>";
    } else if (state.settings.useFavicon && brand.domain) {
      // 图标库无矢量的品牌（Outlook / 网易邮箱 / 运营商等）：回退到 favicon
      logo = '<img class="brand-logo" src="https://icons.duckduckgo.com/ip3/' + encodeURIComponent(brand.domain) +
        '.ico" alt="" loading="lazy" onload="this.parentNode.classList.add(\'has-logo\')" onerror="this.style.display=\'none\'">';
    }
    // 字母徽标铺底兜底；自定义图/矢量/favicon 存在时隐藏，均无时露出字母徽标
    return '<div class="' + cls + '" aria-hidden="true" style="--bc:' + esc(brand.color) + ';--bi:' + esc(brand.ink) + '">' +
      '<span class="brand-abbr">' + esc(brand.abbr) + "</span>" + logo + "</div>";
  }

  // ── 卡包 ────────────────────────────────────────────────
  function cardHTML(it, i) {
    var n = state.accounts.filter(function (a) { return a.identityId === it.id; }).length;
    var isPhone = it.type === "phone";
    var val = S.displayIdentity(it, state.settings.privacy);
    var ink = readableInk(it.color);
    var brand = identityBrand(it);
    var bgHTML = brand ? brandBgHTML(brand) : (isPhone
      ? '<svg class="sim-chip" viewBox="0 0 48 62" aria-hidden="true"><path d="M10 2h20l14 14v42a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4V6a4 4 0 0 1 4-4z" fill="rgba(255,255,255,.14)" stroke="rgba(255,255,255,.55)" stroke-width="2"/><rect x="14" y="24" width="26" height="24" rx="4" fill="rgba(255,255,255,.82)"/><path d="M14 32h26M14 40h26M22 24v24M32 24v24" stroke="rgba(0,0,0,.35)" stroke-width="1.6"/></svg>'
      : '<div class="idcard-wm" aria-hidden="true">@</div>');
    return '<article class="idcard ' + (isPhone ? "sim" : "email") + '" data-id="' + esc(it.id) + '" data-i="' + i + '" style="--c:' + esc(it.color) + ";--ink:" + ink + '">' +
      '<div class="idcard-top">' +
      '<span class="idcard-kind">' + esc(identityProvider(it)) + "</span>" +
      '<span class="idcard-label">' + esc(it.label || (isPhone ? "手机号" : "邮箱")) + "</span>" +
      "</div>" +
      '<span class="idcard-count">' + n + " 个账号</span>" +
      '<span class="idcard-peek-kind">' + esc(identityProvider(it)) + "</span>" +
      '<span class="idcard-peek-value">' + esc(val) + "</span>" +
      bgHTML +
      '<div class="idcard-value">' + esc(val) + "</div>" +
      '<div class="idcard-foot">' +
      "<span>" + n + " 个账号</span>" +
      '<span class="idcard-mark">' + icon(isPhone ? "phone" : "mail", 14) + "</span>" +
      "</div>" +
      '<div class="idcard-shine"></div>' +
      "</article>";
  }

  function detailHTML(it) {
    var list = S.accountsOf(it.id);
    var p = state.settings.privacy;
    return '<div class="detail-head">' +
      '<div class="detail-id">' +
      '<span class="id-dot" style="background:' + esc(it.color) + '"></span>' +
      "<div>" +
      '<div class="detail-title">' + esc(it.label || (it.type === "phone" ? "手机号" : "邮箱")) + "</div>" +
      '<div class="detail-sub">' + esc(S.displayIdentity(it, p)) + (it.note ? " · " + esc(it.note) : "") + "</div>" +
      "</div></div>" +
      '<div class="detail-acts">' +
      '<button class="btn ghost sm" data-act="add-account-for" data-id="' + esc(it.id) + '" type="button">' + icon("plus", 15) + " 账号</button>" +
      '<button class="icon-btn sm" data-act="edit-identity" data-id="' + esc(it.id) + '" type="button" title="编辑身份">' + icon("edit", 16) + "</button>" +
      "</div></div>" +
      '<div class="acct-chips">' +
      (list.length
        ? list.map(function (a) {
            return '<button class="acct-chip" data-act="open-account" data-id="' + esc(a.id) + '" type="button">' +
              siteIco(a, "xs") + '<span class="chip-name">' + esc(a.siteName) + "</span>" +
              '<span class="chip-user">' + esc(S.displayAccount(a.accountName, p)) + "</span></button>";
          }).join("")
        : '<span class="muted small">这张卡还没关联账号，点右上角「+ 账号」添加</span>') +
      "</div>";
  }

  function renderWallet() {
    var el = document.getElementById("view-wallet");
    var ids = S.sortedIdentities();
    if (!ids.length) {
      el.innerHTML = '<div class="empty-hero">' +
        '<div class="empty-art">' + icon("card", 42) + "</div>" +
        "<h2>卡包还是空的</h2>" +
        "<p>把常用的邮箱、手机号做成卡片，再把网站账号挂上去。<br>所有数据只保存在这台设备上。</p>" +
        '<div class="btn-row center"><button class="btn primary" data-act="add-identity" type="button">' + icon("plus", 16) + " 新建第一张身份卡</button></div>" +
        "</div>";
      return;
    }
    if (App.walletIndex >= ids.length) App.walletIndex = ids.length - 1;
    if (App.walletIndex < 0) App.walletIndex = 0;
    var priv = state.settings.privacy;
    // 左侧身份列表（仅宽屏三栏仪表盘显示，窄屏 CSS 隐藏）
    var railHTML = '<aside class="identity-rail" id="identityRail">' +
      '<div class="rail-title"><span>身份卡</span><span class="rail-count">' + ids.length + "</span></div>" +
      '<div class="rail-list">' + ids.map(function (it, i) {
        return '<button class="rail-item' + (i === App.walletIndex ? " on" : "") + '" data-act="goto" data-i="' + i + '" type="button" style="--c:' + esc(it.color) + '">' +
          '<span class="rail-dot"></span>' +
          '<span class="rail-info"><strong>' + esc(it.label || (it.type === "phone" ? "手机号" : "邮箱")) + "</strong>" +
          "<small>" + esc(S.displayIdentity(it, priv)) + "</small></span>" +
          '<span class="rail-num">' + S.accountsOf(it.id).length + "</span>" +
          "</button>";
      }).join("") + "</div>" +
      '<button class="rail-add" data-act="add-identity" type="button">＋ 新建身份卡</button>' +
      "</aside>";
    el.innerHTML = '<div class="view-head">' +
      '<div><h2 class="h2">我的卡包</h2><p class="sub">' + ids.length + " 张身份卡 · " + state.accounts.length + " 个账号</p></div>" +
      '<button class="btn ghost sm" data-act="add-identity" type="button">' + icon("plus", 15) + " 新身份</button>" +
      "</div>" +
      railHTML +
      '<div class="deck" id="deck">' +
      '<div class="deck-stage" id="deckStage">' + ids.map(cardHTML).join("") + "</div>" +
      '<div class="deck-dots">' + ids.map(function (it, i) {
        return '<button class="dot' + (i === App.walletIndex ? " on" : "") + '" data-act="goto" data-i="' + i + '" type="button" aria-label="第 ' + (i + 1) + ' 张" style="--c:' + esc(it.color) + '"></button>';
      }).join("") + "</div>" +
      "</div>" +
      '<div class="detail-card" id="deckDetail">' + detailHTML(ids[App.walletIndex]) + "</div>" +
      '<p class="deck-tip">点卡片展开全部 · 上下滑动切换 · 展开后再点卡片看账号</p>';
    if (CC.walletfan) {
      CC.walletfan.attach();
      // PC 宽屏三栏：卡片保持展开（默认展开态）+ 滚轮/点击切卡；窄屏保持原三段式
      var wide = window.innerWidth >= 960;
      CC.walletfan.setDesktop(wide);
      // 宽屏：卡片永久扇形展开（焦点卡置顶），滚轮/点击切焦点；窄屏保持原三段式
      if (wide && CC.walletfan.phase === 0) CC.walletfan.expand();
    } else { layoutDeck(); bindDeck(); }
  }

  function layoutDeck() {
    var stage = document.getElementById("deckStage");
    if (!stage) return;
    var cards = Array.prototype.slice.call(stage.querySelectorAll(".idcard"));
    var W = stage.clientWidth || 360;
    var off = Math.min(170, Math.max(92, W * 0.44));
    var cur = App.walletIndex;
    cards.forEach(function (c, i) {
      var d = i - cur, abs = Math.abs(d), t;
      if (abs === 0) t = "translate(-50%, 0) scale(1)";
      else if (abs === 1) t = "translate(-50%, 0) translateX(" + (d * off) + "px) scale(.86) rotate(" + (d * 3) + "deg)";
      else t = "translate(-50%, 0) translateX(" + (d * off * 1.3) + "px) scale(.72)";
      c.style.transform = t;
      c.style.zIndex = String(20 - abs);
      c.style.opacity = abs > 1 ? "0" : "1";
      c.style.pointerEvents = abs > 1 ? "none" : "auto";
      c.classList.toggle("is-current", abs === 0);
      c.classList.toggle("is-side", abs === 1);
    });
    var dots = document.querySelectorAll(".deck-dots .dot");
    Array.prototype.forEach.call(dots, function (d, i) { d.classList.toggle("on", i === cur); });
  }

  function goCard(i) {
    var ids = S.sortedIdentities();
    if (!ids.length) return;
    i = Math.max(0, Math.min(ids.length - 1, i));
    if (CC.walletfan) {
      var phase = CC.walletfan.phase;
      if (phase === 0) {
        CC.walletfan.expand();                 // 堆叠态点圆点 → 先展开
        CC.walletfan.moveFocus(i - CC.walletfan.focus);
      } else if (phase === 1) {
        CC.walletfan.moveFocus(i - CC.walletfan.focus);   // 展开态 → 移动焦点
      } else {
        if (i === App.walletIndex) return;
        CC.walletfan.select(i);                // 选中态 → 切换选中卡
      }
      return;
    }
    if (i === App.walletIndex) return;
    App.walletIndex = i;
    layoutDeck();
    var d = document.getElementById("deckDetail");
    if (d) d.innerHTML = detailHTML(ids[i]);
    if (navigator.vibrate) { try { navigator.vibrate(4); } catch (e) {} }
  }

  function bindDeck() {
    var stage = document.getElementById("deckStage");
    if (!stage) return;
    var startX = 0, startY = 0, pid = null, dragging = false, moved = false, curEl = null, startT = 0;

    stage.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      var card = e.target.closest(".idcard");
      if (!card || e.target.closest("button,a")) return;
      pid = e.pointerId; startX = e.clientX; startY = e.clientY; startT = Date.now();
      dragging = true; moved = false; curEl = card;
    });
    stage.addEventListener("pointermove", function (e) {
      if (!dragging || e.pointerId !== pid || !curEl) return;
      var dx = e.clientX - startX, dy = e.clientY - startY;
      if (!moved) {
        if (Math.abs(dx) < 8) { if (Math.abs(dy) > 22) dragging = false; return; }
        if (!curEl.classList.contains("is-current")) { dragging = false; return; }
        moved = true;
      }
      curEl.style.transition = "none";
      curEl.style.transform = "translate(-50%, 0) translateX(" + dx + "px) rotate(" + (dx * 0.02) + "deg)";
      curEl.style.zIndex = "40";
    });
    function end(e) {
      if (!dragging || !curEl) return;
      if (e && e.pointerId !== pid) return;
      dragging = false;
      curEl.style.transition = "";
      if (moved) {
        var dx = (e && e.clientX != null ? e.clientX : startX) - startX;
        var dt = Date.now() - startT;
        var dir = 0;
        if (dx < -64 || (dx < -24 && dt < 240)) dir = 1;
        else if (dx > 64 || (dx > 24 && dt < 240)) dir = -1;
        if (dir) { goCard(App.walletIndex + dir); return; }
        layoutDeck();
      }
    }
    stage.addEventListener("pointerup", end);
    stage.addEventListener("pointercancel", end);
    stage.addEventListener("click", function (e) {
      var card = e.target.closest(".idcard");
      if (!card) return;
      if (moved) { moved = false; return; }
      var i = Number(card.dataset.i);
      if (i !== App.walletIndex) { goCard(i); return; }
      openIdentitySheet(card.dataset.id);
    });
  }

  // ── 账号列表 ────────────────────────────────────────────
  // 网格 / 列表切换（参考 stringers.io Grid-to-List Layout Morph 的 ModeSwitch）
  function layoutSwitchHTML() {
    var grid = '<svg width="13.6" height="13.6" viewBox="0 0 13.6 13.6" fill="currentColor" aria-hidden="true">' +
      '<rect x="0" y="0" width="5.6" height="5.6" rx="1.7"/><rect x="8" y="0" width="5.6" height="5.6" rx="1.7"/>' +
      '<rect x="0" y="8" width="5.6" height="5.6" rx="1.7"/><rect x="8" y="8" width="5.6" height="5.6" rx="1.7"/></svg>';
    var list = '<svg width="14" height="13.6" viewBox="0 0 14 13.6" fill="currentColor" aria-hidden="true">' +
      [0, 5.4, 10.8].map(function (y) {
        return '<rect x="0" y="' + y + '" width="2.8" height="2.8" rx="1"/><rect x="5" y="' + y + '" width="9" height="2.8" rx="1.4"/>';
      }).join("") + "</svg>";
    return '<div class="lm-switch" id="acctModeSwitch" role="group" aria-label="视图布局">' +
      '<span class="lm-thumb" aria-hidden="true"></span>' +
      '<button class="lm-seg' + (App.acctMode === "grid" ? " on" : "") + '" data-mode="grid" type="button" aria-label="网格视图">' + grid + "</button>" +
      '<button class="lm-seg' + (App.acctMode === "list" ? " on" : "") + '" data-mode="list" type="button" aria-label="列表视图">' + list + "</button>" +
      "</div>";
  }

  function rowHTML(a) {
    var id = S.identityById(a.identityId);
    var p = state.settings.privacy;
    return '<li class="acct-row" data-id="' + esc(a.id) + '">' +
      '<span class="grip" aria-hidden="true">' + icon("grip", 18) + "</span>" +
      siteIco(a) +
      '<div class="acct-info">' +
      '<div class="acct-name">' + esc(S.displayAccount(a.accountName, p) || "（未填账号名）") + "</div>" +
      '<div class="acct-meta"><span>' + esc(a.siteName) + '</span><span class="sep">·</span>' +
      '<span class="meta-id"><span class="id-dot" style="background:' + esc(id ? id.color : "#888") + '"></span>' +
      esc(id ? (id.label || S.displayIdentity(id, p)) : "已删除") + "</span></div>" +
      "</div>" +
      '<button class="icon-btn sm" data-act="open-account" data-id="' + esc(a.id) + '" type="button" aria-label="编辑">' + icon("edit", 16) + "</button>" +
      "</li>";
  }

  function renderAccounts() {
    var el = document.getElementById("view-accounts");
    var ids = S.sortedIdentities();
    var p = state.settings.privacy;
    // 左侧身份筛选栏（宽屏显示，窄屏由下方 chips 代替）；账号数按身份统计
    var countOf = {};
    state.accounts.forEach(function (a) { countOf[a.identityId] = (countOf[a.identityId] || 0) + 1; });
    var railFilter = function (id, on, dot, label, count) {
      return '<button class="arail-item' + (on ? " on" : "") + '" data-act="filter" data-id="' + esc(id) + '" type="button"' + (dot ? ' style="--c:' + esc(dot) + '"' : "") + ">" +
        (dot ? '<span class="rail-dot"></span>' : '<span class="arail-all-ico">' + icon("layers", 15) + "</span>") +
        '<span class="arail-label">' + esc(label) + "</span>" +
        '<span class="rail-num">' + count + "</span></button>";
    };
    var acctRail = '<aside class="acct-rail" id="acctRail">' +
      '<div class="rail-title"><span>筛选身份</span><span class="rail-count">' + ids.length + "</span></div>" +
      '<div class="rail-list">' +
      railFilter("all", App.acctFilter === "all", "", "全部账号", state.accounts.length) +
      ids.map(function (it) {
        return railFilter(it.id, App.acctFilter === it.id, it.color,
          it.label || S.displayIdentity(it, p), countOf[it.id] || 0);
      }).join("") +
      "</div></aside>";
    el.innerHTML = '<div class="view-head">' +
      '<div><h2 class="h2">账号</h2><p class="sub">共 ' + state.accounts.length + " 条 · 拖动左侧手柄可排序</p></div>" +
      '<div class="head-actions">' + layoutSwitchHTML() +
      '<button class="btn primary sm" data-act="add-account" type="button">' + icon("plus", 15) + " 添加</button></div>" +
      "</div>" +
      acctRail +
      '<div class="acct-main">' +
      '<div class="search-box">' + icon("search", 16) +
      '<input id="acctSearch" type="search" placeholder="搜索站点 / 账号名 / 邮箱" value="' + esc(App.acctQuery) + '" autocomplete="off" spellcheck="false"></div>' +
      '<div class="filter-chips" id="acctFilters">' +
      '<button class="fchip' + (App.acctFilter === "all" ? " on" : "") + '" data-act="filter" data-id="all" type="button">全部</button>' +
      ids.map(function (it) {
        return '<button class="fchip' + (App.acctFilter === it.id ? " on" : "") + '" data-act="filter" data-id="' + esc(it.id) + '" type="button">' +
          '<span class="id-dot" style="background:' + esc(it.color) + '"></span>' +
          esc(it.label || S.displayIdentity(it, p)) + "</button>";
      }).join("") +
      "</div>" +
      '<ul class="acct-list" id="acctList"></ul>' +
      '<div class="empty" id="acctEmpty" hidden></div>' +
      "</div>";
    if (morph) morph.setSwitch(document.getElementById("acctModeSwitch"));
    renderAcctList();
    var ul = document.getElementById("acctList");
    makeSortable(ul, {
      itemSelector: ".acct-row",
      handleSelector: ".grip",
      enabled: function () { return App.acctMode === "list" && App.acctFilter === "all" && !App.acctQuery.trim(); },
      onReorder: function (order) {
        S.update(function () { S.reorderAccounts(order); }, { undo: false });
      }
    });
  }

  function renderAcctList() {
    var ul = document.getElementById("acctList");
    if (!ul) return;
    var q = App.acctQuery.trim().toLowerCase();
    var list = S.sortedAccounts().filter(function (a) {
      if (App.acctFilter !== "all" && a.identityId !== App.acctFilter) return false;
      if (!q) return true;
      var id = S.identityById(a.identityId);
      var hay = [a.siteName, a.siteDomain, a.accountName, a.note, id ? id.value : "", id ? id.label : ""].join(" ").toLowerCase();
      return hay.indexOf(q) !== -1;
    });
    ul.innerHTML = list.map(rowHTML).join("");
    ul.classList.toggle("filtered", App.acctFilter !== "all" || !!q);
    ul.classList.toggle("is-grid", App.acctMode === "grid");
    if (morph) morph.attach(ul, ".acct-row");
    var empty = document.getElementById("acctEmpty");
    if (!empty) return;
    if (!list.length) {
      empty.hidden = false;
      empty.innerHTML = state.accounts.length
        ? '<div class="empty-ico">' + icon("search", 28) + "</div><p>没有匹配的账号</p>"
        : '<div class="empty-ico">' + icon("card", 28) + "</div><p>还没有账号</p>" +
          '<button class="btn primary" data-act="add-account" type="button">' + icon("plus", 16) + " 添加第一个账号</button>";
    } else {
      empty.hidden = true;
      empty.innerHTML = "";
    }
  }

  // ── 拖动排序 ────────────────────────────────────────────
  function makeSortable(container, opts) {
    if (!container) return;
    opts = opts || {};
    var itemSelector = opts.itemSelector || "*";
    var handleSelector = opts.handleSelector || null;

    function items() {
      return Array.prototype.slice.call(container.children).filter(function (n) {
        return n.nodeType === 1 && n.matches(itemSelector);
      });
    }
    function flip(mutate) {
      var nodes = items();
      var before = nodes.map(function (n) { return n.getBoundingClientRect().top; });
      mutate();
      nodes.forEach(function (n, i) {
        if (n.classList.contains("dragging")) return;
        var after = n.getBoundingClientRect().top;
        var d = before[i] - after;
        if (d) {
          n.style.transition = "none";
          n.style.transform = "translateY(" + d + "px)";
          void n.offsetHeight;
          n.style.transition = "transform .2s ease";
          n.style.transform = "";
        }
      });
    }

    container.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (opts.enabled && !opts.enabled()) return;
      var t = e.target;
      if (t.closest("button,a,input,textarea,select")) return;
      var item = t.closest(itemSelector);
      if (!item || item.parentNode !== container) return;
      if ((e.pointerType === "touch" || e.pointerType === "pen") && handleSelector && !t.closest(handleSelector)) return;

      var rect = item.getBoundingClientRect();
      var startX = e.clientX, startY = e.clientY;
      var offsetY = startY - rect.top;
      var pid = e.pointerId;
      var started = false, ph = null;

      function move(ev) {
        if (ev.pointerId !== pid) return;
        var dx = ev.clientX - startX, dy = ev.clientY - startY;
        if (!started) {
          if (Math.abs(dy) < 7 && Math.abs(dx) < 7) return;
          started = true;
          ph = document.createElement("div");
          ph.className = "sort-ph";
          ph.style.height = rect.height + "px";
          container.insertBefore(ph, item);
          item.classList.add("dragging");
          item.style.position = "fixed";
          item.style.left = rect.left + "px";
          item.style.top = rect.top + "px";
          item.style.width = rect.width + "px";
          item.style.height = rect.height + "px";
          item.style.zIndex = "900";
          container.classList.add("sorting");
          if (navigator.vibrate) { try { navigator.vibrate(8); } catch (e2) {} }
        }
        ev.preventDefault();
        item.style.top = (ev.clientY - offsetY) + "px";
        var others = items().filter(function (n) { return n !== item; });
        var ref = null;
        for (var i = 0; i < others.length; i++) {
          var r = others[i].getBoundingClientRect();
          if (ev.clientY < r.top + r.height / 2) { ref = others[i]; break; }
        }
        if (ref !== ph && ref !== ph.nextSibling) {
          flip(function () { container.insertBefore(ph, ref); });
        }
      }
      function up(ev) {
        if (ev.pointerId !== pid) return;
        document.removeEventListener("pointermove", move);
        document.removeEventListener("pointerup", up);
        document.removeEventListener("pointercancel", up);
        if (!started) return;
        item.classList.remove("dragging");
        item.style.cssText = "";
        container.insertBefore(item, ph);
        ph.remove();
        container.classList.remove("sorting");
        var order = items().map(function (n) { return n.dataset.id; });
        if (opts.onReorder) opts.onReorder(order);
      }
      document.addEventListener("pointermove", move, { passive: false });
      document.addEventListener("pointerup", up);
      document.addEventListener("pointercancel", up);
    });
  }

  // ── 关系图 ──────────────────────────────────────────────
  function renderGraph() {
    var el = document.getElementById("view-graph");
    var ids = S.sortedIdentities();
    var accs = S.sortedAccounts();
    var p = state.settings.privacy;

    if (!ids.length || !accs.length) {
      el.innerHTML = '<div class="view-head"><div><h2 class="h2">关系图</h2><p class="sub">左边身份 · 右边站点，自动连线</p></div></div>' +
        '<div class="empty-hero small"><div class="empty-art">' + icon("graph", 38) + "</div>" +
        "<h2>" + (ids.length ? "还没有账号可以连线" : "先创建身份卡") + "</h2>" +
        "<p>" + (ids.length ? "添加账号后，这里会自动画出身份和站点之间的关系。" : "有了邮箱或手机号，再添加网站账号，关系图就会长出来。") + "</p>" +
        '<div class="btn-row center"><button class="btn primary" data-act="' + (ids.length ? "add-account" : "add-identity") + '" type="button">' + icon("plus", 16) + (ids.length ? " 添加账号" : " 新建身份卡") + "</button></div></div>";
      return;
    }

    var siteMap = new Map();
    accs.forEach(function (a) {
      var g = siteMap.get(a.siteId);
      if (!g) {
        g = { id: a.siteId, name: a.siteName, domain: a.siteDomain, color: a.siteColor, abbr: a.siteAbbr, ink: a.siteInk, count: 0 };
        siteMap.set(a.siteId, g);
      }
      g.count++;
    });
    var sites = Array.from(siteMap.values()).sort(function (a, b) { return b.count - a.count || a.name.localeCompare(b.name, "zh"); });

    el.innerHTML = '<div class="view-head">' +
      '<div><h2 class="h2">关系图</h2><p class="sub">左边身份 · 右边站点，点任意卡片只看它连着的</p></div>' +
      '<button class="btn ghost sm" data-act="clear-focus" type="button"' + (App.graphFocus ? "" : " hidden") + ">" + icon("x", 14) + " 取消筛选</button>" +
      "</div>" +
      '<div class="graph-scroll"><div class="graph" id="graph">' +
      '<svg class="graph-lines" id="graphLines" xmlns="http://www.w3.org/2000/svg"></svg>' +
      ids.map(function (it) {
        var n = accs.filter(function (a) { return a.identityId === it.id; }).length;
        return '<button class="gnode g-left" data-kind="id" data-id="' + esc(it.id) + '" type="button" style="--c:' + esc(it.color) + '">' +
          '<span class="gdot" style="background:' + esc(it.color) + '"></span>' +
          '<span class="gtext"><span class="gname">' + esc(it.label || (it.type === "phone" ? "手机号" : "邮箱")) + "</span>" +
          '<span class="gsub">' + esc(S.displayIdentity(it, p)) + "</span></span>" +
          (n > 1 ? '<span class="gcount">' + n + "</span>" : "") + "</button>";
      }).join("") +
      sites.map(function (s) {
        return '<button class="gnode g-right" data-kind="site" data-id="' + esc(s.id) + '" type="button">' +
          siteIco(s, "sm") +
          '<span class="gtext"><span class="gname">' + esc(s.name) + "</span></span>" +
          (s.count > 1 ? '<span class="gcount">' + s.count + "</span>" : "") + "</button>";
      }).join("") +
      "</div></div>" +
      '<p class="deck-tip">连线颜色对应身份卡颜色 · 点空白处恢复全部</p>';

    layoutGraph();
    bindGraph();
  }

  function layoutGraph() {
    var graph = document.getElementById("graph");
    var svg = document.getElementById("graphLines");
    if (!graph || !svg) return;
    var W = graph.clientWidth;
    if (!W) return;
    var padX = 6;
    var leftW = Math.round(U.clamp(W * 0.34, 112, 220));
    var rightW = Math.round(U.clamp(W * 0.4, 130, 240));
    var leftNodes = Array.prototype.slice.call(graph.querySelectorAll(".g-left"));
    var rightNodes = Array.prototype.slice.call(graph.querySelectorAll(".g-right"));
    var lh = 56, lg = 10, rh = 46, rg = 8;
    var leftH = leftNodes.length * (lh + lg) - lg;
    var rightH = rightNodes.length * (rh + rg) - rg;
    var H = Math.max(leftH, rightH) + 28;
    graph.style.height = H + "px";

    var pos = {};
    // 右列自上而下均匀铺开
    var ry = (H - rightH) / 2;
    rightNodes.forEach(function (n, i) {
      var y = ry + i * (rh + rg);
      n.style.left = (W - padX - rightW) + "px"; n.style.top = y + "px";
      n.style.width = rightW + "px"; n.style.height = rh + "px";
      pos["R:" + n.dataset.id] = y + rh / 2;
    });
    // 左列（身份）：按它连线的站点在右列的中位位置排布，让连线更水平、交叉更少；
    // 再按得到的顺序压缩到画布高度内，避免身份少时挤在中段留下大片空白。
    var pairCount = {};
    state.accounts.forEach(function (a) {
      var k = a.identityId + "|" + a.siteId;
      pairCount[k] = (pairCount[k] || 0) + 1;
    });
    var anchors = {};
    leftNodes.forEach(function (n) {
      var id = n.dataset.id, ys = [];
      Object.keys(pairCount).forEach(function (k) {
        var cut = k.lastIndexOf("|");
        if (k.slice(0, cut) !== id) return;
        var y = pos["R:" + k.slice(cut + 1)];
        if (y != null) ys.push(y);
      });
      ys.sort(function (a, b) { return a - b; });
      anchors[id] = ys.length ? ys[Math.floor((ys.length - 1) / 2)] : H / 2;
    });
    var ordered = leftNodes.slice().sort(function (a, b) { return anchors[a.dataset.id] - anchors[b.dataset.id]; });
    // 以锚点为中心，按节点高+t间距做防重叠，并夹在画布内
    var placed = [];
    ordered.forEach(function (n) {
      var cy = U.clamp(anchors[n.dataset.id], lh / 2 + 8, H - lh / 2 - 8);
      if (placed.length && cy - placed[placed.length - 1] < lh + lg) cy = placed[placed.length - 1] + lh + lg;
      cy = Math.min(cy, H - lh / 2 - 8);
      placed.push(cy);
      pos["L:" + n.dataset.id] = cy;
    });
    // 整体若超出底部，上移平移量
    var overflow = placed.length ? (placed[placed.length - 1] + lh / 2 + 8) - H : 0;
    if (overflow > 0) placed = placed.map(function (c) { return c - overflow; });
    ordered.forEach(function (n, i) {
      var cy = placed[i];
      n.style.left = padX + "px"; n.style.top = (cy - lh / 2) + "px";
      n.style.width = leftW + "px"; n.style.height = lh + "px";
      pos["L:" + n.dataset.id] = cy;
    });

    svg.setAttribute("width", W);
    svg.setAttribute("height", H);
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);

    var x1 = padX + leftW, x2 = W - padX - rightW;
    var dx = Math.max(24, (x2 - x1) * 0.5);
    var pairs = new Map();
    state.accounts.forEach(function (a) {
      var k = a.identityId + "|" + a.siteId;
      pairs.set(k, (pairs.get(k) || 0) + 1);
    });
    var paths = "";
    pairs.forEach(function (count, k) {
      var cut = k.lastIndexOf("|");
      var idId = k.slice(0, cut), siteId = k.slice(cut + 1);
      var y1 = pos["L:" + idId], y2 = pos["R:" + siteId];
      if (y1 == null || y2 == null) return;
      var idn = S.identityById(idId);
      var color = idn ? idn.color : "#888";
      var d = "M " + x1 + " " + y1 + " C " + (x1 + dx) + " " + y1 + ", " + (x2 - dx) + " " + y2 + ", " + x2 + " " + y2;
      paths += '<path class="gl" data-from="' + esc(idId) + '" data-to="' + esc(siteId) + '" d="' + d + '" stroke="' + esc(color) + '" stroke-width="' + (1.5 + Math.min(count - 1, 3) * 0.7).toFixed(1) + '"/>';
    });
    svg.innerHTML = paths;
    applyGraphFocus();
  }

  function applyGraphFocus() {
    var graph = document.getElementById("graph");
    if (!graph) return;
    var f = App.graphFocus;
    var nodes = graph.querySelectorAll(".gnode");
    var lines = graph.querySelectorAll(".gl");
    if (!f) {
      graph.classList.remove("has-focus");
      nodes.forEach(function (n) { n.classList.remove("on", "off"); });
      lines.forEach(function (l) { l.classList.remove("on", "off"); });
      return;
    }
    graph.classList.add("has-focus");
    var relSites = new Set(), relIds = new Set();
    if (f.kind === "id") {
      relIds.add(f.id);
      state.accounts.forEach(function (a) { if (a.identityId === f.id) relSites.add(a.siteId); });
    } else {
      relSites.add(f.id);
      state.accounts.forEach(function (a) { if (a.siteId === f.id) relIds.add(a.identityId); });
    }
    nodes.forEach(function (n) {
      var on = n.dataset.kind === "id" ? relIds.has(n.dataset.id) : relSites.has(n.dataset.id);
      n.classList.toggle("on", on);
      n.classList.toggle("off", !on);
    });
    lines.forEach(function (l) {
      var on = f.kind === "id" ? l.dataset.from === f.id : l.dataset.to === f.id;
      l.classList.toggle("on", on);
      l.classList.toggle("off", !on);
    });
  }

  function bindGraph() {
    var graph = document.getElementById("graph");
    if (!graph) return;
    graph.addEventListener("click", function (e) {
      var n = e.target.closest(".gnode");
      var btn = document.querySelector('[data-act="clear-focus"]');
      if (!n) {
        App.graphFocus = null;
        applyGraphFocus();
        if (btn) btn.hidden = true;
        return;
      }
      var kind = n.dataset.kind, id = n.dataset.id;
      if (App.graphFocus && App.graphFocus.kind === kind && App.graphFocus.id === id) App.graphFocus = null;
      else App.graphFocus = { kind: kind, id: id };
      applyGraphFocus();
      if (btn) btn.hidden = !App.graphFocus;
    });
  }

  // ── 设置 ────────────────────────────────────────────────
  function renderSettings() {
    var el = document.getElementById("view-settings");
    var s = state.settings;
    var siteCount = new Set(state.accounts.map(function (a) { return a.siteId; })).size;
    var providerName = s.sync.provider === "gitee" ? "Gitee 仓库" : s.sync.provider === "local" ? "本地文件" : "GitHub 私密 Gist";
    var bound = s.sync.provider === "gitee" ? (s.sync.gitee.repo ? " · 已配置" : "") : (s.sync.github.gistId ? " · 已绑定" : "");
    el.innerHTML =
      '<div class="view-head"><div><h2 class="h2">设置</h2><p class="sub">数据只存在这台设备上</p></div></div>' +

      '<section class="panel">' +
      '<h3 class="panel-title">外观与隐私</h3>' +
      '<div class="row"><div class="row-txt"><strong>主题</strong><span>深色 / 浅色，切换时从按钮位置圆形扩散</span></div>' +
      '<div class="seg" id="themeSeg"><button data-theme="dark" type="button" class="' + (s.theme === "dark" ? "on" : "") + '">深色</button><button data-theme="light" type="button" class="' + (s.theme === "light" ? "on" : "") + '">浅色</button></div></div>' +
      '<div class="row"><div class="row-txt"><strong>隐私模式</strong><span>邮箱、手机号、账号名全部打码，截图分享更安心</span></div>' +
      '<button class="switch' + (s.privacy ? " on" : "") + '" data-act="toggle-privacy" type="button" role="switch" aria-checked="' + s.privacy + '"><span></span></button></div>' +
      '<div class="row"><div class="row-txt"><strong>联网加载真实图标</strong><span>实验性：从网络获取网站 favicon，失败自动回退到字母徽标</span></div>' +
      '<button class="switch' + (s.useFavicon ? " on" : "") + '" data-act="toggle-favicon" type="button" role="switch" aria-checked="' + s.useFavicon + '"><span></span></button></div>' +
      "</section>" +

      '<section class="panel">' +
      '<h3 class="panel-title">同步与备份</h3>' +
      '<div class="row"><div class="row-txt"><strong>加密同步</strong><span>' + providerName + bound + ' · AES-256-GCM</span></div>' +
      '<button class="btn ghost sm" data-act="open-sync" type="button">' + icon("cloud", 15) + " 打开</button></div>" +
      '<div class="row"><div class="row-txt"><strong>导出 JSON</strong><span>明文备份，方便自己保存或迁移到别的工具</span></div>' +
      '<button class="btn ghost sm" data-act="export-json" type="button">' + icon("download", 15) + " 导出</button></div>" +
      '<div class="row"><div class="row-txt"><strong>导入 JSON</strong><span>从明文备份恢复，会覆盖当前数据（可撤销）</span></div>' +
      '<button class="btn ghost sm" data-act="import-json" type="button">' + icon("upload", 15) + " 导入</button></div>" +
      "</section>" +

      '<section class="panel">' +
      '<h3 class="panel-title">数据</h3>' +
      '<div class="stat-grid">' +
      '<div class="stat"><strong>' + state.identities.length + "</strong><span>身份卡</span></div>" +
      '<div class="stat"><strong>' + state.accounts.length + "</strong><span>账号</span></div>" +
      '<div class="stat"><strong>' + siteCount + "</strong><span>站点</span></div>" +
      "</div>" +
      '<div class="row"><div class="row-txt"><strong>清除示例数据</strong><span>只删示例内容，保留你自己添加的</span></div>' +
      '<button class="btn ghost sm" data-act="clear-sample" type="button">清除</button></div>' +
      '<div class="row"><div class="row-txt"><strong>清空全部数据</strong><span>删除本机所有身份与账号，操作可撤销</span></div>' +
      '<button class="btn danger ghost sm" data-act="wipe" type="button">清空</button></div>' +
      "</section>" +

      '<section class="panel about">' +
      '<h3 class="panel-title">关于卡匣</h3>' +
      "<p>卡匣是一个离线优先的账号收纳工具：邮箱和手机号做成 Wallet 风格卡片，网站账号挂在身份下面，关系一目了然。</p>" +
      '<p class="muted small">数据保存在浏览器 localStorage 中，不会上传到任何服务器。可选同步使用你自己的 GitHub Gist 或 Gitee 仓库，内容在本地用 AES-256-GCM 加密后才离开设备。清除浏览器数据会丢失本地记录，建议定期导出备份。</p>' +
      '<p class="muted small">版本 ' + APP_VERSION + ' · 可添加到主屏幕，离线可用</p>' +
      "</section>";

    el.querySelectorAll("#themeSeg button").forEach(function (b) {
      b.addEventListener("click", function (e) { setThemeWithReveal(b.dataset.theme, e); });
    });
  }

  // ── 面板（Sheet） ───────────────────────────────────────
  function openSheet(html, opts) {
    opts = opts || {};
    var root = document.getElementById("sheetRoot");
    // 面板已打开时只替换内容，避免每一步都重播滑入动画
    if (root.classList.contains("open")) {
      var old = root.querySelector(".sheet-panel");
      if (old) {
        old.innerHTML = html;
        old.classList.toggle("wide", !!opts.wide);
        return old;
      }
    }
    root.innerHTML = '<div class="sheet-overlay" data-sheet-close></div>' +
      '<div class="sheet-panel' + (opts.wide ? " wide" : "") + '" role="dialog" aria-modal="true">' + html + "</div>";
    document.body.classList.add("sheet-open");
    void root.offsetHeight;
    root.classList.add("open");
    return root.querySelector(".sheet-panel");
  }
  function closeSheet() {
    var root = document.getElementById("sheetRoot");
    if (!root.firstChild) return;
    root.classList.remove("open");
    document.body.classList.remove("sheet-open");
    setTimeout(function () {
      if (!root.classList.contains("open")) root.innerHTML = "";
    }, 240);
  }
  function sheetHead(title, sub) {
    return '<div class="sheet-head"><div><h3>' + esc(title) + "</h3>" + (sub ? '<p class="muted small">' + esc(sub) + "</p>" : "") + "</div>" +
      '<button class="icon-btn sm" data-sheet-close type="button" aria-label="关闭">' + icon("x", 18) + "</button></div>";
  }
  function stepsHTML(n, short) {
    var labels = short ? ["选站点", "填账号"] : ["选站点", "选身份", "填账号"];
    // short 模式下当前步序号映射：原 step1→1，原 step3→2
    var cur = short ? (n === 3 ? 2 : n) : n;
    return '<div class="steps">' + labels.map(function (l, i) {
      return '<span class="step' + (i + 1 === cur ? " on" : "") + (i + 1 < cur ? " done" : "") + '"><i>' + (i + 1 < cur ? "✓" : i + 1) + "</i>" + l + "</span>";
    }).join('<span class="step-line"></span>') + "</div>";
  }

  // ── 身份卡编辑 ──────────────────────────────────────────
  var ID_COLORS = ["#4C6FFF", "#0E9F8A", "#E2643B", "#8B5CF6", "#E0457B", "#D99A1E", "#2E9BD6", "#3F4756", "#12A150", "#C2410C"];

  // 统一颜色为 #RRGGBB 大写；支持 3 位缩写、缺 # 的输入，非法返回 null
  function normHex(v) {
    v = String(v == null ? "" : v).trim();
    if (/^#[0-9a-fA-F]{6}$/.test(v)) return v.toUpperCase();
    if (/^[0-9a-fA-F]{6}$/.test(v)) return ("#" + v).toUpperCase();
    if (/^#[0-9a-fA-F]{3}$/.test(v)) return ("#" + v[1] + v[1] + v[2] + v[2] + v[3] + v[3]).toUpperCase();
    return null;
  }

  // 新建身份的默认颜色：取调色板里第一个还没被其他身份用过的颜色，避免随机撞色
  function nextIdentityColor() {
    var used = Object.create(null);
    state.identities.forEach(function (it) {
      var h = normHex(it.color);
      if (h) used[h] = true;
    });
    for (var i = 0; i < ID_COLORS.length; i++) {
      if (!used[ID_COLORS[i]]) return ID_COLORS[i];
    }
    return ID_COLORS[state.identities.length % ID_COLORS.length];
  }

  function openIdentitySheet(id, onSaved) {
    var editing = id ? S.identityById(id) : null;
    var colors = ID_COLORS;
    var cur = editing
      ? { type: editing.type, value: editing.value, label: editing.label || "", color: normHex(editing.color) || ID_COLORS[0], note: editing.note || "", logoUrl: editing.logoUrl || "" }
      : { type: "email", value: "", label: "", color: nextIdentityColor(), note: "", logoUrl: "" };

    var panel = openSheet(
      sheetHead(editing ? "编辑身份" : "新建身份", "邮箱或手机号，会成为卡包里的一张卡") +
      '<div class="sheet-body">' +
      '<div class="seg full" id="idTypeSeg">' +
      '<button type="button" data-type="email" class="' + (cur.type === "email" ? "on" : "") + '">' + icon("mail", 15) + " 邮箱</button>" +
      '<button type="button" data-type="phone" class="' + (cur.type === "phone" ? "on" : "") + '">' + icon("phone", 15) + " 手机号</button>" +
      "</div>" +
      '<label class="field"><span class="field-label" id="idValueLabel">' + (cur.type === "email" ? "邮箱地址" : "手机号码") + "</span>" +
      '<input class="input" id="idValue" type="' + (cur.type === "email" ? "email" : "tel") + '" placeholder="' + (cur.type === "email" ? "name@example.com" : "13800138000") + '" value="' + esc(cur.value) + '" autocomplete="off" spellcheck="false"></label>' +
      '<label class="field"><span class="field-label">标签（可选）</span>' +
      '<input class="input" id="idLabel" placeholder="例如：主力邮箱 / 工作邮箱 / 常用手机" value="' + esc(cur.label) + '" maxlength="20" autocomplete="off"></label>' +
      '<div class="field"><span class="field-label">卡片颜色</span>' +
      '<div class="swatches" id="idColors">' + colors.map(function (c) {
        return '<button class="swatch' + (c === cur.color ? " on" : "") + '" type="button" data-color="' + c + '" style="--c:' + c + '" aria-label="' + c + '"></button>';
      }).join("") +
      '<label class="swatch custom" id="idCustomSwatch" title="自定义颜色" aria-label="自定义颜色"><span>+</span>' +
      '<input type="color" id="idColorNative" aria-label="打开调色盘"></label>' +
      "</div>" +
      '<div class="color-row">' +
      '<span class="color-prev" id="idColorPrev" aria-hidden="true"></span>' +
      '<input class="input color-hex" id="idColorHex" type="text" maxlength="7" placeholder="#RRGGBB" autocomplete="off" spellcheck="false" aria-label="颜色十六进制值">' +
      '<label class="color-pick" for="idColorNative" id="idPickLabel">' + icon("palette", 15) + "<span>调色盘</span></label>" +
      "</div>" +
      '<p class="color-hint" id="idColorHint" hidden>已有其他身份用了这个颜色</p>' +
      "</div>" +
      // ── 自定义卡片 Logo ──────────────────────────────────
      '<div class="field"><span class="field-label">卡片 Logo（可选）</span>' +
      '<div class="logo-edit" id="idLogoEdit">' +
      '<span class="logo-prev" id="idLogoPrev" aria-hidden="true"></span>' +
      '<div class="logo-ctrl">' +
      '<input class="input logo-url" id="idLogoUrl" type="text" placeholder="粘贴图片网址，或点击下方上传" value="' + esc(cur.logoUrl) + '" autocomplete="off" spellcheck="false">' +
      '<div class="logo-acts">' +
      '<label class="btn ghost sm" for="idLogoFile">' + icon("upload", 14) + " 上传图片</label>" +
      '<input type="file" id="idLogoFile" accept="image/*" hidden>' +
      '<button class="icon-btn sm" id="idLogoClear" type="button" title="移除图片">' + icon("x", 15) + "</button>" +
      "</div></div></div>" +
      '<p class="logo-hint">图片会铺满卡片做背景；留空则使用内置图标</p>' +
      "</div>" +
      '<label class="field"><span class="field-label">备注（可选）</span>' +
      '<input class="input" id="idNote" placeholder="这张卡用来做什么" value="' + esc(cur.note) + '" maxlength="60" autocomplete="off"></label>' +
      '<p class="form-err" id="idErr" hidden></p>' +
      "</div>" +
      '<div class="sheet-foot">' +
      (editing ? '<button class="btn danger ghost" id="idDelete" type="button">' + icon("trash", 16) + " 删除</button>" : "") +
      '<button class="btn primary grow" id="idSave" type="button">' + (editing ? "保存" : "创建身份卡") + "</button>" +
      "</div>"
    );

    var errEl = panel.querySelector("#idErr");
    function showErr(msg) {
      errEl.hidden = !msg;
      errEl.textContent = msg || "";
    }
    panel.querySelectorAll("#idTypeSeg button").forEach(function (b) {
      b.addEventListener("click", function () {
        cur.type = b.dataset.type;
        panel.querySelectorAll("#idTypeSeg button").forEach(function (x) { x.classList.toggle("on", x === b); });
        var inp = panel.querySelector("#idValue");
        inp.type = cur.type === "email" ? "email" : "tel";
        inp.placeholder = cur.type === "email" ? "name@example.com" : "13800138000";
        panel.querySelector("#idValueLabel").textContent = cur.type === "email" ? "邮箱地址" : "手机号码";
        showErr("");
      });
    });
    var customSw = panel.querySelector("#idCustomSwatch");
    var prevEl = panel.querySelector("#idColorPrev");
    var hexEl = panel.querySelector("#idColorHex");
    var nativeEl = panel.querySelector("#idColorNative");
    var hintEl = panel.querySelector("#idColorHint");

    function colorUsedElsewhere(hex) {
      return state.identities.some(function (it) {
        return (!editing || it.id !== editing.id) && normHex(it.color) === hex;
      });
    }
    function paintColor(hex) {
      var isPreset = colors.indexOf(hex) >= 0;
      panel.querySelectorAll("#idColors .swatch[data-color]").forEach(function (x) {
        x.classList.toggle("on", x.dataset.color === hex);
      });
      customSw.classList.toggle("on", !isPreset);
      customSw.style.setProperty("--c", hex);
      prevEl.style.background = hex;
      if (document.activeElement !== hexEl) hexEl.value = hex;
      if (nativeEl.value.toUpperCase() !== hex) nativeEl.value = hex.toLowerCase();
      hintEl.hidden = !colorUsedElsewhere(hex);
    }
    function setColor(raw) {
      var hex = normHex(raw);
      if (!hex) return false;
      cur.color = hex;
      paintColor(hex);
      return true;
    }
    panel.querySelectorAll("#idColors .swatch[data-color]").forEach(function (b) {
      b.addEventListener("click", function () { setColor(b.dataset.color); });
    });
    nativeEl.addEventListener("input", function () { setColor(nativeEl.value); });
    nativeEl.addEventListener("change", function () { setColor(nativeEl.value); });
    hexEl.addEventListener("input", function () {
      if (/^#?[0-9a-fA-F]{6}$/.test(hexEl.value.trim())) setColor(hexEl.value);
    });
    hexEl.addEventListener("change", function () {
      var hex = normHex(hexEl.value);
      if (hex) setColor(hex);
    });
    hexEl.addEventListener("blur", function () {
      var hex = normHex(hexEl.value);
      if (hex) setColor(hex);
      hexEl.value = cur.color;
    });
    paintColor(cur.color);

    // ── 自定义卡片 Logo ───────────────────────────────────
    var logoPrev = panel.querySelector("#idLogoPrev");
    var logoUrlEl = panel.querySelector("#idLogoUrl");
    var logoFileEl = panel.querySelector("#idLogoFile");
    var logoClearEl = panel.querySelector("#idLogoClear");
    function paintLogo() {
      if (cur.logoUrl) {
        logoPrev.style.backgroundImage = 'url("' + cur.logoUrl.replace(/"/g, "%22") + '")';
        logoPrev.classList.add("has-img");
      } else {
        logoPrev.style.backgroundImage = "";
        logoPrev.classList.remove("has-img");
      }
    }
    function setLogo(v) { cur.logoUrl = v || ""; if (logoUrlEl.value !== cur.logoUrl) logoUrlEl.value = cur.logoUrl; paintLogo(); }
    paintLogo();
    logoUrlEl.addEventListener("input", function () { setLogo(logoUrlEl.value.trim()); });
    logoUrlEl.addEventListener("blur", function () { setLogo(logoUrlEl.value.trim()); });
    logoFileEl.addEventListener("change", function () {
      var f = logoFileEl.files && logoFileEl.files[0];
      if (!f) return;
      if (f.size > 12 * 1024 * 1024) { showErr("图片太大了，请选 12MB 以内的图片"); logoFileEl.value = ""; return; }
      compressImageFile(f, function (url) {
        if (url) { setLogo(url); showErr(""); toast("图片已添加"); }
        else { showErr("这张图片读不出来，换一张试试"); }
        logoFileEl.value = "";
      });
    });
    logoClearEl.addEventListener("click", function () { setLogo(""); showErr(""); });

    panel.querySelector("#idSave").addEventListener("click", function () {
      // 兜底：某些输入法/浏览器下输入框可能没触发 input/blur，保存前再读一次
      var typed = normHex(hexEl.value);
      if (typed && typed !== cur.color) setColor(typed);
      var v = panel.querySelector("#idValue").value.trim();
      if (cur.type === "email" && !S.isEmail(v)) return showErr("邮箱格式好像不太对，检查一下 @ 和域名");
      if (cur.type === "phone" && !S.isPhone(v)) return showErr("手机号格式好像不太对（7-15 位数字，可带 +）");
      var dup = state.identities.find(function (i) {
        return (!editing || i.id !== editing.id) && i.value.toLowerCase() === v.toLowerCase();
      });
      if (dup) return showErr("这个" + (cur.type === "email" ? "邮箱" : "手机号") + "已经在卡包里了");
      var label = panel.querySelector("#idLabel").value.trim();
      var note = panel.querySelector("#idNote").value.trim();

      // 保存前再读一次 Logo 输入框，兜底输入法未触发 input 的情况
      if (logoUrlEl.value.trim() !== cur.logoUrl) setLogo(logoUrlEl.value.trim());

      if (editing) {
        S.update(function () {
          var it = S.identityById(editing.id);
          if (it) { it.type = cur.type; it.value = v; it.label = label; it.color = cur.color; it.note = note; it.logoUrl = cur.logoUrl; }
        }, { label: "编辑身份" });
        closeSheet();
        toast("已保存");
        if (onSaved) onSaved(editing.id);
      } else {
        var newId = U.uid("id");
        S.update(function (s) {
          s.identities.push({ id: newId, type: cur.type, value: v, label: label, color: cur.color, note: note, logoUrl: cur.logoUrl, order: s.identities.length, createdAt: Date.now() });
        }, { label: "新建身份", clearSample: true });
        closeSheet();
        var idx = S.sortedIdentities().findIndex(function (i) { return i.id === newId; });
        if (idx >= 0) App.walletIndex = idx;
        renderWallet();
        toast("身份卡已创建");
        if (onSaved) onSaved(newId);
      }
    });

    var delBtn = panel.querySelector("#idDelete");
    if (delBtn) {
      delBtn.addEventListener("click", function () {
        var n = state.accounts.filter(function (a) { return a.identityId === editing.id; }).length;
        S.update(function (s) {
          s.accounts = s.accounts.filter(function (a) { return a.identityId !== editing.id; });
          s.identities = s.identities.filter(function (i) { return i.id !== editing.id; });
        }, { label: "删除身份" });
        closeSheet();
        toast(n ? "已删除身份卡和 " + n + " 个账号" : "身份卡已删除", { action: { label: "撤销", fn: doUndo } });
      });
    }

    var focusEl = panel.querySelector("#idValue");
    if (focusEl && !editing) setTimeout(function () { focusEl.focus(); }, 260);
  }

  // ── 账号编辑 ────────────────────────────────────────────
  function openAccountSheet(id) {
    var a = state.accounts.find(function (x) { return x.id === id; });
    if (!a) return;
    var ids = S.sortedIdentities();
    var p = state.settings.privacy;
    var panel = openSheet(
      sheetHead("账号详情", a.siteName + (a.siteDomain ? " · " + a.siteDomain : "")) +
      '<div class="sheet-body">' +
      '<div class="acct-hero">' + siteIco(a, "lg") + "<div><strong>" + esc(a.siteName) + '</strong><span class="muted small">' + esc(a.siteDomain || "") + "</span></div></div>" +
      '<label class="field"><span class="field-label">账号名 / 用户名</span>' +
      '<input class="input" id="acName" value="' + esc(a.accountName) + '" maxlength="60" autocomplete="off" spellcheck="false"></label>' +
      '<label class="field"><span class="field-label">使用的身份</span>' +
      '<select class="input" id="acIdentity">' + ids.map(function (it) {
        return '<option value="' + esc(it.id) + '"' + (it.id === a.identityId ? " selected" : "") + ">" +
          esc((it.label ? it.label + " · " : "") + S.displayIdentity(it, p)) + "</option>";
      }).join("") + "</select></label>" +
      '<label class="field"><span class="field-label">备注（可选）</span>' +
      '<input class="input" id="acNote" value="' + esc(a.note || "") + '" maxlength="80" autocomplete="off"></label>' +
      "</div>" +
      '<div class="sheet-foot">' +
      '<button class="btn danger ghost" id="acDelete" type="button">' + icon("trash", 16) + " 删除</button>" +
      '<button class="btn primary grow" id="acSave" type="button">保存</button>' +
      "</div>"
    );
    panel.querySelector("#acSave").addEventListener("click", function () {
      var name = panel.querySelector("#acName").value.trim();
      var identityId = panel.querySelector("#acIdentity").value;
      var note = panel.querySelector("#acNote").value.trim();
      S.update(function () {
        var t = state.accounts.find(function (x) { return x.id === id; });
        if (t) { t.accountName = name; t.identityId = identityId; t.note = note; }
      }, { label: "编辑账号" });
      closeSheet();
      toast("已保存");
    });
    panel.querySelector("#acDelete").addEventListener("click", function () {
      S.update(function (s) {
        s.accounts = s.accounts.filter(function (x) { return x.id !== id; });
      }, { label: "删除账号" });
      closeSheet();
      toast("已删除「" + a.siteName + " · " + (a.accountName || "未命名") + "」", { action: { label: "撤销", fn: doUndo } });
    });
  }

  // ── 添加账号（三步） ────────────────────────────────────
  function defaultName(it, site) {
    if (!it) return "";
    var base = it.type === "email" ? it.value.split("@")[0] : it.value.replace(/\D/g, "");
    var existing = new Set(state.accounts.filter(function (a) { return a.siteId === site.id; }).map(function (a) { return a.accountName; }));
    var name = base, n = 2;
    while (existing.has(name)) { name = base + "_" + n; n++; }
    return name;
  }

  function openAddSheet(opts) {
    opts = opts || {};
    var st = {
      step: 1,
      cat: "全部",
      q: "",
      selected: new Map(),
      identityId: opts.identityId || null,
      rows: [],
      // 进入时即锁定身份：跳过选身份步骤，步骤指示器也相应简化
      skipIdentity: !!(opts.identityId && S.identityById(opts.identityId))
    };
    if (opts.siteId) {
      var pre = CC.SITE_MAP.get(opts.siteId);
      if (pre) { st.selected.set(pre.id, pre); st.step = 2; }
    }
    if (st.identityId && !S.identityById(st.identityId)) st.identityId = null;
    if (!S.sortedIdentities().length) st.step = 0;

    function paint() {
      if (st.step === 0) return paintStep0();
      if (st.step === 1) return paintStep1();
      if (st.step === 2) return paintStep2();
      return paintStep3();
    }

    function paintStep0() {
      var panel = openSheet(
        sheetHead("先创建一张身份卡", "账号要挂在某个邮箱或手机号下面") +
        '<div class="sheet-body"><div class="empty-hero small"><div class="empty-art">' + icon("card", 36) + "</div><h2>还没有身份卡</h2><p>先添加一个邮箱或手机号，之后所有账号都挂在它下面。</p></div></div>" +
        '<div class="sheet-foot"><button class="btn ghost" data-sheet-close type="button">取消</button>' +
        '<button class="btn primary grow" id="mkId" type="button">' + icon("plus", 16) + " 新建身份卡</button></div>"
      );
      panel.querySelector("#mkId").addEventListener("click", function () {
        openIdentitySheet(null, function (newId) {
          st.identityId = newId;
          st.step = 2;
          paint();
        });
      });
    }

    function paintStep1() {
      var panel = openSheet(
        sheetHead("添加账号", st.skipIdentity ? "选网站 → 填账号名" : "选网站 → 选身份 → 填账号名") +
        stepsHTML(1, st.skipIdentity) +
        '<div class="sheet-body">' +
        '<div class="search-box">' + icon("search", 16) + '<input id="siteSearch" type="search" placeholder="搜索站点，如 GitHub、淘宝、微信" value="' + esc(st.q) + '" autocomplete="off" spellcheck="false"></div>' +
        '<div class="cat-chips" id="catChips"></div>' +
        '<div class="site-grid" id="siteGrid"></div>' +
        "</div>" +
        '<div class="sheet-foot">' +
        '<span class="sel-info">已选 <strong id="selCount">' + st.selected.size + "</strong> 个</span>" +
        '<button class="btn primary" id="next1" type="button"' + (st.selected.size ? "" : " disabled") + ">下一步</button>" +
        "</div>"
      );

      var chipsEl = panel.querySelector("#catChips");
      var gridEl = panel.querySelector("#siteGrid");
      var countEl = panel.querySelector("#selCount");
      var nextBtn = panel.querySelector("#next1");

      function paintChips() {
        chipsEl.innerHTML = ["全部"].concat(CC.CATS).map(function (c) {
          return '<button class="cat-chip' + (st.cat === c ? " on" : "") + '" type="button" data-cat="' + c + '">' + c + "</button>";
        }).join("");
        chipsEl.querySelectorAll(".cat-chip").forEach(function (b) {
          b.addEventListener("click", function () {
            st.cat = b.dataset.cat;
            paintChips();
            paintGrid();
          });
        });
      }

      function paintGrid() {
        var q = st.q.trim().toLowerCase();
        // 已添加站点置灰范围：进入时已锁定身份则只算该身份的；未锁定（走选身份步骤）则算所有身份的
        var used = Object.create(null);
        var scopeId = st.identityId || null;
        state.accounts.forEach(function (a) {
          if (!a.siteId) return;
          if (scopeId && a.identityId !== scopeId) return;
          used[a.siteId] = true;
        });
        var list = CC.SITES.filter(function (s) {
          if (st.cat !== "全部" && s.cat !== st.cat) return false;
          if (!q) return true;
          return (s.name + " " + s.id + " " + s.domain).toLowerCase().indexOf(q) !== -1;
        });
        var html = list.map(function (s) {
          var on = st.selected.has(s.id);
          var isUsed = !!used[s.id];
          return '<button class="site-cell' + (on ? " on" : "") + (isUsed ? " used" : "") + '" type="button" data-id="' + esc(s.id) + '"' + (isUsed ? ' title="已添加过这个网站"' : '') + '>' +
            siteIco(s, "lg") + '<span class="site-name">' + esc(s.name) + "</span>" +
            (isUsed ? '<span class="site-used">已添加</span>' : "") +
            '<span class="site-check">' + icon("check", 12) + "</span></button>";
        }).join("");
        html += '<button class="site-cell custom" type="button" id="customSite">' +
          '<span class="site-ico lg custom-ico">' + icon("plus", 20) + '</span><span class="site-name">自定义站点</span></button>';
        gridEl.innerHTML = html || '<p class="muted small grid-empty">没有找到匹配的站点，可以点「自定义站点」手动添加</p>';

        gridEl.querySelectorAll(".site-cell[data-id]").forEach(function (cell) {
          cell.addEventListener("click", function () {
            var id = cell.dataset.id;
            var site = CC.SITE_MAP.get(id);
            if (!site) return;
            if (st.selected.has(id)) st.selected.delete(id); else st.selected.set(id, site);
            cell.classList.toggle("on", st.selected.has(id));
            countEl.textContent = String(st.selected.size);
            nextBtn.disabled = st.selected.size === 0;
          });
        });
        var customBtn = gridEl.querySelector("#customSite");
        if (customBtn) customBtn.addEventListener("click", function () {
          openCustomSiteSheet(function (site) {
            st.selected.set(site.id, site);
            paintStep1();
          });
        });
      }

      panel.querySelector("#siteSearch").addEventListener("input", function (e) {
        st.q = e.target.value;
        paintGrid();
      });
      nextBtn.addEventListener("click", function () {
        if (!st.selected.size) return;
        // 进入时已锁定身份（卡包详情+账号 / 账号页选中筛选后添加）：跳过选身份，直接到填账号
        if (st.skipIdentity) {
          var it = S.identityById(st.identityId);
          st.rows = Array.from(st.selected.values()).map(function (site) {
            return { site: site, name: defaultName(it, site) };
          });
          st.step = 3;
        } else {
          st.step = 2;
        }
        paint();
      });
      paintChips();
      paintGrid();
    }

    function paintStep2() {
      var ids = S.sortedIdentities();
      var p = state.settings.privacy;
      if (st.identityId && !S.identityById(st.identityId)) st.identityId = null;
      var panel = openSheet(
        sheetHead("选择身份", "这些账号用哪个邮箱或手机号？") +
        stepsHTML(2) +
        '<div class="sheet-body">' +
        '<div class="id-list" id="idPick">' + ids.map(function (it) {
          return '<button class="id-pick' + (st.identityId === it.id ? " on" : "") + '" type="button" data-id="' + esc(it.id) + '" style="--c:' + esc(it.color) + '">' +
            '<span class="id-pick-ico">' + icon(it.type === "phone" ? "phone" : "mail", 17) + "</span>" +
            '<span class="id-pick-txt"><strong>' + esc(it.label || (it.type === "phone" ? "手机号" : "邮箱")) + "</strong><span>" + esc(S.displayIdentity(it, p)) + "</span></span>" +
            '<span class="radio"></span></button>';
        }).join("") + "</div>" +
        '<button class="btn ghost block" id="newId" type="button">' + icon("plus", 15) + " 新建身份卡</button>" +
        "</div>" +
        '<div class="sheet-foot">' +
        '<button class="btn ghost" id="back2" type="button">上一步</button>' +
        '<button class="btn primary grow" id="next2" type="button"' + (st.identityId ? "" : " disabled") + ">下一步</button>" +
        "</div>"
      );
      var nextBtn = panel.querySelector("#next2");
      panel.querySelectorAll(".id-pick").forEach(function (b) {
        b.addEventListener("click", function () {
          st.identityId = b.dataset.id;
          panel.querySelectorAll(".id-pick").forEach(function (x) { x.classList.toggle("on", x === b); });
          nextBtn.disabled = false;
        });
      });
      panel.querySelector("#newId").addEventListener("click", function () {
        openIdentitySheet(null, function (newId) {
          st.identityId = newId;
          paintStep2();
        });
      });
      panel.querySelector("#back2").addEventListener("click", function () {
        st.step = 1;
        paint();
      });
      nextBtn.addEventListener("click", function () {
        if (!st.identityId) return;
        var it = S.identityById(st.identityId);
        st.rows = Array.from(st.selected.values()).map(function (site) {
          return { site: site, name: defaultName(it, site) };
        });
        st.step = 3;
        paint();
      });
    }

    function paintStep3() {
      var it = S.identityById(st.identityId);
      var p = state.settings.privacy;
      var panel = openSheet(
        sheetHead("确认账号", "同一个站点可以添加多条账号记录") +
        stepsHTML(3, st.skipIdentity) +
        '<div class="sheet-body">' +
        '<div class="pick-summary"><span class="id-dot" style="background:' + esc(it ? it.color : "#888") + '"></span>' +
        "<span>" + esc(it ? (it.label || (it.type === "phone" ? "手机号" : "邮箱")) : "") + " · " + esc(it ? S.displayIdentity(it, p) : "") + "</span></div>" +
        '<div class="confirm-rows" id="confirmRows">' + st.rows.map(function (r, i) {
          return '<div class="confirm-row" data-i="' + i + '">' + siteIco(r.site, "sm") +
            '<div class="confirm-main"><strong>' + esc(r.site.name) + "</strong>" +
            '<input class="input sm" data-i="' + i + '" value="' + esc(r.name) + '" placeholder="账号名" autocomplete="off" spellcheck="false"></div>' +
            '<button class="icon-btn sm" data-dup="' + i + '" type="button" title="同一站点再加一个">' + icon("plus", 15) + "</button>" +
            '<button class="icon-btn sm danger" data-remove="' + i + '" type="button" title="移除">' + icon("x", 15) + "</button></div>";
        }).join("") + "</div>" +
        "</div>" +
        '<div class="sheet-foot">' +
        '<button class="btn ghost" id="back3" type="button">上一步</button>' +
        '<button class="btn primary grow" id="doAdd" type="button">添加 ' + st.rows.length + " 个账号</button>" +
        "</div>"
      );

      var rowsEl = panel.querySelector("#confirmRows");
      rowsEl.addEventListener("input", function (e) {
        var inp = e.target.closest("input[data-i]");
        if (!inp) return;
        st.rows[Number(inp.dataset.i)].name = inp.value;
      });
      rowsEl.addEventListener("click", function (e) {
        var dup = e.target.closest("[data-dup]");
        var rem = e.target.closest("[data-remove]");
        if (dup) {
          var i = Number(dup.dataset.dup);
          var site = st.rows[i].site;
          var base = defaultName(it, site);
          var used = new Set(st.rows.filter(function (r) { return r.site.id === site.id; }).map(function (r) { return r.name; }));
          var name = base, k = 2;
          while (used.has(name)) { name = base + "_" + k; k++; }
          st.rows.splice(i + 1, 0, { site: site, name: name });
          paintStep3();
        } else if (rem) {
          var j = Number(rem.dataset.remove);
          st.rows.splice(j, 1);
          if (!st.rows.length) { st.step = 1; paint(); return; }
          paintStep3();
        }
      });
      panel.querySelector("#back3").addEventListener("click", function () {
        st.step = st.skipIdentity ? 1 : 2;
        paint();
      });
      panel.querySelector("#doAdd").addEventListener("click", function () {
        var now = Date.now();
        var base = state.accounts.length;
        var created = st.rows.map(function (r, i) {
          var name = (r.name || "").trim() || defaultName(it, r.site);
          return {
            id: U.uid("acc"), siteId: r.site.id, siteName: r.site.name, siteDomain: r.site.domain || "",
            siteColor: r.site.color || "#5B6472", siteAbbr: r.site.abbr || "?", siteInk: r.site.ink || "#ffffff",
            accountName: name, identityId: st.identityId, note: "", order: base + i, createdAt: now
          };
        });
        S.update(function (s) {
          created.forEach(function (a) { s.accounts.push(a); });
        }, { label: "添加账号", clearSample: true });
        closeSheet();
        var idx = S.sortedIdentities().findIndex(function (x) { return x.id === st.identityId; });
        if (idx >= 0) App.walletIndex = idx;
        setView("accounts");
        toast("已添加 " + created.length + " 个账号", { action: { label: "撤销", fn: doUndo } });
      });
    }

    paint();
  }

  function openCustomSiteSheet(onDone) {
    var panel = openSheet(
      sheetHead("自定义站点", "内置列表里没有的网站或 App") +
      '<div class="sheet-body">' +
      '<label class="field"><span class="field-label">站点名称</span><input class="input" id="csName" placeholder="例如：公司内网 / 某小众论坛" maxlength="24" autocomplete="off"></label>' +
      '<label class="field"><span class="field-label">域名（可选）</span><input class="input" id="csDomain" placeholder="例如：example.com" autocomplete="off" spellcheck="false"></label>' +
      '<p class="form-err" id="csErr" hidden></p>' +
      "</div>" +
      '<div class="sheet-foot"><button class="btn ghost" data-sheet-close type="button">取消</button>' +
      '<button class="btn primary grow" id="csOk" type="button">添加</button></div>'
    );
    panel.querySelector("#csOk").addEventListener("click", function () {
      var name = panel.querySelector("#csName").value.trim();
      var domain = panel.querySelector("#csDomain").value.trim().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
      if (!name) {
        var e = panel.querySelector("#csErr");
        e.hidden = false; e.textContent = "请填写站点名称";
        return;
      }
      var color = pickColor(name + domain);
      var site = {
        id: "custom_" + U.uid(""), name: name, domain: domain, color: color,
        abbr: name.slice(0, 1).toUpperCase(), ink: readableInk(color), cat: "自定义", custom: true
      };
      onDone(site);
    });
    setTimeout(function () { panel.querySelector("#csName").focus(); }, 260);
  }

  // ── 同步面板 ────────────────────────────────────────────
  function openSyncSheet() {
    var st = { provider: state.settings.sync.provider || "github" };
    var panel;

    function paint() {
      panel = openSheet(
        sheetHead("同步与备份", "内容先在本机加密，再存进你自己的仓库") +
        '<div class="sheet-body">' +
        '<div class="seg full" id="syncProv">' +
        '<button type="button" data-p="github" class="' + (st.provider === "github" ? "on" : "") + '">GitHub Gist</button>' +
        '<button type="button" data-p="gitee" class="' + (st.provider === "gitee" ? "on" : "") + '">Gitee</button>' +
        '<button type="button" data-p="local" class="' + (st.provider === "local" ? "on" : "") + '">本地文件</button>' +
        "</div>" +
        '<div id="syncBody"></div>' +
        "</div>"
      );
      panel.querySelectorAll("#syncProv button").forEach(function (b) {
        b.addEventListener("click", function () {
          st.provider = b.dataset.p;
          state.settings.sync.provider = st.provider;
          S.save();
          panel.querySelectorAll("#syncProv button").forEach(function (x) { x.classList.toggle("on", x === b); });
          paintBody();
        });
      });
      paintBody();
    }

    function pwdField() {
      return '<label class="field"><span class="field-label">同步密码（至少 6 位）</span>' +
        '<input class="input" id="syncPwd" type="password" value="' + esc(syncPwd) + '" placeholder="用来加密和解密，只存在当前页面内存里" autocomplete="new-password"></label>';
    }

    function status(msg, type) {
      var el = panel.querySelector("#syncStatus");
      if (!el) return;
      el.hidden = !msg;
      el.className = "sync-status " + (type || "");
      el.textContent = msg || "";
    }
    function bindPwd() {
      var inp = panel.querySelector("#syncPwd");
      if (inp) inp.addEventListener("input", function () { syncPwd = inp.value; });
    }
    function getPwd() {
      var inp = panel.querySelector("#syncPwd");
      if (inp) syncPwd = inp.value;
      return syncPwd;
    }
    function setBusy(b) {
      panel.querySelectorAll("button").forEach(function (x) { x.disabled = !!b; });
      panel.classList.toggle("busy", !!b);
    }

    function paintBody() {
      var s = state.settings.sync;
      var body = panel.querySelector("#syncBody");
      if (st.provider === "github") {
        body.innerHTML =
          pwdField() +
          '<label class="field"><span class="field-label">GitHub Token（需要 gist 权限）</span>' +
          '<input class="input" id="ghToken" type="password" value="' + esc(s.github.token) + '" placeholder="ghp_… 或 github_pat_…" autocomplete="off" spellcheck="false"></label>' +
          '<a class="hint-link" href="https://github.com/settings/tokens/new?scopes=gist&description=cardcase-sync" target="_blank" rel="noopener">没有 Token？去 GitHub 创建（已预选 gist 权限）↗</a>' +
          '<label class="field"><span class="field-label">Gist ID（首次上传会自动创建并填回）</span>' +
          '<input class="input" id="ghGist" value="' + esc(s.github.gistId) + '" placeholder="留空即可自动创建私密 Gist" autocomplete="off" spellcheck="false"></label>' +
          '<div class="btn-row">' +
          '<button class="btn primary grow" id="upBtn" type="button">' + icon("upload", 16) + " 加密上传</button>" +
          '<button class="btn ghost grow" id="downBtn" type="button">' + icon("download", 16) + " 下载并恢复</button>" +
          "</div>" +
          '<p class="hint">步骤：点上面的链接 → 保持默认的 <code>Tokens (classic)</code> → 在权限列表里勾选 <code>gist</code> → 有效期随便选 → 点 Generate token → 复制生成的 <code>ghp_…</code> 粘贴到上面。Token 只保存在这台设备本地；Gist 是私密的，内容还是加密的。</p>' +
          '<div class="sync-status" id="syncStatus" hidden></div>';
        bindPwd();
        body.querySelector("#ghToken").addEventListener("input", function (e) { s.github.token = e.target.value.trim(); S.save(); });
        body.querySelector("#ghGist").addEventListener("input", function (e) { s.github.gistId = e.target.value.trim(); S.save(); });
        body.querySelector("#upBtn").addEventListener("click", async function () {
          var pwd = getPwd();
          // 以输入框里的实际内容为准，避免自动填充 / 粘贴未触发 input 事件导致状态不同步
          s.github.token = body.querySelector("#ghToken").value.trim();
          s.github.gistId = body.querySelector("#ghGist").value.trim();
          S.save();
          if (pwd.length < 6) return status("请先输入至少 6 位的同步密码", "err");
          if (!s.github.token) return status("请先填写 GitHub Token（点上面的链接创建，勾选 gist 权限）", "err");
          setBusy(true); status("正在加密并上传…", "");
          try {
            var payload = await CC.crypto.encrypt({ app: "cardcase", exportedAt: Date.now(), identities: state.identities, accounts: state.accounts }, pwd);
            var id = await CC.sync.githubUpload(s.github, payload);
            if (id !== s.github.gistId) {
              s.github.gistId = id;
              S.save();
              body.querySelector("#ghGist").value = id;
            }
            status("已加密上传到私密 Gist · " + id.slice(0, 10) + "…", "ok");
          } catch (err) { status(err.message || String(err), "err"); }
          setBusy(false);
        });
        body.querySelector("#downBtn").addEventListener("click", function () {
          s.github.token = body.querySelector("#ghToken").value.trim();
          s.github.gistId = body.querySelector("#ghGist").value.trim();
          S.save();
          doRestore(s, "github");
        });
      } else if (st.provider === "gitee") {
        body.innerHTML =
          pwdField() +
          '<label class="field"><span class="field-label">Gitee 私人令牌（需要 projects 权限）</span>' +
          '<input class="input" id="gtToken" type="password" value="' + esc(s.gitee.token) + '" placeholder="在 Gitee → 设置 → 私人令牌 创建" autocomplete="off" spellcheck="false"></label>' +
          '<a class="hint-link" href="https://gitee.com/profile/personal_access_tokens" target="_blank" rel="noopener">去 Gitee 创建私人令牌（勾选 projects 权限）↗</a>' +
          '<div class="field-row">' +
          '<label class="field"><span class="field-label">用户名 / 组织</span><input class="input" id="gtOwner" value="' + esc(s.gitee.owner) + '" placeholder="your-name" autocomplete="off" spellcheck="false"></label>' +
          '<label class="field"><span class="field-label">仓库名</span><input class="input" id="gtRepo" value="' + esc(s.gitee.repo) + '" placeholder="cardcase-backup" autocomplete="off" spellcheck="false"></label>' +
          "</div>" +
          '<label class="field"><span class="field-label">文件路径</span><input class="input" id="gtPath" value="' + esc(s.gitee.path || "account-atlas.sync.json") + '" placeholder="account-atlas.sync.json" autocomplete="off" spellcheck="false"></label>' +
          '<div class="btn-row">' +
          '<button class="btn primary grow" id="upBtn" type="button">' + icon("upload", 16) + " 加密上传</button>" +
          '<button class="btn ghost grow" id="downBtn" type="button">' + icon("download", 16) + " 下载并恢复</button>" +
          "</div>" +
          '<p class="hint">建议新建一个私有仓库专门放备份。Gitee 的开放 API 目前未对浏览器开放跨域，如果上传失败，请改用 GitHub Gist，或在「本地文件」里导出加密备份后手动上传到 Gitee 仓库。</p>' +
          '<div class="sync-status" id="syncStatus" hidden></div>';
        bindPwd();
        body.querySelector("#gtToken").addEventListener("input", function (e) { s.gitee.token = e.target.value.trim(); S.save(); });
        body.querySelector("#gtOwner").addEventListener("input", function (e) { s.gitee.owner = e.target.value.trim(); S.save(); });
        body.querySelector("#gtRepo").addEventListener("input", function (e) { s.gitee.repo = e.target.value.trim(); S.save(); });
        body.querySelector("#gtPath").addEventListener("input", function (e) { s.gitee.path = e.target.value.trim(); S.save(); });
        body.querySelector("#upBtn").addEventListener("click", async function () {
          var pwd = getPwd();
          s.gitee.token = body.querySelector("#gtToken").value.trim();
          s.gitee.owner = body.querySelector("#gtOwner").value.trim();
          s.gitee.repo = body.querySelector("#gtRepo").value.trim();
          s.gitee.path = body.querySelector("#gtPath").value.trim() || "account-atlas.sync.json";
          S.save();
          if (pwd.length < 6) return status("请先输入至少 6 位的同步密码", "err");
          if (!s.gitee.token || !s.gitee.owner || !s.gitee.repo) return status("请填写令牌、用户名和仓库名", "err");
          setBusy(true); status("正在加密并上传…", "");
          try {
            var payload = await CC.crypto.encrypt({ app: "cardcase", exportedAt: Date.now(), identities: state.identities, accounts: state.accounts }, pwd);
            await CC.sync.giteeUpload(s.gitee, payload);
            status("已加密上传到 Gitee 仓库", "ok");
          } catch (err) { status(err.message || String(err), "err"); }
          setBusy(false);
        });
        body.querySelector("#downBtn").addEventListener("click", function () {
          s.gitee.token = body.querySelector("#gtToken").value.trim();
          s.gitee.owner = body.querySelector("#gtOwner").value.trim();
          s.gitee.repo = body.querySelector("#gtRepo").value.trim();
          s.gitee.path = body.querySelector("#gtPath").value.trim() || "account-atlas.sync.json";
          S.save();
          doRestore(s, "gitee");
        });
      } else {
        body.innerHTML =
          pwdField() +
          '<div class="btn-row">' +
          '<button class="btn primary grow" id="expBtn" type="button">' + icon("download", 16) + " 导出加密备份</button>" +
          '<button class="btn ghost grow" id="impBtn" type="button">' + icon("upload", 16) + " 导入加密备份</button>" +
          "</div>" +
          '<p class="hint">导出的文件是加密后的 JSON，可以放进网盘、U 盘或任何私有仓库。没有同步密码谁也解不开，忘了密码也无法找回。</p>' +
          '<div class="sync-status" id="syncStatus" hidden></div>';
        bindPwd();
        body.querySelector("#expBtn").addEventListener("click", async function () {
          var pwd = getPwd();
          if (pwd.length < 6) return status("请先输入至少 6 位的同步密码", "err");
          setBusy(true);
          try {
            var payload = await CC.crypto.encrypt({ app: "cardcase", exportedAt: Date.now(), identities: state.identities, accounts: state.accounts }, pwd);
            CC.sync.downloadText("cardcase-backup-" + new Date().toISOString().slice(0, 10).replace(/-/g, "") + ".enc.json", JSON.stringify(payload, null, 2));
            status("加密备份已导出", "ok");
          } catch (err) { status(err.message || String(err), "err"); }
          setBusy(false);
        });
        body.querySelector("#impBtn").addEventListener("click", function () {
          pickFile(".json,application/json", async function (text) {
            var pwd = getPwd();
            if (pwd.length < 6) return status("请先输入同步密码，再选择备份文件", "err");
            setBusy(true);
            try {
              var payload = JSON.parse(text);
              var data = await CC.crypto.decrypt(payload, pwd);
              applyRestore(data);
            } catch (err) { status(err.message || String(err), "err"); }
            setBusy(false);
          });
        });
      }
    }

    async function doRestore(s, provider) {
      var pwd = getPwd();
      if (pwd.length < 6) return status("请先输入同步密码", "err");
      setBusy(true); status("正在下载并解密…", "");
      try {
        var payload = provider === "github" ? await CC.sync.githubDownload(s.github) : await CC.sync.giteeDownload(s.gitee);
        var data = await CC.crypto.decrypt(payload, pwd);
        setBusy(false);
        applyRestore(data);
      } catch (err) {
        setBusy(false);
        status(err.message || String(err), "err");
      }
    }

    function applyRestore(data) {
      var n = data.accounts ? data.accounts.length : 0;
      S.replaceAll(data, "从云端恢复");
      closeSheet();
      App.graphFocus = null;
      setView("wallet");
      toast("已恢复 " + data.identities.length + " 张身份卡、" + n + " 个账号", { action: { label: "撤销", fn: doUndo } });
    }

    paint();
  }

  // ── 文件与导入导出 ──────────────────────────────────────
  function pickFile(accept, cb) {
    var input = document.createElement("input");
    input.type = "file";
    input.accept = accept || "";
    input.style.display = "none";
    document.body.appendChild(input);
    input.addEventListener("change", function () {
      var f = input.files && input.files[0];
      if (f) {
        CC.sync.readFileText(f).then(cb).catch(function (e) { toast("读取失败：" + e.message, { type: "err" }); });
      }
      setTimeout(function () { input.remove(); }, 600);
    });
    input.click();
  }

  function exportJSON() {
    var data = { app: "cardcase", version: 1, exportedAt: new Date().toISOString(), identities: state.identities, accounts: state.accounts };
    CC.sync.downloadText("cardcase-backup-" + new Date().toISOString().slice(0, 10).replace(/-/g, "") + ".json", JSON.stringify(data, null, 2));
    toast("已导出 JSON 备份");
  }
  function importJSON() {
    pickFile(".json,application/json", function (text) {
      try {
        var data = JSON.parse(text);
        if (!data || !Array.isArray(data.identities) || !Array.isArray(data.accounts)) throw new Error("不是卡匣的 JSON 备份");
        S.replaceAll(data, "导入 JSON");
        App.graphFocus = null;
        toast("已导入 " + data.accounts.length + " 个账号", { action: { label: "撤销", fn: doUndo } });
      } catch (err) {
        toast("导入失败：" + err.message, { type: "err" });
      }
    });
  }

  function clearSample() {
    S.update(function (s) {
      s.identities = s.identities.filter(function (i) { return String(i.id).indexOf("id_sample") !== 0; });
      s.accounts = s.accounts.filter(function (a) {
        return String(a.id).indexOf("acc_sample") !== 0 && s.identities.some(function (i) { return i.id === a.identityId; });
      });
      s.sample = false;
    }, { label: "清除示例数据" });
    App.walletIndex = 0;
    App.graphFocus = null;
    toast("示例数据已清除，现在可以添加你自己的账号了", { action: { label: "撤销", fn: doUndo } });
  }

  function wipeAll() {
    S.update(function (s) { s.identities = []; s.accounts = []; s.sample = false; }, { label: "清空全部数据" });
    App.walletIndex = 0;
    App.graphFocus = null;
    toast("已清空全部数据", { action: { label: "撤销", fn: doUndo } });
  }

  // ── 动作分发 ────────────────────────────────────────────
  function handleAct(act, t) {
    var id = t.dataset.id;
    switch (act) {
      case "add-identity": openIdentitySheet(null); break;
      case "edit-identity": openIdentitySheet(id); break;
      // 账号页选中了身份筛选：新增账号挂到该身份，进入时即锁定（跳过选身份步骤）
      case "add-account": openAddSheet(App.acctFilter && App.acctFilter !== "all" ? { identityId: App.acctFilter } : {}); break;
      case "add-account-for": openAddSheet({ identityId: id }); break;
      case "open-account": openAccountSheet(id); break;
      case "goto": goCard(Number(t.dataset.i)); break;
      case "filter": App.acctFilter = id; renderAccounts(); break;
      case "clear-sample": clearSample(); break;
      case "wipe": wipeAll(); break;
      case "dismiss-banner": App.bannerDismissed = true; renderBanner(); break;
      case "toggle-privacy": togglePrivacy(); break;
      case "toggle-favicon":
        S.update(function (s) { s.settings.useFavicon = !s.settings.useFavicon; }, { undo: false });
        if (state.settings.useFavicon) setTimeout(primeFavicons, 60);
        break;
      case "open-sync": openSyncSheet(); break;
      case "export-json": exportJSON(); break;
      case "import-json": importJSON(); break;
      case "clear-focus":
        App.graphFocus = null; applyGraphFocus(); t.hidden = true; break;
    }
  }

  // ── 全局绑定 ────────────────────────────────────────────
  function bindGlobal() {
    document.addEventListener("click", function (e) {
      if (e.target.closest("[data-sheet-close]")) { closeSheet(); return; }
      var t = e.target.closest("[data-act]");
      if (t) handleAct(t.dataset.act, t);
    });

    document.addEventListener("input", function (e) {
      if (e.target && e.target.id === "acctSearch") {
        App.acctQuery = e.target.value;
        renderAcctList();
      }
    });

    var bp = document.getElementById("btnPrivacy");
    if (bp) bp.addEventListener("click", togglePrivacy);
    var bt = document.getElementById("btnTheme");
    if (bt) bt.addEventListener("click", function (e) { toggleTheme(e); });
    var bs = document.getElementById("btnSync");
    if (bs) bs.addEventListener("click", openSyncSheet);
    // 底栏（标签、加号、拖拽与快捷抽屉）由 CC.glassbar 接管；这里只保留加载失败时的兜底
    if (!CC.glassbar) {
      var ba = document.getElementById("btnAdd");
      if (ba) ba.addEventListener("click", function () { openAddSheet(); });
      document.querySelectorAll(".lg-tab[data-view]").forEach(function (b) {
        b.addEventListener("click", function () { setView(b.dataset.view); });
      });
    }

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        var root = document.getElementById("sheetRoot");
        if (root && root.classList.contains("open")) closeSheet();
        return;
      }
      var tag = (e.target && e.target.tagName) || "";
      if (/INPUT|TEXTAREA|SELECT/.test(tag)) return;
      if (App.view === "wallet") {
        var up = e.key === "ArrowUp" || e.key === "ArrowLeft";
        var down = e.key === "ArrowDown" || e.key === "ArrowRight";
        if (up || down) {
          var ids = S.sortedIdentities();
          if (!ids.length) return;
          e.preventDefault();                 // 方向键不滚动页面
          var dir = up ? -1 : 1;
          if (CC.walletfan) {
            if (CC.walletfan.phase === 2) {
              var next = CC.walletfan.focus + dir;
              if (next >= 0 && next < ids.length) CC.walletfan.select(next);
            } else {
              CC.walletfan.moveFocus(dir);    // 堆叠/展开态：上下切换焦点卡
            }
          } else {
            goCard(App.walletIndex + dir);
          }
        }
      }
    });

    window.addEventListener("resize", U.debounce(function () {
      if (App.view === "wallet") {
        applyDesktopMode();
        if (CC.walletfan) CC.walletfan.refresh(); else layoutDeck();
      } else if (App.view === "graph") layoutGraph();
    }, 120));
  }

  // 站点图标预取：SW 接管后把当前账号涉及的所有站点图标各拉取一次，
  // 由 SW 写入长期缓存（cardcase-favicons-v1），之后渲染只读缓存、不再重复联网。
  var favPrimed = null;
  function primeFavicons() {
    if (!state || !state.settings || !state.settings.useFavicon) return;
    if (!("serviceWorker" in navigator) || !navigator.serviceWorker.controller) return;
    var seen = favPrimed || (favPrimed = Object.create(null));
    function prime(dom) {
      if (!dom || seen[dom]) return;
      seen[dom] = true;
      fetch("https://icons.duckduckgo.com/ip3/" + encodeURIComponent(dom) + ".ico", { mode: "no-cors" }).catch(function () {});
    }
    state.accounts.forEach(function (a) { prime(a && a.siteDomain); });
    // 身份品牌 Logo 也预取一次，交给 SW 写入长期缓存，后续卡片背景读缓存不再重复联网
    (state.identities || []).forEach(function (it) {
      var brand = identityBrand(it);
      if (brand) prime(brand.domain);
    });
  }

  function registerSW() {
    if (!("serviceWorker" in navigator)) return;
    var h = location.hostname, proto = location.protocol;
    var ok = proto === "https:" || h === "localhost" || h === "127.0.0.1";
    if (!ok) return;
    // 新版本 SW 接管后自动刷新一次，避免首次打开仍跑旧缓存（stale-while-revalidate）
    var hadCtrl = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener("controllerchange", function () {
      if (!hadCtrl) { hadCtrl = true; return; }
      var last = 0;
      try { last = Number(sessionStorage.getItem("cc.swReload") || 0); } catch (e) {}
      if (Date.now() - last < 5000) return;
      try { sessionStorage.setItem("cc.swReload", String(Date.now())); } catch (e) {}
      location.reload();
    });
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("./sw.js").then(function () {
        return navigator.serviceWorker.ready;
      }).then(function () { primeFavicons(); }).catch(function (e) { console.warn("Service Worker 注册失败", e); });
    });
  }

  // ── 启动 ────────────────────────────────────────────────
  function init() {
    S.load();
    state = S.state;
    applyTheme(state.settings.theme);
    bindGlobal();
    if (CC.glassbar) {
      CC.glassbar.init({
        onSelect: function (view) { setView(view); },
        actions: [
          { label: "新建身份", icon: icon("card", 16), run: function () { openIdentitySheet(null); } },
          { label: "添加账号", icon: icon("layers", 16), run: function () { openAddSheet(); } },
          { label: "同步备份", icon: icon("cloud", 16), run: openSyncSheet },
          { label: "导出备份", icon: icon("download", 16), run: exportJSON },
          { label: "导入备份", icon: icon("upload", 16), run: importJSON },
          { label: "隐私模式", icon: icon("eye", 16), run: togglePrivacy },
          { label: "切换主题", icon: icon("sun", 16), run: toggleTheme },
          { label: "撤销", icon: icon("undo", 16), run: doUndo },
          { label: "清除示例", icon: icon("sparkle", 16), run: clearSample },
          { label: "设置", icon: icon("settings", 16), run: function () { setView("settings"); } },
          { label: "清空数据", icon: icon("trash", 16), run: wipeAll, danger: true }
        ]
      });
    }
    // 同步右栏详情 + 左侧身份列表高亮（宽屏三栏下两处都常驻，窄屏更新无害）
    function syncWalletPanels(i) {
      var ids = S.sortedIdentities();
      if (!ids[i]) return;
      var d = document.getElementById("deckDetail");
      if (d) d.innerHTML = detailHTML(ids[i]);
      var dots = document.querySelectorAll(".deck-dots .dot");
      Array.prototype.forEach.call(dots, function (dot, j) { dot.classList.toggle("on", j === i); });
      var rail = document.querySelectorAll(".rail-item");
      Array.prototype.forEach.call(rail, function (r, j) { r.classList.toggle("on", j === i); });
    }
    if (CC.walletfan) {
      CC.walletfan.init({
        onFocus: function (i) {
          App.walletIndex = i;
          syncWalletPanels(i);
        },
        onSelect: function (i) {
          var ids = S.sortedIdentities();
          if (!ids[i]) return;
          App.walletIndex = i;
          syncWalletPanels(i);
        },
        onDeselect: function () {
          var dots = document.querySelectorAll(".deck-dots .dot");
          Array.prototype.forEach.call(dots, function (dot) { dot.classList.remove("on"); });
          var rail = document.querySelectorAll(".rail-item");
          Array.prototype.forEach.call(rail, function (r) { r.classList.remove("on"); });
        },
        onPhase: function (p) {
          var tip = document.querySelector(".deck-tip");
          if (tip) {
            tip.textContent = p === 0 ? "点卡片展开全部 · 上下滑动切换 · 展开后再点卡片看账号"
              : p === 1 ? "上下滑动切换卡片 · 点一张卡片查看账号"
              : "滑动卡片切换 · 点当前卡片收起";
          }
          App.walletIndex = CC.walletfan.focus;
        }
      });
    }
    if (CC.layoutmorph) {
      morph = CC.layoutmorph.init({
        mode: App.acctMode,
        auto: false, // 不自动演示，用户手动切换
        onMode: function (mode) {
          App.acctMode = mode;
          var sw = document.getElementById("acctModeSwitch");
          if (sw) {
            Array.prototype.forEach.call(sw.querySelectorAll(".lm-seg"), function (b) {
              b.classList.toggle("on", b.getAttribute("data-mode") === mode);
            });
          }
          var sub = document.querySelector("#view-accounts .sub");
          if (sub) sub.textContent = "共 " + state.accounts.length + " 条 · " +
            (mode === "grid" ? "点右上角按钮切回列表 · 拖动排序请在列表中操作" : "拖动左侧手柄可排序");
        }
      });
    }
    S.subscribe(function () {
      state = S.state;
      syncTopbar();
      renderView();
    });
    syncTopbar();
    renderView();
    registerSW();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
