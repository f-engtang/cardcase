/* 卡匣 · 同步通道：GitHub 私密 Gist / Gitee 仓库文件 / 本地加密文件
   注意：浏览器直连第三方 API 受对方 CORS 策略约束。GitHub API 允许跨域；
   Gitee 目前未对浏览器开放 CORS，若失败请改用 Gist 或本地文件备份。 */
window.CC = window.CC || {};

(function () {
  var FILE_NAME = "account-atlas.sync.json";

  function enc(s) { return new TextEncoder().encode(s); }
  function b64FromStr(s) {
    var bytes = enc(s), bin = "";
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }
  function strFromB64(b) {
    var bin = atob(String(b).replace(/\s+/g, ""));
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  async function request(url, opts) {
    opts = opts || {};
    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, 25000);
    try {
      return await fetch(url, Object.assign({ signal: ctrl.signal, cache: "no-store" }, opts));
    } catch (e) {
      if (e && e.name === "AbortError") throw new Error("请求超时，请检查网络后重试");
      throw new Error("网络请求失败（可能是跨域被拦截或网络不可达）");
    } finally {
      clearTimeout(timer);
    }
  }

  async function readError(res) {
    var msg = "HTTP " + res.status;
    var detail = "";
    try {
      var j = await res.json();
      if (j && (j.message || j.error)) detail = j.message || j.error;
    } catch (e) {}
    if (detail) msg += " · " + detail;
    if (res.status === 401) msg += "（Token 无效或已过期，请重新生成并确认勾选了 gist 权限）";
    else if (res.status === 403) msg += "（Token 缺少 gist 权限，或触发了频率限制）";
    else if (res.status === 404) msg += "（Gist ID / 仓库不存在，或 Token 无权访问）";
    return msg;
  }

  // ── GitHub Gist ────────────────────────────────────────
  var GH_HEADERS = { Accept: "application/vnd.github+json", "Content-Type": "application/json" };

  async function githubUpload(cfg, payload) {
    if (!cfg.token) throw new Error("请先填写 GitHub Token");
    var content = JSON.stringify(payload, null, 2);
    var headers = Object.assign({ Authorization: "Bearer " + cfg.token.trim() }, GH_HEADERS);
    var files = {};
    files[FILE_NAME] = { content: content };
    if (cfg.gistId && cfg.gistId.trim()) {
      var res = await request("https://api.github.com/gists/" + encodeURIComponent(cfg.gistId.trim()), {
        method: "PATCH", headers: headers,
        body: JSON.stringify({ description: "卡匣 · 账号卡包加密备份", files: files })
      });
      if (!res.ok) throw new Error("上传失败：" + await readError(res));
      return cfg.gistId.trim();
    }
    var created = await request("https://api.github.com/gists", {
      method: "POST", headers: headers,
      body: JSON.stringify({ description: "卡匣 · 账号卡包加密备份", public: false, files: files })
    });
    if (!created.ok) throw new Error("创建 Gist 失败：" + await readError(created));
    var data = await created.json();
    if (!data.id) throw new Error("创建 Gist 失败：返回中没有 id");
    return data.id;
  }

  async function githubDownload(cfg) {
    if (!cfg.token) throw new Error("请先填写 GitHub Token");
    if (!cfg.gistId || !cfg.gistId.trim()) throw new Error("请先填写 Gist ID（第一次上传后会自动生成）");
    var res = await request("https://api.github.com/gists/" + encodeURIComponent(cfg.gistId.trim()), {
      headers: { Authorization: "Bearer " + cfg.token.trim(), Accept: "application/vnd.github+json" }
    });
    if (!res.ok) throw new Error("读取 Gist 失败：" + await readError(res));
    var data = await res.json();
    var file = data.files && data.files[FILE_NAME];
    if (!file) throw new Error("这个 Gist 里没有 " + FILE_NAME);
    var text = file.content;
    if (file.truncated && file.raw_url) {
      var raw = await request(file.raw_url);
      if (!raw.ok) throw new Error("读取原始文件失败：" + await readError(raw));
      text = await raw.text();
    }
    try { return JSON.parse(text); }
    catch (e) { throw new Error("Gist 里的内容不是有效的 JSON"); }
  }

  // ── Gitee 仓库文件 ─────────────────────────────────────
  function giteeUrl(cfg) {
    if (!cfg.owner || !cfg.repo) throw new Error("请先填写 Gitee 用户名和仓库名");
    var path = (cfg.path || FILE_NAME).replace(/^\/+/, "");
    return "https://gitee.com/api/v5/repos/" + encodeURIComponent(cfg.owner.trim()) + "/" +
      encodeURIComponent(cfg.repo.trim()) + "/contents/" + path.split("/").map(encodeURIComponent).join("/");
  }

  async function giteeUpload(cfg, payload) {
    if (!cfg.token) throw new Error("请先填写 Gitee 令牌");
    var url = giteeUrl(cfg);
    var token = cfg.token.trim();
    var content = b64FromStr(JSON.stringify(payload, null, 2));
    var sha = null;
    var probe = await request(url + "?access_token=" + encodeURIComponent(token));
    if (probe.ok) {
      try { sha = (await probe.json()).sha || null; } catch (e) {}
    } else if (probe.status !== 404) {
      throw new Error("读取仓库失败：" + await readError(probe));
    }
    var body = {
      access_token: token,
      content: content,
      message: "cardcase sync " + new Date().toISOString().slice(0, 19).replace("T", " ")
    };
    if (sha) body.sha = sha;
    var res = await request(url, {
      method: sha ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    if (!res.ok) throw new Error("上传失败：" + await readError(res));
  }

  async function giteeDownload(cfg) {
    if (!cfg.token) throw new Error("请先填写 Gitee 令牌");
    var url = giteeUrl(cfg);
    var res = await request(url + "?access_token=" + encodeURIComponent(cfg.token.trim()));
    if (!res.ok) throw new Error("读取仓库文件失败：" + await readError(res));
    var j = await res.json();
    if (!j || !j.content) throw new Error("仓库里没有找到同步文件");
    try { return JSON.parse(strFromB64(j.content)); }
    catch (e) { throw new Error("同步文件不是有效的 JSON"); }
  }

  // ── 本地文件 ───────────────────────────────────────────
  function downloadText(filename, text, mime) {
    var blob = new Blob([text], { type: mime || "application/json;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 500);
  }

  function readFileText(file) {
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onload = function () { resolve(String(fr.result || "")); };
      fr.onerror = function () { reject(new Error("文件读取失败")); };
      fr.readAsText(file);
    });
  }

  CC.sync = {
    FILE_NAME: FILE_NAME,
    githubUpload: githubUpload,
    githubDownload: githubDownload,
    giteeUpload: giteeUpload,
    giteeDownload: giteeDownload,
    downloadText: downloadText,
    readFileText: readFileText
  };
})();
