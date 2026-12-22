/* 卡匣 · 卡包彩虹叠卡弹性展开（Wallet Stacked Cards Fan）
   移植自 Expo / React Native 参考实现（真机 60fps 实录）：
   https://stringers.io/motion/code/expo/wallet-stacked-cards-fan.tsx
   完整保留其弹簧、时序与缓动参数：
   - 240Hz 半隐式 Euler 子步进（rawDt 截断 0.1s，sub = ceil(rawDt * 240)）
   - 位置错峰弹簧 k/c：选中 210/21；选中态其余 150-8i / 21；堆叠 230-16i / 23-0.8i
   - scale 弹簧 k=320 c=20；选中 kick -1.6、取消 kick -0.9
   - sheet 弹簧 k=190 c=23
   - 导演循环 LOOP=5.5s、START_HOLD=1.25s；下拉 165·(1-(1-u)^3)，u=(s-0.4)/0.52
   - 脚本点击 1.8 / 3.02(关) / 3.62 / 4.7(关)；波纹窗口 [t-0.16, t+0.2)
   - 空闲 3.2s 收起、4.1s 交还导演；橡皮筋 lim=260（拖动阈值 9px）
   - tilt = clamp(-v·0.011, ±16)，persp = max(w,h)/0.55，matrix 展平到 z=0
   - sheen opacity = |tilt|/16·0.9+0.08，translateY = (0.1-tilt/28)·h
   - orb 双圆弧：大圆 r1=d·1.55 圆心(w·0.72, h·0.3+r1/2) 0.42→0.04；小圆 r2=d·0.9 圆心(w·0.08, h·1.05) 0.1
   - 彩虹配色 SKINS（c0/c1/orb）与下方光晕沿用参考；卡片文案与账号数据来自本项目 CC.store。
   弹簧 / 时序 / 缓动参数完整保留；布局尺寸按本项目卡包舞台做了适配。零依赖。
   注：导演自动演示默认关闭（auto=false，用户按项目要求关闭），runScript/scriptTap 及全部导演参数
   完整保留在文件中，仅不调用；卡片完全由用户手势/键盘驱动。 */
window.CC = window.CC || {};

