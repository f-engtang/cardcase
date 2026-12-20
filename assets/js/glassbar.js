/* 卡匣 · 液态玻璃悬浮底栏（Liquid Glass Floating Tab Bar）
   移植自 SwiftUI 参考实现：
   https://stringers.io/motion/code/swiftui/liquid-glass-floating-tabbar.swift
   完整保留其弹簧、时序与缓动参数：
   - SpringMass 精确解（单位质量、常力区间），240Hz 定步长（60fps × ticksPerFrame 4）
   - center / press / rise / strain / scroll / button / drawer 七组弹簧的 (ω, ζ)
   - 按下保持 65ms、松手抬升 95ms、选页反向窗口 0.079s、拖拽阈值 3px、速度投影 0.032
   - ramp = smoothstep(t) = cubic-bezier(1/3, 0, 2/3, 1)
   - LensGeometry / Dock / TabMark / PlusButton / Actions 的形变与错峰公式
   舞台坐标与参考一致：324×206，底栏玻璃 230×60，节距 55，加号圆心 (282, 176)。 */
window.CC = window.CC || {};

(function () {
  function limit(x, lo, hi) {
    if (lo == null) lo = 0;
    if (hi == null) hi = 1;
    return Math.min(hi, Math.max(lo, x));
  }
  function ramp(x) { var t = limit(x); return t * t * (3 - 2 * t); }
  function rgba(c, a) { return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + limit(a).toFixed(3) + ")"; }
  function hexToRgb(hex) {
    var h = String(hex || "").trim().replace("#", "");
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    if (h.length !== 6) return [108, 140, 255];
    var n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  // ── 度量（参考的 324pt 舞台，纵向平移 -528 使抽屉顶边落在 y=0）──────
  var METRICS = {
    stageW: 324,
    stageH: 206,
    rail: { x: 12, y: 146, w: 230, h: 60 },   // 参考 y=674 → 674-528=146；midY=176
    plus: { x: 282, y: 176 },
    pitch: 55,
    first: 44.5,
    drawer: { x: 12, y: 0, w: 230, h: 206 },
    tab: function (i) { return METRICS.first + i * METRICS.pitch; },
    index: function (x) { return (x - METRICS.first) / METRICS.pitch; },
    tile: function (i) {
      return {
        x: METRICS.drawer.x + METRICS.drawer.w / 2 + (i % 4 - (i >= 8 ? 1 : 1.5)) * 53,
        y: METRICS.drawer.y + 42 + Math.floor(i / 4) * 61
      };
    }
  };

  // ── 弹簧与运动状态（对应参考的 SpringMass / Motion）─────────────
  function SpringMass() { this.x = 0; this.v = 0; }
  // Exact unit-mass solution over a short interval of constant forcing.
  // w is angular frequency, z is the damping ratio (all modes underdamped).
  SpringMass.prototype.track = function (goal, w, z, dt) {
    var d = this.x - goal;
    if (Math.abs(d) < 0.0006 && Math.abs(this.v) < 0.016) {
      if (this.x !== goal || this.v !== 0) { this.x = goal; this.v = 0; return true; }
      return false;
    }
    var a = w * z;
    var b = w * Math.sqrt(1 - z * z);
    var decay = Math.exp(-a * dt);
    var c = Math.cos(b * dt);
    var s = Math.sin(b * dt) / b;
    this.x = goal + decay * (d * c + (this.v + a * d) * s);
    this.v = decay * (this.v * c - (this.v * a + w * w * d) * s);
    return true;
  };

  function Motion() {
    this.center = new SpringMass();
    this.rise = new SpringMass();
    this.strain = new SpringMass();
    this.scroll = new SpringMass();
    this.press = new SpringMass();
    this.drawer = new SpringMass();
    this.button = new SpringMass();
    this.page = 0;
    this.previous = 0;
    this.age = 1;
    this.tile = null;
  }
  Motion.prototype.drift = function () { return limit(this.scroll.x, -3, 52); };
  Motion.prototype.pageMix = function () { return ramp((this.age - 0.046) / 0.085); };
  Motion.prototype.reveal = function () { return limit(this.drawer.x); };
  Motion.prototype.select = function (next) {
    if (this.page === next) return;
    // Reversing before the title switch keeps the visible title on screen.
    if (this.age < 0.079 && this.previous === next) {
      this.page = next;
      this.age = 0.079 + 0.13 * (1 - this.age / 0.079);
      return;
    }
    if (this.age > 0.09) this.previous = this.page;
    this.page = next;
    this.age = 0;
  };

  // ── 驱动（对应参考的 Driver；参考里的自动演示循环属于展示壳，不移植）──
  function Driver(opts) {
    this.contact = "none";
    this.motion = new Motion();
    this.last = null;
    this.rate = 60 * 4; // 参考 ticksPerFrame = 4
    this.remainder = 0;
    this.finger = 0;
    this.open = false;
    this.dragged = false;
    this.drawerPull = null;
    this.buttonInside = false;
    this.held = 0;
    this.releaseLift = 0;
    this.releaseTime = 1;
    this.tileCount = 0;
    this.onSelect = opts && opts.onSelect;
    this.onTile = opts && opts.onTile;
  }

  Driver.prototype.step = function (h) {
    var motion = this.motion;
    var height = 0;
    var load = 0;
    var target = motion.page;
    var tracking = false;
    var moved = false;
    if (motion.age < 1) { motion.age = Math.min(1, motion.age + h); moved = true; }

    if (this.contact === "rail") {
      this.held += h;
      load = this.held < 0.065 ? 1 : 0;
      height = this.dragged || this.held > 0.045 ? 1 : 0;
      target = this.finger;
      tracking = true;
    } else {
      this.releaseTime += h;
      if (this.releaseTime < 0.095) height = this.releaseLift;
    }
    var pushing = this.contact === "button" && this.buttonInside ? 1 : 0;

    moved = motion.center.track(target, tracking ? 45 : 28, tracking ? 0.79 : 0.775, h) || moved;
    moved = motion.press.track(load, 49, 0.78, h) || moved;
    moved = motion.rise.track(height, height > 0 ? 30 : 34, height > 0 ? 0.66 : 0.62, h) || moved;
    // A second mass lags the leading edge and relaxes through zero on landing.
    var speed = Math.abs(motion.center.v);
    var tension = speed / (speed + 4.8) - 0.38 * motion.press.x;
    moved = motion.strain.track(tension, 31, 0.61, h) || moved;
    // The page follows the hand with more inertia than the glass.
    var travel = limit(motion.center.x / 3);
    var pull = motion.rise.x * (19 + 29 * travel) + 5 * motion.strain.x;
    moved = motion.scroll.track(pull, 16, 0.82, h) || moved;
    moved = motion.button.track(pushing, 46, 0.71, h) || moved;
    var expansion = this.drawerPull != null ? this.drawerPull : (this.open ? 1 : 0);
    moved = motion.drawer.track(expansion, this.drawerPull != null ? 48 : 23, this.open ? 0.745 : 0.84, h) || moved;
    return moved;
  };

  Driver.prototype.sample = function (now) {
    if (this.last == null) { this.last = now; return true; }
    if (now <= this.last) return false;
    var dt = Math.min(now - this.last, 0.5);
    this.last = now;
    this.remainder += dt * this.rate;
    var count = Math.round(this.remainder);
    this.remainder -= count;
    var moved = false;
    for (var i = 0; i < count; i++) { if (this.step(1 / this.rate)) moved = true; }
    return moved;
  };

  Driver.prototype.overButton = function (p) {
    var dx = p.x - METRICS.plus.x, dy = p.y - METRICS.plus.y;
    return Math.sqrt(dx * dx + dy * dy) <= 34;
  };
  Driver.prototype.tileAt = function (p) {
    for (var i = 0; i < this.tileCount; i++) {
      var c = METRICS.tile(i);
      if (Math.abs(p.x - c.x) < 26.5 && Math.abs(p.y - c.y) < 30) return i;
    }
    return null;
  };
  Driver.prototype.inRail = function (p) {
    return p.x >= 6 && p.x <= 248 && p.y >= 133 && p.y <= 219;
  };
  Driver.prototype.inDrawer = function (p) {
    return p.x >= METRICS.drawer.x && p.x <= METRICS.drawer.x + METRICS.drawer.w &&
      p.y >= METRICS.drawer.y && p.y <= METRICS.drawer.y + METRICS.drawer.h;
  };

  Driver.prototype.begin = function (p) {
    this.held = 0;
    this.releaseLift = 0;
    this.dragged = false;
    if (this.overButton(p)) {
      this.contact = "button";
    } else if (this.open) {
      var i = this.tileAt(p);
      if (i != null) { this.contact = "tile"; this.motion.tile = i; }
      else this.contact = this.inDrawer(p) ? "other" : "dismiss";
    } else if (this.inRail(p)) {
      this.contact = "rail";
    } else {
      this.contact = "other";
    }
  };

  Driver.prototype.move = function (p, dx, dy) {
    var m = this.motion;
    switch (this.contact) {
      case "rail":
        if (Math.abs(dx) > 3) this.dragged = true;
        var index = METRICS.index(p.x);
        var edge = limit(index, 0, 3);
        var over = index - edge;
        this.finger = this.dragged ? edge + 0.13 * over / (0.32 + Math.abs(over)) : Math.round(edge);
        break;
      case "button":
        this.buttonInside = this.overButton(p);
        if (Math.abs(dy) > 7 || this.drawerPull != null) this.drawerPull = limit((this.open ? 1 : 0) - dy / 146);
        break;
      case "tile":
        m.tile = this.tileAt(p) === m.tile ? m.tile : null;
        if (dy > 9 || this.drawerPull != null) {
          m.tile = null;
          this.drawerPull = limit(1 - dy / 146);
        }
        break;
      case "other":
        if (this.open && (dy > 7 || this.drawerPull != null)) this.drawerPull = limit(1 - dy / 146);
        break;
    }
  };

  Driver.prototype.end = function (p, vx, vy) {
    var m = this.motion;
    if (this.drawerPull != null) {
      this.open = this.drawerPull - vy * 0.001 > 0.5;
    } else {
      switch (this.contact) {
        case "rail":
          var velocity = limit(vx / METRICS.pitch, -14, 14);
          var projected = this.finger + (this.dragged ? velocity * 0.032 : 0);
          var index = Math.round(limit(projected, 0, 3));
          this.select(index);
          this.releaseLift = this.dragged ? 0 : 0.68;
          this.releaseTime = 0;
          if (this.dragged) m.center.v += (velocity - m.center.v) * 0.24;
          break;
        case "button":
          if (this.buttonInside) this.open = !this.open;
          break;
        case "dismiss":
          this.open = false;
          break;
        case "tile":
          if (m.tile != null) {
            var hit = m.tile;
            this.open = false;
            if (this.onTile) this.onTile(hit);
          }
          break;
      }
    }
    this.cancel();
  };

  Driver.prototype.cancel = function () {
    this.contact = "none";
    this.motion.tile = null;
    this.drawerPull = null;
  };

  Driver.prototype.select = function (index) {
    var prev = this.motion.page;
    this.motion.select(index);
    if (this.motion.page !== prev && this.onSelect) this.onSelect(this.motion.page);
  };

  Driver.prototype.choose = function (index) {
    this.select(index);
    this.releaseLift = 0.68;
    this.releaseTime = 0;
  };

  Driver.prototype.toggle = function () { this.open = !this.open; };

  // ── 镜片几何（对应参考的 LensGeometry）──────────────────────────
  function LensGeometry(m) {
    var up = limit(m.rise.x, -0.11, 1.10);
    var speed = limit(m.center.v / 8, -1, 1);
    var deformation = limit(m.strain.x, -0.48, 0.87);
    var squash = ramp(-m.rise.v / 15) * (1 - ramp(up));
    var expansion = Math.max(0, deformation);
    var width = 56 + 28 * up + 44 * expansion + 9 * m.press.x + 12 * squash;
    var height = 51 + 30 * up - 17 * expansion - 9 * m.press.x - 8 * squash;
    // Keep both tangents inside the screen and out of the independent + control.
    var mid = METRICS.tab(m.center.x) + speed * 3.5;
    var lo = 4 + width * 0.5;
    var hi = 248 - width * 0.5;
    var x;
    if (mid < lo + 6) x = lo + 6 * Math.exp((mid - lo - 6) / 6);
    else if (mid > hi - 6) x = hi - 6 * Math.exp((hi - 6 - mid) / 6);
    else x = mid;
    this.x = x;
    this.y = METRICS.rail.y + METRICS.rail.h / 2 - 18 * up - 8 * expansion + 2.4 * m.press.x + 4 * squash;
    this.w = width;
    this.h = height;
    this.lean = speed;
    this.lift = limit(up);
    this.focus = limit(m.center.x, 0, 3);
    this.reflection = limit((this.focus - 1.5) * 0.37 + speed * 0.54 - m.rise.v * 0.03, -0.82, 0.82);
  }
  // Two different end radii give the moving body a heavier leading edge.
  LensGeometry.prototype.outlinePath = function (inset, tx, ty) {
    var a = this.w / 2 - inset;
    var b = this.h / 2 - inset;
    var l = b * (1 - Math.max(0, this.lean) * 0.28);
    var r = b * (1 + Math.min(0, this.lean) * 0.28);
    var u = -a + l;
    var v = a - r;
    var k = 0.55228475;
    var f = function (x, y) { return (x + tx).toFixed(2) + " " + (y + ty).toFixed(2); };
    return "M" + f(-a, 0) +
      "C" + f(-a, -k * l) + " " + f(u - k * l, -l) + " " + f(u, -l) +
      "C" + f(u + (v - u) * 0.38, -l) + " " + f(v - (v - u) * 0.31, -r) + " " + f(v, -r) +
      "C" + f(v + k * r, -r) + " " + f(a, -k * r) + " " + f(a, 0) +
      "C" + f(a, k * r) + " " + f(v + k * r, r) + " " + f(v, r) +
      "C" + f(v - (v - u) * 0.31, r) + " " + f(u + (v - u) * 0.38, l) + " " + f(u, l) +
      "C" + f(u - k * l, l) + " " + f(-a, k * l) + " " + f(-a, 0) + "Z";
  };

  // ── 镜片配色：浅色逐项取自参考，深色按同一层次关系调暗 ───────────
  var WHITE = [255, 255, 255];
  var THEME_LIGHT = {
    veil: function (lift) { return 0.68 - 0.37 * lift; },
    stops: function (v) {
      return [[0, "255,255,255," + limit(v + 0.17)], [0.29, "242,249,255," + limit(v)], [0.70, "255,255,255," + limit(v - 0.07)], [1, "210,230,255," + limit(v - 0.15)]];
    },
    core: 0.48, glint: 0.88, beam: 0.29,
    edge: [[0, 1], [0.21, 0.92], [0.52, 0.28], [0.96, 1]],
    rimTop: 0.62, rimDark: [20, 36, 78], rimDarkA: 0.30, rimGlow: 1, rimGlow2: 0.92,
    shadowA: [21, 35, 67], shadowA1: 0.16, shadowA2: 0.14,
    shadowB: [25, 43, 79], shadowB1: 0.14,
    aurora: 0.38, printAlpha: 0.45, shade: 0.24
  };
  var THEME_DARK = {
    veil: function (lift) { return 0.30 - 0.15 * lift; },
    stops: function (v) {
      return [[0, "255,255,255," + limit(v + 0.10)], [0.29, "206,224,255," + limit(v)], [0.70, "255,255,255," + limit(v - 0.05)], [1, "128,158,235," + limit(v - 0.10)]];
    },
    core: 0.16, glint: 0.55, beam: 0.34,
    edge: [[0, 0.95], [0.21, 0.80], [0.52, 0.22], [0.96, 0.90]],
    rimTop: 0.55, rimDark: [4, 8, 22], rimDarkA: 0.55, rimGlow: 0.85, rimGlow2: 0.80,
    shadowA: [0, 0, 0], shadowA1: 0.30, shadowA2: 0.26,
    shadowB: [4, 8, 22], shadowB1: 0.22,
    aurora: 0.46, printAlpha: 0.42, shade: 0.42
  };

  // ── 运行时状态 ──────────────────────────────────────────
  var U = CC.util;
  var els = {};
  var driver = null;
  var tiles = [];
  var lensCtx = null;
  var supportPath = false;
  var iconImgs = [null, null, null, null];
  var themeState = null;
  var dirty = true;
  var actionsShown = false;
  var lastExpanded = null;
  var lastDrift = 0;
  var LENS_W = 176, LENS_H = 124, LENS_CX = 88, LENS_CY = 62;

  function invalidate() { dirty = true; }

  // ── 主题与折射源图标 ────────────────────────────────────
  function buildIcons(ink) {
    for (var i = 0; i < els.tabs.length; i++) {
      var svg = els.tabs[i].o && els.tabs[i].o.querySelector("svg");
      if (!svg) continue;
      var markup = svg.outerHTML
        .replace(/currentColor/g, ink)
        .replace(/width="[^"]*"/, 'width="76"')
        .replace(/height="[^"]*"/, 'height="76"')
        .replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ');
      var img = new Image();
      img.onload = (function (idx, image) {
        return function () { iconImgs[idx] = image; invalidate(); };
      })(i, img);
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(markup);
    }
  }

  function readTheme() {
    var root = document.documentElement;
    var dark = root.dataset.theme === "dark";
    var cs = getComputedStyle(root);
    var base = dark ? THEME_DARK : THEME_LIGHT;
    var T = {};
    for (var k in base) T[k] = base[k];
    T.white = WHITE;
    T.accent = hexToRgb(cs.getPropertyValue("--accent") || (dark ? "#6C8CFF" : "#3B5BF0"));
    T.accent2 = hexToRgb(cs.getPropertyValue("--accent-2") || (dark ? "#9A6CFF" : "#7A5CFF"));
    T.ink = (cs.getPropertyValue("--lg-ink") || (dark ? "#EEF0F6" : "#151721")).trim();
    themeState = T;
    buildIcons(T.ink);
  }

  // ── 镜片绘制（对应参考的 Lens）──────────────────────────
  function drawPrint(ctx, g, T) {
    // 参考里被折射的是一块彩色封面场；这里用主题色柔光 + 底栏图标条作为折射源
    var ay = METRICS.rail.y + METRICS.rail.h / 2 - g.y;
    var ax = METRICS.tab(g.focus) - g.x + 4 * g.lean;
    var r = 56;
    var gr = ctx.createRadialGradient(ax - 22, ay - 10, 0, ax - 22, ay - 10, r);
    gr.addColorStop(0, rgba(T.accent, T.aurora));
    gr.addColorStop(1, rgba(T.accent, 0));
    ctx.fillStyle = gr;
    ctx.fillRect(ax - 90, ay - 80, 180, 160);
    gr = ctx.createRadialGradient(ax + 24, ay + 14, 0, ax + 24, ay + 14, r);
    gr.addColorStop(0, rgba(T.accent2, T.aurora));
    gr.addColorStop(1, rgba(T.accent2, 0));
    ctx.fillStyle = gr;
    ctx.fillRect(ax - 90, ay - 80, 180, 160);
    ctx.globalAlpha = T.printAlpha;
    for (var i = 0; i < 4; i++) {
      var img = iconImgs[i];
      if (!img) continue;
      ctx.drawImage(img, METRICS.tab(i) - g.x + 4 * g.lean - 19, ay - 19, 38, 38);
    }
    ctx.globalAlpha = 1;
  }

  function drawLens(g, T) {
    var cv = els.lensCanvas;
    var ctx = lensCtx;
    if (!ctx) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 3);
    var pw = Math.round(LENS_W * dpr), ph = Math.round(LENS_H * dpr);
    if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, LENS_W, LENS_H);
    ctx.save();
    ctx.translate(LENS_CX, LENS_CY);

    var a = g.w / 2, b = g.h / 2;
    var lightX = a * g.reflection;
    var glint = { x: lightX, y: -b * (0.88 - 0.39 * g.reflection * g.reflection) };
    var path = new Path2D(g.outlinePath(0, 0, 0));

    // 投影：参考的两层 shadow（颜色 / 半径 / 偏移同参数）
    ctx.save();
    ctx.filter = "blur(" + (2.4 + 4.8 * g.lift).toFixed(2) + "px)";
    ctx.fillStyle = rgba(T.shadowA, T.shadowA1 + T.shadowA2 * g.lift);
    ctx.translate(-g.lean * 4, 2 + 9 * g.lift);
    ctx.fill(path);
    ctx.restore();
    ctx.save();
    ctx.filter = "blur(1px)";
    ctx.fillStyle = rgba(T.shadowB, T.shadowB1);
    ctx.translate(0, 0.8);
    ctx.fill(path);
    ctx.restore();

    // 折射：6 层嵌套轮廓，逐层放大，模糊作用于合并结果后再裁剪
    ctx.save();
    ctx.clip(path);
    ctx.filter = "blur(" + (1.75 - 1.18 * g.lift + 0.52 * Math.abs(g.lean)).toFixed(2) + "px)";
    for (var i = 0; i <= 5; i++) {
      var t = i / 5;
      if (i > 0) ctx.clip(new Path2D(g.outlinePath(t * (6 + 4 * g.lift), 0, 0)));
      var bend = (1 - t) * (1 - t);
      var power = 1.06 + 0.34 * g.lift + bend * (0.55 + 0.54 * g.lift);
      ctx.save();
      ctx.scale(power + 0.17 * Math.abs(g.lean), power);
      drawPrint(ctx, g, T);
      ctx.restore();
    }
    ctx.restore();

    // 面纱
    var veil = T.veil(g.lift);
    var lg = ctx.createLinearGradient(0, -b, 0, b);
    var stops = T.stops(veil);
    for (var s = 0; s < stops.length; s++) lg.addColorStop(stops[s][0], "rgba(" + stops[s][1] + ")");
    ctx.fillStyle = lg;
    ctx.fill(path);

    // 核心柔光（保护字形对比）与高光点
    var rg = ctx.createRadialGradient(0, 0, b * 0.26, 0, 0, b * 0.97);
    rg.addColorStop(0, rgba(T.white, T.core));
    rg.addColorStop(1, rgba(T.white, 0));
    ctx.fillStyle = rg;
    ctx.fill(path);

    rg = ctx.createRadialGradient(glint.x, glint.y, 1, glint.x, glint.y, b * 0.78);
    rg.addColorStop(0, rgba(T.white, T.glint));
    rg.addColorStop(1, rgba(T.white, 0));
    ctx.fillStyle = rg;
    ctx.fill(path);

    // 光束
    lg = ctx.createLinearGradient(lightX - 14, -7, lightX + 14, 7);
    lg.addColorStop(0, rgba(T.white, 0));
    lg.addColorStop(0.5, rgba(T.white, T.beam * g.lift));
    lg.addColorStop(1, rgba(T.white, 0));
    ctx.fillStyle = lg;
    ctx.fill(path);

    // 外沿描边
    var edge = ctx.createLinearGradient(-a * 0.7 + lightX * 0.4, -b, a * 0.55 + lightX * 0.4, b);
    for (var e = 0; e < T.edge.length; e++) edge.addColorStop(T.edge[e][0], rgba(T.white, T.edge[e][1]));
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.55;
    ctx.stroke(new Path2D(g.outlinePath(0.8, 0, 0)));

    // 内环：上亮下暗、随高光点移动的亮环、对侧反光
    var rim = new Path2D(g.outlinePath(3.1, 0, 0));
    var rimGrad = ctx.createLinearGradient(0, -b, 0, b);
    rimGrad.addColorStop(0, rgba(T.white, T.rimTop));
    rimGrad.addColorStop(0.5, rgba(T.white, 0));
    rimGrad.addColorStop(1, rgba(T.rimDark, T.rimDarkA));
    ctx.strokeStyle = rimGrad;
    ctx.lineWidth = 2.6;
    ctx.stroke(rim);

    var glow = ctx.createRadialGradient(glint.x, glint.y, 3, glint.x, glint.y, b * 0.68);
    glow.addColorStop(0, rgba(T.white, T.rimGlow));
    glow.addColorStop(1, rgba(T.white, 0));
    ctx.strokeStyle = glow;
    ctx.lineWidth = 3.7;
    ctx.stroke(rim);

    var counter = ctx.createRadialGradient(-lightX, -glint.y, 2, -lightX, -glint.y, b * 0.86);
    counter.addColorStop(0, rgba(T.white, T.rimGlow2));
    counter.addColorStop(1, rgba(T.white, 0));
    ctx.strokeStyle = counter;
    ctx.lineWidth = 3;
    ctx.stroke(new Path2D(g.outlinePath(4.3, 0, 0)));

    ctx.restore();
  }

  // ── 逐帧渲染（对应参考的 Dock / TabMark / PlusButton / Actions）──
  function render() {
    var m = driver.motion;
    var T = themeState || THEME_LIGHT;
    var g = new LensGeometry(m);
    var opening = m.reveal();
    var tabs = 1 - ramp(opening / 0.34);
    var flex = limit(m.drawer.v / 12, -1, 1);
    var width = 230 + 3 * m.rise.x + 4 * flex;
    var height = 60 + 146 * m.drawer.x + 1.4 * m.rise.x - 1.6 * m.press.x;
    var radius = Math.min(height / 2, 30 + opening * 3);
    var bottom = METRICS.rail.y + METRICS.rail.h + m.rise.x * 0.7;
    var light = (g.x - 12) / 230;
    var depth = 7 + 4 * m.rise.x + 8 * opening;
    var frost = 0.22 + 0.77 * opening;

    // 底栏玻璃
    var rail = els.rail;
    rail.style.width = width.toFixed(2) + "px";
    rail.style.height = height.toFixed(2) + "px";
    rail.style.borderRadius = radius.toFixed(2) + "px";
    rail.style.transform = "translate3d(" + (METRICS.rail.x + METRICS.rail.w / 2 - width / 2).toFixed(2) + "px," + (bottom - height).toFixed(2) + "px,0)";
    rail.style.setProperty("--lg-light", light.toFixed(4));
    rail.style.setProperty("--lg-depth", depth.toFixed(2));
    rail.style.setProperty("--lg-frost", frost.toFixed(3));

    // 标签：靠近镜片的图标被吸过去、放大、倾斜，并交叉淡入蓝色填充态
    var railMid = METRICS.rail.y + METRICS.rail.h / 2;
    for (var i = 0; i < els.tabs.length; i++) {
      var tab = els.tabs[i];
      var d = g.focus - i;
      var near = ramp(1 - Math.abs(d));
      var fill = ramp((0.72 - Math.abs(d)) / 0.44);
      var origin = METRICS.tab(i);
      var x = origin + (g.x - origin) * near * (0.24 + 0.34 * g.lift);
      var y = railMid + (g.y - railMid) * near;
      var zoom = (0.77 + tabs * 0.23) * (1 + near * (0.08 + g.lift * 0.34));
      tab.btn.style.transform = "translate3d(" + (x - 19).toFixed(2) + "px," + (y - 19).toFixed(2) + "px,0) scale(" + zoom.toFixed(4) + ") rotate(" + (-3.5 * g.lean * near).toFixed(3) + "deg)";
      tab.btn.style.opacity = tabs.toFixed(3);
      tab.btn.style.pointerEvents = tabs > 0.5 ? "auto" : "none";
      tab.o.style.opacity = (0.91 * (1 - fill)).toFixed(3);
      tab.f.style.opacity = fill.toFixed(3);
    }

    // 加号按钮
    var push = m.button.x;
    var turn = m.drawer.x;
    els.add.style.transform = "translate3d(" + (METRICS.plus.x - 30) + "px," + (METRICS.plus.y - 30) + "px,0) scale(" + (1 - 0.105 * push + 0.045 * limit(m.drawer.v / 10, -1, 1)).toFixed(4) + ")";
    els.add.style.setProperty("--lg-light", (0.31 + turn * 0.37).toFixed(4));
    els.add.style.setProperty("--lg-depth", (8 - 4 * push).toFixed(2));
    els.add.style.setProperty("--lg-frost", "0.32");
    els.addIco.style.transform = "rotate(" + (45 * turn).toFixed(2) + "deg) scale(" + (1 - push * 0.09).toFixed(4) + ")";
    var expanded = driver.open;
    if (expanded !== lastExpanded) {
      lastExpanded = expanded;
      els.add.setAttribute("aria-expanded", expanded ? "true" : "false");
    }

    // 镜片：接触阴影 → 底层真实背景采样 → 上层 canvas 画折射与高光（关闭抽屉时按 0.85+0.15·tabs 收缩）
    var lensScale = 0.85 + tabs * 0.15;
    var shadeW = g.w * 0.83;
    els.lensShade.style.width = shadeW.toFixed(2) + "px";
    els.lensShade.style.height = "23px";
    els.lensShade.style.transform = "translate3d(" + (g.x - 5 * g.lean - shadeW / 2).toFixed(2) + "px," + (railMid + 10 - 11.5).toFixed(2) + "px,0)";
    els.lensShade.style.opacity = (T.shade * g.lift * tabs).toFixed(3);
    els.lensBack.style.width = g.w.toFixed(2) + "px";
    els.lensBack.style.height = g.h.toFixed(2) + "px";
    els.lensBack.style.transform = "translate3d(" + (g.x - g.w / 2).toFixed(2) + "px," + (g.y - g.h / 2).toFixed(2) + "px,0) scale(" + lensScale.toFixed(4) + ")";
    els.lensBack.style.opacity = tabs.toFixed(3);
    if (supportPath) {
      els.lensBack.style.clipPath = 'path("' + g.outlinePath(0, g.w / 2, g.h / 2) + '")';
    } else {
      els.lensBack.style.borderRadius = (Math.min(g.w, g.h) / 2).toFixed(2) + "px";
    }
    els.lensCanvas.style.transform = "translate3d(" + (g.x - LENS_CX).toFixed(2) + "px," + (g.y - LENS_CY).toFixed(2) + "px,0) scale(" + lensScale.toFixed(4) + ")";
    els.lensCanvas.style.opacity = tabs.toFixed(3);
    if (tabs > 0.002) drawLens(g, T);

    // 抽屉：裁剪形状跟随玻璃外形，动作逐个按参考的错峰公式入场
    if (opening > 0.08) {
      if (!actionsShown) {
        actionsShown = true;
        els.actions.style.visibility = "visible";
      }
      var top = METRICS.stageH - height;
      var right = METRICS.stageW - (METRICS.rail.x + width);
      els.actions.style.clipPath = "inset(" + top.toFixed(2) + "px " + right.toFixed(2) + "px 0px " + METRICS.rail.x + "px round " + radius.toFixed(2) + "px)";
      for (var j = 0; j < tiles.length; j++) {
        var tile = tiles[j];
        var p = tile.p;
        var delay = (METRICS.drawer.y + METRICS.drawer.h - p.y) / 470 + (METRICS.drawer.x + METRICS.drawer.w - p.x) / 1400;
        var progress = limit((m.drawer.x - 0.14 - delay) / (0.86 - delay), 0, 1.16);
        var amount = ramp(progress);
        var sc = (0.56 + 0.44 * progress) * (m.tile === j ? 0.87 : 1);
        tile.el.style.transform = "translate3d(" + (p.x + 6 * (1 - amount)).toFixed(2) + "px," + (p.y + 18 * (1 - progress)).toFixed(2) + "px,0) scale(" + sc.toFixed(4) + ")";
        tile.el.style.opacity = amount.toFixed(3);
        tile.el.style.pointerEvents = amount > 0.5 ? "auto" : "none";
        var pressed = m.tile === j;
        if (pressed !== tile.pressed) {
          tile.pressed = pressed;
          tile.el.classList.toggle("pressed", pressed);
        }
      }
    } else if (actionsShown) {
      actionsShown = false;
      els.actions.style.visibility = "hidden";
    }

    // 页面内容随镜片惯性上移（参考的 scroll 弹簧 → drift）；横幅与主内容一起位移，避免错位
    var drift = m.drift();
    if (Math.abs(drift - lastDrift) > 0.01 || (drift === 0 && lastDrift !== 0)) {
      lastDrift = drift;
      var shift = drift === 0 ? "" : "translate3d(0," + (-drift).toFixed(2) + "px,0)";
      if (els.main) els.main.style.transform = shift;
      if (els.banner) els.banner.style.transform = shift;
    }
  }

  // ── 抽屉动作 ────────────────────────────────────────────
  function buildTiles(actions) {
    tiles = [];
    els.actions.innerHTML = "";
    for (var i = 0; i < actions.length; i++) {
      var a = actions[i];
      var b = document.createElement("button");
      b.type = "button";
      b.tabIndex = -1;
      b.className = "lg-act" + (a.danger ? " danger" : "");
      b.innerHTML = '<span class="lg-act-ico">' + a.icon + '</span><span class="lg-act-label">' + U.esc(a.label) + "</span>";
      els.actions.appendChild(b);
      tiles.push({ el: b, p: METRICS.tile(i), run: a.run, pressed: false });
    }
    if (driver) driver.tileCount = tiles.length;
  }

  // ── 指针交互（对应参考的 DragGesture begin / move / end / cancel）──
  function bindPointer() {
    var dock = els.dock;
    var activeId = null;
    var start = null;
    var samples = [];

    function toStage(e) {
      var r = dock.getBoundingClientRect();
      return {
        x: (e.clientX - r.left) / (r.width / METRICS.stageW),
        y: (e.clientY - r.top) / (r.height / METRICS.stageH)
      };
    }
    function track(e, p) {
      samples.push({ t: e.timeStamp, x: p.x, y: p.y });
      while (samples.length > 2 && e.timeStamp - samples[0].t > 120) samples.shift();
    }
    function velocity() {
      if (samples.length < 2) return { x: 0, y: 0 };
      var a = samples[0], b = samples[samples.length - 1];
      var dt = (b.t - a.t) / 1000;
      if (dt <= 0.004) return { x: 0, y: 0 };
      return { x: (b.x - a.x) / dt, y: (b.y - a.y) / dt };
    }

    dock.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (activeId != null) return;
      activeId = e.pointerId;
      var p = toStage(e);
      start = p;
      samples = [];
      track(e, p);
      driver.begin(p);
      invalidate();
    });

    window.addEventListener("pointermove", function (e) {
      if (e.pointerId !== activeId) return;
      var p = toStage(e);
      track(e, p);
      driver.move(p, p.x - start.x, p.y - start.y);
      invalidate();
    });

    window.addEventListener("pointerup", function (e) {
      if (e.pointerId !== activeId) return;
      activeId = null;
      var p = toStage(e);
      track(e, p);
      driver.move(p, p.x - start.x, p.y - start.y);
      var v = velocity();
      driver.end(p, v.x, v.y);
      invalidate();
    });

    window.addEventListener("pointercancel", function (e) {
      if (e.pointerId !== activeId) return;
      activeId = null;
      driver.cancel();
      invalidate();
    });

    // 键盘 / 读屏触发的 click（detail === 0）；指针点击已由上面的拖拽逻辑处理
    for (var i = 0; i < els.tabs.length; i++) {
      (function (idx) {
        els.tabs[idx].btn.addEventListener("click", function (e) {
          if (e.detail === 0) { driver.choose(idx); invalidate(); }
        });
      })(i);
    }
    els.add.addEventListener("click", function (e) {
      if (e.detail === 0) { driver.toggle(); invalidate(); }
    });

    // 抽屉打开时，点外面或按 Esc 收起
    document.addEventListener("pointerdown", function (e) {
      if (!driver.open) return;
      if (dock.contains(e.target)) return;
      driver.open = false;
      invalidate();
    }, true);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && driver.open) { driver.open = false; invalidate(); }
    });
  }

  function resize() {
    var vw = window.innerWidth || 390;
    var scale = vw >= 700 ? 1.1 : Math.min(1, (vw - 24) / METRICS.stageW);
    els.dock.style.setProperty("--lg-scale", Math.max(0.6, scale).toFixed(4));
    invalidate();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    if (!driver) return;
    var moved = driver.sample(now / 1000);
    if (!moved && !dirty) return;
    dirty = false;
    render();
  }

  // ── 对外接口 ────────────────────────────────────────────
  function init(opts) {
    opts = opts || {};
    els.dock = document.getElementById("lgDock");
    if (!els.dock) return null;
    els.rail = document.getElementById("lgRail");
    els.actions = document.getElementById("lgActions");
    els.lensShade = document.getElementById("lgLensShade");
    els.lensBack = document.getElementById("lgLensBack");
    els.lensCanvas = document.getElementById("lgLens");
    els.add = document.getElementById("btnAdd");
    els.addIco = els.add ? els.add.querySelector(".lg-add-ico") : null;
    els.main = document.getElementById("main");
    els.banner = document.getElementById("banner");
    els.tabs = [];
    var btns = els.dock.querySelectorAll(".lg-tab");
    for (var i = 0; i < btns.length; i++) {
      els.tabs.push({
        btn: btns[i],
        o: btns[i].querySelector(".lg-tab-o"),
        f: btns[i].querySelector(".lg-tab-f"),
        view: btns[i].dataset.view
      });
    }
    lensCtx = els.lensCanvas ? els.lensCanvas.getContext("2d") : null;
    supportPath = !!(window.CSS && CSS.supports && CSS.supports("clip-path", 'path("M0 0")'));

    driver = new Driver({
      onSelect: function (index) {
        if (opts.onSelect && els.tabs[index]) opts.onSelect(els.tabs[index].view, index);
      },
      onTile: function (index) {
        var t = tiles[index];
        if (t && t.run) t.run();
      }
    });
    // 与当前激活视图对齐，避免首帧从 0 号位弹过来
    for (var t = 0; t < els.tabs.length; t++) {
      if (els.tabs[t].btn.classList.contains("active")) driver.motion.page = t;
    }
    driver.motion.previous = driver.motion.page;
    driver.motion.center.x = driver.motion.page;

    buildTiles(opts.actions || []);
    readTheme();
    bindPointer();
    resize();
    window.addEventListener("resize", resize);
    if (window.MutationObserver) {
      new MutationObserver(function () { readTheme(); invalidate(); })
        .observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    }
    dirty = true;
    render();
    requestAnimationFrame(frame);
    return api;
  }

  var api = {
    init: init,
    setActive: function (view) {
      if (!driver) return;
      for (var i = 0; i < els.tabs.length; i++) {
        if (els.tabs[i].view === view) {
          if (driver.motion.page !== i) {
            driver.motion.select(i);
            invalidate();
          }
          return;
        }
      }
    },
    isOpen: function () { return !!(driver && driver.open); },
    close: function () { if (driver) { driver.open = false; invalidate(); } }
  };
  CC.glassbar = api;
})();
