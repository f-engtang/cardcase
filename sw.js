/* 卡匣 · Service Worker：静态资源离线缓存（stale-while-revalidate） */
var VERSION = "cardcase-v1.3.23";
var FAV_CACHE = "cardcase-favicons-v1"; // 站点图标长期缓存：独立于版本，升级不清除
var FAV_HOST = "icons.duckduckgo.com";
var ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./assets/css/app.css",
  "./assets/js/sites.js",
  "./assets/js/brandlogos.js",
  "./assets/js/crypto.js",
  "./assets/js/store.js",
  "./assets/js/sync.js",
  "./assets/js/glassbar.js",
  "./assets/js/walletfan.js",
  "./assets/js/layoutmorph.js",
  "./assets/js/app.js",
  "./icons/icon.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(VERSION).then(function (cache) {
      // cache: "reload" 强制绕过浏览器 HTTP 缓存（Pages 资源有 max-age=600），
      // 避免新版本 SW 安装时把旧版 JS/CSS 又缓存进来
      return cache.addAll(ASSETS.map(function (u) {
        return new Request(u, { cache: "reload" });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== VERSION && k !== FAV_CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) {
    // 站点图标：缓存优先，首次拉取后长期保存，后续直接命中缓存（离线也可用）
    if (url.hostname === FAV_HOST) {
      e.respondWith(
        caches.open(FAV_CACHE).then(function (cache) {
          return cache.match(req).then(function (hit) {
            if (hit) return hit;
            return fetch(req).then(function (res) {
              if (res && (res.ok || res.type === "opaque")) cache.put(req, res.clone());
              return res;
            }).catch(function () {
              return hit || Response.error();
            });
          });
        })
      );
    }
    return; // 其它跨域请求（同步 API 等）直接放行
  }

  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (hit) {
      if (hit) {
        // 后台静默更新
        fetch(req, { cache: "no-cache" }).then(function (res) {
          if (res && res.ok) caches.open(VERSION).then(function (c) { c.put(req, res.clone()); });
        }).catch(function () {});
        return hit;
      }
      return fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(VERSION).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () {
        return caches.match("./index.html");
      });
    })
  );
});
