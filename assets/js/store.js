/* 卡匣 · 本地数据层：状态、持久化、撤销栈、示例数据、脱敏工具 */
window.CC = window.CC || {};

(function () {
  var util = CC.util = {
    uid: function (p) {
      return (p || "i") + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    },
    esc: function (s) {
      return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
      });
    },
    clamp: function (v, a, b) { return Math.min(b, Math.max(a, v)); },
    debounce: function (fn, ms) {
      var t;
      return function () {
        var a = arguments, self = this;
        clearTimeout(t);
        t = setTimeout(function () { fn.apply(self, a); }, ms);
      };
    }
  };

  var KEY = "cardcase.v1";
  var state = null;
  var undoStack = [];
  var listeners = [];

  function defaultSettings() {
    return {
      theme: "dark",
      privacy: false,
      useFavicon: false,
      sync: {
        provider: "github",
        password: "",
        github: { token: "", gistId: "" },
        gitee: { token: "", owner: "", repo: "", path: "account-atlas.sync.json" }
      }
    };
  }

  function normalize(s) {
    if (!s || typeof s !== "object") s = {};
    s.version = 1;
    if (!Array.isArray(s.identities)) s.identities = [];
    if (!Array.isArray(s.accounts)) s.accounts = [];
    var ds = defaultSettings();
    s.settings = Object.assign({}, ds, s.settings || {});
    s.settings.sync = Object.assign({}, ds.sync, s.settings.sync || {});
    s.settings.sync.github = Object.assign({}, ds.sync.github, s.settings.sync.github || {});
    s.settings.sync.gitee = Object.assign({}, ds.sync.gitee, s.settings.sync.gitee || {});
    if (s.settings.theme !== "light" && s.settings.theme !== "dark") s.settings.theme = "dark";
    s.identities.forEach(function (it, i) { if (typeof it.order !== "number") it.order = i; });
    s.accounts.forEach(function (it, i) { if (typeof it.order !== "number") it.order = i; });
    // 清理指向不存在身份的账号
    var ids = new Set(s.identities.map(function (i) { return i.id; }));
    s.accounts = s.accounts.filter(function (a) { return ids.has(a.identityId); });
    return s;
  }

  function sampleData() {
    var now = Date.now();
    var id1 = "id_sample1", id2 = "id_sample2", id3 = "id_sample3";
    var identities = [
      { id: id1, type: "email", value: "zhangwei@example.com", label: "主力邮箱", color: "#4C6FFF", note: "海外服务都挂这个", order: 0, createdAt: now },
      { id: id2, type: "email", value: "zhang.wei@studio.com", label: "工作邮箱", color: "#0E9F8A", note: "", order: 1, createdAt: now },
      { id: id3, type: "phone", value: "13800138000", label: "常用手机号", color: "#E2643B", note: "国内 App 绑这个", order: 2, createdAt: now }
    ];
    var rows = [
      ["github", "zhangwei", id1], ["gmail", "zhangwei", id1], ["notion", "zhangwei", id1],
      ["figma", "zhangwei", id1], ["netflix", "zhangwei", id1], ["spotify", "zhangwei", id1],
      ["taobao", "zhangwei_home", id1], ["feishu", "zhang.wei", id2], ["wps", "zhang.wei", id2],
      ["aliyun", "zhangwei_admin", id2], ["wechat", "zw_1988", id3], ["alipay", "zw_1988", id3],
      ["meituan", "zw_1988", id3], ["didi", "zw_1988", id3], ["12306", "zhangwei", id3]
    ];
    var accounts = rows.map(function (r, i) {
      var s = CC.SITE_MAP.get(r[0]) || { id: r[0], name: r[0], domain: "", color: "#5B6472", abbr: "?", ink: "#fff" };
      return {
        id: "acc_sample" + i, siteId: s.id, siteName: s.name, siteDomain: s.domain,
        siteColor: s.color, siteAbbr: s.abbr, siteInk: s.ink,
        accountName: r[1], identityId: r[2], note: "", order: i, createdAt: now
      };
    });
    var out = { version: 1, sample: true, identities: identities, accounts: accounts, settings: defaultSettings() };
    return out;
  }

  var persist = util.debounce(function () {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { console.warn("本地保存失败", e); }
  }, 100);

  function emit() {
    listeners.forEach(function (fn) { try { fn(state); } catch (e) { console.error(e); } });
  }
  function save() { persist(); emit(); }
  function subscribe(fn) {
    listeners.push(fn);
    return function () { listeners = listeners.filter(function (f) { return f !== fn; }); };
  }

  function load() {
    var raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) {}
    if (raw) {
      try { state = normalize(JSON.parse(raw)); } catch (e) { state = null; }
    }
    if (!state) state = normalize(sampleData());
    return state;
  }

  function snap() {
    return JSON.stringify({ identities: state.identities, accounts: state.accounts, sample: !!state.sample });
  }
  function pushUndo(label) {
    undoStack.push({ label: label, data: snap() });
    if (undoStack.length > 40) undoStack.shift();
  }

  function update(mutator, opts) {
    opts = opts || {};
    if (opts.undo !== false) pushUndo(opts.label || "更改");
    mutator(state);
    if (opts.clearSample) state.sample = false;
    save();
  }

  function undo() {
    var u = undoStack.pop();
    if (!u) return null;
    var d = JSON.parse(u.data);
    state.identities = d.identities;
    state.accounts = d.accounts;
    state.sample = d.sample;
    save();
    return u.label || "更改";
  }
  function canUndo() { return undoStack.length > 0; }

  function replaceAll(data, label) {
    pushUndo(label || "导入");
    var next = normalize(data);
    // 保留本机设置（主题、同步配置），只替换数据
    next.settings = state.settings;
    state = next;
    save();
  }

  // ── 查询 ────────────────────────────────────────────────
  function identityById(id) {
    return state.identities.find(function (i) { return i.id === id; }) || null;
  }
  function accountsOf(identityId) {
    return state.accounts
      .filter(function (a) { return a.identityId === identityId; })
      .sort(function (a, b) { return a.order - b.order; });
  }
  function sortedIdentities() {
    return state.identities.slice().sort(function (a, b) { return a.order - b.order; });
  }
  function sortedAccounts() {
    return state.accounts.slice().sort(function (a, b) { return a.order - b.order; });
  }
  function reorderIdentities(ids) {
    ids.forEach(function (id, i) {
      var it = identityById(id);
      if (it) it.order = i;
    });
    state.identities.sort(function (a, b) { return a.order - b.order; });
  }
  function reorderAccounts(ids) {
    ids.forEach(function (id, i) {
      var it = state.accounts.find(function (a) { return a.id === id; });
      if (it) it.order = i;
    });
    state.accounts.sort(function (a, b) { return a.order - b.order; });
  }

  // ── 校验与格式化 ────────────────────────────────────────
  function isEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || "").trim()); }
  function isPhone(v) {
    var d = String(v || "").replace(/[\s\-()]/g, "");
    return /^\+?\d{7,15}$/.test(d);
  }
  function formatPhone(v) {
    var raw = String(v || "").trim();
    var d = raw.replace(/[\s\-()]/g, "");
    if (/^1[3-9]\d{9}$/.test(d)) return d.slice(0, 3) + " " + d.slice(3, 7) + " " + d.slice(7);
    return raw;
  }
  function telHref(v) { return "tel:" + String(v || "").replace(/[^\d+]/g, ""); }
  function mailHref(v) { return "mailto:" + String(v || "").trim(); }

  // ── 脱敏 ────────────────────────────────────────────────
  function maskEmail(v) {
    v = String(v || "");
    var at = v.indexOf("@");
    if (at < 1) return maskAccount(v);
    var name = v.slice(0, at), dom = v.slice(at);
    var head = name.slice(0, Math.min(2, name.length));
    return head + "•••" + dom;
  }
  function maskPhone(v) {
    var d = String(v || "").replace(/\s+/g, "");
    if (d.length < 7) return "••••••";
    return d.slice(0, 3) + " **** " + d.slice(-4);
  }
  function maskAccount(v) {
    v = String(v || "");
    if (!v) return "";
    if (v.length <= 2) return "•••";
    return v.slice(0, 1) + "••••";
  }
  function maskValue(identity) {
    if (!identity) return "";
    return identity.type === "email" ? maskEmail(identity.value) : maskPhone(identity.value);
  }
  function displayIdentity(identity, privacy) {
    if (!identity) return "";
    return privacy ? maskValue(identity) : identity.value;
  }
  function displayAccount(name, privacy) {
    return privacy ? maskAccount(name) : name;
  }

  CC.store = {
    get state() { return state; },
    load: load,
    save: save,
    subscribe: subscribe,
    update: update,
    undo: undo,
    canUndo: canUndo,
    replaceAll: replaceAll,
    clearSample: function () {
      update(function (s) { s.identities = []; s.accounts = []; s.sample = false; }, { label: "清除示例数据" });
    },
    sampleData: sampleData,
    defaultSettings: defaultSettings,
    identityById: identityById,
    accountsOf: accountsOf,
    sortedIdentities: sortedIdentities,
    sortedAccounts: sortedAccounts,
    reorderIdentities: reorderIdentities,
    reorderAccounts: reorderAccounts,
    isEmail: isEmail,
    isPhone: isPhone,
    formatPhone: formatPhone,
    telHref: telHref,
    mailHref: mailHref,
    maskEmail: maskEmail,
    maskPhone: maskPhone,
    maskAccount: maskAccount,
    maskValue: maskValue,
    displayIdentity: displayIdentity,
    displayAccount: displayAccount
  };
})();
