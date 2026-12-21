/* 卡匣 · 网格 ↔ 列表丝滑重排（Grid-to-List Layout Morph）
 * 移植自 stringers.io / motion/code/expo/grid-to-list-layout-morph.tsx。
 * 弹簧、时序、缓动参数与参考逐项一致；不引入任何新依赖。
 *
 * 参考参数出处（ref.tsx）：
 *   L48-L55   FLIGHT / CONTROL / PRESS / STAGGER / HALF_CYCLE / FIRST_FIRE / USER_PAUSE
 *   L100-L127 buildGeo：网格槽位与列表槽位
 *   L255-L264 sizeAt：几何插值（含圆角 17→13）
 *   L294-L304 Cover.outer：飞行弧线 / 旋转 / 缩放 / 按压
 *   L436-L449 MorphText：文字呼吸与淡出
 *   L655-L666 setMode：modeP 用 CONTROL，条目按 order 错峰 FLIGHT
 *   L688-L733 stageGesture：按压 PRESS、>36px 滑动切模式
 *   L562-L572 ModeSwitch：滑块 translateX(modeP*SEG_W)、图标 0.42+0.54a / 0.9+0.1a
 */
(function () {
  var CC = window.CC = window.CC || {};

  // ── 参考参数（原样保留，禁止改动）───────────────────────────────
  // SwiftUI spring(response, dampingFraction) → stiffness = (2π/r)², damping = 4πζ/r
  var FLIGHT  = { mass: 1, stiffness: 102.7, damping: 15.0 };
  var CONTROL = { mass: 1, stiffness: 246.7, damping: 25.1 };
  var PRESS   = { mass: 1, stiffness: 584,  damping: 33.8 };
  var STAGGER = 55;      // ms，逐卡错峰
  var HALF_CYCLE = 2600; // 自动循环半周期（full loop = 5.2s），默认关闭时仅保留
  var FIRST_FIRE = 1700; // 首次自动触发延时
  var USER_PAUSE = 4000; // 用户交互后暂停自动循环
  var SEG_W = 38;        // 模式开关滑块行程
  var DEG = Math.PI / 180;
  var RATE = 240;        // 定步长积分（与 glassbar / walletfan 一致）
  var MAX_DT = 0.1;
  var STAGGER_CAP = 8;   // 仅对超过 8 条的列表限流错峰，参数本身仍是 55ms，避免 N×55ms 过长
  var EPS = 0.0008;

  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  // sizeAt(g,l,t) —— 参考 L255
  function sizeAt(g, l, t) {
    return {
      x: g.x + (l.x - g.x) * t,
      y: g.y + (l.y - g.y) * t,
      w: Math.max(8, g.w + (l.w - g.w) * t),
      h: Math.max(8, g.h + (l.h - g.h) * t),
      r: 17 + (13 - 17) * t
    };
  }

  // 与 reanimated withSpring({mass,stiffness,damping}) 相同物理量的解析解。
  // 过阻尼 / 临界 / 欠阻尼三分支，按经过时间直接求值，避免逐帧漂移。
  function Spring(cfg) {
    this.m = cfg.mass; this.k = cfg.stiffness; this.c = cfg.damping;
    this.x = 0; this.v = 0; this.target = 0;
    this.x0 = 0; this.v0 = 0; this.t0 = 0; this.delay = 0;
    this.w0 = Math.sqrt(this.k / this.m);
    this.zeta = this.c / (2 * Math.sqrt(this.k * this.m));
  }
  Spring.prototype.to = function (target, delay, now) {
    this.x0 = this.x; this.v0 = this.v; this.target = target;
    this.t0 = now; this.delay = delay || 0;
  };
  Spring.prototype.step = function (now) {
    var elapsed = (now - this.t0 - this.delay) / 1000;
    if (elapsed < 0) { this.x = this.x0; this.v = 0; return false; }
    var y0 = this.x0 - this.target, v0 = this.v0;
    var w = this.w0, z = this.zeta, y, v;
    if (z < 1) {
      var wd = w * Math.sqrt(1 - z * z), e = Math.exp(-z * w * elapsed);
      var A = y0, B = (v0 + z * w * y0) / wd;
      var cs = Math.cos(wd * elapsed), sn = Math.sin(wd * elapsed);
      y = e * (A * cs + B * sn);
      v = e * ((B * wd - z * w * A) * cs + (-A * wd - z * w * B) * sn);
    } else if (z === 1) {
      var e1 = Math.exp(-w * elapsed), C = y0, D = v0 + w * y0;
      y = (C + D * elapsed) * e1;
      v = (D - w * (C + D * elapsed)) * e1;
    } else {
      var a = w * Math.sqrt(z * z - 1);
      var r1 = -z * w + a, r2 = -z * w - a;
      var c2 = (v0 - r1 * y0) / (r2 - r1), c1 = y0 - c2;
      var e1r = Math.exp(r1 * elapsed), e2r = Math.exp(r2 * elapsed);
      y = c1 * e1r + c2 * e2r;
      v = c1 * r1 * e1r + c2 * r2 * e2r;
    }
    this.x = this.target + y; this.v = v;
    return Math.abs(y) < EPS && Math.abs(v) < EPS * 60;
  };

  // ── 控制器 ─────────────────────────────────────────────────────
  function Controller(opts) {
    opts = opts || {};
    this.container = null;
    this.selector = ".acct-row";
    this.cards = [];
    this.modeSpring = new Spring(CONTROL); // 0 = 网格, 1 = 列表
    this.mode = opts.mode === "grid" ? 0 : 1;
    this.modeSpring.x = this.modeSpring.target = this.mode;
    this.animating = false;
    this.auto = !!opts.auto; // 默认关闭自动演示（沿用用户对卡包动效的偏好）
    this.nextFire = Date.now() + FIRST_FIRE;
    this.onMode = opts.onMode || null;
    this.switchEl = null;
    this.thumbEl = null;
    this.gridBtn = null;
    this.listBtn = null;
    this._last = 0;
    this._raf = 0;
    this._pressCard = null;
    this._pointer = null;
    this._bound = false;
    this._tick = this._tick.bind(this);
    this._onDown = this._onDown.bind(this);
    this._onUp = this._onUp.bind(this);
    this._onResize = this._onResize.bind(this);
    if (this.auto) this._startLoop();
  }

  Controller.prototype.attach = function (container, selector) {
    if (!container) return;
    if (this.container && this.container !== container && this._bound) {
      this.container.removeEventListener("pointerdown", this._onDown);
      this._bound = false;
    }
    this.container = container;
    if (selector) this.selector = selector;
    var nodes = Array.prototype.slice.call(container.querySelectorAll(this.selector));
    var old = this.cards;
    var self = this;
    this.cards = nodes.map(function (el, i) {
      var keep = old[i] || {};
      var p = keep.p || new Spring(FLIGHT);
      var press = keep.press || new Spring(PRESS);
      if (!keep.p) { p.x = p.target = self.mode; }
      return {
        el: el, p: p, press: press,
        from: keep.to || null, to: null, cur: keep.cur || null,
        name: el.querySelector(".acct-name"),
        meta: el.querySelector(".acct-meta"),
        ico: el.querySelector(".site-ico"),
        dir: i % 2 === 0 ? 1 : -1
      };
    });
    this._measure(true);
    this._applyStatic();
    if (!this._bound) {
      container.addEventListener("pointerdown", this._onDown);
      window.addEventListener("pointerup", this._onUp);
      window.addEventListener("pointercancel", this._onUp);
      window.addEventListener("resize", this._onResize);
      this._bound = true;
    }
    this._bindSwitch();
  };

  Controller.prototype.setSwitch = function (el) {
    this.switchEl = el;
    if (!el) return;
    this.thumbEl = el.querySelector(".lm-thumb");
    this.gridBtn = el.querySelector("[data-mode='grid']");
    this.listBtn = el.querySelector("[data-mode='list']");
    this._bindSwitch();
    this._applyStatic();
  };

  Controller.prototype._bindSwitch = function () {
    var self = this;
    if (!this.switchEl || this.switchEl._lmBound) return;
    this.switchEl._lmBound = true;
    this.switchEl.addEventListener("click", function (e) {
      var b = e.target.closest("[data-mode]");
      if (!b) return;
      self.userTouched();
      self.setMode(b.getAttribute("data-mode") === "list" ? 1 : 0);
    });
    // 参考 L574-588：pan 超过 8px 时按方向切换
    var sx = 0, moved = false;
    this.switchEl.addEventListener("pointerdown", function (e) { sx = e.clientX; moved = false; });
    this.switchEl.addEventListener("pointermove", function (e) {
      if (Math.abs(e.clientX - sx) > 8) moved = true;
    });
    this.switchEl.addEventListener("pointerup", function (e) {
      var dx = e.clientX - sx;
      if (Math.abs(dx) <= 8) return;
      self.userTouched();
      self.setMode(dx > 0 ? 1 : 0);
      e.preventDefault();
    });
  };

  // 测量两种布局的槽位（对应参考 buildGeo，但基于真实 DOM，兼容任意条目数）
  Controller.prototype._measure = function (reset) {
    var c = this.container;
    if (!c) return;
    var box = c.getBoundingClientRect();
    var wasGrid = c.classList.contains("is-grid");
    // 先确保按目标模式布局测量，避免动画中途读到绝对定位坐标
    var cards = this.cards;
    var saved = cards.map(function (card) { return card.el.style.cssText; });
    for (var i = 0; i < cards.length; i++) cards[i].el.style.cssText = "";
    c.classList.toggle("is-grid", this.mode === 0);
    void c.offsetHeight;
    var to = cards.map(function (card) {
      var r = card.el.getBoundingClientRect();
      return { x: r.left - box.left, y: r.top - box.top, w: r.width, h: r.height };
    });
    // 恢复目标布局（测量后本来就该保持目标模式）
    void c.offsetHeight;
    var from = cards.map(function (card, i) {
      if (reset || !card.cur) return to[i];
      return card.cur;
    });
    cards.forEach(function (card, i) {
      card.to = to[i];
      if (reset || !card.from) card.from = from[i];
      card.cur = to[i];
    });
    void wasGrid;
    void saved;
  };

  Controller.prototype._applyStatic = function () {
    var t = clamp01(this.modeSpring.x);
    if (this.thumbEl) this.thumbEl.style.transform = "translateX(" + (t * SEG_W).toFixed(2) + "px)";
    if (this.gridBtn) {
      var a = 1 - t;
      this.gridBtn.style.opacity = (0.42 + 0.54 * a).toFixed(3);
      this.gridBtn.style.transform = "scale(" + (0.9 + 0.1 * a).toFixed(3) + ")";
    }
    if (this.listBtn) {
      var b = t;
      this.listBtn.style.opacity = (0.42 + 0.54 * b).toFixed(3);
      this.listBtn.style.transform = "scale(" + (0.9 + 0.1 * b).toFixed(3) + ")";
    }
  };

  Controller.prototype._setAbsolute = function (on) {
    var c = this.container;
    if (!c) return;
    if (on) {
      c.style.position = "relative";
      var maxB = 0;
      this.cards.forEach(function (card) {
        var f = card.cur || card.to;
        if (f) maxB = Math.max(maxB, f.y + f.h);
        var s = card.el.style;
        s.position = "absolute";
        s.left = "0px"; s.top = "0px"; s.margin = "0";
        s.transformOrigin = "50% 50%";
        s.willChange = "transform, width, height";
      });
      c.style.height = Math.ceil(maxB + 8) + "px";
    } else {
      this.cards.forEach(function (card) {
        var s = card.el.style;
        s.position = ""; s.left = ""; s.top = ""; s.margin = "";
        s.width = ""; s.height = ""; s.borderRadius = "";
        s.transform = ""; s.transformOrigin = ""; s.willChange = "";
        if (card.name) { card.name.style.opacity = ""; card.name.style.textShadow = ""; }
        if (card.meta) { card.meta.style.opacity = ""; card.meta.style.textShadow = ""; }
      });
      c.style.height = "";
      c.style.position = "";
    }
  };

  Controller.prototype.setMode = function (target) {
    target = target === 1 || target === "list" ? 1 : 0;
    if (target === this.mode) return;
    var now = performance.now();
    // 中断保护：把当前可见帧作为新起点（参考 setMode 的错峰方向）
    if (this.animating) {
      this.cards.forEach(function (card) { card.from = card.cur || card.to; });
    }
    this.mode = target;
    this.modeSpring.to(target, 0, now);
    var order = target === 1 ? [0, 1, 2, 3] : [3, 2, 1, 0]; // 参考 L660
    var n = this.cards.length;
    for (var i = 0; i < n; i++) {
      var k = n <= 4 ? (order.indexOf(i) >= 0 ? order.indexOf(i) : i) : Math.min(i, STAGGER_CAP);
      if (target === 0 && n > 4) k = Math.min(n - 1 - i, STAGGER_CAP);
      this.cards[i].p.to(target, k * STAGGER, now);
    }
    this._measure(false);
    this._setAbsolute(true);
    this._draw();
    this.animating = true;
    if (this.onMode) this.onMode(target === 1 ? "list" : "grid");
    if (!this._raf) { this._last = now; this._raf = requestAnimationFrame(this._tick); }
  };

  Controller.prototype.userTouched = function () {
    if (!this.auto) return;
    this.nextFire = Date.now() + USER_PAUSE;
  };

  Controller.prototype._startLoop = function () {
    var self = this;
    this._loopId = setInterval(function () {
      if (Date.now() >= self.nextFire) {
        self.nextFire = Date.now() + HALF_CYCLE;
        self.setMode(self.mode === 1 ? 0 : 1);
      }
    }, 80);
  };

  Controller.prototype._onDown = function (e) {
    // 列表模式下让位给原生拖拽排序；只有网格模式接管按压与滑动切模式
    if (this.mode === 1) return;
    var el = e.target.closest && e.target.closest(this.selector);
    if (!el || e.target.closest("button,a,input")) return;
    this._pointer = { x: e.clientX, y: e.clientY, id: e.pointerId };
    for (var i = 0; i < this.cards.length; i++) {
      if (this.cards[i].el === el) {
        this._pressCard = this.cards[i];
        this._pressCard.press.to(1, 0, performance.now()); // 参考 L711 withSpring(1, PRESS)
        break;
      }
    }
    if (!this.animating) {
      this._setAbsolute(true);
      this._draw();
      this.animating = true;
      if (!this._raf) { this._last = performance.now(); this._raf = requestAnimationFrame(this._tick); }
    }
  };

  Controller.prototype._onUp = function (e) {
    var now = performance.now();
    if (this._pressCard) { this._pressCard.press.to(0, 0, now); this._pressCard = null; }
    if (!this._pointer) return;
    var pt = this._pointer; this._pointer = null;
    var dx = e.clientX - pt.x, dy = e.clientY - pt.y;
    if (Math.abs(dx) > 36 || Math.abs(dy) > 36) { // 参考 L716 >36px 切模式
      this.userTouched();
      this.setMode(this.mode === 1 ? 0 : 1);
    }
  };

  Controller.prototype._onResize = function () {
    if (this.animating || !this.container) return;
    this._measure(true);
    this._draw();
  };

  Controller.prototype._tick = function (now) {
    this._raf = 0;
    var dt = Math.min(MAX_DT, (now - this._last) / 1000);
    void dt; void RATE;
    // 解析解弹簧按当前时刻直接求值（等价于 240Hz 定步长积分），无逐帧漂移
    var settled = this.modeSpring.step(now);
    this._applyStatic();
    for (var i = 0; i < this.cards.length; i++) {
      var card = this.cards[i];
      if (!card.p.step(now)) settled = false;
      if (!card.press.step(now)) settled = false;
    }
    this._draw();
    if (!settled) { this._last = now; this._raf = requestAnimationFrame(this._tick); }
    else {
      this.animating = false;
      this._setAbsolute(false);
      this._measure(true);
    }
  };

  Controller.prototype._draw = function () {
    var modeT = clamp01(this.modeSpring.x);
    for (var i = 0; i < this.cards.length; i++) {
      var card = this.cards[i];
      var t = clamp01(card.p.x);
      var s = Math.sin(Math.PI * t);                 // sin(πt) 飞行弧线（参考 L296 / L438）
      var f = sizeAt(card.from || card.to, card.to, t);
      var k = card.press.x;
      var tx = card.dir * 15 * s;
      var ty = -7 * s;
      var rot = card.dir * 3.2 * s * DEG;
      var scale = (1 + 0.05 * s) * (1 - 0.06 * k);   // 参考 L302
      var st = card.el.style;
      st.width = f.w.toFixed(2) + "px";
      st.height = f.h.toFixed(2) + "px";
      st.borderRadius = f.r.toFixed(2) + "px";
      st.transform = "translate3d(" + (f.x + tx).toFixed(2) + "px," + (f.y + ty).toFixed(2) + "px,0) rotate(" + rot.toFixed(4) + "rad) scale(" + scale.toFixed(4) + ")";
      card.cur = f;
      var breath = Math.min(1, Math.abs(s));
      var inSettle = Math.abs(t - this.mode) < 0.001;
      var textOp = (1 - 0.42 * breath) * (1 - 0.3 * k); // 参考 L445（dimOnPress=0.3）
      var shadow = (3.2 * breath).toFixed(2) + "px";
      if (card.name) {
        card.name.style.opacity = inSettle ? "" : textOp.toFixed(3);
        card.name.style.textShadow = inSettle ? "" : "0 0 " + shadow + " rgba(255,255,255,.7)";
      }
      if (card.meta) {
        card.meta.style.opacity = inSettle ? "" : textOp.toFixed(3);
        card.meta.style.textShadow = inSettle ? "" : "0 0 " + shadow + " rgba(255,255,255,.4)";
      }
    }
    void modeT;
  };

  Controller.prototype.detach = function () {
    if (this._loopId) { clearInterval(this._loopId); this._loopId = null; }
    if (this._raf) cancelAnimationFrame(this._raf);
    if (this.container && this._bound) {
      this.container.removeEventListener("pointerdown", this._onDown);
      window.removeEventListener("pointerup", this._onUp);
      window.removeEventListener("pointercancel", this._onUp);
      window.removeEventListener("resize", this._onResize);
      this._bound = false;
    }
  };

  CC.layoutmorph = {
    init: function (opts) { return new Controller(opts); },
    FLIGHT: FLIGHT, CONTROL: CONTROL, PRESS: PRESS,
    STAGGER: STAGGER, HALF_CYCLE: HALF_CYCLE, FIRST_FIRE: FIRST_FIRE, USER_PAUSE: USER_PAUSE
  };
})();
