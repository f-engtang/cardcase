/* 卡匣 · 端侧加密：PBKDF2-SHA256 派生 + AES-256-GCM，全部在浏览器本地完成 */
window.CC = window.CC || {};

(function () {
  var enc = new TextEncoder();
  var dec = new TextDecoder();

  function b64(buf) {
    var b = new Uint8Array(buf), s = "";
    for (var i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
    return btoa(s);
  }
  function unb64(str) {
    var s = atob(str), b = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
    return b;
  }
  function subtle() {
    if (!window.crypto || !window.crypto.subtle) {
      throw new Error("当前环境不支持 WebCrypto，请通过 https 或 localhost 打开");
    }
    return window.crypto.subtle;
  }
  async function deriveKey(password, salt, iterations) {
    var c = subtle();
    var base = await c.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveKey"]);
    return c.deriveKey(
      { name: "PBKDF2", salt: salt, iterations: iterations, hash: "SHA-256" },
      base,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"]
    );
  }

  async function encrypt(obj, password) {
    if (!password || password.length < 6) throw new Error("同步密码至少 6 位");
    var c = subtle();
    var salt = crypto.getRandomValues(new Uint8Array(16));
    var iv = crypto.getRandomValues(new Uint8Array(12));
    var iter = 210000;
    var key = await deriveKey(password, salt, iter);
    var data = enc.encode(JSON.stringify(obj));
    var ct = await c.encrypt({ name: "AES-GCM", iv: iv }, key, data);
    return {
      app: "cardcase",
      v: 1,
      alg: "AES-256-GCM",
      kdf: "PBKDF2-SHA256",
      iter: iter,
      salt: b64(salt),
      iv: b64(iv),
      ct: b64(ct),
      updatedAt: Date.now()
    };
  }

  async function decrypt(payload, password) {
    if (!payload || payload.v !== 1 || !payload.ct) throw new Error("不是有效的卡匣加密备份");
    if (!password) throw new Error("请输入同步密码");
    var c = subtle();
    var key = await deriveKey(password, unb64(payload.salt), payload.iter || 210000);
    var pt;
    try {
      pt = await c.decrypt({ name: "AES-GCM", iv: unb64(payload.iv) }, key, unb64(payload.ct));
    } catch (e) {
      throw new Error("密码不对，或者数据已损坏");
    }
    var obj = JSON.parse(dec.decode(pt));
    if (!obj || !Array.isArray(obj.identities) || !Array.isArray(obj.accounts)) {
      throw new Error("解密成功，但内容不是卡匣数据");
    }
    return obj;
  }

  CC.crypto = { encrypt: encrypt, decrypt: decrypt };
})();