(function () {
  'use strict';

  // ── 参考参数（原样保留）───────────────────────────────
  var LOOP = 5.5;
  var START_HOLD = 1.25;
  var PEEK = 58;
  var RADIUS = 20;
  var RATE = 240;        // 子步进频率（对应 useFrameCallback 里的 1/240）
  var MAX_DT = 0.1;
  var SKINS = [
    { kind: 'DAILY',   c0: [0.56, 0.90, 0.68], c1: [0.08, 0.62, 0.56], orb: [0.85, 1.00, 0.80] },
    { kind: 'TRAVEL',  c0: [0.15, 0.06, 0.36], c1: [0.62, 0.42, 0.95], orb: [0.95, 0.60, 0.95] },
    { kind: 'POCKET',  c0: [0.06, 0.06, 0.08], c1: [0.22, 0.22, 0.28], orb: [0.55, 0.58, 0.70] },
    { kind: 'REWARD',  c0: [1.00, 0.66, 0.34], c1: [0.93, 0.25, 0.46], orb: [1.00, 0.92, 0.62] },
    { kind: 'SAVINGS', c0: [0.10, 0.19, 0.52], c1: [0.50, 0.68, 0.96], orb: [0.80, 0.90, 1.00] }
  ];

  function clamp(x, a, b) {
    if (a == null) a = 0;
    if (b == null) b = 1;
    return Math.min(b, Math.max(a, x));
  }
  function rgba(c, a) {
    return 'rgba(' + Math.round(c[0] * 255) + ',' + Math.round(c[1] * 255) + ',' + Math.round(c[2] * 255) + ',' + (a == null ? 1 : a) + ')';
  }
  function skin(i) { return SKINS[((i % SKINS.length) + SKINS.length) % SKINS.length]; }

  // 身份卡配色：优先用卡片自身的 --c（来自用户为身份选择的颜色），
  // 参考 SKINS 仅在缺少 --c 时兜底。派生规则与原 CSS 渐变一致：亮面提亮、暗面压深、光晕提亮。
  function parseHex(h) {
    h = String(h || '').trim();
    if (/^#[0-9a-fA-F]{6}$/.test(h)) {
      return [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
    }
    if (/^#[0-9a-fA-F]{3}$/.test(h)) {
      return [parseInt(h[1] + h[1], 16) / 255, parseInt(h[2] + h[2], 16) / 255, parseInt(h[3] + h[3], 16) / 255];
    }
    return null;
  }
  function mixRgb(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }
  function cardSkin(card, i) {
    var c = card ? parseHex(card.style.getPropertyValue('--c')) : null;
    if (!c) return skin(i);
    return {
      c0: mixRgb(c, [1, 1, 1], 0.16),
      c1: mixRgb(c, [0, 0, 0], 0.38),
      orb: mixRgb(c, [1, 1, 1], 0.62)
    };
  }

  // ── Driver：物理 + 导演 + 手势 ────────────────────────
  function Driver(opts) {
    opts = opts || {};
    this.n = 0;
    this.y = []; this.v = []; this.sc = []; this.scv = [];
    this.sheet = 0; this.sheetV = 0;
    // 三段式交互：phase 0=堆叠 1=展开全部 2=选中某张(详情升起)
    this.phase = 0;
    this.selected = -1;   // 仅 phase 2 有效
    this.focus = 0;       // 当前焦点卡（phase 0/1 上下滑动切换）
    this.pull = 0;
    this.fan = 0;         // 展开程度 0→1（驱动扇形展开与舞台收缩）
    this.fanV = 0;
    // 自动演示已关闭：保留导演参数与 runScript 实现，但不再触发（完全由用户手势/键盘驱动）
    this.auto = false; this.script = -START_HOLD; this.clock = 0; this.idleAt = 0; this.userReset = false;
    // PC 宽屏三栏模式：卡片保持展开（选中态不收起）、滚轮/点击切卡。窄屏恒为 false，行为完全不变。
    this.desktop = false;
    this.dotX = 0; this.dotY = 0; this.dotA = 0; this.dotS = 1;
    this.gStartX = 0; this.gStartY = 0; this.gTx = 0; this.gTy = 0;
    this.last = null; this.remainder = 0;
    this.onSelect = opts.onSelect; this.onDeselect = opts.onDeselect;
    this.onPhase = opts.onPhase; this.onFocus = opts.onFocus;
    this.m = null;
  }

  // keepState=true（resize/refresh）：保留当前位置与弹簧状态，只更新尺寸，
  // 否则滚动时地址栏收缩触发 resize 会把卡片重置到堆叠位置再弹回 → 背景抽搐。
  Driver.prototype.setMetrics = function (m, keepState) {
    this.m = m;
    var prevSel = this.selected;
    var prevN = this.n;
    this.n = m.count;
    if (!keepState || prevN !== this.n) {
      this.y = []; this.v = []; this.sc = []; this.scv = [];
      for (var i = 0; i < this.n; i++) {
        this.y.push(m.stackTop + i * PEEK);
        this.v.push(0); this.sc.push(1); this.scv.push(0);
      }
      this.fan = this.phase === 0 ? 0 : 1; this.fanV = 0;
      this.sheet = this.phase === 2 ? 1 : 0; this.sheetV = 0;
    } else {
      this.y.length = this.n; this.v.length = this.n;
      this.sc.length = this.n; this.scv.length = this.n;
    }
    this.selected = prevSel >= 0 && prevSel < this.n ? prevSel : -1;
    if (this.phase === 2 && this.selected < 0) this.phase = 0;
    this.focus = clamp(this.focus, 0, Math.max(0, this.n - 1));
    this.pull = 0;
  };

  Driver.prototype.haptic = function (strong) {
    try { if (navigator.vibrate) navigator.vibrate(strong ? 8 : 4); } catch (e) {}
  };

  Driver.prototype.setPhase = function (p, user) {
    if (p === this.phase) return;
    this.phase = p;
    if (p === 1) { this.selected = -1; this.pull = 0; }
    if (p === 0) { this.selected = -1; this.pull = 0; }
    if (this.onPhase) this.onPhase(p);
    if (user) this.haptic(p === 2);
  };

  // 展开全部（点一次）：0 → 1，卡片弹成扇形
  Driver.prototype.expand = function (user) {
    if (!this.n) return;
    this.setPhase(1, user);
  };

  // 选中某张（展开后再点）：1 → 2，抬起该卡并升起详情
  Driver.prototype.select = function (i, user) {
    if (!this.n) return;
    i = clamp(Math.round(i), 0, this.n - 1);
    this.selected = i;
    this.focus = i;
    this.pull = 0;
    this.scv[i] -= 1.6;                       // 参考：选中 kick
    if (this.phase !== 2) this.setPhase(2, false);
    if (this.onSelect) this.onSelect(i);
    if (user) this.haptic(true);
  };

  // 收起详情 → 回到展开态（再点当前卡/下拉/关闭区）
  Driver.prototype.deselect = function (user) {
    var s = this.selected;
    if (s >= 0) {
      this.scv[s] -= 0.9;                     // 参考：取消 kick
      if (user) this.haptic(false);
    }
    this.selected = -1;
    this.pull = 0;
    if (this.phase === 2) this.setPhase(1, false);
    if (this.onDeselect) this.onDeselect();
  };

  // 上下滑动直接切换卡片：选中态(2)切换选中的卡（第一张再下滑则收起详情），其余态切换焦点
  Driver.prototype.swipeCard = function (dir, user) {
    if (!this.n) return;
    if (this.phase === 2) {
      var next = this.selected + dir;
      if (this.desktop) {
        // PC：卡片保持展开，到边界停住不收起
        if (next >= 0 && next < this.n && next !== this.selected) this.select(next, user !== false);
      } else {
        if (next >= 0 && next < this.n) {
          if (next !== this.selected) this.select(next, user !== false);
        } else if (dir < 0) {
          this.deselect(true);
        }
      }
    } else {
      this.moveFocus(dir, user !== false);
    }
  };

  // 上下滑动切换焦点卡（phase 0/1）。
  Driver.prototype.moveFocus = function (delta, user) {
    if (!this.n) return;
    var next = clamp(this.focus + delta, 0, this.n - 1);
    if (next === this.focus) return;
    this.focus = next;
    this.scv[next] -= 0.7;                    // 轻微 kick，给出切换反馈
    if (this.onFocus) this.onFocus(next);
    if (user) this.haptic(false);
  };

  Driver.prototype.hitCard = function (x, y) {
    var m = this.m;
    if (!m || !(x > 16 && x < m.W - 16)) return -1;
    for (var i = this.n - 1; i >= 0; i--) {
      if (y >= this.y[i] && y <= this.y[i] + m.cardH) return i;
    }
    return -1;
  };

  Driver.prototype.userTouch = function () {
    if (this.auto) {
      this.auto = false;
      this.dotA = 0;
      this.pull = 0;
    }
    this.idleAt = this.clock;
    this.userReset = false;
  };

  // 脚本点击：波纹缩放 + 越过时间点触发动作
  Driver.prototype.scriptTap = function (t, a, b, px, py, action) {
    if (b >= t - 0.16 && b < t + 0.2) {
      this.dotX = px; this.dotY = py;
      var d = b - t;
      if (d < 0) {
        this.dotA = clamp((d + 0.16) / 0.1);
        this.dotS = 1.25 - 0.4 * ((d + 0.16) / 0.16);
      } else {
        this.dotA = clamp(1 - d / 0.2);
        this.dotS = 0.85 + d * 3;
      }
    }
    if (a < t && b >= t) {
      if (action === -1) this.deselect(false);
      else this.select(Math.min(action, this.n - 1), false);
    }
  };

  Driver.prototype.runScript = function (a, b) {
    var m = this.m;
    var s = b;
    // 1) 弹性下拉成扇形，随后松手
    if (s >= 0.35 && s < 1.12) {
      var u = clamp((s - 0.4) / 0.52);
      var e = 1 - Math.pow(1 - u, 3);
      this.pull = 165 * e;
      this.dotX = m.W * 0.52;
      this.dotY = m.stackTop + 2 * PEEK + 30 + this.pull * 0.65;
      this.dotA = Math.min(1, (s - 0.35) / 0.08);
      this.dotS = 1;
    } else if (a < 1.12 && b >= 1.12) {
      this.pull = 0;
    }
    if (s >= 1.12 && s < 1.3) {
      this.dotA = Math.max(0, 1 - (s - 1.12) / 0.14);
      this.dotS = 1 + (s - 1.12) * 2;
    }
    // 2) 脚本点击（目标索引按实际卡片数收敛）
    this.scriptTap(1.80, a, b, m.W * 0.46, m.stackTop + PEEK + 30, Math.min(1, this.n - 1));
    this.scriptTap(3.02, a, b, 36, m.top + 24, -1);
    this.scriptTap(3.62, a, b, m.W * 0.58, m.stackTop + 3 * PEEK + 30, Math.min(3, this.n - 1));
    this.scriptTap(4.70, a, b, 36, m.top + 24, -1);
  };

  Driver.prototype.step = function (h) {
    var m = this.m;
    if (!m || !this.n) return;
    this.clock += h;

    // 自动演示已关闭：不运行导演脚本、不空闲自动收起、不恢复演示。
    // runScript / scriptTap 及其时序常量完整保留在文件中，只是不再被调用。

    var sel = this.selected;
    var pl = this.pull;
    var phase = this.phase;
    var y = this.y, v = this.v, sc = this.sc, scv = this.scv;
    var sh = this.sheet, shv = this.sheetV;
    var fan = this.fan, fanV = this.fanV;
    var sheetTarget = phase === 2 ? 1 : 0;
    var fanTarget = phase === 0 ? 0 : 1;

    var sub = Math.max(1, Math.ceil(h * RATE - 1e-6));
    var dt = h / sub;
    for (var n = 0; n < sub; n++) {
      // fan 弹簧（复用参考的 190/23，驱动扇形展开与舞台收缩）
      fanV += (-190 * (fan - fanTarget) - 23 * fanV) * dt;
      fan += fanV * dt;
      for (var i = 0; i < this.n; i++) {
        var isSel = sel === i;
        var target;
        if (phase === 2) {
          // 选中态：选中卡置顶，其余下沉（参考原逻辑）
          if (isSel) target = m.selY + Math.max(0, pl) * 0.6;
          else target = m.H + 30 + (i < sel ? i : i - 1) * 26;
        } else if (this.desktop && phase === 1) {
          // PC 卡匣(carousel)：焦点卡正面居中，其余按相对焦点的序号在上下紧凑排列。
          // rel = i - focus；rel=0 居中完整显示，其余每档错开 cardH*0.42，最多露 ±2 张。
          var rel = i - this.focus;
          var unit = m.cardH * 0.5;
          // 超过 ±2 的卡停在 ±2 位置（opacity=0），避免把舞台内容撑得过高
          var slot = rel < -2 ? -2 : rel > 2 ? 2 : rel;
          target = m.carouselCenterY + slot * unit;
        } else {
          // 堆叠(0) / 手机展开(1)：固定槽位，fan 决定间距。
          // 焦点只做视觉强调（放大 + 置顶浮到最上层），卡片不平移、保持在自己的位置——
          // 固定槽位避免反复切换导致的"上跑/遮挡"累积错乱。
          var gap = PEEK + (m.fanGap - PEEK) * fan;
          target = m.stackTop + i * gap + pl * (0.25 + 0.2 * i);
        }
        // 逐卡错峰刚度：下层更"懒" → 弹性扇形
        var k = isSel ? 210 : sel >= 0 ? 150 - i * 8 : 230 - i * 16;
        var c = isSel ? 21 : sel >= 0 ? 21 : 23 - i * 0.8;
        v[i] += (-k * (y[i] - target) - c * v[i]) * dt;
        y[i] += v[i] * dt;
        scv[i] += (-320 * (sc[i] - 1) - 20 * scv[i]) * dt;
        sc[i] += scv[i] * dt;
      }
      shv += (-190 * (sh - sheetTarget) - 23 * shv) * dt;
      sh += shv * dt;
    }
    this.fan = fan; this.fanV = fanV;
    this.sheet = sh; this.sheetV = shv;
  };

  Driver.prototype.sample = function (now) {
    if (this.last == null) { this.last = now; return; }
    var dt = now - this.last;
    if (dt <= 0) return;
    this.last = now;
    dt = Math.min(dt, MAX_DT);
    this.remainder += dt * RATE;
    var count = Math.floor(this.remainder);
    this.remainder -= count;
    for (var i = 0; i < count; i++) this.step(1 / RATE);
  };

  // 手势：对应参考的 Pan(minDistance 0 / maxPointers 1 / 阈值 9 / 橡皮筋 lim 260)
  Driver.prototype.begin = function (x, y) {
    this.userTouch();
    this.gStartX = x; this.gStartY = y; this.gTx = 0; this.gTy = 0;
  };
  Driver.prototype.move = function (tx, ty) {
    this.userTouch();
    this.gTx = tx; this.gTy = ty;
    if (Math.sqrt(tx * tx + ty * ty) > 9) {
      var lim = 260;
      this.pull = (ty >= 0 ? 1 : -1) * lim * (1 - 1 / ((Math.abs(ty) / lim) * 0.9 + 1));
    }
  };
  Driver.prototype.end = function () {
    this.userTouch();
    var moved = Math.sqrt(this.gTx * this.gTx + this.gTy * this.gTy);
    var sx = this.gStartX, sy = this.gStartY;
    var vertical = Math.abs(this.gTy) > Math.abs(this.gTx) * 1.2;
    if (moved < 9) {
      var hit = this.hitCard(sx, sy);
      if (this.desktop) {
        // PC 三栏：卡片永久扇形展开。点任意卡 → 切焦点到那张（置顶）；点空白不收起
        if (this.phase === 0) this.expand(true);
        else if (hit >= 0 && hit !== this.focus) this.moveFocus(hit - this.focus, true);
      } else if (this.phase === 0) {
        // 手机/窄屏：保持原三段式
        this.expand(true);
      } else if (this.phase === 1) {
        if (hit >= 0) this.select(hit, true);
        else this.setPhase(0, true);          // 点空白收起
      } else {
        var onClose = sy < this.m.top + 50 && sx < 70;
        if (onClose || hit === this.selected) this.deselect(true);
      }
    } else if (vertical) {
      // 上下滑动直接切换卡片（上滑下一张、下滑上一张）
      this.swipeCard(this.gTy < 0 ? 1 : -1, true);
    }
    this.pull = 0;
  };

  // ── 渲染：状态 → DOM ──────────────────────────────────
  function render(d, els) {
    var m = d.m;
    if (!m || !els.cards.length) return;
    var persp = Math.max(m.cardW, m.cardH) / 0.55;
    var pc = clamp(d.sheet);
    var pl = clamp(d.pull, -20, 400);
    var fan = clamp(d.fan);
    var phase = d.phase;

    // 当前舞台高度（随 fan 从堆叠高度插值到展开高度）。必须先算出，
    // 供下面逐卡可见性判断使用——不能用堆叠态测的 m.H，否则展开态后面的卡会被误隐藏。
    var stackH = m.stackTop + Math.max(0, m.count - 1) * PEEK + m.cardH + 24;
    var expandH = m.stackTop + Math.max(0, m.count - 1) * m.fanGap + m.cardH + 24;
    var detailH = m.selY + m.cardH + 18;
    // PC 展开态用卡匣紧凑高度（只露焦点±2 张），其余按 fan 插值
    var targetH = phase === 2 ? detailH
      : (d.desktop ? (stackH + (m.carouselH - stackH) * fan) : (stackH + (expandH - stackH) * fan));

    var carousel = d.desktop && phase === 1;
    var viewEl = document.getElementById('view-wallet');
    if (viewEl) {
      if (carousel) viewEl.setAttribute('data-carousel', '1');
      else viewEl.removeAttribute('data-carousel');
    }
    for (var i = 0; i < els.cards.length && i < d.n; i++) {
      var card = els.cards[i];
      var ty = d.y[i];

      if (carousel) {
        // PC 卡匣：用 CSS transition 驱动淡入淡出 + 3D 倾斜（transform 由 CSS 类控制，不逐帧写）
        var rel = i - d.focus;
        var ar = Math.abs(rel);
        var state = ar === 0 ? 'cur' : ar === 1 ? (rel < 0 ? 'up1' : 'dn1') : ar === 2 ? (rel < 0 ? 'up2' : 'dn2') : 'far';
        if (card._cs !== state) { card.dataset.cs = state; card._cs = state; }
        card.style.zIndex = String(ar === 0 ? 60 : 40 - ar);
        card.style.opacity = '';            // 交给 CSS（[data-cs] 规则）控制淡入淡出
        card.classList.toggle('is-current', ar === 0);
        // 清除非 carousel 分支残留的内联 transform，让 CSS 的 [data-cs] 规则接管
        if (card.style.transform) card.style.transform = '';
        // 位移写进 CSS 变量，旋转/缩放由 CSS 的 [data-cs] 规则组合
        card.style.setProperty('--ty', ty.toFixed(1) + 'px');
      } else {
        var tilt = clamp(-d.v[i] * 0.011, -16, 16);
        var th = tilt * Math.PI / 180;
        var s = d.sc[i];
        // 焦点卡轻微放大；展开态焦点更明显
        var focusBoost = (phase !== 2 && i === d.focus) ? (0.04 + 0.04 * fan) : 0;
        s = s * (1 + focusBoost);
        var m7 = (-s * Math.sin(th)) / persp;
        var e = s * Math.cos(th) + ty * m7;
        card.style.transform = 'matrix3d(' + [s,0,0,0, 0,e,0,m7, 0,0,1,0, 0,ty,0,1].join(',') + ')';
        if (card._cs) { delete card.dataset.cs; card._cs = ''; }
        if (card.style.getPropertyValue('--ty')) card.style.removeProperty('--ty');
        // 堆叠/展开：焦点卡置顶；选中态：选中卡置顶
        var topIdx = phase === 2 ? d.selected : d.focus;
        card.style.zIndex = String(i === topIdx ? 60 : i + 2);
        // 超出当前舞台的卡隐藏。堆叠/展开态用动态舞台高度 targetH（展开时舞台会变高），
        // 选中态非选中卡沉到 m.H 之下仍要隐藏。
        var boundH = phase === 2 ? m.H : targetH;
        card.style.opacity = (ty > boundH + 24 || ty + m.cardH < -40) ? '0' : '1';
        card.classList.toggle('is-current', phase === 2 ? i === d.selected : i === d.focus);
      }
      // 紧贴焦点卡下方的那张卡，其顶部被焦点卡不透明卡面盖住，账号数徽章需下移到真正露出的区间
      var cnt = card.querySelector('.idcard-count');
      var peek = phase !== 2 && i === d.focus + 1;
      // 焦点卡（置顶且不透明）盖住本卡顶部约 (cardH - fanGap)；可见带从那里往下，
      // 且焦点居中时本卡更靠近屏幕底栏，故取可见带上沿+余量，避免被底栏或下一张卡遮挡。
      var peekTop = Math.round((m.cardH - m.fanGap) + 2);
      if (cnt) {
        cnt.classList.toggle('is-peek', peek);
        cnt.style.top = peek ? peekTop + 'px' : '';
      }
      var peekVal = card.querySelector('.idcard-peek-value');
      if (peekVal) {
        peekVal.classList.toggle('is-peek', peek);
        // 可见带窄（尤其手机）：身份值与账号徽章同一行、分列左右，避免堆叠超出露出区
        peekVal.style.top = peek ? peekTop + 'px' : '';
      }
      var peekKind = card.querySelector('.idcard-peek-kind');
      if (peekKind) {
        peekKind.classList.toggle('is-peek', peek);
        peekKind.style.top = peek ? peekTop + 'px' : '';
        // 归属标签紧跟账号数右侧（左对齐），按账号数实际宽度定位；文本变化时才重新量宽
        if (peek && cnt) {
          var key = cnt.textContent;
          if (peekKind._key !== key) {
            peekKind._key = key;
            peekKind.style.left = Math.round(22 + cnt.offsetWidth + 8) + 'px';
          }
        } else {
          peekKind._key = '';
          peekKind.style.left = '';
        }
      }
      var sh = els.sheens[i];
      if (sh) {
        sh.style.opacity = (Math.abs(tilt) / 16) * 0.9 + 0.08;
        sh.style.transform = 'translateY(' + ((0.1 - tilt / 28) * m.cardH) + 'px)';
      }
    }

    // 舞台高度随 phase 收缩：选中态只留卡片高度，详情面板紧跟其后，不再被推到屏幕外
    if (els.stage) els.stage.style.height = targetH.toFixed(1) + 'px';

    if (els.head) els.head.style.transform = 'translateY(' + (pl * 0.12 * (1 - pc)) + 'px)';

    if (els.sheet) {
      els.sheet.style.transform = 'translateY(' + ((1 - d.sheet) * (m.detailH + 60)) + 'px)';
      els.sheet.style.opacity = clamp(d.sheet * 1.9 - 0.1);
      els.sheet.style.pointerEvents = d.sheet > 0.6 ? 'auto' : 'none';
      var chips = els.sheet.querySelectorAll('.acct-chip');
      // 错峰淡入：仅前 8 个做轻微延迟，之后一律随 sheet 到位。
      // 旧公式 d.sheet*1.9 - j*0.12 在 j>=16 后恒为 0，导致账号多的卡
      // （如 63 个账号）只显示前 16 个——这里改成归一化，sheet 满值时全部 opacity=1。
      var shown = clamp(d.sheet);
      for (var j = 0; j < chips.length; j++) {
        var delay = Math.min(j, 8) * 0.06;
        var a = clamp((shown - delay) / (1 - delay));
        chips[j].style.opacity = a;
        chips[j].style.transform = 'translateY(' + ((1 - a) * 18) + 'px)';
      }
    }

    if (els.glow) els.glow.style.opacity = 1 - pc;

    if (els.dot) {
      els.dot.style.opacity = d.dotA;
      els.dot.style.transform = 'translate(' + (d.dotX - 19) + 'px,' + (d.dotY - 19) + 'px) scale(' + d.dotS + ')';
    }
  }

  // ── API（对齐 glassbar 的 init / attach / setActive 组织）──
  var driver = null;
  var els = { cards: [], sheens: [], head: null, sheet: null, glow: null, dot: null, stage: null };
  var attached = false;
  var active = true;
  var bound = false;

  function measure() {
    var stage = els.stage;
    if (!stage) return null;
    var W = stage.clientWidth || 360;
    var top = 8;
    var cardW = Math.min(400, W - 32);
    var cardH = Math.round(cardW * 0.62);
    var stackTop = top + 56;
    var selY = top + 54;
    var detailH = els.sheet ? (els.sheet.offsetHeight || 150) : 150;
    // 展开态每张卡露出的间距：约 0.6 张卡高，固定公式（不依赖会被 render 改写舞台高度）
    var fanGap = Math.max(PEEK, Math.round(cardH * 0.6));
    // PC 卡匣(carousel)：焦点卡正面居中，上下各露一张倾斜卡。
    // 卡片放大填满中栏；舞台高度按视口可用高度收紧，焦点卡落在可用区中部，减少上下留白。
    var pcCardW = Math.min(W - 40, 520);
    if (window.innerWidth >= 960) { cardW = pcCardW; cardH = Math.round(cardW * 0.6); }
    var vh = window.innerHeight || 800;
    var avail = Math.max(360, vh - 250);               // 顶栏+标题+底栏之外的可用高度
    var carouselH = Math.round(Math.min(avail, cardH * 2.1));
    // 焦点卡中心：放在舞台上半部，给下方相邻卡留出露出空间
    var carouselCenterY = Math.round((carouselH - cardH) * 0.32);
    return {
      W: W, top: top, cardW: cardW, cardH: cardH,
      H: Math.max(stage.clientHeight || 300, 300),
      stackTop: stackTop, selY: selY, sheetTop: selY + cardH + 22,
      detailH: detailH, count: els.cards.length, fanGap: fanGap,
      carouselH: carouselH, carouselCenterY: carouselCenterY
    };
  }

  function paintSkin() {
    var m = driver && driver.m;
    for (var i = 0; i < els.cards.length; i++) {
      var card = els.cards[i];
      var sk = cardSkin(card, i);
      card.classList.add('fan-card');
      if (m) {
        card.style.width = m.cardW + 'px';
        card.style.height = m.cardH + 'px';
        card.style.left = '50%';
        card.style.top = '0px';
        card.style.marginLeft = (-m.cardW / 2) + 'px';
      }
      card.style.background = 'linear-gradient(145deg,' + rgba(sk.c0) + ',' + rgba(sk.c1) + ')';
      var orb = card.querySelector('.fan-orb');
      if (!orb) {
        orb = document.createElement('span');
        orb.className = 'fan-orb';
        card.insertBefore(orb, card.firstChild);
      }
      // 参考实现的两层圆弧：大圆 r1=d·1.55 圆心(w·0.72, h·0.3+r1/2) 渐变 0.42→0.04；
      // 左下小圆 r2=d·0.9 圆心(w·0.08, h·1.05) 透明度 0.1
      var cw = m ? m.cardW : 360, ch = m ? m.cardH : 223;
      var d = Math.min(cw, ch), r1 = d * 1.55, r2 = d * 0.9;
      var c1x = cw * 0.72, c1y = ch * 0.3 + r1 / 2;
      orb.style.background =
        'radial-gradient(circle ' + (r1 / 2).toFixed(2) + 'px at ' + c1x.toFixed(2) + 'px ' + c1y.toFixed(2) + 'px,' + rgba(sk.orb, 0.42) + ',' + rgba(sk.orb, 0.04) + ' 100%),' +
        'radial-gradient(circle ' + (r2 / 2).toFixed(2) + 'px at ' + (cw * 0.08).toFixed(2) + 'px ' + (ch * 1.05).toFixed(2) + 'px,' + rgba(sk.orb, 0.1) + ',transparent 100%)';
    }
  }

  function buildGlow() {
    if (!els.stage || els.glow) return;
    var g = document.createElement('div');
    g.className = 'fan-glow';
    var order = [0, 3, 1], stops = [];
    for (var i = 0; i < order.length; i++) {
      var idx = order[i];
      var c = idx < els.cards.length ? cardSkin(els.cards[idx], idx).c0 : skin(idx).c0;
      stops.push('radial-gradient(circle at ' + (20 + 30 * i) + '% 86%,' + rgba(c, 0.22) + ',transparent 45%)');
    }
    g.style.background = stops.join(',');
    els.stage.insertBefore(g, els.stage.firstChild);
    els.glow = g;
  }

  function buildDot() {
    if (!els.stage || els.dot) return;
    var d = document.createElement('div');
    d.className = 'fan-touch-dot';
    els.stage.appendChild(d);
    els.dot = d;
  }

  function bind() {
    if (!els.stage || bound || !driver) return;
    var stage = els.stage;
    var pid = null, sx = 0, sy = 0;
    function local(e) {
      var r = stage.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    }
    stage.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (e.target.closest('.deck-dots')) return;
      pid = e.pointerId;
      var p = local(e); sx = p.x; sy = p.y;
      try { stage.setPointerCapture(pid); } catch (err) {}
      driver.begin(p.x, p.y);
    });
    stage.addEventListener('pointermove', function (e) {
      if (pid == null || e.pointerId !== pid) return;
      var p = local(e);
      driver.move(p.x - sx, p.y - sy);
    });
    function finish(e) {
      if (pid == null || (e && e.pointerId !== pid)) return;
      pid = null;
      driver.end();
    }
    stage.addEventListener('pointerup', finish);
    stage.addEventListener('pointercancel', finish);

    // PC 宽屏：滚轮在卡片区切换卡片（阻止页面滚动）；左右两栏各自原生滚动
    stage.addEventListener('wheel', function (e) {
      if (!driver || !driver.desktop || !driver.n) return;
      e.preventDefault();
      var dir = e.deltaY > 0 ? 1 : -1;
      driver.swipeCard(dir, true);
    }, { passive: false });

    bound = true;
  }

  function App_viewIsWallet() {
    var v = document.getElementById('view-wallet');
    return !v || v.classList.contains('active');
  }

  function frame(now) {
    requestAnimationFrame(frame);
    if (!attached || !active || !driver) return;
    driver.sample(now / 1000);
    render(driver, els);
  }
  requestAnimationFrame(frame);

  var api = {
    init: function (opts) {
      opts = opts || {};
      driver = new Driver({
        onSelect: opts.onSelect, onDeselect: opts.onDeselect,
        onPhase: opts.onPhase, onFocus: opts.onFocus
      });
      return api;
    },
    attach: function (opts) {
      opts = opts || {};
      if (!driver) api.init(opts);
      els.stage = document.getElementById(opts.stage || 'deckStage');
      els.sheet = document.getElementById(opts.sheet || 'deckDetail');
      els.head = document.querySelector('#view-wallet .view-head');
      if (!els.stage) return;
      // renderWallet 会重建 DOM：旧的光晕/触点节点与手势绑定都已失效，必须重置
      els.glow = null; els.dot = null; bound = false;
      els.cards = Array.prototype.slice.call(els.stage.querySelectorAll('.idcard'));
      els.sheens = els.cards.map(function (c) { return c.querySelector('.idcard-shine'); });
      buildGlow();
      buildDot();
      var m = measure();
      if (m) {
        els.stage.style.height = (m.stackTop + Math.max(0, m.count - 1) * PEEK + m.cardH + 24) + 'px';
        driver.setMetrics(m);
      }
      paintSkin();
      bind();
      attached = true;
      active = App_viewIsWallet();
      render(driver, els);
    },
    expand: function () {
      if (!driver || !driver.n) return;
      driver.auto = false; driver.idleAt = driver.clock; driver.userReset = false;
      driver.expand(true);
    },
    select: function (i) {
      if (!driver || !driver.n) return;
      driver.auto = false; driver.idleAt = driver.clock; driver.userReset = false;
      driver.select(i, true);
    },
    deselect: function () {
      if (!driver) return;
      driver.auto = false; driver.idleAt = driver.clock; driver.userReset = false;
      driver.deselect(true);
    },
    moveFocus: function (delta) {
      if (!driver) return;
      driver.auto = false; driver.idleAt = driver.clock; driver.userReset = false;
      driver.moveFocus(delta, true);
    },
    setActive: function (on) {
      active = !!on;
      if (driver) driver.last = null;    // 切回时避免 dt 突跳
    },
    // PC 宽屏三栏模式开关：开启后卡片保持展开、滚轮/点击切卡；窄屏关闭保持原三段式
    setDesktop: function (on) {
      if (driver) driver.desktop = !!on;
    },
    refresh: function () {
      if (!driver || !els.stage) return;
      var m = measure();
      if (!m) return;
      driver.setMetrics(m, true);   // resize 时保留卡片位置，避免抽搐
      paintSkin();
    },
    get selected() { return driver ? driver.selected : -1; },
    get phase() { return driver ? driver.phase : 0; },
    get focus() { return driver ? driver.focus : 0; }
  };
  CC.walletfan = api;
})();
