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
 *
 * 语义对齐（关键）：弹簧 p 恒为 0=网格、1=列表（与参考一致），
 * 几何插值恒为 sizeAt(网格帧, 列表帧, p)——两种布局的槽位是静态的，
 * 动画只由 p 驱动，切换方向、中断都自然连续，不会出现反向飞行。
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
  var STAGGER_CAP = 3;   // 大列表错峰档位上限：参考只有 4 张卡，最大等待即 3×55=165ms，大列表保持同一上限
  var EPS = 0.0008;

  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  // sizeAt(g,l,t) —— 参考 L255：g=网格帧, l=列表帧, t=飞行进度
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
    this._suppressClick = 0;
    this._bound = false;
    this._tick = this._tick.bind(this);
    this._onDown = this._onDown.bind(this);
    this._onUp = this._onUp.bind(this);
    this._onMove = this._onMove.bind(this);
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
    var self = this;
    this.cards = nodes.map(function (el, i) {
      return {
        el: el, p: new Spring(FLIGHT), press: new Spring(PRESS),
        gf: null, lf: null, cur: null,
        name: el.querySelector(".acct-name"),
        meta: el.querySelector(".acct-meta"),
        dir: i % 2 === 0 ? 1 : -1
      };
    });
    this.cards.forEach(function (card) {
      card.p.x = card.p.target = self.mode;
    });
    this._measure();
    this._applyStatic();
    if (!this._bound) {
      container.addEventListener("pointerdown", this._onDown);
      window.addEventListener("pointermove", this._onMove, { passive: true });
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
      // pan 已触发过切换时抑制紧随的 click（同一手势只切一次）
      if (Date.now() < self._suppressClick) return;
      var b = e.target.closest("[data-mode]");
      if (!b) return;
      self.userTouched();
      self.setMode(b.getAttribute("data-mode") === "list" ? 1 : 0);
    });
    // 参考 L574-588：pan 超过 8px 时按方向切换
    var sx = 0;
    this.switchEl.addEventListener("pointerdown", function (e) { sx = e.clientX; });
    this.switchEl.addEventListener("pointerup", function (e) {
      var dx = e.clientX - sx;
      if (Math.abs(dx) <= 8) return;
      self._suppressClick = Date.now() + 400;
      self.userTouched();
      self.setMode(dx > 0 ? 1 : 0);
      e.preventDefault();
    });
  };

  // 一次测出两种布局的槽位（对应参考 buildGeo，但基于真实 DOM，兼容任意条目数）
  Controller.prototype._measure = function () {
    var c = this.container;
    if (!c) return;
    var box = c.getBoundingClientRect();
    var cards = this.cards;
    for (var i = 0; i < cards.length; i++) cards[i].el.style.cssText = "";
    c.style.height = "";
    // 列表帧
    c.classList.remove("is-grid");
    void c.offsetHeight;
    var lf = cards.map(function (card) {
      var r = card.el.getBoundingClientRect();
      return { x: r.left - box.left, y: r.top - box.top, w: r.width, h: r.height };
    });
    // 网格帧
    c.classList.add("is-grid");
    void c.offsetHeight;
    var gf = cards.map(function (card) {
      var r = card.el.getBoundingClientRect();
      return { x: r.left - box.left, y: r.top - box.top, w: r.width, h: r.height };
    });
    // 保持当前模式
    c.classList.toggle("is-grid", this.mode === 0);
    var maxB = 0;
    cards.forEach(function (card, i) {
      card.lf = lf[i]; card.gf = gf[i];
      card.cur = sizeAt(card.gf, card.lf, card.p.x);
      maxB = Math.max(maxB, lf[i].y + lf[i].h, gf[i].y + gf[i].h);
    });
    this._stageH = Math.ceil(maxB + 8);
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
      c.style.height = (this._stageH || "") + "px";
      this.cards.forEach(function (card) {
        var s = card.el.style;
        s.position = "absolute";
        s.left = "0px"; s.top = "0px"; s.margin = "0";
        s.transformOrigin = "50% 50%";
        s.willChange = "transform, width, height";
      });
    } else {
      this.cards.forEach(function (card) {
        var s = card.el.style;
        s.position = ""; s.left = ""; s.top = ""; s.margin = "";
        s.width = ""; s.height = ""; s.borderRadius = "";
        s.transform = ""; s.transformOrigin = ""; s.willChange = "";
        card._sig = null;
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
    this.mode = target;
    this.modeSpring.to(target, 0, now);
    var order = target === 1 ? [0, 1, 2, 3] : [3, 2, 1, 0]; // 参考 L660
    var n = this.cards.length;
    // 大列表适配（参考只有 4 张卡）：视口外的卡片直接落到目标帧，不参与错峰与逐帧更新，
    // 既让可见卡片立即起步（无空等），也避免 100+ 卡片每帧全量写样式拖慢动画。
    var box = this.container ? this.container.getBoundingClientRect() : null;
    var vh = window.innerHeight || 800;
    var vTop = -vh * 0.5 - (box ? box.top : 0);
    var vBot = vh * 1.5 - (box ? box.top : 0);
    // 找到首个真正在屏幕内的卡片：按“切换前用户看到的布局”判定（滚到列表中段时屏幕内卡片也能 0 延迟起步）
    var firstVis = -1;
    if (box) {
      var visTop = -box.top, visBot = vh - box.top;
      var src = target === 1 ? "gf" : "lf"; // 当前（动画起点）布局帧
      for (var f = 0; f < n; f++) {
        var fr = this.cards[f][src];
        if (fr.y + fr.h >= visTop && fr.y <= visBot) { firstVis = f; break; }
      }
    }
    for (var i = 0; i < n; i++) {
      var card = this.cards[i];
      var gf = card.gf, lf = card.lf;
      var farTop = Math.max(gf.y + gf.h, lf.y + lf.h) < vTop;
      var farBot = Math.min(gf.y, lf.y) > vBot;
      if (!box || farTop || farBot) {
        card.p.to(target, 0, now);
        card.p.x = target; card.p.v = 0; card.p.x0 = target; card.p.v0 = 0;
        continue;
      }
      var k;
      if (n <= 4) k = order.indexOf(i) >= 0 ? order.indexOf(i) : i; // 参考顺序 [0,1,2,3] / [3,2,1,0]
      else k = Math.min(Math.max(0, i - (firstVis < 0 ? 0 : firstVis)), STAGGER_CAP); // 大列表可见区顶部优先
      card.p.to(target, k * STAGGER, now);
    }
    this._setAbsolute(true);
    // 流式布局类随模式切换（动画中卡片已绝对定位，不受影响；settle 回流即为目标布局）
    if (this.container) this.container.classList.toggle("is-grid", target === 0);
    this._draw(true);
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
    var touch = e.pointerType === "touch" || e.pointerType === "pen";
    this._pointer = { x: e.clientX, y: e.clientY, id: e.pointerId };
    // 触摸不抢按压与绝对定位：页面滚动经过卡片时不触发整表重排，避免掉帧与误切
    if (touch) return;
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

  Controller.prototype._onMove = function (e) {
    var pt = this._pointer;
    if (!pt || e.pointerId !== pt.id) return;
    var dx = e.clientX - pt.x, dy = e.clientY - pt.y;
    // 参考 L716 的 >36px 滑动切模式：仅认明显横向滑动（|dx|>|dy|*1.5），竖向页面滚动绝不触发
    if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      this._pointer = null;
      if (this._pressCard) { this._pressCard.press.to(0, 0, performance.now()); this._pressCard = null; }
      this.userTouched();
      this.setMode(this.mode === 1 ? 0 : 1);
    }
  };

  Controller.prototype._onUp = function (e) {
    var now = performance.now();
    if (this._pressCard) { this._pressCard.press.to(0, 0, now); this._pressCard = null; }
    if (this._pointer && (e.pointerId === undefined || e.pointerId === this._pointer.id)) this._pointer = null;
  };

  Controller.prototype._onResize = function () {
    if (this.animating || !this.container) return;
    this._measure();
    this._draw();
  };

  Controller.prototype._tick = function (now) {
    this._raf = 0;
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
    }
  };

  Controller.prototype._draw = function (force) {
    for (var i = 0; i < this.cards.length; i++) {
      var card = this.cards[i];
      var t = clamp01(card.p.x);
      var k = card.press.x;
      // 状态未变的卡片跳过样式写入（大列表下显著减少每帧 DOM 写）
      var sig = t.toFixed(5) + "|" + k.toFixed(5);
      if (!force && card._sig === sig) continue;
      card._sig = sig;
      var s = Math.sin(Math.PI * t);                 // sin(πt) 飞行弧线（参考 L296 / L438）
      var f = sizeAt(card.gf, card.lf, t);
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
  };

  Controller.prototype.detach = function () {
    if (this._loopId) { clearInterval(this._loopId); this._loopId = null; }
    if (this._raf) cancelAnimationFrame(this._raf);
    if (this.container && this._bound) {
      this.container.removeEventListener("pointerdown", this._onDown);
      window.removeEventListener("pointermove", this._onMove);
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
