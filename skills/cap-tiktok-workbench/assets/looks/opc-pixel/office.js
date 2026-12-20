(function () {
  'use strict';

  /*
   * Furniture drawing and character sprites adapted from Claw-Empire.
   * Copyright 2026 GreenSheep01201. Licensed under Apache License 2.0.
   * Source: https://github.com/GreenSheep01201/claw-empire
   * Commit: 66a24ea7df2435ef897c48c147deb7ec572c01c2
   * Modifications: Canvas renderer, local state integration, responsive layout,
   * keyboard interaction, accessible labels, reduced motion and offline assets.
   * See LICENSE-Apache-2.0.txt and NOTICE.txt in this folder.
   *
   * 船长工作台大师 · 船长OPC超级个体：复制自船长OPC工作台的像素办公室（office-dispatch.js），
   * 改成按学员公司配置排座：老板坐中央统筹席，统筹助理在前方统筹席，其余岗位每 3 个一组围共享桌；
   * 组名、办公室标题从 mount 的 options 读；去掉了原作者的人物形象、品牌字样和资料库链接。
   */
  var mounted = new WeakMap();
  var spriteCache = new Map();
  var font = '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';
  var departments = [
    { id: 'research', name: '市场情报', icon: '🔎', accent: 0xb78c5e, rug: 0x503e35 },
    { id: 'planning', name: '内容策划', icon: '📋', accent: 0x6795b7, rug: 0x31465e },
    { id: 'design', name: '视觉设计', icon: '🎨', accent: 0xa66b9f, rug: 0x543b57 },
    { id: 'video', name: '视频制作', icon: '🎬', accent: 0xb38b6a, rug: 0x503e35 },
    { id: 'listing', name: '商品运营', icon: '📦', accent: 0x7492ac, rug: 0x354858 },
    { id: 'operations', name: '客户与财务', icon: '⚙', accent: 0x6ca18b, rug: 0x394e44 }
  ];
  // Salon edition: all additions stay inside this renderer and use local Canvas art.
  var statusLabels = { assigned:'已派单', review:'待验收', approved:'已验收', working: '工作中', idle: '待命', offline: '离线', unconnected: '待连接' };
  var statusColors = { assigned:'#e1c68b', review:'#c4b0ed', approved:'#94d5b9', working: '#86cf9c', idle: '#e1c68b', offline: '#a0a5a6', unconnected: '#b5b1a9' };
  var aliases = {
    boss: 'ceo', ceo: 'ceo', '负责人': 'ceo', '老板': 'ceo',
    research: 'research', intelligence: 'research', '情报': 'research', '市场情报': 'research',
    planning: 'planning', content: 'planning', '策划': 'planning', '内容策划': 'planning',
    design: 'design', visual: 'design', art: 'design', '设计': 'design', '视觉设计': 'design',
    video: 'video', production: 'video', '视频': 'video', '视频制作': 'video',
    listing: 'listing', product: 'listing', products: 'listing', '商品': 'listing', '商品运营': 'listing',
    operations: 'operations', operation: 'operations', service: 'operations', finance: 'operations', personnel: 'operations',
    '运营': 'operations', '客服': 'operations', '财务': 'operations', '客户与财务': 'operations'
  };
  var defaultDepartments = { boss: 'ceo', research: 'research', planning: 'planning', design: 'design', video: 'video', listing: 'listing', service: 'operations', finance: 'operations', personnel: 'operations' };

  function hash(value) {
    var v = String(value), result = 0;
    for (var i = 0; i < v.length; i += 1) result = (result * 31 + v.charCodeAt(i)) >>> 0;
    return result;
  }
  function departmentOf(member, getter) {
    var value;
    try { value = getter ? getter(member) : member.department; } catch (_) { value = member.department; }
    if (value && typeof value === 'object') value = value.id || value.name;
    if (value != null && String(value).trim()) return aliases[String(value).trim().toLowerCase()] || 'operations';
    return defaultDepartments[member.id] || 'operations';
  }

  function spriteKey(member) {
    member = member || {};
    var custom = String(member.spriteKey || '');
    if (/^(?:[1-9]|1[0-2])-(?:D-[123]|[LR]-1)$/.test(custom)) return custom;
    if (member.id === 'boss') return '12-D-1';
    // Personnel shares the proven 8-series walk cycle; a purple organization badge
    // and matching workstation identify this as its own, separately routed role.
    var defaults = { boss: 12, research: 3, planning: 8, design: 7, video: 2, listing: 1, service: 10, finance: 5, personnel: 8 };
    return (defaults[member.id] || hash(member.id == null ? '' : member.id) % 12 + 1) + '-D-1';
  }

  function mount(canvas, options) {
    if (!canvas || typeof canvas.getContext !== 'function') throw new TypeError('CaptainOffice.mount requires a canvas element.');
    if (mounted.has(canvas)) mounted.get(canvas).destroy();
    options = options || {};
    var ctx = canvas.getContext('2d');
    if (!ctx) return { resize: function () {}, destroy: function () {} };
    var getMembers = typeof options.getMembers === 'function' ? options.getMembers : function () { return []; };
    var officeTitle = String(options.officeTitle || 'AI 办公室'), frontId = options.frontId || 'chief';
    var getTheme = typeof options.getTheme === 'function' ? options.getTheme : function () { return 'office'; };
    var getDepartment = typeof options.getDepartment === 'function' ? options.getDepartment : null;
    var onSelect = typeof options.onSelect === 'function' ? options.onSelect : function () {};
    var onDepartment = typeof options.onDepartment === 'function' ? options.onDepartment : null;
    var getSelected = typeof options.getSelected === 'function' ? options.getSelected : (typeof options.getSelectedId === 'function' ? options.getSelectedId : null);
    var members = [], buckets = {}, layout = [], memberHits = [], roomHits = [];
    var width = 960, height = 640, ratio = 1, stopped = false, frameId = 0;
    var hoveredId = null, hoveredRoom = null, selectedId = null, keyboardId = null;
    var lastRead = -1000, lastPaint = -1000, signature = '', dirty = true;
    var textCache = new Map(), nameMetrics = new Map(), spriteSamples = new Map();
    var lastDeviceRatio = window.devicePixelRatio || 1, displayScale = 1, paintCount = 0;
    var media = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    var reducedMotion = media ? media.matches : false;
    var previousStyle = { height: canvas.style.height, width: canvas.style.width, minWidth: canvas.style.minWidth, maxWidth: canvas.style.maxWidth, display: canvas.style.display, imageRendering: canvas.style.imageRendering, touchAction: canvas.style.touchAction };
    var previousAttributes = { tabindex: canvas.getAttribute('tabindex'), role: canvas.getAttribute('role'), label: canvas.getAttribute('aria-label') };
    var lastLabel = '';
    canvas.style.width = '100%';
    canvas.style.display = 'block';
    canvas.style.imageRendering = 'auto';
    canvas.style.touchAction = 'pan-x pan-y';
    if (!canvas.hasAttribute('tabindex')) canvas.tabIndex = 0;
    canvas.setAttribute('role', 'group');

    // Adapted Apache-2.0 furniture source: drawing-core.ts
    function hashStr(s        )         {
      let h = 0;
      for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
      return Math.abs(h);
    }
    
    function blendColor(from        , to        , t        )         {
      const clamped = Math.max(0, Math.min(1, t));
      const fr = (from >> 16) & 0xff;
      const fg = (from >> 8) & 0xff;
      const fb = from & 0xff;
      const tr = (to >> 16) & 0xff;
      const tg = (to >> 8) & 0xff;
      const tb = to & 0xff;
      const r = Math.round(fr + (tr - fr) * clamped);
      const g = Math.round(fg + (tg - fg) * clamped);
      const b = Math.round(fb + (tb - fb) * clamped);
      return (r << 16) | (g << 8) | b;
    }
    
    function isLightColor(color        )          {
      const r = (color >> 16) & 0xff;
      const g = (color >> 8) & 0xff;
      const b = color & 0xff;
      const yiq = (r * 299 + g * 587 + b * 114) / 1000;
      return yiq >= 150;
    }
    
    function contrastTextColor(
      bgColor        ,
      darkColor         = OFFICE_PASTEL.ink,
      lightColor         = 0xffffff,
    )         {
      return isLightColor(bgColor) ? darkColor : lightColor;
    }
    
    function drawBandGradient(
      g          ,
      x        ,
      y        ,
      w        ,
      h        ,
      from        ,
      to        ,
      bands         = 8,
      alpha         = 1,
    )       {
      const safeBands = Math.max(2, bands);
      const bandH = h / safeBands;
      for (let i = 0; i < safeBands; i++) {
        const color = blendColor(from, to, i / (safeBands - 1));
        g.rect(x, y + i * bandH, w, bandH + 0.75).fill({ color, alpha });
      }
    }
    
    function drawBunting(
      parent           ,
      x        ,
      y        ,
      w        ,
      colorA        ,
      colorB        ,
      alpha         = 0.7,
    )       {
      const g = new Graphics();
      g.moveTo(x, y)
        .lineTo(x + w, y)
        .stroke({ width: 1, color: 0x33261a, alpha: 0.6 });
      const flagCount = Math.max(6, Math.floor(w / 24));
      const step = w / flagCount;
      for (let i = 0; i < flagCount; i++) {
        const fx = x + i * step + step / 2;
        const fy = y + (i % 2 === 0 ? 1 : 2.5);
        g.moveTo(fx - 4.2, fy)
          .lineTo(fx + 4.2, fy)
          .lineTo(fx, fy + 6.2)
          .fill({ color: i % 2 === 0 ? colorA : colorB, alpha });
        g.moveTo(fx, fy)
          .lineTo(fx, fy + 1.8)
          .stroke({ width: 0.5, color: 0xffffff, alpha: 0.14 });
      }
      parent.addChild(g);
    }
    
    function drawRoomAtmosphere(
      parent           ,
      x        ,
      y        ,
      w        ,
      h        ,
      wallColor        ,
      accent        ,
    )       {
      const g = new Graphics();
      const topPanelH = Math.max(20, Math.min(34, h * 0.22));
      drawBandGradient(
        g,
        x + 1,
        y + 1,
        w - 2,
        topPanelH,
        blendColor(wallColor, 0xffffff, 0.24),
        blendColor(wallColor, 0xffffff, 0.05),
        7,
        0.75,
      );
      g.rect(x + 1, y + topPanelH + 1, w - 2, 1.2).fill({ color: blendColor(wallColor, 0xffffff, 0.3), alpha: 0.28 });
      g.rect(x + 1, y + h - 14, w - 2, 10).fill({ color: blendColor(wallColor, 0x000000, 0.5), alpha: 0.14 });
      g.rect(x + 3, y + h - 14, w - 6, 1).fill({ color: blendColor(accent, 0xffffff, 0.45), alpha: 0.22 });
      parent.addChild(g);
    }
    
    /* ================================================================== */
    /*  Drawing helpers                                                    */
    /* ================================================================== */
    
    function drawTiledFloor(g, x, y, w, h, c1, c2) {
      for (var ty = 0; ty < h; ty += TILE) for (var tx = 0; tx < w; tx += TILE) {
        var even = ((tx / TILE + ty / TILE) & 1) === 0;
        g.rect(x + tx, y + ty, Math.min(TILE + 1, w - tx), Math.min(TILE + 1, h - ty)).fill(even ? c1 : c2);
      }
    }
    
    /** Draw a soft ambient glow (radial gradient approximation using concentric ellipses) */
    function drawAmbientGlow(
      parent           ,
      cx        ,
      cy        ,
      radius        ,
      color        ,
      alpha         = 0.15,
    ) {
      const g = new Graphics();
      const steps = 6;
      for (let i = steps; i >= 1; i--) {
        const r = radius * (i / steps);
        const a = alpha * (1 - i / (steps + 1));
        g.ellipse(cx, cy, r, r * 0.6).fill({ color, alpha: a });
      }
      parent.addChild(g);
      return g;
    }
    
    /** Draw a small window on the wall with warm sunlight filter and curtains */
    function drawWindow(parent           , x        , y        , w         = 24, h         = 18) {
      const g = new Graphics();
      // Outer frame shadow
      g.roundRect(x + 1.5, y + 1.5, w, h, 2).fill({ color: 0x000000, alpha: 0.12 });
      // Frame (warmer wood-tone)
      g.roundRect(x, y, w, h, 2).fill(0x8a7a68);
      g.roundRect(x, y, w, h, 2).stroke({ width: 0.5, color: 0xa09080, alpha: 0.4 });
      // Glass panes (warm sky gradient tones)
      const pw = (w - 5) / 2,
        ph = (h - 5) / 2;
      g.rect(x + 2, y + 2, pw, ph).fill(0x8abcdd);
      g.rect(x + pw + 3, y + 2, pw, ph).fill(0x9accee);
      g.rect(x + 2, y + ph + 3, pw, ph).fill(0x9accee);
      g.rect(x + pw + 3, y + ph + 3, pw, ph).fill(0x8abcdd);
      // Cloud silhouettes (more puffy)
      g.circle(x + 6, y + 5, 1.5).fill({ color: 0xffffff, alpha: 0.2 });
      g.circle(x + 8, y + 5.5, 2.2).fill({ color: 0xffffff, alpha: 0.18 });
      g.circle(x + 10, y + 5.8, 1.8).fill({ color: 0xffffff, alpha: 0.16 });
      g.circle(x + w - 7, y + h - 7, 1.5).fill({ color: 0xffffff, alpha: 0.14 });
      g.circle(x + w - 9, y + h - 6.5, 1.8).fill({ color: 0xffffff, alpha: 0.12 });
      // Warm sunlight overlay on glass
      g.rect(x + 2, y + 2, w - 4, h - 4).fill({ color: 0xffe8a0, alpha: 0.1 });
      // Grid bars (wooden mullions)
      g.rect(x + w / 2 - 0.6, y + 2, 1.2, h - 4).fill({ color: 0x7a6a58, alpha: 0.4 });
      g.rect(x + 2, y + h / 2 - 0.5, w - 4, 1).fill({ color: 0x7a6a58, alpha: 0.35 });
      // Reflection highlight (brighter, diagonal)
      g.moveTo(x + 3, y + 3)
        .lineTo(x + 8, y + 3)
        .lineTo(x + 3, y + 6.5)
        .fill({ color: 0xffffff, alpha: 0.28 });
      g.rect(x + pw + 4, y + 3, 3, 2).fill({ color: 0xffffff, alpha: 0.12 });
      // Mini curtains (soft dusty rose)
      g.moveTo(x + 1, y + 1)
        .quadraticCurveTo(x + 3, y + h * 0.4, x + 1, y + h - 2)
        .stroke({ width: 1.5, color: 0xd8b0b8, alpha: 0.35 });
      g.moveTo(x + w - 1, y + 1)
        .quadraticCurveTo(x + w - 3, y + h * 0.4, x + w - 1, y + h - 2)
        .stroke({ width: 1.5, color: 0xd8b0b8, alpha: 0.35 });
      // Curtain top valance
      g.roundRect(x, y, w, 2, 1).fill({ color: 0xd8b0b8, alpha: 0.25 });
      // Sill (warmer wood) with tiny plant
      g.rect(x - 2, y + h, w + 4, 3).fill(0x8a7a68);
      g.rect(x - 2, y + h, w + 4, 1.2).fill({ color: 0xa09080, alpha: 0.3 });
      // Tiny windowsill plant
      g.circle(x + w / 2, y + h - 1, 2).fill(0x7cb898);
      g.circle(x + w / 2 - 1, y + h - 2, 1.5).fill(0x92c8aa);
      g.roundRect(x + w / 2 - 1.5, y + h, 3, 2, 0.5).fill(0xd88060);
      // Sunlight beam cast below window (warm ambient glow on floor)
      g.moveTo(x, y + h + 3)
        .lineTo(x + w, y + h + 3)
        .lineTo(x + w + 8, y + h + 22)
        .lineTo(x - 8, y + h + 22)
        .fill({ color: 0xffeebb, alpha: 0.05 });
      g.moveTo(x + 2, y + h + 5)
        .lineTo(x + w - 2, y + h + 5)
        .lineTo(x + w + 4, y + h + 16)
        .lineTo(x - 4, y + h + 16)
        .fill({ color: 0xffeebb, alpha: 0.03 });
      // Warm sunlight streaming through window
      g.rect(x + 1, y + h + 3, w - 2, 12).fill({ color: 0xfff4d0, alpha: 0.05 });
      parent.addChild(g);
      return g;
    }
    
    /** Draw a small wall clock with shadow and detail */
    function drawWallClock(parent           , x        , y        ) {
      const clock = new Container();
      clock.position.set(x, y);
    
      const g = new Graphics();
      // Shadow behind clock
      g.circle(1, 1, 8).fill({ color: 0x000000, alpha: 0.12 });
      // Outer ring (frame)
      g.circle(0, 0, 8).fill(0xdddddd);
      g.circle(0, 0, 8).stroke({ width: 1.8, color: 0x555555 });
      // Inner face
      g.circle(0, 0, 6.5).fill(0xfcfcf8);
      // Hour marks (thicker at 12/3/6/9)
      for (let i = 0; i < 12; i++) {
        const angle = (i * Math.PI * 2) / 12 - Math.PI / 2;
        const r = 5.2;
        const isCardinal = i % 3 === 0;
        g.circle(Math.cos(angle) * r, Math.sin(angle) * r, isCardinal ? 0.6 : 0.35).fill(0x333333);
      }
      clock.addChild(g);
    
      const hourHand = new Graphics();
      hourHand.moveTo(0, 0).lineTo(0, -3.5).stroke({ width: 1, color: 0x222222 });
      clock.addChild(hourHand);
    
      const minuteHand = new Graphics();
      minuteHand.moveTo(0, 0).lineTo(0, -5.2).stroke({ width: 0.7, color: 0x444444 });
      clock.addChild(minuteHand);
    
      const secondHand = new Graphics();
      secondHand.moveTo(0, 1.6).lineTo(0, -5.8).stroke({ width: 0.35, color: 0xcc3333 });
      clock.addChild(secondHand);
    
      // Center dot
      const center = new Graphics();
      center.circle(0, 0, 1).fill(0xcc3333);
      center.circle(0, 0, 0.5).fill(0xff5555);
      clock.addChild(center);
    
      const visual                  = { hourHand, minuteHand, secondHand };
      applyWallClockTime(visual, new Date());
    
      parent.addChild(clock);
      return visual;
    }
    
    function applyWallClockTime(clock                 , now      )       {
      const minuteValue = now.getMinutes() + now.getSeconds() / 60;
      const hourValue = (now.getHours() % 12) + minuteValue / 60;
      const secondValue = now.getSeconds() + now.getMilliseconds() / 1000;
      clock.minuteHand.rotation = (minuteValue / 60) * Math.PI * 2;
      clock.hourHand.rotation = (hourValue / 12) * Math.PI * 2;
      clock.secondHand.rotation = (secondValue / 60) * Math.PI * 2;
    }
    
    /** Draw a small picture frame on the wall */
    function drawPictureFrame(parent           , x        , y        ) {
      const g = new Graphics();
      g.roundRect(x, y, 16, 12, 1).fill(0x8b6914);
      g.rect(x + 1.5, y + 1.5, 13, 9).fill(0x445577);
      // Tiny landscape
      g.rect(x + 1.5, y + 7, 13, 3.5).fill(0x448844);
      g.circle(x + 11, y + 4, 1.5).fill(0xffdd44);
      parent.addChild(g);
      return g;
    }
    
    /** Draw a small rug/carpet under desk area */
    function drawRug(parent           , cx        , cy        , w        , h        , color        ) {
      const g = new Graphics();
      g.roundRect(cx - w / 2, cy - h / 2, w, h, 3).fill({ color, alpha: 0.3 });
      // Border pattern
      g.roundRect(cx - w / 2 + 2, cy - h / 2 + 2, w - 4, h - 4, 2).stroke({ width: 0.8, color, alpha: 0.2 });
      // Inner pattern
      g.roundRect(cx - w / 2 + 5, cy - h / 2 + 5, w - 10, h - 10, 1).stroke({ width: 0.4, color: 0xffffff, alpha: 0.06 });
      parent.addChild(g);
      return g;
    }
    
    /** Draw a ceiling light fixture */
    function drawCeilingLight(parent           , x        , y        , color        ) {
      const g = new Graphics();
      // Soft outer glow
      g.ellipse(x, y + 10, 20, 6).fill({ color: 0xfff5dd, alpha: 0.04 });
      // Light cone (downward, warm metal)
      g.rect(x - 2, y, 4, 3).fill(0x908070);
      g.rect(x - 5, y + 3, 10, 2).fill(0xb8a890);
      // Bulb highlight
      g.rect(x - 1, y + 1, 2, 2).fill({ color: 0xffffff, alpha: 0.2 });
      // Warm glow
      g.ellipse(x, y + 8, 16, 5).fill({ color, alpha: 0.06 });
      g.ellipse(x, y + 7, 10, 3.5).fill({ color, alpha: 0.1 });
      g.ellipse(x, y + 6, 5, 2).fill({ color: 0xfff5dd, alpha: 0.08 });
      parent.addChild(g);
      return g;
    }
    
    /** Draw a trash can */
    function drawTrashCan(parent           , x        , y        ) {
      const g = new Graphics();
      // Can body (trapezoid-ish)
      g.roundRect(x - 4, y, 8, 10, 1).fill(0x777788);
      g.roundRect(x - 4.5, y - 1, 9, 2, 1).fill(0x888899);
      // Paper sticking out
      g.roundRect(x - 2, y - 3, 4, 3, 0.5).fill(0xeeeeee);
      parent.addChild(g);
      return g;
    }
    
    /** Draw a water cooler */
    function drawWaterCooler(parent           , x        , y        ) {
      const g = new Graphics();
      // Base
      g.roundRect(x - 5, y + 10, 10, 14, 1).fill(0xdddddd);
      // Water bottle
      g.roundRect(x - 4, y, 8, 12, 3).fill(0x88ccff);
      g.roundRect(x - 4, y, 8, 12, 3).stroke({ width: 0.5, color: 0x66aadd });
      // Water level
      g.rect(x - 3, y + 3, 6, 8).fill({ color: 0x44aaff, alpha: 0.4 });
      // Tap
      g.rect(x + 3, y + 16, 3, 2).fill(0x999999);
      parent.addChild(g);
      return g;
    }
    
    
    // Adapted Apache-2.0 furniture source: drawing-furniture-a.ts
    function drawDesk(parent           , dx        , dy        , working         )           {
      const g = new Graphics();
      // Shadow (softer, multi-layer)
      g.ellipse(dx + DESK_W / 2, dy + DESK_H + 4, DESK_W / 2 + 6, 6).fill({ color: 0x000000, alpha: 0.06 });
      g.ellipse(dx + DESK_W / 2, dy + DESK_H + 3, DESK_W / 2 + 4, 5).fill({ color: 0x000000, alpha: 0.1 });
      g.ellipse(dx + DESK_W / 2, dy + DESK_H + 2, DESK_W / 2 + 2, 3.5).fill({ color: 0x000000, alpha: 0.12 });
      // Desk legs (subtle, peeking below)
      g.roundRect(dx + 3, dy + DESK_H - 2, 3, 6, 1).fill(0xb89060);
      g.roundRect(dx + DESK_W - 6, dy + DESK_H - 2, 3, 6, 1).fill(0xb89060);
      // Desk body (warm wood grain with richer layering)
      g.roundRect(dx, dy, DESK_W, DESK_H, 3).fill(0xbe9860);
      g.roundRect(dx + 1, dy + 1, DESK_W - 2, DESK_H - 2, 2).fill(0xd4b478);
      g.roundRect(dx + 2, dy + 2, DESK_W - 4, DESK_H - 4, 1.5).fill(0xe0c490);
      // Subtle desk-top gradient (warm highlight)
      g.roundRect(dx + 2, dy + 2, DESK_W - 4, 6, 1).fill({ color: 0xf5dca0, alpha: 0.25 });
      // Wood grain lines (warm, varied width)
      for (let i = 0; i < 4; i++) {
        const w = 0.25 + (i % 2) * 0.1;
        g.moveTo(dx + 4, dy + 5 + i * 5.5)
          .lineTo(dx + DESK_W - 4, dy + 5 + i * 5.5)
          .stroke({ width: w, color: 0xc4a060, alpha: 0.2 });
      }
      // Desk edge highlight (warmer, with bottom shadow)
      g.moveTo(dx + 2, dy + 1)
        .lineTo(dx + DESK_W - 2, dy + 1)
        .stroke({ width: 0.6, color: 0xf0d890, alpha: 0.45 });
      g.moveTo(dx + 2, dy + DESK_H - 1)
        .lineTo(dx + DESK_W - 2, dy + DESK_H - 1)
        .stroke({ width: 0.5, color: 0xa88050, alpha: 0.2 });
      // ── Keyboard at TOP (closest to character above) ──
      g.roundRect(dx + DESK_W / 2 - 10, dy + 2, 20, 7, 1.5).fill(0x788498);
      g.roundRect(dx + DESK_W / 2 - 10, dy + 2, 20, 7, 1.5).stroke({ width: 0.3, color: 0x5c6a80, alpha: 0.5 });
      // Keyboard highlight
      g.moveTo(dx + DESK_W / 2 - 8, dy + 2.5)
        .lineTo(dx + DESK_W / 2 + 8, dy + 2.5)
        .stroke({ width: 0.4, color: 0xffffff, alpha: 0.1 });
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 6; c++) {
          g.roundRect(dx + DESK_W / 2 - 8 + c * 2.8, dy + 3.2 + r * 2.6, 2, 1.6, 0.3).fill(0xd4d9e6);
        }
      }
      // Spacebar
      g.roundRect(dx + DESK_W / 2 - 5, dy + 3.2 + 5.2, 10, 1.4, 0.3).fill(0xd4d9e6);
      // Paper stack (left, with slight rotation feel)
      g.ellipse(dx + 7, dy + 14, 6, 2).fill({ color: OFFICE_PASTEL.cocoa, alpha: 0.06 });
      g.rect(dx + 3, dy + 3, 9, 10).fill(0xf0e8dc);
      g.rect(dx + 3.5, dy + 2.5, 8.5, 10).fill(0xf4ede3);
      g.rect(dx + 4, dy + 2, 9, 10.5).fill(0xfffbf4);
      // Text lines on paper (more detailed)
      for (let i = 0; i < 4; i++) {
        const lw = 3 + ((i * 1.7) % 4);
        g.moveTo(dx + 5, dy + 4 + i * 2.2)
          .lineTo(dx + 5 + lw, dy + 4 + i * 2.2)
          .stroke({ width: 0.35, color: 0xb0a898, alpha: 0.3 + (i % 2) * 0.1 });
      }
      // Paper clip on paper
      g.moveTo(dx + 11, dy + 3)
        .lineTo(dx + 11, dy + 7)
        .stroke({ width: 0.5, color: 0xaaaaaa, alpha: 0.5 });
      g.moveTo(dx + 11, dy + 3)
        .quadraticCurveTo(dx + 13, dy + 3, dx + 13, dy + 5)
        .stroke({ width: 0.5, color: 0xaaaaaa, alpha: 0.5 });
      // Coffee mug (dusty rose accent, with steam)
      g.ellipse(dx + DESK_W - 8, dy + 8.5, 4.5, 1.8).fill({ color: OFFICE_PASTEL.cocoa, alpha: 0.07 });
      g.circle(dx + DESK_W - 8, dy + 7, 4.2).fill(0xf0dee5);
      g.circle(dx + DESK_W - 8, dy + 7, 4.2).stroke({ width: 0.5, color: 0xc5a0b0 });
      g.circle(dx + DESK_W - 8, dy + 7, 2.8).fill(0x8a6248);
      // Mug inner rim highlight
      g.circle(dx + DESK_W - 8, dy + 7, 2.8).stroke({ width: 0.3, color: 0xa07050, alpha: 0.4 });
      // Mug handle
      g.moveTo(dx + DESK_W - 3.8, dy + 5.5)
        .quadraticCurveTo(dx + DESK_W - 1.5, dy + 7, dx + DESK_W - 3.8, dy + 8.5)
        .stroke({ width: 0.9, color: 0xd7c0c9 });
      // Tiny steam wisps above mug
      g.moveTo(dx + DESK_W - 9, dy + 3)
        .quadraticCurveTo(dx + DESK_W - 10, dy + 1, dx + DESK_W - 9, dy - 0.5)
        .stroke({ width: 0.4, color: 0xcccccc, alpha: 0.2 });
      g.moveTo(dx + DESK_W - 7, dy + 3)
        .quadraticCurveTo(dx + DESK_W - 6, dy + 1, dx + DESK_W - 7, dy - 0.5)
        .stroke({ width: 0.4, color: 0xcccccc, alpha: 0.15 });
      // ── Monitor at BOTTOM (character looks down at it) ──
      const mx = dx + DESK_W / 2 - 10;
      const my = dy + DESK_H - 16;
      // Monitor shadow
      g.ellipse(mx + 10, my + 13, 11, 2.5).fill({ color: OFFICE_PASTEL.cocoa, alpha: 0.07 });
      // Monitor bezel
      g.roundRect(mx, my, 20, 13, 2).fill(0x3e4858);
      g.roundRect(mx, my, 20, 13, 2).stroke({ width: 0.6, color: 0x5a6678 });
      // Screen
      g.roundRect(mx + 1.5, my + 1, 17, 10, 1).fill(working ? 0x89c8b9 : 0x1e2836);
      if (working) {
        // Code lines on screen (colorful IDE look)
        const codeColors = [0xe1fff8, 0xf8d876, 0xa8d8ea, 0xf0b8c8];
        for (let i = 0; i < 4; i++) {
          const lineW = 3 + ((i * 2.3) % 7);
          const indent = i === 2 ? 2 : 0;
          g.moveTo(mx + 3.5 + indent, my + 2.5 + i * 2.2)
            .lineTo(mx + 3.5 + indent + lineW, my + 2.5 + i * 2.2)
            .stroke({ width: 0.7, color: codeColors[i % codeColors.length], alpha: 0.6 });
        }
        // Cursor blink line
        g.rect(mx + 4, my + 2.5, 0.5, 1.5).fill({ color: 0xffffff, alpha: 0.5 });
        // Screen glow on desk
        g.ellipse(mx + 10, my + 15, 12, 3).fill({ color: 0xa3ded1, alpha: 0.06 });
      } else {
        // Screensaver: tiny stars on dark screen
        g.circle(mx + 5, my + 4, 0.5).fill({ color: 0xffffff, alpha: 0.15 });
        g.circle(mx + 13, my + 6, 0.4).fill({ color: 0xffffff, alpha: 0.12 });
        g.circle(mx + 9, my + 8, 0.3).fill({ color: 0xffffff, alpha: 0.1 });
      }
      // Monitor webcam dot
      g.circle(mx + 10, my + 0.5, 0.6).fill({ color: 0x44dd66, alpha: 0.3 });
      // Monitor stand (slimmer, modern)
      g.rect(mx + 8, my - 2.5, 4, 3).fill(0x4e5a70);
      g.roundRect(mx + 5, my - 4, 10, 2, 1).fill(0x5e6a82);
      g.roundRect(mx + 5, my - 4, 10, 1, 1).fill({ color: 0x7a88a0, alpha: 0.3 });
      // Pencil holder (right of monitor, cuter)
      g.roundRect(dx + DESK_W - 7, dy + DESK_H - 11, 5, 7, 1.5).fill(0x9ab8c8);
      g.roundRect(dx + DESK_W - 7, dy + DESK_H - 11, 5, 7, 1.5).stroke({ width: 0.3, color: 0x7a9aac, alpha: 0.4 });
      // Pencils (varied colors)
      g.rect(dx + DESK_W - 6.5, dy + DESK_H - 15, 1, 5).fill(0xffcb76);
      g.rect(dx + DESK_W - 5.5, dy + DESK_H - 14, 1, 4).fill(0xd5a5ae);
      g.rect(dx + DESK_W - 4.5, dy + DESK_H - 13.5, 1, 3.5).fill(0x8abfd0);
      // Sticky notes near monitor (stack of 2 colors)
      g.roundRect(mx + 15, my + 1, 4, 4, 0.5).fill(0xf8dea8);
      g.roundRect(mx + 15.5, my + 0.5, 3.5, 3.5, 0.5).fill(0xfce8c0);
      g.moveTo(mx + 16, my + 2.5)
        .lineTo(mx + 18, my + 2.5)
        .stroke({ width: 0.3, color: 0xa5804f, alpha: 0.4 });
      g.moveTo(mx + 16, my + 3.5)
        .lineTo(mx + 17.5, my + 3.5)
        .stroke({ width: 0.3, color: 0xa5804f, alpha: 0.3 });
      // Tiny succulent on desk corner
      g.circle(dx + 3, dy + DESK_H - 4, 2.5).fill(0x7cb898);
      g.circle(dx + 2, dy + DESK_H - 5, 1.8).fill(0x92c8aa);
      g.circle(dx + 4, dy + DESK_H - 5, 1.5).fill(0x9dd9c2);
      g.roundRect(dx + 1, dy + DESK_H - 2, 4, 2.5, 0.8).fill(0xd88060);
      parent.addChild(g);
      return g;
    }
    
    function drawChair(parent           , cx        , cy        , color        ) {
      const g = new Graphics();
      const chairBase = blendColor(color, OFFICE_PASTEL.creamWhite, 0.18);
      const chairMid = blendColor(color, OFFICE_PASTEL.creamWhite, 0.08);
      const chairShadow = blendColor(color, OFFICE_PASTEL.ink, 0.22);
      const chairDark = blendColor(color, OFFICE_PASTEL.ink, 0.35);
      // Floor shadow
      g.ellipse(cx, cy + 5, 18, 6).fill({ color: OFFICE_PASTEL.cocoa, alpha: 0.08 });
      // Wheel base (star pattern)
      g.circle(cx - 8, cy + 3, 1.5).fill({ color: 0x555555, alpha: 0.3 });
      g.circle(cx + 8, cy + 3, 1.5).fill({ color: 0x555555, alpha: 0.3 });
      g.circle(cx, cy + 4, 1.5).fill({ color: 0x555555, alpha: 0.3 });
      // Seat cushion
      g.ellipse(cx, cy, 16, 10).fill({ color: OFFICE_PASTEL.cocoa, alpha: 0.06 });
      g.ellipse(cx, cy, 15, 9).fill(chairBase);
      g.ellipse(cx, cy, 15, 9).stroke({ width: 1, color: chairShadow, alpha: 0.25 });
      // Seat highlight (subtle dome)
      g.ellipse(cx - 1, cy - 1.5, 11, 5.5).fill({ color: 0xffffff, alpha: 0.12 });
      g.ellipse(cx, cy + 3, 10, 3).fill({ color: chairShadow, alpha: 0.08 });
      // Cushion stitch line
      g.ellipse(cx, cy, 10, 6).stroke({ width: 0.3, color: chairShadow, alpha: 0.12 });
      // Armrests (rounded, softer)
      g.roundRect(cx - 17, cy - 5, 5, 13, 2.5).fill(chairMid);
      g.roundRect(cx - 17, cy - 5, 5, 13, 2.5).stroke({ width: 0.5, color: chairShadow, alpha: 0.2 });
      g.roundRect(cx + 12, cy - 5, 5, 13, 2.5).fill(chairMid);
      g.roundRect(cx + 12, cy - 5, 5, 13, 2.5).stroke({ width: 0.5, color: chairShadow, alpha: 0.2 });
      // Armrest top highlight
      g.roundRect(cx - 16, cy - 4.5, 3, 1, 0.5).fill({ color: 0xffffff, alpha: 0.12 });
      g.roundRect(cx + 13, cy - 4.5, 3, 1, 0.5).fill({ color: 0xffffff, alpha: 0.12 });
      // Backrest (ergonomic curve)
      g.roundRect(cx - 14, cy - 13, 28, 7, 4).fill(chairShadow);
      g.roundRect(cx - 14, cy - 13, 28, 7, 4).stroke({ width: 0.8, color: chairDark, alpha: 0.25 });
      // Backrest top highlight
      g.roundRect(cx - 12, cy - 12, 24, 2.5, 2).fill({ color: blendColor(chairBase, 0xffffff, 0.4), alpha: 0.4 });
      // Backrest lumbar support detail
      g.roundRect(cx - 10, cy - 9, 20, 2, 1).fill({ color: chairBase, alpha: 0.3 });
      // Seat cushion center detail
      g.ellipse(cx, cy - 0.5, 9, 3.2).fill({ color: blendColor(chairBase, OFFICE_PASTEL.softMint, 0.22), alpha: 0.5 });
      parent.addChild(g);
    }
    
    function drawPlant(parent           , x        , y        , variant         = 0) {
      const g = new Graphics();
      // Pot shadow (softer, larger)
      g.ellipse(x, y + 8, 8, 3).fill({ color: OFFICE_PASTEL.cocoa, alpha: 0.1 });
      g.ellipse(x, y + 7, 7, 2.5).fill({ color: OFFICE_PASTEL.cocoa, alpha: 0.07 });
      // Pot body (warm terra cotta with richer shading)
      g.roundRect(x - 5, y, 10, 7, 2).fill(0xd07858);
      g.roundRect(x - 4.5, y + 0.5, 9, 6, 1.5).fill(0xd88060);
      g.roundRect(x - 4, y + 1, 8, 5, 1.5).fill(0xe89070);
      // Pot highlight stripe
      g.roundRect(x - 3, y + 2, 6, 1, 0.5).fill({ color: 0xffffff, alpha: 0.08 });
      // Pot rim (thicker, with detail)
      g.roundRect(x - 6, y - 1.5, 12, 3.5, 1.8).fill(0xe08060);
      g.roundRect(x - 5.5, y - 1, 11, 2, 1.2).fill(0xf0a080);
      g.roundRect(x - 5, y - 1, 10, 1.2, 1).fill({ color: 0xffffff, alpha: 0.12 });
      // Pot decorative band
      g.roundRect(x - 4, y + 4, 8, 1, 0.5).fill({ color: 0xc06848, alpha: 0.3 });
      // Soil (richer)
      g.ellipse(x, y, 4.5, 1.8).fill(0x5e4530);
      g.ellipse(x - 1, y + 0.2, 2.5, 1).fill({ color: 0x7a5840, alpha: 0.5 });
      // Tiny soil pebble
      g.circle(x + 2.5, y - 0.3, 0.7).fill({ color: 0x8a6a50, alpha: 0.4 });
      if (variant % 4 === 0) {
        // Bushy monstera-style plant (soft mint)
        g.rect(x - 0.4, y - 2, 0.8, 3).fill(0x6aaa88);
        g.circle(x, y - 4, 6.5).fill(0x78bfa4);
        g.circle(x - 3, y - 6, 4.5).fill(0x89cfb5);
        g.circle(x + 3, y - 6.5, 4).fill(0x89cfb5);
        g.circle(x, y - 8.5, 4).fill(0x9dd9c2);
        g.circle(x - 2, y - 10, 2.8).fill(0xb7e7d5);
        g.circle(x + 2.5, y - 9.5, 2.2).fill(0xb7e7d5);
        // Leaf veins
        g.moveTo(x, y - 4)
          .lineTo(x, y - 8)
          .stroke({ width: 0.3, color: 0x5e9f7f, alpha: 0.3 });
        g.moveTo(x - 2, y - 6)
          .lineTo(x - 4, y - 8)
          .stroke({ width: 0.2, color: 0x5e9f7f, alpha: 0.2 });
        g.moveTo(x + 2, y - 6)
          .lineTo(x + 4, y - 8)
          .stroke({ width: 0.2, color: 0x5e9f7f, alpha: 0.2 });
        // Highlight leaves
        g.circle(x + 2, y - 7, 1.8).fill({ color: 0xffffff, alpha: 0.18 });
        g.circle(x - 2, y - 9.5, 1.2).fill({ color: 0xffffff, alpha: 0.12 });
      } else if (variant % 4 === 1) {
        // Tall cactus (mint-sage, more detailed)
        g.roundRect(x - 2.5, y - 12, 5, 12, 2.5).fill(0x6eaa88);
        g.roundRect(x - 2, y - 10, 4, 10, 2).fill(0x82bc9a);
        g.roundRect(x - 1.5, y - 9, 3, 8, 1.5).fill(0x92c8aa);
        // Cactus ribs
        g.moveTo(x - 1, y - 11)
          .lineTo(x - 1, y - 1)
          .stroke({ width: 0.25, color: 0x5a9a78, alpha: 0.3 });
        g.moveTo(x + 1, y - 11)
          .lineTo(x + 1, y - 1)
          .stroke({ width: 0.25, color: 0x5a9a78, alpha: 0.3 });
        // Arms (more rounded)
        g.roundRect(x - 7, y - 7, 5, 2.5, 1.2).fill(0x72b090);
        g.roundRect(x - 7, y - 10, 2.5, 5, 1.2).fill(0x82bc9a);
        g.roundRect(x + 2, y - 5, 5, 2.5, 1.2).fill(0x72b090);
        g.roundRect(x + 4.5, y - 8, 2.5, 5, 1.2).fill(0x82bc9a);
        // Spines (tiny dots)
        for (let i = 0; i < 5; i++) {
          g.circle(x + (i % 2 === 0 ? 2.5 : -2.5), y - 2 - i * 2, 0.3).fill({ color: 0xd8d0c0, alpha: 0.4 });
        }
        // Flower on top
        g.circle(x, y - 13, 2).fill(0xe3a8b2);
        g.circle(x - 1.2, y - 13.5, 1.5).fill(0xedb8c2);
        g.circle(x + 1.2, y - 13.5, 1.5).fill(0xedb8c2);
        g.circle(x, y - 13, 1).fill(0xf6d57a);
      } else if (variant % 4 === 2) {
        // Flower pot (mint stem + dusty blossoms, more flowers)
        g.rect(x - 0.5, y - 9, 1, 9).fill(0x6aaa88);
        g.rect(x - 2.5, y - 6, 0.8, 5).fill(0x7ab898);
        g.rect(x + 2, y - 5, 0.8, 4).fill(0x7ab898);
        // Leaves
        g.circle(x, y - 3.5, 5).fill(0x6eaa88);
        g.circle(x - 3.5, y - 5.5, 3.5).fill(0x82bc9a);
        g.circle(x + 3.5, y - 5.5, 3).fill(0x82bc9a);
        g.circle(x, y - 7, 3).fill(0x92c8aa);
        // Flowers (multiple, varied)
        g.circle(x, y - 10, 3).fill(0xe09aaa);
        g.circle(x - 1, y - 10.5, 1.8).fill(0xeaacb8);
        g.circle(x + 1, y - 10.5, 1.8).fill(0xeaacb8);
        g.circle(x, y - 10, 1.5).fill(0xf6d685);
        g.circle(x - 4, y - 8, 2.5).fill(0x9fbede);
        g.circle(x - 4, y - 8, 1.2).fill(0xf8efba);
        g.circle(x + 3.5, y - 8.5, 2).fill(0xf2b28a);
        g.circle(x + 3.5, y - 8.5, 1).fill(0xf7df97);
        // Tiny bud
        g.circle(x + 1.5, y - 12, 1.2).fill(0xe8a0b0);
      } else {
        // Snake plant / sansevieria (tall pointed leaves)
        const leafColors = [0x5e9a78, 0x6eaa88, 0x7cb898, 0x5a9070];
        for (let i = 0; i < 4; i++) {
          const lx = x + (i - 1.5) * 2.5;
          const lh = 10 + (i % 2) * 3;
          g.moveTo(lx, y)
            .lineTo(lx - 1.5, y - lh * 0.6)
            .lineTo(lx, y - lh)
            .lineTo(lx + 1.5, y - lh * 0.6)
            .lineTo(lx, y)
            .fill(leafColors[i]);
          // Leaf highlight stripe
          g.moveTo(lx, y)
            .lineTo(lx, y - lh + 1)
            .stroke({ width: 0.3, color: 0xb8e0c8, alpha: 0.25 });
        }
        // Yellow leaf edge detail
        g.moveTo(x - 2, y - 8)
          .lineTo(x - 3, y - 5)
          .stroke({ width: 0.3, color: 0xc8d8a8, alpha: 0.25 });
      }
      parent.addChild(g);
    }
    
    function drawWhiteboard(parent           , x        , y        ) {
      const g = new Graphics();
      // Shadow behind board (deeper, offset)
      g.roundRect(x + 2, y + 2, 38, 22, 2).fill({ color: 0x000000, alpha: 0.15 });
      g.roundRect(x + 1, y + 1, 38, 22, 2).fill({ color: 0x000000, alpha: 0.08 });
      // Frame (warmer silver)
      g.roundRect(x, y, 38, 22, 2).fill(0xcccccc);
      g.roundRect(x, y, 38, 22, 2).stroke({ width: 0.5, color: 0xaaaaaa });
      // Frame highlight (top edge)
      g.moveTo(x + 2, y + 0.5)
        .lineTo(x + 36, y + 0.5)
        .stroke({ width: 0.5, color: 0xffffff, alpha: 0.15 });
      // White surface
      g.roundRect(x + 2, y + 2, 34, 18, 1).fill(0xfaf8f2);
      // Content: colored lines + shapes
      const cc = [0x3b82f6, 0xef4444, 0x22c55e, 0xf59e0b];
      for (let i = 0; i < 3; i++) {
        g.moveTo(x + 5, y + 5 + i * 5)
          .lineTo(x + 5 + 8 + Math.random() * 16, y + 5 + i * 5)
          .stroke({ width: 1, color: cc[i], alpha: 0.6 });
      }
      // Small sticky notes
      g.rect(x + 26, y + 4, 6, 5).fill({ color: 0xffee88, alpha: 0.8 });
      g.rect(x + 26, y + 11, 6, 5).fill({ color: 0x88eeff, alpha: 0.8 });
      // Marker tray
      g.roundRect(x + 8, y + 21, 22, 3, 1).fill(0x999999);
      // Markers
      g.roundRect(x + 10, y + 20, 2, 3, 0.5).fill(0x3366ff);
      g.roundRect(x + 13, y + 20, 2, 3, 0.5).fill(0xff3333);
      g.roundRect(x + 16, y + 20, 2, 3, 0.5).fill(0x33aa33);
      parent.addChild(g);
    }
    
    
    // Adapted Apache-2.0 furniture source: drawing-furniture-b.ts
    function drawBookshelf(parent           , x        , y        ) {
      const g = new Graphics();
      // Shadow (deeper, offset)
      g.roundRect(x + 2, y + 2, 28, 18, 2).fill({ color: 0x000000, alpha: 0.12 });
      g.roundRect(x + 1, y + 1, 28, 18, 2).fill({ color: 0x000000, alpha: 0.08 });
      // Shelf frame (warmer wood)
      g.roundRect(x, y, 28, 18, 2).fill(0xb89050);
      g.roundRect(x, y, 28, 18, 2).stroke({ width: 0.5, color: 0xa07838 });
      g.rect(x + 1, y + 1, 26, 16).fill(0xa88040);
      // Frame top highlight
      g.moveTo(x + 2, y + 0.5)
        .lineTo(x + 26, y + 0.5)
        .stroke({ width: 0.4, color: 0xd8b060, alpha: 0.4 });
      // Middle shelf
      g.rect(x + 1, y + 8.5, 26, 1.5).fill(0xc09848);
      // Books (warmer pastel tones for charm)
      const colors = [0xdd5555, 0x5588dd, 0x55bb66, 0xddbb44, 0xaa66cc, 0xe88855];
      const widths = [3.5, 4, 3, 4.5, 3.5, 4];
      let bx = x + 2;
      for (let i = 0; i < 5 && bx < x + 25; i++) {
        const w = widths[i % widths.length];
        const h = 5 + (i % 3);
        g.rect(bx, y + 8 - h, w, h).fill(colors[i]);
        // Book spine line
        g.moveTo(bx + w / 2, y + 8 - h + 1)
          .lineTo(bx + w / 2, y + 7)
          .stroke({ width: 0.3, color: 0xffffff, alpha: 0.15 });
        bx += w + 0.8;
      }
      bx = x + 2;
      for (let i = 0; i < 4 && bx < x + 25; i++) {
        const w = widths[(i + 2) % widths.length];
        const h = 4.5 + (i % 2);
        g.rect(bx, y + 17 - h, w, h).fill(colors[(i + 3) % colors.length]);
        bx += w + 1;
      }
      // Tiny trophy/figure on shelf
      g.rect(x + 23, y + 2, 2, 4).fill(0xddaa33);
      g.circle(x + 24, y + 1, 1.5).fill(0xffcc44);
      parent.addChild(g);
    }
    
    function drawCoffeeMachine(parent           , x        , y        ) {
      const g = new Graphics();
      // Shadow
      g.ellipse(x + 10, y + 30, 13, 3.5).fill({ color: OFFICE_PASTEL.cocoa, alpha: 0.1 });
      // Body (warmer, more premium feel)
      g.roundRect(x, y, 20, 28, 3).fill(0x7e8898);
      g.roundRect(x + 0.5, y + 0.5, 19, 27, 2.5).fill(0x939daf);
      g.roundRect(x + 1, y + 1, 18, 26, 2).fill(0xa1abc1);
      // Chrome top panel
      g.roundRect(x + 2, y + 2, 16, 5, 1.5).fill(0xc4cdd9);
      g.roundRect(x + 2, y + 2, 16, 2, 1).fill({ color: 0xffffff, alpha: 0.1 });
      // Brand logo (tiny coffee icon)
      g.circle(x + 10, y + 4.5, 1.5).fill(0x8d654c);
      g.circle(x + 10, y + 4.5, 0.8).fill(0xb89070);
      // Buttons (with glow rings)
      g.circle(x + 6, y + 9, 2.5).fill(0xc07080);
      g.circle(x + 6, y + 9, 1.8).fill(0xe28e9f);
      g.circle(x + 6, y + 9, 0.8).fill(0xf3b8c3);
      g.circle(x + 14, y + 9, 2.5).fill(0x70a088);
      g.circle(x + 14, y + 9, 1.8).fill(0x8ebda7);
      g.circle(x + 14, y + 9, 0.8).fill(0xb5dbc7);
      // Display (LED screen with text)
      g.roundRect(x + 3, y + 12, 14, 4, 0.8).fill(0x1e2e40);
      g.roundRect(x + 3, y + 12, 14, 4, 0.8).stroke({ width: 0.3, color: 0x4a5a6a, alpha: 0.5 });
      g.moveTo(x + 4.5, y + 14)
        .lineTo(x + 12, y + 14)
        .stroke({ width: 0.5, color: 0xb8f0de, alpha: 0.6 });
      g.circle(x + 15, y + 14, 0.5).fill({ color: 0x44dd66, alpha: 0.5 });
      // Nozzle / drip area
      g.rect(x + 6, y + 17, 8, 2).fill(0x4b556a);
      g.roundRect(x + 7.5, y + 19, 5, 4, 0.5).fill(0x3a4558);
      // Drip tray
      g.roundRect(x + 4, y + 23, 12, 1.5, 0.5).fill(0x5a6478);
      // Cup with latte art
      g.roundRect(x + 5.5, y + 21, 9, 7, 2).fill(0xfdf8f4);
      g.roundRect(x + 5.5, y + 21, 9, 7, 2).stroke({ width: 0.4, color: 0xd9cfc6 });
      g.ellipse(x + 10, y + 23, 3.5, 1.5).fill(0x8d654c);
      // Latte art heart
      g.circle(x + 9.3, y + 22.8, 0.8).fill(0xf0e0d0);
      g.circle(x + 10.7, y + 22.8, 0.8).fill(0xf0e0d0);
      g.moveTo(x + 8.5, y + 23)
        .lineTo(x + 10, y + 24.2)
        .lineTo(x + 11.5, y + 23)
        .fill({ color: 0xf0e0d0, alpha: 0.8 });
      // Handle
      g.moveTo(x + 14.5, y + 22)
        .quadraticCurveTo(x + 16.5, y + 24.5, x + 14.5, y + 27)
        .stroke({ width: 1, color: 0xf2e9e2 });
      parent.addChild(g);
    }
    
    function drawSofa(parent           , x        , y        , color        ) {
      const g = new Graphics();
      const seatBase = blendColor(color, OFFICE_PASTEL.creamWhite, 0.18);
      const seatFront = blendColor(seatBase, OFFICE_PASTEL.ink, 0.08);
      const seatBack = blendColor(seatBase, OFFICE_PASTEL.ink, 0.18);
      const seatDark = blendColor(seatBase, OFFICE_PASTEL.ink, 0.28);
      // Floor shadow
      g.ellipse(x + 40, y + 20, 44, 5).fill({ color: 0x000000, alpha: 0.06 });
      // Sofa feet (tiny wooden)
      g.roundRect(x + 2, y + 16, 4, 3, 1).fill(0xb89060);
      g.roundRect(x + 74, y + 16, 4, 3, 1).fill(0xb89060);
      // Seat cushion
      g.roundRect(x, y, 80, 18, 5).fill(seatBase);
      g.roundRect(x + 2, y + 2, 76, 14, 4).fill(seatFront);
      // Seat highlight (top edge)
      g.moveTo(x + 6, y + 1.5)
        .lineTo(x + 74, y + 1.5)
        .stroke({ width: 0.6, color: 0xffffff, alpha: 0.14 });
      // Backrest (taller, with detail)
      g.roundRect(x + 3, y - 10, 74, 12, 4).fill(seatBack);
      g.roundRect(x + 3, y - 10, 74, 12, 4).stroke({ width: 0.5, color: seatDark, alpha: 0.15 });
      // Backrest highlight
      g.roundRect(x + 6, y - 9, 68, 3, 2).fill({ color: 0xffffff, alpha: 0.08 });
      // Armrests (rounder, softer)
      g.roundRect(x - 5, y - 8, 9, 24, 4).fill(seatBack);
      g.roundRect(x - 5, y - 8, 9, 24, 4).stroke({ width: 0.5, color: seatDark, alpha: 0.12 });
      g.roundRect(x + 76, y - 8, 9, 24, 4).fill(seatBack);
      g.roundRect(x + 76, y - 8, 9, 24, 4).stroke({ width: 0.5, color: seatDark, alpha: 0.12 });
      // Armrest top highlights
      g.roundRect(x - 3, y - 7, 5, 2, 1).fill({ color: 0xffffff, alpha: 0.1 });
      g.roundRect(x + 78, y - 7, 5, 2, 1).fill({ color: 0xffffff, alpha: 0.1 });
      // Cushion divider lines (softer)
      g.moveTo(x + 27, y + 3)
        .lineTo(x + 27, y + 14)
        .stroke({ width: 0.6, color: 0x000000, alpha: 0.1 });
      g.moveTo(x + 53, y + 3)
        .lineTo(x + 53, y + 14)
        .stroke({ width: 0.6, color: 0x000000, alpha: 0.1 });
      // Cushion puff highlights
      g.ellipse(x + 14, y + 7, 8, 4).fill({ color: 0xffffff, alpha: 0.06 });
      g.ellipse(x + 40, y + 7, 8, 4).fill({ color: 0xffffff, alpha: 0.06 });
      g.ellipse(x + 66, y + 7, 8, 4).fill({ color: 0xffffff, alpha: 0.06 });
      // Decorative throw pillow (cute accent)
      g.roundRect(x + 6, y - 3, 10, 8, 3).fill(blendColor(color, 0xffffff, 0.3));
      g.roundRect(x + 6, y - 3, 10, 8, 3).stroke({ width: 0.4, color: seatDark, alpha: 0.15 });
      // Pillow pattern (tiny star)
      g.star(x + 11, y + 1, 5, 1.5, 0.8, 0).fill({ color: 0xffffff, alpha: 0.15 });
      parent.addChild(g);
    }
    
    function drawCoffeeTable(parent           , x        , y        ) {
      const g = new Graphics();
      // table top (elliptical)
      g.ellipse(x + 18, y + 5, 18, 8).fill(0xb89060);
      g.ellipse(x + 18, y + 5, 16, 6).fill(0xd0a878);
      // legs
      g.rect(x + 6, y + 10, 3, 8).fill(0xa07840);
      g.rect(x + 27, y + 10, 3, 8).fill(0xa07840);
      // coffee cup
      g.roundRect(x + 12, y + 1, 5, 4, 1).fill(0xfffaf6);
      g.rect(x + 13, y + 2, 3, 2).fill(0x8d654c);
      // snack plate
      g.ellipse(x + 24, y + 4, 4, 2.5).fill(0xf4ede6);
      g.circle(x + 23, y + 3.5, 1.5).fill(0xedc27a);
      g.circle(x + 25.5, y + 4, 1.5).fill(0xdba282);
      parent.addChild(g);
    }
    
    function drawHighTable(parent           , x        , y        ) {
      const g = new Graphics();
      // table top
      g.roundRect(x, y, 36, 14, 2).fill(0xb89060);
      g.roundRect(x + 1, y + 1, 34, 12, 1).fill(0xd0a878);
      // legs
      g.rect(x + 4, y + 14, 3, 16).fill(0xa07840);
      g.rect(x + 29, y + 14, 3, 16).fill(0xa07840);
      // crossbar
      g.rect(x + 6, y + 24, 24, 2).fill(0xa07840);
      parent.addChild(g);
    }
    
    function drawVendingMachine(parent           , x        , y        ) {
      const g = new Graphics();
      g.roundRect(x, y, 22, 30, 2).fill(0x7e8da6);
      g.roundRect(x + 1, y + 1, 20, 28, 1).fill(0x98a7c0);
      // display rows of drinks
      const drinkColors = [0xea9ba8, 0x8fb9d8, 0x9fceac, 0xf3c07e, 0xdfafc9, 0xb29ed7];
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          g.roundRect(x + 3 + c * 6, y + 3 + r * 7, 4, 5, 1).fill(drinkColors[(r * 3 + c) % drinkColors.length]);
        }
      }
      // dispense slot
      g.roundRect(x + 4, y + 24, 14, 4, 1).fill(0x4f5a72);
      parent.addChild(g);
    }
    
    /* ================================================================== */
    /*  Helpers                                                            */
    /* ================================================================== */
    
    

    // A small Canvas scene graph adapts Claw-Empire's layered Pixi furniture
    // without adding a framework dependency to this offline workbench.
    var TILE = 20, DESK_W = 48, DESK_H = 26, TARGET_CHAR_H = 72;
    var OFFICE_PASTEL = { creamWhite: 0xf8f3ec, creamDeep: 0xebdfcf, softMint: 0xbfded5, softMintDeep: 0x8fbcb0, dustyRose: 0xd5a5ae, dustyRoseDeep: 0xb67d89, warmSand: 0xd6b996, warmWood: 0xb8906d, cocoa: 0x6f4d3a, ink: 0x2f2530, slate: 0x586378 };
    var background = null, foreground = null, staticDirty = true, lastTheme = '';
    var spriteListeners = [], stations = [];
    var noop = function () {};
    function Container() {
      var self = this;
      this.children = []; this.x = 0; this.y = 0; this.rotation = 0; this.alpha = 1; this.sx = 1; this.sy = 1;
      this.position = { set: function (x, y) { self.x = x; self.y = y; } };
      this.scale = { set: function (x, y) { self.sx = x; self.sy = y == null ? x : y; } };
    }
    Container.prototype.addChild = function (child) { this.children.push(child); return child; };
    function Graphics() { Container.call(this); this.commands = []; }
    Graphics.prototype = Object.create(Container.prototype);
    ['rect', 'roundRect', 'circle', 'ellipse', 'moveTo', 'lineTo', 'quadraticCurveTo', 'star', 'fill', 'stroke'].forEach(function (name) {
      Graphics.prototype[name] = function () { this.commands.push({ name: name, args: Array.prototype.slice.call(arguments) }); return this; };
    });
    function css(value) { return typeof value === 'number' ? '#' + ('000000' + value.toString(16)).slice(-6) : value; }
    function paintNode(node, target) {
      target.save(); target.translate(node.x || 0, node.y || 0); target.rotate(node.rotation || 0); target.scale(node.sx == null ? 1 : node.sx, node.sy == null ? 1 : node.sy); target.globalAlpha *= node.alpha == null ? 1 : node.alpha;
      var newPath = true;
      (node.commands || []).forEach(function (command) {
        var a = command.args, n = command.name;
        if (n === 'fill' || n === 'stroke') {
          var spec = typeof a[0] === 'object' ? a[0] : { color: a[0] };
          target.save(); target.globalAlpha *= spec.alpha == null ? 1 : spec.alpha;
          if (n === 'fill') { target.fillStyle = css(spec.color); target.fill(); }
          else { target.strokeStyle = css(spec.color); target.lineWidth = spec.width || 1; target.lineJoin = 'round'; target.stroke(); }
          target.restore(); newPath = true;
        } else {
          if (newPath || ['rect', 'roundRect', 'circle', 'ellipse', 'star'].indexOf(n) >= 0) { target.beginPath(); newPath = false; }
          if (n === 'rect') target.rect(a[0], a[1], a[2], a[3]);
          else if (n === 'roundRect') target.roundRect(a[0], a[1], a[2], a[3], Math.min(a[4] || 0, Math.abs(a[2]) / 2, Math.abs(a[3]) / 2));
          else if (n === 'circle') target.arc(a[0], a[1], Math.max(0, a[2]), 0, Math.PI * 2);
          else if (n === 'ellipse') target.ellipse(a[0], a[1], Math.max(0, a[2]), Math.max(0, a[3]), 0, 0, Math.PI * 2);
          else if (n === 'moveTo') target.moveTo(a[0], a[1]);
          else if (n === 'lineTo') target.lineTo(a[0], a[1]);
          else if (n === 'quadraticCurveTo') target.quadraticCurveTo(a[0], a[1], a[2], a[3]);
          else if (n === 'star') {
            for (var i = 0; i < a[2] * 2; i += 1) {
              var angle = (a[5] || 0) + i * Math.PI / a[2] - Math.PI / 2, radius = i % 2 ? a[4] : a[3];
              var sx = a[0] + Math.cos(angle) * radius, sy = a[1] + Math.sin(angle) * radius;
              if (i) target.lineTo(sx, sy); else target.moveTo(sx, sy);
            }
            target.closePath();
          }
        }
      });
      node.children.forEach(function (child) { paintNode(child, target); }); target.restore();
    }
    function at(parent, x, y, scale, painter) {
      var node = new Container(); node.position.set(x, y); node.scale.set(scale); painter(node); parent.addChild(node); return node;
    }
    function makeLayer() {
      var layer = document.createElement('canvas'); layer.width = Math.ceil(width * ratio); layer.height = Math.ceil(height * ratio); return layer;
    }
    function rect(x, y, w, h, color) { if (w <= 0 || h <= 0) return; ctx.fillStyle = css(color); ctx.fillRect(x, y, w, h); }
    function label(value, x, y, color, size, align, weight, maxWidth) {
      ctx.font = (weight || 600) + ' ' + Math.max(10, size || 14) + 'px ' + font;
      ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = css(color);
      var copy = String(value == null ? '' : value);
      if (maxWidth) {
        var key=ctx.font+'|'+maxWidth+'|'+copy;
        if(textCache.has(key))copy=textCache.get(key);
        else {var original=copy;if(ctx.measureText(copy).width>maxWidth){while(copy.length&&ctx.measureText(copy+'…').width>maxWidth)copy=copy.slice(0,-1);copy+='…';}textCache.set(key,copy);if(textCache.size>512)textCache.delete(textCache.keys().next().value);}
      }
      // Keep the label on the same subpixel trajectory as its moving actor.
      ctx.fillText(copy, x, y);
    }
    function rounded(x, y, w, h, radius, fill, stroke, lineWidth) {
      ctx.beginPath(); ctx.roundRect(x, y, w, h, radius);
      if (fill) { ctx.fillStyle = css(fill); ctx.fill(); }
      if (stroke) { ctx.strokeStyle = css(stroke); ctx.lineWidth = lineWidth || 1; ctx.stroke(); }
    }
    function pill(value, x, y, color, fill, maxWidth) {
      ctx.font = '600 14px ' + font;
      var w = Math.min(maxWidth || 190, ctx.measureText(value).width + 16);
      rounded(x - w / 2, y - 10, w, 21, 4, fill, 'rgba(255,255,255,.18)', .6);
      label(value, x, y + 1, color, 14, 'center', 600, w - 9);
    }
    function palette(theme) {
      var night = theme === 'night' || theme === 'dark' || theme === 'cosmic' || theme === 'hud';
      return { night: night, back: night ? '#24242a' : '#ebe3d0', seam: night ? '#3b3b40' : '#cfc0a2', selected: '#f5d99a', floor1: 0x1b202a, floor2: 0x1c212b, wall: 0x39383e };
    }
    function memberSprite(member) {
      return spriteKey(member).replace(/-(?:D-[123]|[LR]-1)$/, '');
    }
    function sprite(key) {
      var inline = window.CAPTAIN_OFFICE_SPRITES && window.CAPTAIN_OFFICE_SPRITES[key];
      var url;
      try { url = inline || new URL('sprites/' + key + '.png', window.CAPTAIN_LIBRARY_BASE || location.href).href; }
      catch (_) { return null; }
      var cached = spriteCache.get(url);
      if (!cached) {
        var image = new window.Image(); cached = { image: image, ready: false, error: false, listeners: new Set() }; spriteCache.set(url, cached);
        image.onload = function () { cached.ready = true; cached.listeners.forEach(function (listener) { listener(); }); };
        image.onerror = function () { cached.error = true; cached.listeners.forEach(function (listener) { listener(); }); };
        image.src = url;
      }
      if (!spriteListeners.some(function (item) { return item.entry === cached; })) {
        var listener = function () { if (!stopped) dirty = true; };
        cached.listeners.add(listener); spriteListeners.push({ entry: cached, listener: listener });
      }
      return cached.ready ? cached.image : null;
    }
    function effectiveRatio() {
      var bounds=canvas.getBoundingClientRect();
      displayScale=Math.max(.25,Math.min(2,(bounds.width||width)/Math.max(1,width)));
      // The office is CSS-scaled to fit its viewport. Match visible device pixels
      // rather than rendering a hidden 1760px surface at an unconditional DPR 3.
      return Math.max(.75,Math.min(2,Math.round((window.devicePixelRatio||1)*displayScale*8)/8));
    }
    function sampledSprite(image, targetHeight) {
      if(!image)return null;
      var key=String(image.src||'')+'|'+targetHeight+'|'+ratio;
      if(spriteSamples.has(key))return spriteSamples.get(key);
      var h=image.naturalHeight||image.height,w=image.naturalWidth||image.width;
      var sample=document.createElement('canvas'),sampleH=Math.max(1,Math.round(targetHeight*ratio*2));
      sample.height=sampleH;sample.width=Math.max(1,Math.round(sampleH*w/h));
      var sampleCtx=sample.getContext('2d');sampleCtx.imageSmoothingEnabled=true;sampleCtx.imageSmoothingQuality='high';
      sampleCtx.drawImage(image,0,0,sample.width,sample.height);
      // Source metadata aids local diagnostics without requiring original PNGs
      // to be resampled in the animation loop.
      sample._captainSpriteSource=image.src||'';
      spriteSamples.set(key,sample);if(spriteSamples.size>96)spriteSamples.delete(spriteSamples.keys().next().value);
      return sample;
    }
    function rasterPatch(bounds,painter) {
      var patch=document.createElement('canvas');patch.width=Math.ceil(bounds.w*ratio);patch.height=Math.ceil(bounds.h*ratio);
      var painterContext=patch.getContext('2d');painterContext.setTransform(ratio,0,0,ratio,-bounds.x*ratio,-bounds.y*ratio);
      var saved=ctx;ctx=painterContext;try{painter(painterContext);}finally{ctx=saved;}
      return {canvas:patch,bounds:bounds};
    }
    function drawPatch(patch) {
      if(patch)ctx.drawImage(patch.canvas,patch.bounds.x,patch.bounds.y,patch.bounds.w,patch.bounds.h);
    }
    function warmSprites() {
      for (var nf = 1; nf <= 3; nf += 1) sprite('12-D-' + nf);
      members.forEach(function (member) {
        var n = memberSprite(member);
        {
          for (var f = 1; f <= 3; f += 1) sprite(n + '-D-' + f);
          sprite(n + '-L-1'); sprite(n + '-R-1');
        }
      });
    }
    var getTasks = typeof options.getTasks === 'function' ? options.getTasks : function () { return []; };
    var onSceneChange = typeof options.onSceneChange === 'function' ? options.onSceneChange : noop;
    var parent = canvas.parentElement;
    var parentStyle = parent ? { overflowX: parent.style.overflowX, maxWidth: parent.style.maxWidth, overscrollBehaviorX: parent.style.overscrollBehaviorX } : null;
    var containerWidth = 960, mobileCentered = false, bossId = null, room = null, commandDesk = null;
    var zones = [], facilities = [], projectTeams = [], decorHost = null, denseLayout = false;
    var manualPaused = false, hidden = !!document.hidden, lastTick = null, sceneTime = 0, nextReportIn = 30, reportSequence = 0;
    var reportQueue = [], reportHistory = new Set(), lastReport = null;
    var journey = null, lastSceneEmit = -1000, extraHit = null;
    var taskFeedback = [], taskLedger = new Map(), taskSnapshot = new Map(), tasksRead = false;
    var ambient = [], ambientSequence = 0, nextAmbientIn = 4, ambientSerial = 0;

    function isPaused() { return manualPaused || hidden; }
    function memberInfo(id) { return stations.find(function (info) { return info.member.id === id; }); }
    function taskMemberId(task) {
      var value = task && (task.assignee || task.memberId || task.roleId || task.moduleId);
      if (value && typeof value === 'object') value = value.id || value.moduleId;
      var info = memberInfo(value) || stations.find(function (item) { return item.member.moduleId === value; });
      return info ? info.member.id : null;
    }
    function reportText(member) {
      var title = member.taskTitle, task;
      try {
        var tasks = getTasks();
        task = (Array.isArray(tasks) ? tasks : []).find(function (item) { return item && taskMemberId(item) === member.id && item.status !== 'done' && item.status !== 'cancelled'; });
        if (!title && task) title = String(task.title || task.content || '');
      } catch (_) {}
      return { title: title ? '本机任务：' + title : '当前状态：' + statusLabels[member.status], note: title ? '任务登记不代表 Skill 已执行' : '暂无进行中的本机任务记录' };
    }
    function returnToSeat(memberId) {
      var action = journey && journey.memberId === memberId ? journey : ambient.find(function (item) { return item.memberId === memberId; });
      if (!action || action.phase === 'returning' || action.instant) return;
      if (action.phase === 'outbound') {
        var distance = pathLength(action.path) * Math.max(0, Math.min(1, action.elapsed / action.duration));
        var prefix = [action.path[0]];
        for (var i = 1; i < action.path.length; i += 1) {
          var length = segmentLength(action.path[i - 1], action.path[i]);
          if (distance <= length) { var t = length ? distance / length : 0; prefix.push({ x: action.path[i-1].x + (action.path[i].x-action.path[i-1].x)*t, y: action.path[i-1].y + (action.path[i].y-action.path[i-1].y)*t }); break; }
          prefix.push(action.path[i]); distance -= length;
        }
        action.path = prefix;
      }
      action.phase = 'returning'; action.elapsed = 0;
      action.duration = Math.max(.8, pathLength(action.path) / 138); action.travelDuration = action.duration;
    }
    function notifyTask(memberId, task, settings) {
      if (stopped || !memberInfo(memberId)) return false;
      task = typeof task === 'string' ? { title: task } : task || {};
      var title = String(task.title || task.content || '').trim(); if (!title) return false;
      var taskId = task.id == null ? '' : String(task.id), state = String(task.status || 'todo');
      var key = memberId + '|' + (taskId || title), mark = title + '|' + state;
      if (taskLedger.get(key) === mark) return true;
      taskLedger.set(key, mark);
      if (taskLedger.size > 256) taskLedger.delete(taskLedger.keys().next().value);
      taskFeedback = taskFeedback.filter(function (item) { return item.memberId !== memberId; });
      taskFeedback.push({ memberId: memberId, taskId: taskId, title: title, status: state, message: state === 'review' ? '模拟 · 待老板验收' : state === 'approved' ? '本机记录 · 已验收' : settings && settings.updated ? '本机任务记录已更新' : '本机已派单 · 待处理', scope: 'local', elapsed: 0, duration: 6 });
      if ((settings && settings.returnToSeat === true) || ((!settings || settings.returnToSeat !== false) && ['todo','assigned','working','doing'].indexOf(state) >= 0)) returnToSeat(memberId);
      dirty = true; emitScene(true); return true;
    }
    function readTasks() {
      try {
        var tasks = getTasks(), next = new Map(), updates = [];
        (Array.isArray(tasks) ? tasks : []).forEach(function (task) {
          var id = taskMemberId(task); if (!id) return;
          var title = String(task.title || task.content || '').trim(); if (!title) return;
          var key = id + '|' + (task.id == null ? title : String(task.id));
          var signature = title + '|' + String(task.status || 'todo'); next.set(key, signature);
          if (tasksRead && taskSnapshot.get(key) !== signature) updates.push({ id: id, task: task, updated: taskSnapshot.has(key) });
        });
        taskSnapshot = next; tasksRead = true;
        updates.forEach(function (item) { notifyTask(item.id, item.task, { updated: item.updated }); });
      } catch (_) { /* Keep local feedback if a host getter is temporarily unavailable. */ }
    }
    function segmentLength(a, b) { return Math.hypot(b.x - a.x, b.y - a.y); }
    function pathLength(path) { var result = 0; for (var i = 1; i < path.length; i += 1) result += segmentLength(path[i - 1], path[i]); return result; }
    function pathPoint(path, progress) {
      var distance = pathLength(path) * Math.max(0, Math.min(1, progress));
      for (var i = 1; i < path.length; i += 1) {
        var length = segmentLength(path[i - 1], path[i]);
        if (distance <= length || i === path.length - 1) {
          var t = length ? distance / length : 0, a = path[i - 1], b = path[i];
          return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, dx: b.x - a.x, dy: b.y - a.y };
        }
        distance -= length;
      }
      return { x: path[0].x, y: path[0].y, dx: 0, dy: 1 };
    }
    function actorPosition(info) {
      var action = journey && journey.memberId === info.member.id ? journey : ambient.find(function (item) { return item.memberId === info.member.id; });
      if (!action) return { x: info.x, y: info.feet, dx: info.facing === 'L' ? -1 : info.facing === 'R' ? 1 : 0, dy: info.facing === 'D' ? 1 : 0, moving: false };
      if (action.phase === 'reporting' || action.phase === 'activity' || action.instant) return { x: action.goal.x, y: action.goal.y, dx: 0, dy: 1, moving: false };
      var progress = action.elapsed / action.duration;
      var point = pathPoint(action.path, action.phase === 'returning' ? 1 - progress : progress);
      if (action.phase === 'returning') { point.dx = -point.dx; point.dy = -point.dy; }
      point.moving = true; return point;
    }
    function getSceneState() {
      var actors = stations.map(function (info) { var position = actorPosition(info), activity = ambient.find(function (item) { return item.memberId === info.member.id; }); return { id: info.member.id, moduleId: info.member.moduleId || null, moduleNumber: info.member.moduleNumber || null, name: info.member.name, status: info.member.status, spriteKey: spriteKey(info.member), taskTitle: info.member.taskTitle, x: position.x, y: position.y, seatX: info.x, seatY: info.feet, charH: info.charH, moving: position.moving, ambient: activity ? activity.kind : null, nameBounds: nameBounds(info, position), deskBounds: deskBounds(info), solidDesk: solidDesk(info), teamId: info.teamId || null, seatDirection: info.facing || 'D' }; });
      return {
        phase: journey ? journey.phase : 'idle', memberId: journey ? journey.memberId : null,
        progress: journey ? Math.max(0, Math.min(1, journey.elapsed / journey.duration)) : 0,
        paused: isPaused(), sceneTime: sceneTime, nextReportIn: Math.max(0, nextReportIn),
        layoutMode: 'project-collaboration',
        rendering: {pixelRatio:ratio,devicePixelRatio:window.devicePixelRatio||1,displayScale:displayScale,backingWidth:canvas.width,backingHeight:canvas.height,paintCount:paintCount,spriteSamples:spriteSamples.size,spriteSampling:'cached high-quality downsample',cadence:reducedMotion?'reduced-motion':'requestAnimationFrame'},
        entrance: entranceState(),
        projectTeams: projectTeams.map(function (team) { var discussion=teamDiscussion(team); return {id:team.id,name:team.name,memberIds:team.memberIds.slice(),table:{x:team.x,y:team.y,w:team.w,h:team.h},collision:Object.assign({},team.collision),discussing:discussion.members.length>=2,seatedCount:discussion.members.length,speakerId:discussion.speaker?discussion.speaker.member.id:null,seats:stations.filter(function(info){return info.teamId===team.id;}).map(function(info){return {memberId:info.member.id,x:info.x,y:info.feet,facing:info.facing};})}; }),
        taskFeedback: taskFeedback.map(function (item) { return { memberId:item.memberId,taskId:item.taskId,title:item.title,status:item.status,message:item.message,scope:item.scope,remaining:Math.max(0,item.duration-item.elapsed) }; }),
        ambientCount: ambient.length, movingCount: actors.filter(function (actor) { return actor.moving; }).length,
        bar: null,
        commandDesk: commandDesk ? {x:commandDesk.x,y:commandDesk.y,w:commandDesk.w,h:commandDesk.h,frontDepth:commandDesk.frontDepth,collision:{x:commandDesk.x-20,y:commandDesk.y-12,w:commandDesk.w+40,h:commandDesk.h+40},reportSpot:{x:width/2,y:height*.61},captainSeat:{x:width/2,y:commandDesk.y-12}} : null,
        report: journey ? publicReport(journey.request) : null,
        reportQueue: reportQueue.map(function (request) { return Object.assign({memberId:request.memberId},publicReport(request)); }),
        lastReport: lastReport,
        ambientActors: ambient.map(function (item) { var actor = actors.find(function (value) { return value.id === item.memberId; }); return { memberId: item.memberId, kind: item.kind, phase: item.phase, progress: Math.max(0, Math.min(1, item.elapsed / item.duration)), x: actor ? actor.x : item.goal.x, y: actor ? actor.y : item.goal.y }; }),
        zones: zones.map(function (zone) { return { id: zone.id, kind: zone.kind, name: zone.name, x: zone.x, y: zone.y, w: zone.w, h: zone.h }; }),
        facilities: facilities.map(function (item) { return { id: item.id, zoneId: item.zoneId, x: item.x, y: item.y, w: item.w, h: item.h, margin: item.margin }; }),
        decorActors: decorHost ? [{ id: decorHost.id, name: '直播展示NPC', zoneId: 'livestream', x: decorHost.x, y: decorHost.y, sceneOnly: true, phase: isPaused() || reducedMotion || stopped ? 'static' : 'presenting' }] : [],
        actors: actors
      };
    }
    function emitScene(force) {
      if (!force && sceneTime - lastSceneEmit < .25) return;
      lastSceneEmit = sceneTime;
      try { onSceneChange(getSceneState()); } catch (_) {}
    }
    function pause() { manualPaused = true; lastTick = null; dirty = true; emitScene(true); return getSceneState(); }
    function resume() { manualPaused = false; lastTick = null; dirty = true; emitScene(true); return getSceneState(); }
    function setPaused(value) { return value ? pause() : resume(); }
    function resetJourney(wait) { journey = null; nextReportIn = wait == null ? 10 + Math.random() * 6 : wait; dirty = true; emitScene(true); }
    function blocked(point, ignoredId) {
      if (!commandDesk || point.x < 48 || point.x > width - 48 || point.y < 76 || point.y > height - 54) return true;
      if (facilities.some(function (item) { return point.x > item.x - item.margin && point.x < item.x + item.w + item.margin && point.y > item.y - item.margin && point.y < item.y + item.h + item.margin; })) return true;
      return stations.some(function (info) {
        if (info.member.id === bossId) return false;
        var solid = info.teamId ? null : solidDesk(info);
        if (solid && point.x > solid.x && point.x < solid.x + solid.w && point.y > solid.y && point.y < solid.y + solid.h) return true;
        return info.member.id !== ignoredId && Math.hypot(point.x - info.x, point.y - info.feet) < 55;
      });
    }
    function segmentRect(a,b,rect) {
      var low=0,high=1;
      for(var axis=0;axis<2;axis+=1){var key=axis?'y':'x',v=a[key],d=b[key]-v,min=rect[key]-.2,max=min+(axis?rect.h:rect.w)+.4;
        if(Math.abs(d)<1e-9){if(v<=min||v>=max)return false;}
        else{var one=(min-v)/d,two=(max-v)/d;low=Math.max(low,Math.min(one,two));high=Math.min(high,Math.max(one,two));if(low>=high)return false;}
      }
      return high>0&&low<1;
    }
    function clearSegment(a,b,ignoredId) {
      if(blocked(a,ignoredId)||blocked(b,ignoredId))return false;
      if(facilities.some(function(item){return segmentRect(a,b,{x:item.x-item.margin,y:item.y-item.margin,w:item.w+item.margin*2,h:item.h+item.margin*2});}))return false;
      return !stations.some(function(info){
        if(info.member.id===bossId)return false;
        var solid=info.teamId?null:solidDesk(info);
        if(solid&&segmentRect(a,b,solid))return true;
        if(info.member.id===ignoredId)return false;
        var dx=b.x-a.x,dy=b.y-a.y,len=dx*dx+dy*dy,t=len?Math.max(0,Math.min(1,((info.x-a.x)*dx+(info.feet-a.y)*dy)/len)):0;
        return Math.hypot(a.x+dx*t-info.x,a.y+dy*t-info.feet)<55.2;
      });
    }
    function walkPath(start, end, ignoredId) {
      var step = 18, cols = Math.ceil(width / step), rows = Math.ceil(height / step);
      function pos(index) { return { x: index % cols * step + step / 2, y: Math.floor(index / cols) * step + step / 2 }; }
      function nearest(point) {
        var best = -1, distance = Infinity;
        for (var i = 0; i < cols * rows; i += 1) { var p = pos(i), d = segmentLength(point, p); if (d < distance && !blocked(p, ignoredId) && clearSegment(point, p, ignoredId)) { distance = d; best = i; } }
        return best;
      }
      var from = nearest(start), to = nearest(end); if (from < 0 || to < 0) return null;
      var open = [from], previous = new Map(), cost = new Map([[from, 0]]), closed = new Set();
      while (open.length) {
        var bestIndex = 0, bestScore = Infinity;
        open.forEach(function (node, index) { var score = cost.get(node) + segmentLength(pos(node), pos(to)); if (score < bestScore) { bestScore = score; bestIndex = index; } });
        var current = open.splice(bestIndex, 1)[0];
        if (current === to) {
          var result = [end], node = current;
          while (node != null) { result.unshift(pos(node)); node = previous.get(node); }
          result.unshift(start);
          var simple = [result[0]], cursor = 0;
          while (cursor < result.length - 1) { var next = cursor + 1; for (var k = result.length - 1; k > next; k -= 1) if (clearSegment(result[cursor], result[k], ignoredId)) { next = k; break; } simple.push(result[next]); cursor = next; }
          return simple;
        }
        closed.add(current);
        var cx = current % cols, cy = Math.floor(current / cols);
        for (var dy = -1; dy <= 1; dy += 1) for (var dx = -1; dx <= 1; dx += 1) {
          if (!dx && !dy) continue;
          var nx = cx + dx, ny = cy + dy, next = ny * cols + nx;
          if (nx < 0 || nx >= cols || ny < 0 || ny >= rows || closed.has(next)) continue;
          if (!clearSegment(pos(current), pos(next), ignoredId)) continue;
          var candidate = cost.get(current) + Math.hypot(dx, dy) * step;
          if (!cost.has(next) || candidate < cost.get(next)) { cost.set(next, candidate); previous.set(next, current); if (open.indexOf(next) < 0) open.push(next); }
        }
      }
      return null;
    }
    function planReport(info, destination) {
      // Each seat has exits leading away from the shared table, rather than
      // walking through a former personal desk or through the other two seats.
      var goal = destination || { x: width / 2, y: height * .61 };
      var seat = { x: info.x, y: info.feet }, best = null;
      var exits = info.departures || [{x:info.x,y:info.feet-64},{x:info.x-76,y:info.feet-22},{x:info.x+76,y:info.feet-22}];
      exits.forEach(function(exit){
        if(!clearSegment(seat,exit,info.member.id))return;
        var path=walkPath(exit,goal,info.member.id);if(!path)return;
        path.unshift(seat);if(!best||pathLength(path)<pathLength(best))best=path;
      });
      return best ? {path:best,goal:goal} : null;
    }

    function publicReport(request) {
      return { taskId:request.taskId, title:request.title, text:request.text, speech:request.speech||null, scope:request.scope, artifact:request.artifact?Object.assign({},request.artifact):null, mode:request.mode, holdSeconds:request.holdSeconds };
    }
    function reportEvent(type, request) {
      if (!request) return;
      lastReport = Object.assign({event:type,memberId:request.memberId},publicReport(request));
      if (typeof options.onReport === 'function') { try { options.onReport(Object.assign({},lastReport)); } catch (_) {} }
    }
    function artifactCopy(value) {
      if (!value || typeof value !== 'object' || ['stage','website','image','video'].indexOf(value.type) < 0 || !String(value.url || '').trim()) return null;
      return {type:value.type,url:String(value.url).trim(),label:String(value.label || '')};
    }
    function beginReport(request) {
      var info = memberInfo(request.memberId); if (!info || info.member.id === bossId) return false;
      var planned = planReport(info); if (!planned) return false;
      var travel = Math.max(1.8,pathLength(planned.path)/138), instant = reducedMotion;
      journey = {memberId:request.memberId,request:request,path:planned.path,goal:planned.goal,phase:instant?'reporting':'outbound',elapsed:0,duration:instant?request.holdSeconds:travel,travelDuration:travel,instant:instant,text:{title:request.text,note:request.scope==='demo'?'示例场景 · 未执行真实任务':'本机交付记录 · 等待人工验收'}};
      nextReportIn=18; nextAmbientIn=6; lastTick=null; dirty=true;
      reportEvent('started',request); if (instant) reportEvent('reporting',request); emitScene(true); return true;
    }
    function enqueueReport(request, replay, deduplicate) {
      if (stopped || !memberInfo(request.memberId) || request.memberId === bossId || reportQueue.length >= 64) return false;
      var key = [request.memberId,request.taskId,request.title,request.scope,request.artifact?request.artifact.url:''].join('|');
      if (deduplicate && !replay && reportHistory.has(key)) return false;
      var already=reportHistory.has(key); if(deduplicate)reportHistory.add(key);
      if (!journey && !ambient.length && !reportQueue.length) { if (!beginReport(request)) {if(deduplicate&&!already)reportHistory.delete(key);return false;} }
      else { reportQueue.push(request); ambient.forEach(function (item) { returnToSeat(item.memberId); }); dirty=true; emitScene(true); }
      if (reportHistory.size>256) reportHistory.delete(reportHistory.values().next().value);
      return true;
    }
    function reportTask(memberId, task, settings) {
      task=task||{}; settings=settings||{};
      var title=String(task.title||task.taskTitle||'').trim(), taskId=task.id==null?'':String(task.id);
      var demo=task.scope==='demo'||settings.demo===true, artifact=artifactCopy(task.artifact);
      if ((task.assignee||task.memberId||task.roleId||task.moduleId) && taskMemberId(task)!==memberId) return false;
      if (!title || (!demo && (!taskId || task.status!=='review' || Number(task.progress)!==100 || !artifact))) return false;
      var speech=typeof task.speech==='string'?task.speech.trim():typeof settings.speech==='string'?settings.speech.trim():'';
      var request={memberId:memberId,taskId:taskId,title:title,scope:demo?'demo':'local',artifact:artifact,mode:demo?'demo':'task',holdSeconds:Math.max(5,Math.min(7,Number(settings.holdSeconds)||6)),speech:speech||null,text:speech||'老板，您交给我的'+title+'已完成（模拟），请验收'};
      return enqueueReport(request,settings.replay===true,true);
    }
    function simulateReport(memberId, settings) {
      settings=settings||{};
      var people=stations.filter(function (info) { return info.member.id!==bossId && info.member.status!=='offline'; });
      var info=memberId==null?people[reportSequence++%Math.max(people.length,1)]:memberInfo(memberId); if (!info || info.member.id===bossId) return false;
      if (settings.demo===true || settings.scope==='demo' || settings.status==='review') {
        return reportTask(info.member.id,{id:settings.id||settings.taskId||'demo-'+info.member.id,title:settings.title||settings.taskTitle||info.member.taskTitle,status:settings.status,progress:settings.progress,artifact:settings.artifact,speech:settings.speech,scope:settings.demo===true?'demo':settings.scope},settings);
      }
      var title=String(settings.taskTitle||settings.title||info.member.taskTitle||'').trim();
      if (!title) { try { var tasks=getTasks(); var task=(Array.isArray(tasks)?tasks:[]).find(function (item) {return taskMemberId(item)===info.member.id && item.status!=='cancelled';}); if(task)title=String(task.title||task.content||'').trim(); } catch (_) {} }
      var request={memberId:info.member.id,taskId:String(settings.taskId||''),title:title,scope:'local',artifact:null,mode:'neutral',holdSeconds:6,text:title?'老板，向您汇报当前任务（模拟）：'+title:'老板，向您汇报岗位当前情况（模拟）。'};
      return enqueueReport(request,true,false);
    }
    function ambientCapacity() { return 1; }
    function startAmbient() {
      if ((!denseLayout && selectedId) || journey || reportQueue.length || reducedMotion || isPaused() || ambient.length >= ambientCapacity()) return false;
      var people = stations.filter(function (info) { return info.member.id !== bossId && info.member.id !== selectedId && info.member.id !== 'research' && info.member.status !== 'offline'; });
      if (!people.length) return false;
      var choices = [
        { kind: 'water', label: '咖啡角休息', x: 278, y: height - 152 },
        { kind: 'printer', label: '取阅资料', x: 475, y: 340 }
      ];
      var choice = choices[ambientSerial % choices.length];
      people.sort(function (a, b) { return Math.hypot(a.x - choice.x, a.feet - choice.y) - Math.hypot(b.x - choice.x, b.feet - choice.y); });
      for (var attempt = 0; attempt < people.length; attempt += 1) {
        var info = people[attempt];
        var planned = planReport(info, { x: choice.x, y: choice.y }); if (!planned) continue;
        var duration = Math.max(1.8, pathLength(planned.path) / 140);
        ambient.push({ memberId: info.member.id, kind: choice.kind, label: choice.label, phase: 'outbound', elapsed: 0, duration: duration, travelDuration: duration, path: planned.path, goal: planned.goal });
        ambientSequence += attempt + 1; ambientSerial += 1; dirty = true; emitScene(true); return true;
      }
      return false;
    }
    function tickAmbient(delta) {
      if (reducedMotion) return;
      var finished = [];
      ambient.forEach(function (item) {
        item.elapsed += delta;
        if (item.elapsed < item.duration) return;
        if (item.phase === 'outbound') { item.phase = 'activity'; item.elapsed = 0; item.duration = 1.7 + hash(item.memberId + item.kind) % 12 / 10; }
        else if (item.phase === 'activity') { item.phase = 'returning'; item.elapsed = 0; item.duration = item.travelDuration; }
        else finished.push(item.memberId);
        dirty = true; emitScene(true);
      });
      if (finished.length) {
        ambient = ambient.filter(function (item) { return finished.indexOf(item.memberId) < 0; });
        nextAmbientIn = 16; dirty = true; emitScene(true);
      }
      nextAmbientIn -= delta;
      if (nextAmbientIn <= 0) { startAmbient(); nextAmbientIn = ambient.length < ambientCapacity() ? 16 : 1.1; }
      if (ambient.length) dirty = true;
    }
    function tick(now) {
      var delta = lastTick == null ? 0 : Math.max(0, Math.min(.12, (now - lastTick) / 1000)); lastTick = now;
      if (isPaused()) return;
      sceneTime += delta;
      if (taskFeedback.length) { taskFeedback.forEach(function (item) { item.elapsed += delta; }); taskFeedback = taskFeedback.filter(function (item) { return item.elapsed < item.duration; }); dirty = true; }
      tickAmbient(delta);
      if (reportQueue.length && !ambient.length && !journey) { var requested=reportQueue.shift(); if(!beginReport(requested)) {reportEvent('unavailable',requested);emitScene(true);} }
      if (!reducedMotion && stations.length > 1) nextReportIn -= delta;
      if (journey) {
        journey.elapsed += delta;
        if (journey.elapsed >= journey.duration) {
          if (journey.phase === 'outbound') { journey.phase = 'reporting'; journey.elapsed = 0; journey.duration = journey.request.holdSeconds; reportEvent('reporting',journey.request); }
          else if (journey.phase === 'reporting' && !journey.instant && !reducedMotion) { journey.phase = 'returning'; journey.elapsed = 0; journey.duration = journey.travelDuration; }
          else { reportEvent('returned',journey.request); resetJourney(Math.max(2,nextReportIn)); return; }
          emitScene(true);
        }
        dirty = true; emitScene(false);
      } else if (!reducedMotion && stations.length > 1) {
        if (options.autoReport !== false && !selectedId && !reportQueue.length && nextReportIn <= 0 && !simulateReport()) nextReportIn = 3;
      }
    }
    function visibilityChanged() { hidden = !!document.hidden; lastTick = null; dirty = true; emitScene(true); }
    function departmentColor(member) { if (member.id === frontId) return 0xb493ff; var d = departments.find(function (item) { return item.id === member.department; }); return d ? d.accent : 0xb79766; }
    function ellipse(x, y, rx, ry, fill, stroke, lineWidth) {
      ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth || 1; ctx.stroke(); }
    }
    function consoleOutline(offsetY) {
      var x=commandDesk.x,y=commandDesk.y+(offsetY||0),w=commandDesk.w,h=commandDesk.h;
      ctx.beginPath();ctx.moveTo(x+24,y);ctx.lineTo(x+w-24,y);ctx.lineTo(x+w,y+28);ctx.lineTo(x+w-18,y+h);ctx.lineTo(x+18,y+h);ctx.lineTo(x,y+28);ctx.closePath();
    }
    function drawCommandBase() {
      var x=commandDesk.x,y=commandDesk.y,w=commandDesk.w,h=commandDesk.h;
      rounded(x-30,y-25,w+60,h+75,14,'#152d35','#3a666c',1);
      rounded(x-25,y-20,w+50,h+65,11,null,'rgba(149,213,203,.12)',1);
      // A wall of displays sits behind the captain, with a clear open floor ahead.
      rounded(x+30,y-206,w-60,30,4,'#1c2c3a','#506c7c',1);
      label('指挥位 / 老板席',x+w/2,y-191,'#a8d9d1',16,'center',600,w-80);
    }
    function drawCommandFront() {
      var x=commandDesk.x,y=commandDesk.y,w=commandDesk.w,h=commandDesk.h;
      consoleOutline(18);ctx.fillStyle='#0d1924';ctx.fill();ctx.strokeStyle='#41576b';ctx.lineWidth=2;ctx.stroke();
      var top=ctx.createLinearGradient(0,y,0,y+h);top.addColorStop(0,'#576573');top.addColorStop(.35,'#3e4c5e');top.addColorStop(1,'#253344');
      consoleOutline(0);ctx.fillStyle=top;ctx.fill();ctx.strokeStyle='#7b8c9b';ctx.lineWidth=1.5;ctx.stroke();
      rect(x+24,y+h-8,w-48,3,'#93d6cb');rect(x+40,y+h+7,w-80,2,'#506c7c');
      for(var i=0;i<3;i+=1){var mx=x+42+i*(w-105)/3,mw=(w-135)/3;
        rounded(mx,y-34,mw,65,4,'#111f2c','#6e8492',2);rounded(mx+5,y-29,mw-10,49,1,'#223e4d');
        for(var l=0;l<4;l+=1)rect(mx+12,y-19+l*9,mw-27-l*5,2,l===0?'#b8d9cc':'#65979e');
        rect(mx+mw/2-3,y+31,6,13,'#7e8f96');rect(mx+mw/2-19,y+43,38,4,'#182a38');
      }
      for(var b=0;b<9;b+=1)rect(x+70+b*35,y+h-35,21,3,b%3===0?'#b4a4dd':'#719c9f');
      rounded(x+w-69,y+54,34,25,3,'#172a36','#688b8c',1);rect(x+w-63,y+61,22,3,'#98d5c7');
    }
    function lamp(parentNode, x, y) {
      var g = new Graphics(); g.ellipse(x, y + 9, 10, 3).fill({ color: 0x000000, alpha: .18 }); g.roundRect(x - 7, y + 5, 14, 4, 2).fill(0x5d7773); g.moveTo(x, y + 5).lineTo(x - 4, y - 13).lineTo(x + 3, y - 21).stroke({ width: 2, color: 0x9aada1 });
      g.moveTo(x - 3, y - 24).lineTo(x + 10, y - 20).lineTo(x + 8, y - 14).lineTo(x - 4, y - 18).fill(0x89ada0); g.ellipse(x + 2, y - 17, 5, 1.7).fill({ color: 0xffedb0, alpha: .7 }); parentNode.addChild(g);
    }
    function woodPanel(x, y, w, h, dark) {
      var grain = ctx.createLinearGradient(x, y, x, y + h); grain.addColorStop(0, dark ? '#8e7156' : '#bb9c77'); grain.addColorStop(1, dark ? '#594535' : '#8e6d4e');
      rounded(x, y, w, h, 2, grain, '#493c32', .8); rect(x + 2, y + 1, w - 4, 1.5, 'rgba(245,219,177,.38)');
      for (var i = 1; i < 5; i += 1) { ctx.beginPath(); ctx.moveTo(x + 5, y + h * i / 5); ctx.quadraticCurveTo(x + w * .53, y + h * i / 5 + 1.7, x + w - 5, y + h * i / 5); ctx.strokeStyle = 'rgba(65,42,24,.15)'; ctx.lineWidth = .6; ctx.stroke(); }
    }
    function zonePlaque(text, x, y, w, accent) {
      rounded(x + 1, y + 2, w, 24, 3, 'rgba(0,0,0,.28)'); rounded(x, y, w, 24, 3, accent || '#9d815e', 'rgba(233,213,176,.5)', .8); label(text, x + w / 2, y + 12, '#fff3dc', 14, 'center', 700, w - 10);
    }
    function drawClassroom(zone, second) {
      var x = zone.x, y = zone.y, w = zone.w, h = zone.h;
      rounded(x + 3, y + 7, w, h, 3, 'rgba(0,0,0,.30)'); rounded(x, y, w, h, 2, '#2d2928', '#75634e', 1);
      rect(x + 7, y + 19, w - 14, h - 26, second ? '#4a4047' : '#484239');
      for (var row = 0; row < 8; row += 1) { var py = y + 23 + row * 21; rect(x + 8, py, w - 16, 1, 'rgba(15,14,16,.2)'); for (var col = 0; col < 4; col += 1) rect(x + 11 + col * 45 + row % 2 * 12, py + 1, .6, 20, 'rgba(218,197,157,.07)'); }
      // A substantial timber shell, with an open doorway in the near wall.
      woodPanel(x, y + 9, w, 13, true); woodPanel(x, y + 12, 8, h - 14, true); woodPanel(x + w - 8, y + 12, 8, h - 14, true);
      rect(x + 8, y + 22, w - 16, 9, 'rgba(0,0,0,.22)');
      rounded(x + 34, y + 32, w - 68, 36, 2, '#24413b', '#ad9671', 3); rect(x + 38, y + 36, w - 76, 1, 'rgba(223,234,209,.12)');
      label(second ? 'AI 学习' : '业务复盘', x + w / 2, y + 45, '#d9e5d0', 11, 'center', 500, w - 78);
      rect(x + 45, y + 55, 25, 1, '#a7bca4'); rect(x + 75, y + 55, 28, 1, '#899f8b'); rect(x + 48, y + 60, 58, .7, '#849e8b');
      // Teacher's lectern and projection equipment.
      ellipse(x + w / 2, y + 93, 30, 5, 'rgba(0,0,0,.2)'); woodPanel(x + w / 2 - 28, y + 77, 56, 17, true); woodPanel(x + w / 2 - 31, y + 74, 62, 7, false);
      rounded(x + w / 2 - 11, y + 69, 22, 7, 1, '#b9c2b9', '#626e6b', .7); ellipse(x + w / 2 + 5, y + 72, 2.2, 1.7, '#425d6d');
      for (var r = 0; r < 3; r += 1) for (var c = 0; c < 2; c += 1) {
        var tx = x + 25 + c * 77, ty = y + 104 + r * 23;
        ellipse(tx + 21, ty + 14, 25, 3, 'rgba(0,0,0,.2)');
        rect(tx + 4, ty + 9, 3, 8, '#72533c'); rect(tx + 36, ty + 9, 3, 8, '#72533c');
        woodPanel(tx, ty, 43, 10, false); rounded(tx + 14, ty + 3, 15, 5, 1, '#e4dcc9'); rect(tx + 17, ty + 5, 8, .7, '#9b9e8c');
        rounded(tx + 13, ty + 12, 18, 5, 2, second ? '#887b99' : '#789084', '#4e5552', .6); rect(tx + 16, ty + 17, 2, 4, '#55473b'); rect(tx + 27, ty + 17, 2, 4, '#55473b');
      }
      woodPanel(x, y + h - 12, 65, 12, true); woodPanel(x + w - 65, y + h - 12, 65, 12, true);
      rect(x + 65, y + h - 5, w - 130, 5, '#786b55'); rect(x + 66, y + h - 5, w - 132, 1, '#c8b591');
      zonePlaque(zone.name, x + (w - 80) / 2, y - 2, 80, second ? '#85718a' : '#867657');
    }
    function entranceState() {
      var zone=zones.find(function(value){return value.id==='entrance';});
      return zone?{style:'case archive server racks',open:false,passage:{x:zone.x+46,y:zone.y+58,w:zone.w-92,h:zone.h-58+30},threshold:{x:zone.x+12,y:zone.y+151,w:zone.w-24,h:18}}:null;
    }
    function drawEntrance(zone) {
      var x=zone.x,y=zone.y,w=zone.w,cx=x+w/2;
      ellipse(cx,y+171,w*.64,15,'rgba(4,10,23,.32)');
      rounded(x-6,y+19,w+12,152,7,'#152335','#7797a6',1.2);
      rounded(x-1,y+24,w+2,139,5,'#213a48','#739ca25c',.7);
      for(var rack=0;rack<2;rack+=1){
        var rx=x+8+rack*72;
        rounded(rx,y+30,64,119,3,'#111e2c','#6c8d9d',.8);
        rect(rx+3,y+34,58,2,'#9cc6c83d');
        for(var drive=0;drive<6;drive+=1){
          var sy=y+40+drive*16;
          rounded(rx+5,sy,54,12,2,'#2d4758','#607a8e70',.6);
          rect(rx+9,sy+4,25,1,'#82b6bc6b');rect(rx+9,sy+7,25,1,'#82b6bc40');
          rect(rx+43,sy+4,3,3,(drive+rack)%3===0?'#e6ca91':'#8cdcc5');
          rect(rx+50,sy+4,2,3,'#5a8e9d');
        }
        rounded(rx+8,y+140,48,5,1,'#101b29');
        for(var vent=0;vent<10;vent+=1)rect(rx+11+vent*4,y+141,2,2,'#567a88');
      }
      rounded(x+1,y+153,w-2,14,3,'#243e4b','#75a6ac70',.7);
      rect(x+8,y+156,w-16,1,'#a1d6c959');
      for(var cable=0;cable<4;cable+=1){ctx.beginPath();ctx.moveTo(cx-28+cable*17,y+159);ctx.bezierCurveTo(cx-34+cable*17,y+176,cx-8+cable*7,y+182,cx-10+cable*7,y+187);ctx.strokeStyle=cable%2?'#9bc9c155':'#93a6ce4d';ctx.lineWidth=1.5;ctx.stroke();}
      rounded(x-9,y-5,w+18,25,4,'#1c3440','#96cbbb',1);
      label('资料库 / 档案',cx,y+8,'#d7f4e5',11,'center',700,w+5);
      label('●  知识',cx,y+176,'#9bd7c5',8,'center',500,w);
    }

    function drawCoffeeCorner(zone) {
      var x = zone.x, y = zone.y, w = zone.w;
      rounded(x + 5, y + 50, w - 8, 104, 16, '#3d4741', '#6f8170', .8); rounded(x + 10, y + 55, w - 18, 94, 12, null, 'rgba(181,199,164,.12)', 1);
      ellipse(x + 91, y + 130, 91, 12, 'rgba(0,0,0,.20)'); woodPanel(x + 12, y + 86, 164, 49, true);
      for (var c = 0; c < 3; c += 1) { rounded(x + 17 + c * 52, y + 93, 46, 34, 1, '#80664d', '#574432', .8); rect(x + 35 + c * 52, y + 96, 10, 2, '#c1ae8b'); }
      woodPanel(x + 8, y + 79, 173, 10, false); rect(x + 13, y + 88, 163, 3, 'rgba(0,0,0,.25)');
      var machine = new Container(); at(machine, x + 27, y + 21, 2.1, function (n) { drawCoffeeMachine(n, 0, 0); }); paintNode(machine, ctx);
      // Porcelain mugs, beans and a small menu give the counter a clear purpose.
      for (var m = 0; m < 3; m += 1) { var mx = x + 91 + m * 19; rounded(mx, y + 65, 12, 14, 3, m === 1 ? '#b9c7b9' : '#e8dfcf', '#b9b09a', .6); ellipse(mx + 6, y + 66, 5, 1.8, '#795744'); ellipse(mx + 13, y + 71, 3.5, 4, null, '#d1cab6', 1.3); }
      rounded(x + 122, y + 32, 29, 29, 3, '#92714e', '#b79d74', 1); label('COFFEE', x + 136, y + 44, '#efdec0', 8, 'center', 600, 27); ellipse(x + 136, y + 54, 3.5, 2, '#cfb48b');
      var plants = new Container(); at(plants, x + 189, y + 104, 1.45, function (n) { drawPlant(n, 0, 0, 2); }); paintNode(plants, ctx);
      zonePlaque('咖啡角', x + 37, y, 115, '#7a8570'); label('咖啡 · 片刻休息', x + 104, y + 149, '#c7cbb8', 12, 'center', 500, 170);
    }
    function drawLivestreamZone(zone) {
      var x = zone.x, y = zone.y, w = zone.w;
      ellipse(x + w / 2, y + 178, w * .48, 17, 'rgba(0,0,0,.23)'); rounded(x + 5, y + 106, w - 10, 76, 15, '#3d414f', '#757c8c', .8);
      rounded(x + 18, y + 28, 138, 121, 2, '#4a4055', '#776a80', 1);
      for (var fold = 0; fold < 9; fold += 1) { var fx = x + 19 + fold * 15; var cloth = ctx.createLinearGradient(fx, 0, fx + 15, 0); cloth.addColorStop(0, '#51485e'); cloth.addColorStop(.5, '#655570'); cloth.addColorStop(1, '#413b4d'); rect(fx, y + 30, 15, 117, cloth); }
      rect(x + 13, y + 24, 148, 5, '#9e9d94'); rect(x + 15, y + 29, 3, 130, '#555f65'); rect(x + 155, y + 29, 3, 130, '#555f65');
      // Softbox and phone: all are set up locally as decorative scene equipment.
      ctx.beginPath(); ctx.moveTo(x + 29, y + 63); ctx.lineTo(x + 41, y + 48); ctx.lineTo(x + 55, y + 68); ctx.lineTo(x + 43, y + 85); ctx.closePath(); ctx.fillStyle = '#e2dfc8'; ctx.fill(); ctx.strokeStyle = '#899696'; ctx.lineWidth = 2; ctx.stroke();
      rect(x + 41, y + 85, 2, 79, '#929994'); ctx.beginPath(); ctx.moveTo(x + 42, y + 153); ctx.lineTo(x + 28, y + 176); ctx.moveTo(x + 42, y + 153); ctx.lineTo(x + 55, y + 176); ctx.strokeStyle = '#6f7a7b'; ctx.lineWidth = 2; ctx.stroke();
      ellipse(x + 174, y + 84, 23, 26, 'rgba(223,226,205,.08)', '#7a8687', 6); ellipse(x + 174, y + 84, 20, 23, null, '#e8e3c8', 3.5);
      rect(x + 173, y + 110, 2.5, 53, '#929b9c'); ctx.beginPath(); ctx.moveTo(x + 175, y + 150); ctx.lineTo(x + 158, y + 176); ctx.moveTo(x + 175, y + 150); ctx.lineTo(x + 193, y + 176); ctx.strokeStyle = '#7e898c'; ctx.lineWidth = 2; ctx.stroke();
      rounded(x + 166, y + 70, 16, 28, 3, '#283941', '#9aa5a0', 1.4); rounded(x + 169, y + 74, 10, 18, 1, '#8dabb0'); ellipse(x + 174, y + 95, 1, 1, '#d5d4c0');
      woodPanel(x + 67, y + 160, 67, 14, true); rect(x + 72, y + 174, 3, 12, '#65513f'); rect(x + 126, y + 174, 3, 12, '#65513f');
      zonePlaque('场景·直播展示', x + 47, y - 1, 145, '#7b6377'); rounded(x + w - 58, y + 31, 51, 21, 4, '#a4585b', '#d18a87', .7); label('● LIVE', x + w - 32, y + 42, '#fff0df', 12, 'center', 700, 48);
    }
    function drawDecorMotion() {
      var coffee = zones.find(function (zone) { return zone.id === 'coffee'; });
      var time = reducedMotion ? 0 : sceneTime;
      if (coffee && !reducedMotion) {
        for (var wisp = 0; wisp < 3; wisp += 1) {
          var phase = (time * .65 + wisp * .31) % 1, sy = coffee.y + 63 - phase * 24, sx = coffee.x + 49 + Math.sin(phase * 5 + wisp) * 3;
          ctx.beginPath(); ctx.moveTo(sx, sy + 6); ctx.quadraticCurveTo(sx - 5, sy, sx + 1, sy - 6); ctx.strokeStyle = 'rgba(236,229,211,' + (.23 * Math.sin(phase * Math.PI)) + ')'; ctx.lineWidth = 1.5; ctx.stroke();
        }
      }
      if (!decorHost) return;
      var frame = reducedMotion ? 1 : [1, 2, 1, 3][Math.floor(time * 2.4) % 4], image = sprite('12-D-' + frame) || sprite('12-D-1');
      var x = decorHost.x, y = decorHost.y, charH = 68, bob = reducedMotion ? 0 : Math.sin(time * 4) * .55;
      ellipse(x, y + 2, 22, 5, 'rgba(0,0,0,.20)');
      if (image) { var ih = image.naturalHeight || image.height, iw = image.naturalWidth || image.width, dw = charH * iw / ih; ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality='high'; ctx.drawImage(sampledSprite(image,charH), x - dw / 2, y - charH + bob, dw, charH); ctx.restore(); }
      if (!reducedMotion) {
        var wave = Math.sin(time * 2.7) * 3;
        ctx.beginPath(); ctx.moveTo(x + 14, y - 35); ctx.quadraticCurveTo(x + 25, y - 29, x + 27, y - 47 + wave); ctx.strokeStyle = '#8e739e'; ctx.lineWidth = 5; ctx.stroke(); ellipse(x + 27, y - 49 + wave, 3.3, 4.2, '#e6b99a');
        rounded(x - 17, y - 93, 34, 19, 5, '#e4dacc', '#b8aa9c', .6); for (var dot = 0; dot < 3; dot += 1) ellipse(x - 8 + dot * 8, y - 83 + Math.sin(time * 4 + dot) * 1.1, 1.5, 1.5, '#7e697e');
      }
    }
    function lightPool(x, y, rx, ry, color, opacity) {
      ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / rx);
      var glow = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
      glow.addColorStop(0, color); glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = opacity; ctx.fillStyle = glow; ctx.fillRect(-rx, -rx, rx * 2, rx * 2); ctx.restore();
    }
    function drawFoundation(p) {
      // Quiet architectural floor: broad boards, recessed perimeter, light islands.
      var ground = ctx.createLinearGradient(0, 40, 0, height);
      ground.addColorStop(0, p.night ? '#242935' : '#4b4b50');
      ground.addColorStop(.5, p.night ? '#202830' : '#454a4d');
      ground.addColorStop(1, p.night ? '#171e27' : '#323e43');
      rounded(room.x, room.y, room.w, room.h, 4, ground);
      for (var y = 75; y < height - 22; y += 48) {
        rect(10, y, width - 20, 1, 'rgba(6,12,22,.27)');
        rect(10, y + 1, width - 20, .6, 'rgba(190,213,224,.035)');
        var offset = (Math.round(y / 48) % 2) * 124;
        for (var x = 20 + offset; x < width - 10; x += 248) rect(x, y + 2, 1, 46, 'rgba(6,12,22,.22)');
      }
      // Wall depth and warm clerestory windows frame the whole room.
      var wallShade = ctx.createLinearGradient(0, 5, 0, 76);
      wallShade.addColorStop(0, '#434552'); wallShade.addColorStop(.65, '#2c303a'); wallShade.addColorStop(1, '#1b222b');
      rect(7, 7, width - 14, 65, wallShade); rect(9, 64, width - 18, 3, '#111822');
      rect(10, 67, width - 20, 1, 'rgba(189,213,215,.15)');
      for (var panel = 490; panel < width - 170; panel += 130) {
        rounded(panel, 15, 103, 36, 2, '#151e2b', '#4d606b', 1);
        var glass = ctx.createLinearGradient(0, 16, 0, 48); glass.addColorStop(0, '#526579'); glass.addColorStop(1, '#b9a18b');
        rect(panel + 3, 18, 97, 29, glass);
        for (var b = 0; b < 7; b += 1) { var bh = 6 + hash(String(panel + b)) % 14; rect(panel + 5 + b * 14, 47 - bh, 11, bh, '#293546'); }
        rect(panel + 50, 17, 2, 32, '#3d4a55'); rect(panel, 51, 103, 3, '#6e6e6e');
      }
      lightPool(width/2, height*.53, 570, 360, '#97bdb3', .10);
      lightPool(210, 195, 310, 230, '#d8b28b', .10);
      lightPool(110, height - 120, 270, 170, '#a0c5a5', .10);
      lightPool(width - 145, height - 145, 270, 200, '#b5a2df', .13);
      // Open rectilinear aisle: the former circular footprint is walkable.
      rounded(width/2-160,commandDesk.y+commandDesk.h+55,320,height-commandDesk.y-commandDesk.h-165,8,'rgba(88,135,139,.035)');
      rect(width/2-145,commandDesk.y+commandDesk.h+65,1,height-commandDesk.y-commandDesk.h-180,'rgba(146,204,195,.14)');
      rect(width/2+145,commandDesk.y+commandDesk.h+65,1,height-commandDesk.y-commandDesk.h-180,'rgba(146,204,195,.14)');
      rect(10, 74, 3, height - 98, '#0f1822'); rect(width - 13, 74, 3, height - 98, '#0f1822');
      rect(14, height - 40, width - 28, 2, '#0d1620'); rect(16, height - 37, width - 32, 1, 'rgba(154,178,184,.15)');
    }
    function drawStationPad(info) {
      if (info.member.id === bossId || info.teamId) return;
      var accent = css(departmentColor(info.member)), x = info.x, y = info.feet;
      ellipse(x + 3, y + 53, 106, 43, 'rgba(0,0,0,.18)');
      rounded(x - 95, y - 28, 190, 118, 15, '#26323c', '#44525c', 1);
      ctx.save(); ctx.globalAlpha = .13; rounded(x - 92, y - 25, 184, 112, 12, accent); ctx.restore();
      rect(x - 78, y + 74, 156, 2, accent);
      rounded(x - 96, y + 9, 3, 33, 1, accent);
      lightPool(x, y + 44, 91, 46, accent, .10);
    }
    function drawProjectPad(team) {
      rounded(team.cx-242,team.y-45,484,221,22,'#23303a','#41525e',1.2);
      ctx.save();ctx.globalAlpha=.09;rounded(team.cx-238,team.y-41,476,213,19,team.accent);ctx.restore();
      rect(team.cx-218,team.y+154,436,2,team.accent);
      lightPool(team.cx,team.y+74,226,95,team.accent,.09);
    }
    function drawProjectTable(team) {
      var x=team.x,y=team.y,w=team.w,h=team.h,accent=team.accent;
      ellipse(team.cx,y+h+15,w*.64,22,'rgba(0,0,0,.23)');
      rounded(x+13,y+h-8,9,30,2,'#344955','#789091',.6);
      rounded(x+w-22,y+h-8,9,30,2,'#344955','#789091',.6);
      rounded(x-3,y+7,w+6,h+8,9,'#314550','#697d87',1);
      rounded(x,y,w,h,9,'#a9b6b0','#d2d9cb',1.5);
      rounded(x+5,y+5,w-10,h-10,6,'#bbc5b8');
      rect(x+8,y+9,w-16,2,'rgba(255,255,255,.3)');
      // One shared project board, three reference cards and cups, no personal desks.
      rounded(team.cx-39,y+23,78,45,4,'#273f4c',accent,1.2);
      rect(team.cx-29,y+33,22,3,accent);rect(team.cx-29,y+42,57,2,'#88aaa7');
      rect(team.cx-29,y+50,38,2,'#88aaa7');rect(team.cx-29,y+57,48,2,'#88aaa7');
      rounded(x+17,y+24,27,34,2,'#f1e7d4','#a9ad9e',.6);
      rect(x+22,y+31,15,2,'#809a9c');rect(x+22,y+38,12,2,'#b6a38d');
      rounded(x+w-43,y+26,24,31,2,'#d6c8e1','#9b8baa',.6);
      rect(x+w-38,y+32,13,2,'#9279b8');rect(x+w-38,y+39,10,2,'#9279b8');
      ellipse(x+31,y+77,8,4,'#e5e7df','#829493',.8);ellipse(x+w-30,y+77,8,4,'#e5e7df','#829493',.8);
      rounded(team.cx-79,y+h-15,158,12,2,'#344a55');
      label('项目组 / 共享项目桌',team.cx,y+h-9,'#d9e6df',11,'center',700,146);
    }
    function teamDiscussion(team) {
      var seated=stations.filter(function(info){
        return info.teamId===team.id && !(journey&&journey.memberId===info.member.id) && !ambient.some(function(item){return item.memberId===info.member.id;});
      });
      var turn=Math.floor(sceneTime/2.6)+projectTeams.indexOf(team);
      return {members:seated,speaker:seated.length>=2?seated[turn%seated.length]:null};
    }
    function drawTeamDiscussion() {
      projectTeams.forEach(function(team){
        var discussion=teamDiscussion(team),x=team.cx,y=team.y+team.h+39;
        rounded(x-128,y-15,256,30,6,'#182b36',team.accent,1.2);
        label(team.name,x,y,'#f1f0e9',19,'center',700,238);
        label('项目协作 · '+discussion.members.length+' 人留席讨论',x,y+29,team.accent,14,'center',600,260);
        if(!discussion.speaker)return;
        var info=discussion.speaker,by=info.feet-info.charH+24,bx=info.x+(info.facing==='L'?-49:26);
        rounded(bx,by,31,20,5,'#e5eee7',team.accent,1);
        ctx.beginPath();ctx.moveTo(bx+7,by+19);ctx.lineTo(bx+4,by+25);ctx.lineTo(bx+15,by+19);ctx.closePath();ctx.fillStyle='#e5eee7';ctx.fill();
        var pulse=reducedMotion||isPaused()?0:Math.floor(sceneTime*3)%3;
        for(var dot=0;dot<3;dot+=1)ellipse(bx+8+dot*7,by+10,1.8,1.8,dot===pulse?'#576e76':'#9cafb0');
      });
    }

    function drawWorkstationDetails(info) {
      if (info.member.id === bossId || info.teamId) return;
      var x = info.x, y = info.deskY, accent = css(departmentColor(info.member));
      ctx.save(); ctx.globalAlpha = .8;
      rounded(x - 21, y + 1, 29, 15, 1, '#172d38', accent, .6);
      if (info.member.id === 'research') {
        for (var i = 0; i < 4; i += 1) rect(x - 17 + i * 5, y + 11 - i * 2, 3, 3 + i * 2, accent);
      } else if (info.member.id === 'design') {
        rect(x - 17, y + 4, 9, 9, '#d3b9dd'); rect(x - 6, y + 4, 9, 4, '#b7dac8'); rect(x - 6, y + 10, 9, 3, '#e1bc8d');
      } else if (info.member.id === frontId) {
        // An organization chart makes company staffing visually distinct.
        rect(x - 9, y + 4, 1, 5, '#d9ccff'); rect(x - 16, y + 8, 15, 1, '#d9ccff');
        rect(x - 16, y + 8, 1, 3, '#d9ccff'); rect(x - 2, y + 8, 1, 3, '#d9ccff');
        rounded(x - 11, y + 3, 5, 4, 1, '#c5aaff');
        rounded(x - 18, y + 10, 5, 4, 1, '#c5aaff'); rounded(x - 4, y + 10, 5, 4, 1, '#c5aaff');
      } else if (info.member.id === 'video') {
        ctx.beginPath(); ctx.moveTo(x - 12, y + 4); ctx.lineTo(x - 4, y + 8); ctx.lineTo(x - 12, y + 12); ctx.fillStyle = accent; ctx.fill();
      } else {
        for (var line = 0; line < 3; line += 1) rect(x - 17, y + 4 + line * 4, 16 - line * 3, 1, accent);
      }
      ctx.restore();
    }
    function drawTaskMotion() {
      if (reducedMotion) return;
      stations.forEach(function (info) {
        if (info.member.id === bossId || info.teamId || actorPosition(info).moving || (journey && journey.memberId === info.member.id)) return;
        if (Math.floor(sceneTime * 1.3 + hash(info.member.id)) % 2 === 0) rect(info.x + 1, info.deskY + 10, 2, 3, '#c8afff');
      });
    }

    function drawReportFocus() {
      if (!journey) return;
      var info = memberInfo(journey.memberId); if (!info) return;
      var position = actorPosition(info), accent = css(departmentColor(info.member));
      ellipse(position.x, position.y + 3, 29, 9, 'rgba(146,211,197,.09)', '#a9d2c4', 1.5);
      if (journey.phase === 'reporting') {
        // The report spot is in the open aisle in front of the captain.
        ctx.save(); ctx.setLineDash([5, 7]); ctx.strokeStyle = 'rgba(184,220,205,.45)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(position.x - 20, position.y - 49); ctx.lineTo(width/2,commandDesk.y+commandDesk.h-8); ctx.stroke(); ctx.restore();
        rounded(position.x - 14, position.y - 49, 17, 21, 2, '#e7dfce', accent, 1);
        rect(position.x - 10, position.y - 43, 9, 1, '#7f8a88'); rect(position.x - 10, position.y - 38, 7, 1, '#7f8a88');
      }
    }
    function buildLayers(p) {
      background = makeLayer(); foreground = makeLayer(); var back = background.getContext('2d'), front = foreground.getContext('2d'); back.setTransform(ratio, 0, 0, ratio, 0, 0); front.setTransform(ratio, 0, 0, ratio, 0, 0);
      back.fillStyle = p.back; back.fillRect(0, 0, width, height);
      var savedFoundation = ctx; ctx = back; drawFoundation(p); projectTeams.forEach(drawProjectPad); stations.forEach(drawStationPad); ctx = savedFoundation;
      var bg = new Container();
      drawRoomAtmosphere(bg, room.x, room.y, room.w, room.h, 0x35343d, 0x9f8a68);
      var wall = new Graphics(); wall.roundRect(room.x, room.y, room.w, room.h, 4).stroke({ width: 2.3, color: 0x635c52 }); wall.rect(room.x + 2, room.y + 2, room.w - 4, 4).fill({ color: 0xcab48a, alpha: .24 }); wall.rect(room.x + 3, room.y + 48, room.w - 6, 2).fill({ color: 0xc8bcaa, alpha: .2 }); bg.addChild(wall);


      drawCeilingLight(bg, width * .34, 9, 0xc0ae83); drawCeilingLight(bg, width * .66, 9, 0xb7c8b0);
      drawWallClock(bg, width - 25, 25); drawWhiteboard(bg, 20, 296);
      // A shared printer gives the document runs a visible destination.
      var printer = new Graphics(), px = 412, py = 276;
      printer.ellipse(px + 16, py + 30, 23, 5).fill({ color: 0x000000, alpha: .16 });
      printer.roundRect(px - 5, py + 25, 43, 7, 2).fill(0xa28258);
      printer.roundRect(px, py, 32, 27, 3).fill(0x77868d); printer.roundRect(px + 1, py + 1, 30, 24, 2).fill(0xb6c2bc);
      printer.roundRect(px + 4, py - 10, 24, 14, 1).fill(0xece7d8); printer.rect(px + 8, py - 7, 15, 1).fill(0xaab0a4); printer.rect(px + 8, py - 3, 12, 1).fill(0xb6b9ae);
      printer.roundRect(px + 3, py + 8, 26, 9, 1).fill(0x4e646c); printer.roundRect(px + 7, py + 16, 18, 10, 1).fill(0xf4eddf);
      printer.rect(px + 11, py + 20, 10, 1).fill(0xb0b8aa); printer.circle(px + 26, py + 4, 1.4).fill(0xa8d7b2); bg.addChild(printer);
      at(bg, width - 60, 102, 1.4, function (n) { drawBookshelf(n, 0, 0); });
      drawPictureFrame(bg, 420, 105); drawPictureFrame(bg, width - 42, 238);
      at(bg, 24, 282, 1.4, function (n) { drawPlant(n, 0, 0, 1); }); at(bg, width - 26, 78, 1.4, function (n) { drawPlant(n, 0, 0, 2); });
      if (!denseLayout) at(bg, width * .49, height - 92, 1.2, function (n) { drawSofa(n, 0, 0, 0x91bcae); });
      paintNode(bg, back);
      var saved = ctx; ctx = back;
      zones.forEach(function (zone, index) {
        if (zone.kind === 'classroom') drawClassroom(zone, index === 1);
        else if (zone.kind === 'entrance') drawEntrance(zone);
        else if (zone.kind === 'coffee') drawCoffeeCorner(zone);
        else if (zone.kind === 'livestream') drawLivestreamZone(zone);
      });
      drawCommandBase(); ctx = front; drawCommandFront(); ctx = saved;
      stations.forEach(function (info) {
        var chair = new Container(), desk = new Container();
        if (info.member.id === bossId) {
          at(chair, info.x, info.feet - 11, 1.45, function (n) { drawChair(n, 0, 0, 0x638d85); });
        } else {
          var mat = new Graphics(); mat.roundRect(info.x - 48, info.feet + 17, 96, 35, 9).fill({ color: departmentColor(info.member), alpha: .18 }); mat.roundRect(info.x - 45, info.feet + 19, 90, 30, 7).stroke({ width: .7, color: departmentColor(info.member), alpha: .2 }); chair.addChild(mat);
          at(chair, info.x, info.feet - 8, 1.12, function (n) { drawChair(n, 0, 0, departmentColor(info.member)); });
          if (!info.teamId) at(desk, info.x - 36, info.deskY, 1.5, function (n) { drawDesk(n, 0, 0, info.member.status === 'working'); });
        }
        info.chair = chair; info.desk = desk;
        info.chairRaster=rasterPatch({x:info.x-74,y:info.feet-80,w:148,h:150},function(target){paintNode(chair,target);});
        info.deskRaster=info.teamId?null:rasterPatch({x:info.x-70,y:info.feet-50,w:140,h:145},function(target){paintNode(desk,target);});
      });
      projectTeams.forEach(function(team){team.tableRaster=rasterPatch({x:team.cx-150,y:team.y-8,w:300,h:team.h+55},function(){drawProjectTable(team);});});
      staticDirty = false;
    }
    function memberLabel(member) {
      var prefix = member.moduleNumber ? ('0' + member.moduleNumber).slice(-2) + ' ' : '';
      return prefix + (member.shortName || member.name);
    }
    function nameBounds(info, position) {
      var key=memberLabel(info.member),w=nameMetrics.get(key);
      if(w==null){ctx.save();ctx.font='700 17px '+font;w=Math.min(194,ctx.measureText(key).width+30);ctx.restore();nameMetrics.set(key,w);if(nameMetrics.size>256)nameMetrics.delete(nameMetrics.keys().next().value);}
      return { x: position.x - w / 2, y: position.y - info.charH - 47, w: w, h: 43 };
    }
    function header(info, position) {
      var member = info.member, area = nameBounds(info, position), y = area.y, w = area.w;
      var accent = member.id === bossId ? '#cdb58e' : css(departmentColor(member));
      rounded(area.x + 1, y + 3, w, 28, 5, 'rgba(0,0,0,.25)');
      rounded(area.x, y, w, 28, 5, '#17232e', accent, 1);
      rect(area.x + 7, y + 9, 3, 10, accent);
      label(memberLabel(member), position.x + 3, y + 14, '#eee8dc', 17, 'center', 700, w - 20);
      label(statusLabels[member.status], position.x, y + 36, statusColors[member.status], 11, 'center', 500, 130);
      if (member.id === bossId) label('老板 / 统筹', position.x, y - 12, '#ddc59f', 12, 'center', 600, 160);
    }
    function drawTaskFeedback() {
      taskFeedback.slice(-3).forEach(function (item) {
        var info = memberInfo(item.memberId); if (!info) return;
        var position = actorPosition(info), w = 252, h = 62;
        var x = Math.max(18, Math.min(width - w - 18, position.x - w / 2));
        var y = Math.max(76, Math.min(height - h - 62, position.y + 67));
        rounded(x + 2, y + 3, w, h, 7, 'rgba(0,0,0,.26)'); rounded(x, y, w, h, 7, '#dcebe3', '#99c5b2', 1);
        label(item.message, x + 13, y + 18, '#356452', 14, 'left', 700, w - 26);
        label(item.title, x + 13, y + 41, '#263d37', 15, 'left', 600, w - 26);
      });
    }
    function character(info, position, now, p) {
      var moving = position.moving, member = info.member, working = member.status === 'working';
      var dir = moving ? (Math.abs(position.dx)>Math.abs(position.dy)*.55 ? (position.dx<0?'L':'R') : 'D') : (info.facing || 'D');
      var frame = dir === 'D' && (moving || working) && !reducedMotion ? [1, 2, 1, 3][Math.floor(sceneTime * 5 + hash(member.id)) % 4] : 1;
      var prefix = memberSprite(member);
      var image = sprite(prefix + '-' + dir + '-' + frame) || sprite(prefix + '-D-1');
      ellipse(position.x + 2, position.y + 4, moving ? 22 : 24, 6, 'rgba(0,0,0,.25)');
      var selected = member.id === selectedId || member.id === hoveredId || (document.activeElement === canvas && member.id === keyboardId);
      if (selected) { ctx.save(); ctx.strokeStyle = p.selected; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(position.x, position.y + 2, 25, 6, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
      if (image) {
        var h = image.naturalHeight || image.height, w = image.naturalWidth || image.width, dw = info.charH * w / h;
        var bob = moving && !reducedMotion ? Math.sin(sceneTime * 13) * 1.4 : (!moving && working && !reducedMotion ? Math.sin(sceneTime * 7 + hash(member.id)) * .65 : 0);
        ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality='high'; ctx.drawImage(sampledSprite(image,info.charH), position.x - dw / 2, position.y - info.charH + bob, dw, info.charH); ctx.restore();
        if (member.id === frontId) {
          // Canvas-only personnel insignia, attached to the actor while walking.
          var bx = position.x + 18, by = position.y - info.charH + 29 + bob;
          rounded(bx, by, 30, 28, 4, '#5d3b9b', '#c8aeff', 1.5);
          rect(bx + 14, by + 9, 2, 7, '#e9ddff'); rect(bx + 7, by + 15, 16, 2, '#e9ddff');
          rect(bx + 7, by + 15, 2, 5, '#e9ddff'); rect(bx + 21, by + 15, 2, 5, '#e9ddff');
          rounded(bx + 11, by + 5, 8, 6, 1, '#f1e8ff');
          rounded(bx + 4, by + 20, 8, 5, 1, '#cdb5ff'); rounded(bx + 18, by + 20, 8, 5, 1, '#cdb5ff');
        }
      } else label('载入角色…', position.x, position.y - 35, '#ddd3be', 14, 'center', 400, 90);
    }
    function bubbleLayout(text) {
      var w=Math.min(460,width-80),size=20,lines,h;
      function wrap(){ctx.font='600 '+size+'px '+font;var out=[],line='';Array.from(text).forEach(function(c){if(c==='\n'){out.push(line);line='';return;}if(line&&ctx.measureText(line+c).width>w-36){out.push(line);line=c;}else line+=c;});if(line)out.push(line);return out;}
      ctx.save();do{lines=wrap();h=53+lines.length*(size+9);if(h<=height-155||size<=11)break;size-=1;}while(true);ctx.restore();
      return {width:w,height:h,fontSize:size,lines:lines};
    }
    function reportBubble() {
      if(!journey||journey.phase!=='reporting')return;
      var layout=bubbleLayout(journey.request.text),w=layout.width,h=layout.height;
      var x=Math.max(20,Math.min(width-w-20,journey.goal.x-w/2)),y=Math.max(76,Math.min(height-h-48,journey.goal.y+39));
      rounded(x+3,y+4,w,h,8,'rgba(0,0,0,.26)');rounded(x,y,w,h,8,'#f0eade','#a4c9bd',1);
      label(journey.request.scope==='demo'?'示例汇报 · 未执行真实任务':journey.request.mode==='task'?'模拟交付 · 等待老板验收':'岗位场景汇报',x+18,y+20,'#507e70',14,'left',700,w-36);
      layout.lines.forEach(function(line,i){label(line,x+18,y+52+i*(layout.fontSize+9),'#263d43',layout.fontSize,'left',600);});
    }
    function computeLayout() {
      var hadAmbient = ambient.length > 0; ambient = []; nextAmbientIn = 4;
      denseLayout = members.length >= 11;
      room = { x: 5, y: 5, w: width - 10, h: 0 }; height = Math.round(960 + Math.max(0, Math.min(80, (width - 1140) * .12))); room.h = height - 10;
      commandDesk = {x:width/2-230,y:Math.round(height*.365),w:460,h:102,frontDepth:18};
      zones = [
        { id: 'classroom-1', kind: 'classroom', name: '教室一', x: 18, y: 64, w: 179, h: 188 },
        { id: 'classroom-2', kind: 'classroom', name: '教室二', x: 209, y: 64, w: 179, h: 188 },
        { id: 'entrance', kind: 'entrance', name: '资料库', x: width - 246, y: Math.round(height * .13), w: 156, h: 176 },
        { id: 'coffee', kind: 'coffee', name: '咖啡角', x: 18, y: height - 204, w: 208, h: 160 },
        { id: 'livestream', kind: 'livestream', name: '场景·直播展示', x: width - 226, y: height - 240, w: 208, h: 206 }
      ];
      facilities = zones.filter(function(zone){return zone.kind!=='entrance';}).map(function (zone) { return { id: zone.id + '-fixtures', zoneId: zone.id, x: zone.x, y: zone.y, w: zone.w, h: zone.h, margin: 14 }; });
      var entry=zones.find(function(zone){return zone.id==='entrance';});
      facilities.push({id:'entrance-left-jamb',zoneId:'entrance',x:entry.x,y:entry.y+23,w:40,h:143,margin:6});
      facilities.push({id:'entrance-right-jamb',zoneId:'entrance',x:entry.x+entry.w-40,y:entry.y+23,w:40,h:143,margin:6});
      facilities.push({id:'entrance-header',zoneId:'entrance',x:entry.x,y:entry.y+23,w:entry.w,h:24,margin:6});
      facilities.push({id:'command-console',zoneId:'command',x:commandDesk.x-20,y:commandDesk.y-12,w:commandDesk.w+40,h:commandDesk.h+40,margin:0});
      facilities.push({ id: 'printer', zoneId: 'shared', x: 404, y: 263, w: 48, h: 45, margin: 12 });
      if (!denseLayout) facilities.push({ id: 'sofa', zoneId: 'shared', x: width * .49 - 8, y: height - 101, w: 100, h: 38, margin: 16 });
      facilities.push({ id: 'bookshelf', zoneId: 'shared', x: width - 65, y: 98, w: 50, h: 62, margin: 14 });
      var live = zones[4]; decorHost = { id: 'scene-live-host', x: live.x + 93, y: live.y + 149 };
      var boss = members.find(function (m) { return m.id === 'boss'; }) || members.find(function (m) { return m.kind === 'human'; }) || members[0]; bossId = boss ? boss.id : null;
      var others = members.filter(function (m) { return m.id !== bossId; }).slice(0, 14); stations = [];
      if (boss) stations.push({member:boss,x:width/2,feet:commandDesk.y-12,charH:boss.id==='boss'?88:68,deskY:commandDesk.y+20,facing:'D'});
      var leftCenter=width*.267,rightCenter=width*.733,topY=Math.round(height*.44),bottomY=Math.round(height*.75);
      // 项目组来自 options.teams（[{name, memberIds}]，最多 4 组、每组最多 3 人）；不足两组时放在中间一排
      var teamDefs=(Array.isArray(options.teams)?options.teams:[]).slice(0,4), accents=['#9ac9f2','#d3a7e8','#a4d5b7','#e5c18b'];
      var slots=teamDefs.length<=2?[[leftCenter,Math.round(height*.56)],[rightCenter,Math.round(height*.56)]]:[[leftCenter,topY],[rightCenter,topY],[leftCenter,bottomY],[rightCenter,bottomY]];
      projectTeams=teamDefs.map(function(def,i){return {id:'team-'+(i+1),name:String(def.name||''),memberIds:(def.memberIds||[]).slice(0,3),cx:slots[i][0],y:slots[i][1],accent:accents[i]};});
      projectTeams.forEach(function(team){
        team.cx=Math.round(team.cx);team.w=214;team.h=94;team.x=team.cx-team.w/2;
        team.collision={x:team.x,y:team.y,w:team.w,h:team.h+18};
        facilities.push({id:'project-table-'+team.id,zoneId:team.id,x:team.collision.x,y:team.collision.y,w:team.collision.w,h:team.collision.h,margin:12});
      });
      others.forEach(function(member,index){
        var team=projectTeams.find(function(value){return value.memberIds.indexOf(member.id)>=0;}),x,y,facing='D',departures;
        if(team){
          var seat=team.memberIds.indexOf(member.id);
          x=seat===0?team.cx:seat===1?team.x-70:team.x+team.w+70;
          y=seat===0?team.y-20:team.y+84;
          facing=seat===1?'R':seat===2?'L':'D';
          departures=seat===0?[{x:x,y:y-68},{x:x-75,y:y-36},{x:x+75,y:y-36}]:[
            {x:x+(seat===1?-70:70),y:y},{x:x,y:y-72},{x:x,y:y+72}
          ];
        } else {x=member.id===frontId?width/2:width/2+(index%2?150:-150);y=Math.round(height*.83);}
        stations.push({member:member,x:Math.round(x),feet:Math.round(y),charH:78,deskY:Math.round(y)+16,teamId:team?team.id:null,facing:facing,departures:departures});
      });
      layout = [room];
      if (journey) resetJourney();
      else if (hadAmbient) emitScene(true);
      if (canvas.style.height !== height + 'px') canvas.style.height = height + 'px';
      ratio = effectiveRatio(); lastDeviceRatio=window.devicePixelRatio||1; spriteSamples.clear(); var pw = Math.ceil(width * ratio), ph = Math.ceil(height * ratio);
      if (canvas.width !== pw) canvas.width = pw; if (canvas.height !== ph) canvas.height = ph;
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; staticDirty = true; dirty = true;
    }
    function actorDepth(info,position) { return position.y; }
    function solidDesk(info) {
      if(info.member.id===bossId)return {x:commandDesk.x-20,y:commandDesk.y-12,w:commandDesk.w+40,h:commandDesk.h+40};
      var team=info.teamId&&projectTeams.find(function(value){return value.id===info.teamId;});
      return team?Object.assign({},team.collision):{x:info.x-54,y:info.deskY-9,w:108,h:66};
    }
    function deskBounds(info) {
      if(info.member.id===bossId)return {x:commandDesk.x-15,y:commandDesk.y-34,w:commandDesk.w+30,h:commandDesk.h+56};
      // A shared table has no arbitrary owner: each seat keeps its own local
      // click area; the group tabletop itself never routes to the wrong member.
      return info.teamId?{x:info.x-39,y:info.feet-8,w:78,h:40}:{x:info.x-95,y:info.feet-28,w:190,h:118};
    }

    function draw(now, theme) {
      var p = palette(theme); if (lastTheme !== theme) { lastTheme = theme; staticDirty = true; }
      if (staticDirty || !background) buildLayers(p);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0); ctx.clearRect(0, 0, width, height); ctx.drawImage(background, 0, 0, background.width, background.height, 0, 0, width, height);
      memberHits = []; roomHits = []; var items = [], positions = new Map();
      stations.forEach(function(info){var b=deskBounds(info);memberHits.push({type:'member',kind:'desk',id:info.member.id,x:b.x,y:b.y,w:b.w,h:b.h,cx:b.x+b.w/2,cy:b.y+b.h/2});});
      stations.forEach(function (info) {
        var position = actorPosition(info); positions.set(info.member.id, position);
        items.push({ z: info.feet - 15, draw: function () { drawPatch(info.chairRaster); } });
        items.push({ z: actorDepth(info, position), actor: info, position: position, draw: function () { character(info, position, now, p); } });
        if (!info.teamId) items.push({ z: info.deskY + 44, draw: function () { drawPatch(info.deskRaster); drawWorkstationDetails(info); } });
      });
      projectTeams.forEach(function(team){items.push({z:team.y+team.h+18,draw:function(){drawPatch(team.tableRaster);}});});
      items.push({ z: commandDesk.y+commandDesk.h+20, draw: function () { ctx.drawImage(foreground, 0, 0, foreground.width, foreground.height, 0, 0, width, height); } });
      items.sort(function (a, b) { return a.z - b.z; });
      items.forEach(function (item) {
        item.draw();
        if (item.actor) { var pos = item.position, info = item.actor; memberHits.push({ type: 'member', kind: pos.moving ? 'moving' : 'actor', id: info.member.id, member: info.member, x: pos.x - 29, y: pos.y - info.charH, w: 58, h: info.charH + 9, cx: pos.x, cy: pos.y - info.charH / 2 }); }
      });
      drawTaskMotion(); drawDecorMotion(); drawReportFocus(); drawTeamDiscussion();
      // Nameplates and truthful report text stay above all scenery.
      stations.slice().sort(function (a, b) { return positions.get(a.member.id).y - positions.get(b.member.id).y; }).forEach(function (info) {
        var position = positions.get(info.member.id), area = nameBounds(info, position); header(info, position); memberHits.push({ type: 'member', kind:'name', id: info.member.id, member: info.member, x:area.x,y:area.y,w:area.w,h:area.h,cx:position.x,cy:area.y+area.h/2 });
        var activity = ambient.find(function (item) { return item.memberId === info.member.id; });
        if (activity) {
          var ay = position.y - info.charH - 50;
          rounded(position.x - 57, ay - 8, 114, 17, 4, '#deeadf', 'rgba(177,203,180,.7)', .7);
          label('场景 · ' + activity.label, position.x, ay + 1, '#4d6c5a', 11, 'center', 600, 106);
        }
      });
      rounded(20, 18, 337, 31, 4, '#1b2732', '#8a9a94', .8); label(officeTitle, 188, 34, '#ddd9ce', 16, 'center', 700, 319);
      label('模拟画面 · 场景动画不代表任务执行', width/2, height - 31, '#c1baa8', 12, 'center', 500, 340);
      var used = [], chipWidth = Math.min(126, (width - 70) / Math.max(used.length, 1)), start = width / 2 - used.length * chipWidth / 2;
      used.forEach(function (d, index) { var x = start + index * chipWidth; pill(d.name + ' ' + buckets[d.id].length, x + chipWidth / 2, height - 10, '#dbd6c8', '#3b4242', chipWidth - 8); roomHits.push({ type: 'department', id: d.id, people: buckets[d.id], x: x + 3, y: height - 23, w: chipWidth - 6, h: 22, cx: x + chipWidth / 2, cy: height - 12 }); });
      if (members.length > stations.length) {
        var count = members.length - stations.length, ex = width - 177; pill('+ ' + count + ' 位 · 查看团队', ex + 79, 72, '#f1e8d6', '#5b625b', 159); roomHits.push({ type: 'department', id: 'all', people: members, x: ex, y: 61, w: 159, h: 24, cx: ex + 80, cy: 72 });
      }
      reportBubble(); drawTaskFeedback();
      var focus = members.find(function (m) { return m.id === keyboardId; });
      var summary = officeTitle + '：老板位于中央统筹席，各岗位按项目组围共享桌讨论，统筹助理位于前方统筹席；中央为通行与汇报区。共' + members.length + '位成员。方向键选择，回车查看；左上两间教室，右上资料库，左下咖啡角，右下为直播展示。手机可横向拖动。场景动画不代表任务执行。' + (focus ? '当前选择：' + focus.name + '，' + statusLabels[focus.status] + '。' : '');
      if (summary !== lastLabel) { canvas.setAttribute('aria-label', summary); lastLabel = summary; }
    }

    function readMembers() {
      try {
        var values = getMembers();
        var next = (Array.isArray(values) ? values : []).filter(Boolean).map(function (m, i) {
          return {
            id: m.id == null ? String(i) : m.id, name: String(m.name || '未命名'),
            role: String(m.role || '协作成员'), kind: m.kind === 'human' ? 'human' : 'ai',
            status: Object.prototype.hasOwnProperty.call(statusLabels, m.status) ? m.status : 'unconnected',
            color: m.color || '', spriteKey: m.spriteKey || '', moduleId: m.moduleId || '', moduleNumber: m.moduleNumber || null, shortName: m.shortName ? String(m.shortName) : '', taskTitle: m.taskTitle ? String(m.taskTitle) : '',
            department: departmentOf(m, getDepartment), source: m
          };
        });
        var nextSignature = next.map(function (m) { return [m.id, m.name, m.kind, m.status, m.taskTitle, m.color, m.department, m.spriteKey, m.moduleId, m.moduleNumber, m.shortName].join('|'); }).join('~');
        if (signature !== nextSignature) {
          var layoutChanged = members.map(function (m) { return m.id + ':' + m.department; }).join('|') !== next.map(function (m) { return m.id + ':' + m.department; }).join('|');
          members = next; signature = nextSignature; buckets = { ceo: [] };
          departments.forEach(function (d) { buckets[d.id] = []; });
          members.forEach(function (m) { buckets[m.department].push(m); });
          if (!members.some(function (m) { return m.id === keyboardId; })) keyboardId = members.length ? members[0].id : null;
          if (layoutChanged || !layout.length) computeLayout();
          else stations.forEach(function (info) { info.member = members.find(function (m) { return m.id === info.member.id; }) || info.member; });
          warmSprites(); staticDirty = true; dirty = true;
        }
      } catch (_) { /* Keep the last readable state if the data provider is temporarily unavailable. */ }
    }
    function resize() {
      if (stopped) return;
      var bounds = canvas.getBoundingClientRect();
      var parentWidth = parent && typeof parent.getBoundingClientRect === 'function' ? parent.getBoundingClientRect().width : 0;
      containerWidth = Math.max(280, Math.round((parent && parent.clientWidth) || parentWidth || bounds.width || 960));
      var minimumWidth = members.length >= 11 ? 1760 : 960;
      var mobile = containerWidth < minimumWidth; width = mobile ? minimumWidth : containerWidth;
      canvas.style.width = mobile ? minimumWidth + 'px' : '100%';
      canvas.style.minWidth = mobile ? minimumWidth + 'px' : previousStyle.minWidth;
      canvas.style.maxWidth = mobile ? 'none' : previousStyle.maxWidth;
      if (parent && parent.style) { parent.style.overflowX = mobile ? 'auto' : parentStyle.overflowX; parent.style.maxWidth = '100%'; parent.style.overscrollBehaviorX = 'contain'; }
      var expectedHeight = Math.round(960 + Math.max(0, Math.min(80, (width - 1140) * .12)));
      var expectedRatio = effectiveRatio(); lastDeviceRatio=window.devicePixelRatio||1;
      if (room && room.w === width - 10 && height === expectedHeight) {
        if (ratio !== expectedRatio) { ratio = expectedRatio; spriteSamples.clear(); canvas.width = Math.ceil(width * ratio); canvas.height = Math.ceil(height * ratio); staticDirty = true; dirty = true; }
      } else computeLayout();
      if (mobile && parent && !mobileCentered) { parent.scrollLeft = Math.max(0, (width - containerWidth) / 2); mobileCentered = true; }
    }
    function render(now) {
      if (stopped) return;
      frameId = window.requestAnimationFrame(render);
      tick(now);
      if (now - lastRead >= 350) { readMembers(); readTasks(); lastRead = now; }
      if ((window.devicePixelRatio || 1) !== lastDeviceRatio) resize();
      if (getSelected) { try { var id = getSelected(); if (id !== selectedId) { selectedId = id; dirty = true; } } catch (_) {} }
      if (isPaused() && !dirty) return;
      // Paint animated scenes once per browser animation callback; the former
      // 33ms gate made idle conversations less fluid than walking actors.
      var animated=!reducedMotion&&!isPaused()&&(journey||ambient.length||decorHost||projectTeams.length);
      if (!dirty && !animated && now-lastPaint<1000) return;
      var theme;
      try { theme = getTheme(); } catch (_) { theme = 'office'; }
      draw(reducedMotion ? 0 : now, theme);
      dirty = false; lastPaint = now; paintCount+=1;
    }
    function point(event) {
      var bounds = canvas.getBoundingClientRect();
      return { x: (event.clientX - bounds.left) * width / Math.max(1, bounds.width), y: (event.clientY - bounds.top) * height / Math.max(1, bounds.height) };
    }
    function contains(area, pos) { return pos.x >= area.x && pos.x <= area.x + area.w && pos.y >= area.y && pos.y <= area.y + area.h; }
    function hit(event) {
      var pos = point(event);
      var priority = {moving:5,name:4,actor:3,desk:1};
      return memberHits.slice().reverse().filter(function (area) { return contains(area,pos); }).sort(function (a,b) { return (priority[b.kind]||0)-(priority[a.kind]||0); })[0] || (onDepartment && roomHits.slice().reverse().find(function (area) { return contains(area,pos); }));
    }
    function move(event) {
      var area = hit(event), oldId = hoveredId, oldRoom = hoveredRoom;
      hoveredId = area && area.type === 'member' ? area.id : null;
      hoveredRoom = area && area.type === 'department' ? area.id : null;
      canvas.style.cursor = area ? 'pointer' : 'default';
      if (hoveredId !== oldId || hoveredRoom !== oldRoom) dirty = true;
    }
    function leave() { hoveredId = null; hoveredRoom = null; canvas.style.cursor = 'default'; dirty = true; }
    function activate(area) {
      if (!area) return;
      if (area.type === 'member') {
        selectedId = area.id; keyboardId = area.id; dirty = true; onSelect(area.id);
      } else if (onDepartment) onDepartment(area.id, area.people.map(function (m) { return m.source; }));
    }
    function choose(event) { var area = hit(event); if (area) { canvas.focus({ preventScroll: true }); activate(area); } }
    function key(event) {
      var allowed = ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Enter', ' ', 'Home', 'End'];
      if (allowed.indexOf(event.key) < 0) return;
      var targets = memberHits.filter(function (area) { return area.kind === 'actor' || area.kind === 'moving'; }), current = targets.find(function (m) { return m.id === keyboardId; }) || targets[0];
      if (!current) return;
      event.preventDefault(); event.stopPropagation();
      if (event.key === 'Enter' || event.key === ' ') { activate(current); return; }
      var candidate;
      if (event.key === 'Home') candidate = targets[0];
      else if (event.key === 'End') candidate = targets[targets.length - 1];
      else {
        var dx = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
        var dy = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
        var nearest = Infinity;
        targets.forEach(function (target) {
          var x = target.cx - current.cx, y = target.cy - current.cy;
          var along = dx ? x * dx : y * dy, across = Math.abs(dx ? y : x);
          if (along <= 3) return;
          var score = along + across * 2.3;
          if (score < nearest) { candidate = target; nearest = score; }
        });
      }
      if (candidate) {
        keyboardId = candidate.id; dirty = true;
        if (parent && containerWidth < width) parent.scrollLeft = Math.max(0, candidate.cx - containerWidth / 2);
        var bounds = canvas.getBoundingClientRect(), scale = bounds.height / Math.max(1, height);
        var top = bounds.top + candidate.y * scale, bottom = top + candidate.h * scale;
        if (top < 80 || bottom > window.innerHeight - 30) {
          // The canvas is intentionally tall on phones; keep keyboard selection visible.
          var scrollTarget = canvas.parentElement;
          while (scrollTarget && scrollTarget !== document.body && scrollTarget.scrollHeight <= scrollTarget.clientHeight + 2) scrollTarget = scrollTarget.parentElement;
          if (scrollTarget && scrollTarget !== document.body) scrollTarget.scrollBy({ top: top < 80 ? top - 95 : bottom - window.innerHeight + 45, behavior: 'auto' });
          else window.scrollBy({ top: top < 80 ? top - 95 : bottom - window.innerHeight + 45, behavior: 'auto' });
        }
      }
    }
    function focusChanged() { dirty = true; }
    function motionChanged(event) { reducedMotion = event.matches; lastTick = null; if (reducedMotion) { ambient = []; nextAmbientIn = 2; if (journey) { journey.instant = true; journey.phase = 'reporting'; journey.elapsed = 0; journey.duration = journey.request.holdSeconds; reportEvent('reporting',journey.request); } } dirty = true; emitScene(true); }
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerleave', leave);
    canvas.addEventListener('click', choose);
    canvas.addEventListener('keydown', key);
    canvas.addEventListener('focus', focusChanged);
    canvas.addEventListener('blur', focusChanged);
    window.addEventListener('resize', resize);
    if (document.addEventListener) document.addEventListener('visibilitychange', visibilityChanged);
    if (media && media.addEventListener) media.addEventListener('change', motionChanged);
    else if (media && media.addListener) media.addListener(motionChanged);
    var observer = typeof ResizeObserver === 'function' ? new ResizeObserver(function () {
      if (stopped) return;
      var bounds = parent && typeof parent.getBoundingClientRect === 'function' ? parent.getBoundingClientRect() : canvas.getBoundingClientRect();
      if (Math.max(280, Math.round((parent && parent.clientWidth) || bounds.width || 960)) !== containerWidth) resize();
    }) : null;
    if (observer) { observer.observe(canvas); if (canvas.parentElement) observer.observe(canvas.parentElement); }
    var api = {
      resize: resize, pause: pause, resume: resume, setPaused: setPaused, simulateReport: simulateReport, reportTask: reportTask, notifyTask: notifyTask, getSceneState: getSceneState,
      destroy: function () {
        if (stopped) return;
        stopped = true; window.cancelAnimationFrame(frameId);
        if (observer) observer.disconnect();
        window.removeEventListener('resize', resize);
        if (document.removeEventListener) document.removeEventListener('visibilitychange', visibilityChanged);
        journey = null; reportQueue=[]; reportHistory.clear(); lastReport=null; ambient = []; taskFeedback = []; taskLedger.clear(); taskSnapshot.clear(); zones = []; facilities = []; projectTeams = []; decorHost = null; lastTick = null;
        if (parent && parentStyle) Object.keys(parentStyle).forEach(function (key) { parent.style[key] = parentStyle[key]; });
        canvas.removeEventListener('pointermove', move);
        canvas.removeEventListener('pointerleave', leave);
        canvas.removeEventListener('click', choose);
        canvas.removeEventListener('keydown', key);
        canvas.removeEventListener('focus', focusChanged);
        canvas.removeEventListener('blur', focusChanged);
        if (media && media.removeEventListener) media.removeEventListener('change', motionChanged);
        else if (media && media.removeListener) media.removeListener(motionChanged);
        canvas.style.cursor = 'default';
        Object.keys(previousStyle).forEach(function (k) { canvas.style[k] = previousStyle[k]; });
        [['tabindex', previousAttributes.tabindex], ['role', previousAttributes.role], ['aria-label', previousAttributes.label]].forEach(function (pair) {
          if (pair[1] == null) canvas.removeAttribute(pair[0]); else canvas.setAttribute(pair[0], pair[1]);
        });
        spriteListeners.forEach(function (item) { item.entry.listeners.delete(item.listener); });
        spriteListeners = []; background = null; foreground = null; spriteSamples.clear(); textCache.clear(); nameMetrics.clear();
        mounted.delete(canvas);
      }
    };
    mounted.set(canvas, api);
    readMembers(); resize(); readTasks(); frameId = window.requestAnimationFrame(render);
    return api;
  }
  window.CaptainOffice = { mount: mount, spriteKey: spriteKey, version: 4, artVersion: 13 };
}());
