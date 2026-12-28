/* 动态首屏：打字机标题 + 三段循环 Canvas 动态壁纸预览 + 统计数字滚动。 */
(function () {
  'use strict';

  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ---------------- 1. 标题打字机 ---------------- */
  var rotor = document.getElementById('hero-rotor');
  var PHRASES = ['能直接用的作品。', '能直接发的海报。', '能循环播放的壁纸。', '能直接交的文案。', '能直接跑的脚本。', '能当封面的好图。'];
  if (rotor) {
    if (reduce) {
      rotor.textContent = PHRASES[0];
    } else {
      var pIdx = 0, pLen = 0, pDel = false;
      var typeTick = function () {
        var word = PHRASES[pIdx];
        if (!pDel) {
          pLen++;
          rotor.textContent = word.slice(0, pLen);
          if (pLen >= word.length) { pDel = true; setTimeout(typeTick, 2100); return; }
          setTimeout(typeTick, 92);
        } else {
          pLen--;
          rotor.textContent = word.slice(0, pLen);
          if (pLen <= 0) { pDel = false; pIdx = (pIdx + 1) % PHRASES.length; setTimeout(typeTick, 320); return; }
          setTimeout(typeTick, 42);
        }
      };
      rotor.textContent = '';
      setTimeout(typeTick, 650);
    }
  }

  /* ---------------- 2. 统计数字滚动 ---------------- */
  var counters = Array.prototype.slice.call(document.querySelectorAll('.stat b[data-count]'));
  function runCounters() {
    counters.forEach(function (el) {
      var target = parseInt(el.getAttribute('data-count'), 10) || 0;
      var prefix = el.getAttribute('data-prefix') || '';
      var suffix = el.getAttribute('data-suffix') || '';
      var start = 0, dur = 1100;
      function step(ts) {
        if (!start) start = ts;
        var p = Math.min(1, (ts - start) / dur);
        var eased = 1 - Math.pow(1 - p, 3);
        el.textContent = prefix + Math.round(target * eased) + suffix;
        if (p < 1) requestAnimationFrame(step);
        else el.textContent = prefix + target + suffix;
      }
      requestAnimationFrame(step);
    });
  }
  if (!reduce && counters.length && 'IntersectionObserver' in window) {
    var statsEl = document.querySelector('.stats');
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { runCounters(); cio.unobserve(en.target); }
      });
    }, { threshold: 0.3 });
    if (statsEl) cio.observe(statsEl);
  }

  /* ---------------- 3. Canvas 动态壁纸预览 ---------------- */
  var card = document.getElementById('hero-card');
  var stage = document.getElementById('hero-stage');
  var canvas = document.getElementById('hero-canvas');
  var nameEl = document.getElementById('hero-scene-name');
  var descEl = document.getElementById('hero-scene-desc');
  var capMain = document.getElementById('hero-cap-main');
  var dotsEl = document.getElementById('hero-dots');
  if (!stage || !canvas || !card) return;
  var ctx = null;
  try { ctx = canvas.getContext && canvas.getContext('2d'); } catch (e) { ctx = null; }
  if (!ctx) return;

  var SCENES = [
    { name: '星港夜航', desc: '把城市的灯，装进夜里' },
    { name: '薄荷极光', desc: '给桌面开一扇会呼吸的窗' },
    { name: '落日潮汐', desc: '让傍晚慢一点落下去' }
  ];
  var COUNT = SCENES.length;
  var SEG = 6.2, FADE = 0.85;
  var W = 0, H = 0, dpr = 1;
  var off = document.createElement('canvas');
  var offCtx = off.getContext('2d');
  var cur = 0;
  var segStart = 0;
  var raf = null;
  var running = false;
  var visible = true;
  var data = null;

  function rng(seed) {
    return function () {
      seed |= 0;
      seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  function rgba(hex, a) {
    var n = parseInt(hex.slice(1), 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  function buildData() {
    var r = rng(20261228);
    data = { stars: [], snow: [], birds: [], clouds: [], far: [], near: [] };
    var i;
    for (i = 0; i < 120; i++) {
      data.stars.push({
        x: r() * W, y: r() * H * 0.62, rad: 0.45 + r() * 1.4,
        ph: r() * 6.283, sp: 0.6 + r() * 1.7, base: 0.22 + r() * 0.62
      });
    }
    for (i = 0; i < 80; i++) {
      data.snow.push({
        x: r() * W, y: r() * H, rad: 0.7 + r() * 1.5,
        vy: H * (0.022 + r() * 0.038), ph: r() * 6.283,
        sway: 6 + r() * 16, sp: 0.5 + r() * 1.1, base: 0.3 + r() * 0.5
      });
    }
    for (i = 0; i < 6; i++) {
      data.birds.push({
        y0: H * (0.16 + r() * 0.27), scale: 0.65 + r() * 0.7,
        v: 14 + r() * 22, ph: r() * 6.283, x0: r() * W
      });
    }
    for (i = 0; i < 4; i++) {
      data.clouds.push({
        x0: r() * W, y: H * (0.12 + r() * 0.3), rx: W * (0.1 + r() * 0.14),
        ry: H * (0.022 + r() * 0.03), v: 3 + r() * 8,
        c: r() < 0.5 ? '#ffb39b' : '#c06a9c'
      });
    }
    var x = -10;
    while (x < W + 10) {
      var bw = 16 + r() * 30;
      var bh = H * (0.06 + r() * 0.16);
      data.far.push({ x: x, w: bw, h: bh });
      x += bw + 2 + r() * 6;
    }
    x = -14;
    while (x < W + 14) {
      var bw2 = 20 + r() * 36;
      var bh2 = H * (0.12 + r() * 0.26);
      var b = { x: x, w: bw2, h: bh2, wins: [] };
      var cols = Math.max(1, Math.floor((bw2 - 8) / 7));
      var rows = Math.max(1, Math.floor((bh2 - 10) / 9));
      for (var ci = 0; ci < cols; ci++) {
        for (var ri = 0; ri < rows; ri++) {
          if (r() < 0.42) {
            b.wins.push({
              dx: 4 + ci * 7, dy: 7 + ri * 9,
              warm: r() < 0.65, ph: r() * 6.283, tw: 0.3 + r() * 1.4
            });
          }
        }
      }
      data.near.push(b);
      x += bw2 + 1 + r() * 8;
    }
  }

  /* ---- 场景一：星港夜航 ---- */
  function drawHarbor(g, t) {
    var horizon = H * 0.735, i, s, x, k;
    var sky = g.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, '#040814'); sky.addColorStop(0.55, '#0a1830'); sky.addColorStop(1, '#17315a');
    g.fillStyle = sky; g.fillRect(0, 0, W, horizon);

    for (i = 0; i < data.stars.length; i++) {
      s = data.stars[i];
      if (s.y > horizon * 0.9) continue;
      g.globalAlpha = Math.max(0, s.base + 0.35 * Math.sin(t * s.sp + s.ph));
      g.fillStyle = '#dfe9ff';
      g.beginPath(); g.arc(s.x, s.y, s.rad, 0, 6.283); g.fill();
    }
    g.globalAlpha = 1;

    var mx = W * 0.84, my = H * 0.19, mr = H * 0.052;
    var mg = g.createRadialGradient(mx, my, mr * 0.4, mx, my, mr * 5);
    mg.addColorStop(0, 'rgba(214,228,255,.28)'); mg.addColorStop(1, 'rgba(214,228,255,0)');
    g.fillStyle = mg; g.beginPath(); g.arc(mx, my, mr * 5, 0, 6.283); g.fill();
    g.fillStyle = '#f4f1df'; g.beginPath(); g.arc(mx, my, mr, 0, 6.283); g.fill();
    g.fillStyle = 'rgba(10,20,40,.16)';
    g.beginPath(); g.arc(mx - mr * 0.3, my - mr * 0.2, mr * 0.22, 0, 6.283); g.arc(mx + mr * 0.25, my + mr * 0.3, mr * 0.15, 0, 6.283); g.fill();

    /* 流星 */
    var u = (t + 1.1) % 4.6;
    if (u > 1.4 && u < 2.1) {
      var p = (u - 1.4) / 0.7, a = Math.sin(Math.PI * p);
      var sx = W * (0.1 + 0.55 * p), sy = H * (0.08 + 0.22 * p);
      var lg = g.createLinearGradient(sx - 46, sy - 20, sx, sy);
      lg.addColorStop(0, 'rgba(230,240,255,0)'); lg.addColorStop(1, 'rgba(230,240,255,' + a + ')');
      g.strokeStyle = lg; g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(sx - 46, sy - 20); g.lineTo(sx, sy); g.stroke();
    }

    /* 远楼群 */
    g.fillStyle = '#0c1d3c';
    for (i = 0; i < data.far.length; i++) {
      s = data.far[i]; g.fillRect(s.x, horizon - s.h, s.w, s.h + 1);
    }

    /* 近楼群 + 亮窗 */
    var lit = [];
    for (i = 0; i < data.near.length; i++) {
      s = data.near[i];
      g.fillStyle = '#050d1c';
      g.fillRect(s.x, horizon - s.h, s.w, s.h + 1);
      for (var w = 0; w < s.wins.length; w++) {
        var win = s.wins[w];
        var tw = 0.55 + 0.45 * Math.sin(t * win.tw + win.ph);
        g.globalAlpha = 0.25 + 0.6 * tw;
        g.fillStyle = win.warm ? '#ffd49a' : '#8ff0d6';
        g.fillRect(s.x + win.dx, horizon - s.h + win.dy, 2.6, 3.4);
        if (w % 9 === 0) lit.push({ x: s.x + win.dx + 1.3, ph: win.ph, c: win.warm ? '#ffcf8f' : '#7ee0c1' });
      }
    }
    g.globalAlpha = 1;

    /* 塔吊与航空障碍灯 */
    var bx = W * 0.72, bh = H * 0.5;
    g.fillStyle = '#040a16';
    g.fillRect(bx - 2, horizon - bh, 4, bh);
    g.beginPath(); g.moveTo(bx - 8, horizon - bh + 18); g.lineTo(bx + 14, horizon - bh + 2); g.lineTo(bx + 14, horizon - bh + 4); g.lineTo(bx - 8, horizon - bh + 21); g.fill();
    var bk = 0.5 + 0.5 * Math.sin(t * 2.6);
    var bgd = g.createRadialGradient(bx, horizon - bh, 1, bx, horizon - bh, 16);
    bgd.addColorStop(0, 'rgba(255,90,90,' + (0.35 + 0.5 * bk) + ')'); bgd.addColorStop(1, 'rgba(255,90,90,0)');
    g.fillStyle = bgd; g.beginPath(); g.arc(bx, horizon - bh, 16, 0, 6.283); g.fill();
    g.fillStyle = 'rgba(255,120,110,' + (0.5 + 0.5 * bk) + ')'; g.beginPath(); g.arc(bx, horizon - bh, 2.4, 0, 6.283); g.fill();

    /* 水面 */
    var sea = g.createLinearGradient(0, horizon, 0, H);
    sea.addColorStop(0, '#0e2244'); sea.addColorStop(0.4, '#081630'); sea.addColorStop(1, '#03060e');
    g.fillStyle = sea; g.fillRect(0, horizon, W, H - horizon);

    /* 窗光倒影 */
    for (i = 0; i < lit.length; i++) {
      var L = lit[i];
      var ry = horizon + 3 + ((i * 7) % Math.max(8, Math.round(H - horizon - 6)));
      var len = 6 + ((i * 5) % 14);
      g.globalAlpha = 0.25 * (1 - (ry - horizon) / (H - horizon)) + 0.08;
      g.fillStyle = L.c;
      g.fillRect(L.x + Math.sin(t * 1.2 + L.ph) * 2.2, ry, 2.2, len * 0.5);
    }
    g.globalAlpha = 1;

    /* 水波 */
    g.strokeStyle = 'rgba(126,224,193,.10)'; g.lineWidth = 1;
    for (k = 0; k < 7; k++) {
      var wy = horizon + (k + 1) * (H - horizon) / 8;
      g.beginPath();
      for (x = 0; x <= W; x += 12) {
        var yy = wy + Math.sin(x * 0.03 + t * 0.9 + k * 1.3) * (1.2 + k * 0.25);
        if (x === 0) g.moveTo(x, yy); else g.lineTo(x, yy);
      }
      g.stroke();
    }

    /* 月光路径 */
    g.globalCompositeOperation = 'lighter';
    var mgl = g.createRadialGradient(mx, horizon + 4, 2, mx, horizon + 4, W * 0.22);
    mgl.addColorStop(0, 'rgba(190,210,255,.16)'); mgl.addColorStop(1, 'rgba(190,210,255,0)');
    g.fillStyle = mgl; g.beginPath(); g.ellipse(mx, horizon + 6, W * 0.22, H * 0.05, 0, 0, 6.283); g.fill();
    g.globalCompositeOperation = 'source-over';
  }

  /* ---- 场景二：薄荷极光 ---- */
  function drawAurora(g, t) {
    var horizon = H * 0.74, i, r, x;
    var sky = g.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, '#04101a'); sky.addColorStop(0.55, '#06202b'); sky.addColorStop(1, '#0a3038');
    g.fillStyle = sky; g.fillRect(0, 0, W, horizon);

    for (i = 0; i < data.stars.length; i++) {
      var s = data.stars[i];
      if (s.y > horizon * 0.8) continue;
      g.globalAlpha = Math.max(0, (s.base * 0.8) + 0.3 * Math.sin(t * s.sp + s.ph));
      g.fillStyle = '#d8ecff'; g.beginPath(); g.arc(s.x, s.y, s.rad * 0.8, 0, 6.283); g.fill();
    }

    g.globalCompositeOperation = 'lighter';
    var ribbons = [
      { base: H * 0.26, amp: H * 0.055, freq: 0.011, sp: 0.45, ph: 0.0, col: '#7ee0c1', h: H * 0.34, a: 0.22 },
      { base: H * 0.34, amp: H * 0.07, freq: 0.008, sp: -0.32, ph: 1.9, col: '#59c8ff', h: H * 0.28, a: 0.16 },
      { base: H * 0.2, amp: H * 0.04, freq: 0.016, sp: 0.62, ph: 4.1, col: '#b79cff', h: H * 0.3, a: 0.12 }
    ];
    for (r = 0; r < ribbons.length; r++) {
      var rb = ribbons[r];
      for (x = 0; x <= W; x += 12) {
        var yy = rb.base + Math.sin(x * rb.freq + t * rb.sp + rb.ph) * rb.amp
          + Math.sin(x * rb.freq * 2.6 - t * rb.sp * 0.7 + rb.ph) * rb.amp * 0.35;
        var gd = g.createLinearGradient(0, yy - rb.h * 0.1, 0, yy + rb.h);
        gd.addColorStop(0, rgba(rb.col, 0));
        gd.addColorStop(0.22, rgba(rb.col, rb.a));
        gd.addColorStop(1, rgba(rb.col, 0));
        g.fillStyle = gd; g.fillRect(x, yy - rb.h * 0.1, 13, rb.h * 1.1);
      }
    }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;

    /* 远山脊 */
    g.fillStyle = '#0a1c28';
    g.beginPath(); g.moveTo(0, H);
    for (var fx = 0; fx <= W + 14; fx += 14) {
      var fy = horizon - H * (0.12 + 0.07 * Math.sin(fx * 0.013 + 1.2) + 0.04 * Math.sin(fx * 0.031 + 0.4));
      g.lineTo(Math.min(fx, W), fy);
    }
    g.lineTo(W, H); g.closePath(); g.fill();

    /* 近山脊 */
    g.fillStyle = '#040e15';
    g.beginPath(); g.moveTo(0, H);
    for (var nx = 0; nx <= W + 10; nx += 10) {
      var ny = horizon + H * (0.04 + 0.09 * Math.sin(nx * 0.009 + 4) + 0.03 * Math.sin(nx * 0.023 + 2));
      g.lineTo(Math.min(nx, W), ny);
    }
    g.lineTo(W, H); g.closePath(); g.fill();

    /* 落雪 */
    g.fillStyle = '#eaf7f4';
    for (i = 0; i < data.snow.length; i++) {
      var f = data.snow[i];
      var sy = (f.y + t * f.vy) % H;
      var sxx = (f.x + Math.sin(t * f.sp + f.ph) * f.sway + W) % W;
      g.globalAlpha = f.base * (0.6 + 0.4 * Math.sin(t * 1.3 + f.ph));
      g.beginPath(); g.arc(sxx, sy, f.rad, 0, 6.283); g.fill();
    }
    g.globalAlpha = 1;
  }

  /* ---- 场景三：落日潮汐 ---- */
  function drawSunset(g, t) {
    var horizon = H * 0.68;
    var sunX = W * 0.58, sunR = H * 0.115;
    var sky = g.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, '#1d1338'); sky.addColorStop(0.35, '#4a2558'); sky.addColorStop(0.68, '#a43f63');
    sky.addColorStop(0.88, '#ff8a5c'); sky.addColorStop(1, '#ffc16e');
    g.fillStyle = sky; g.fillRect(0, 0, W, horizon);

    var sunY = horizon - sunR * (0.25 + 0.12 * Math.sin(t * 0.35));
    var gl = g.createRadialGradient(sunX, sunY, sunR * 0.3, sunX, sunY, sunR * 4.2);
    gl.addColorStop(0, 'rgba(255,214,150,.55)'); gl.addColorStop(0.4, 'rgba(255,150,110,.20)'); gl.addColorStop(1, 'rgba(255,120,100,0)');
    g.fillStyle = gl; g.beginPath(); g.arc(sunX, sunY, sunR * 4.2, 0, 6.283); g.fill();

    var sg = g.createLinearGradient(0, sunY - sunR, 0, sunY + sunR);
    sg.addColorStop(0, '#fff0b8'); sg.addColorStop(0.55, '#ffc062'); sg.addColorStop(1, '#ff7a5a');
    g.fillStyle = sg; g.beginPath(); g.arc(sunX, sunY, sunR, 0, 6.283); g.fill();

    g.fillStyle = 'rgba(120,40,80,.32)';
    g.fillRect(sunX - sunR, sunY + sunR * 0.15, sunR * 2, sunR * 0.09);
    g.fillRect(sunX - sunR, sunY + sunR * 0.42, sunR * 2, sunR * 0.13);

    /* 云 */
    for (var i = 0; i < data.clouds.length; i++) {
      var c = data.clouds[i];
      var cx = ((c.x0 + t * c.v) % (W + c.rx * 2)) - c.rx;
      var cg = g.createRadialGradient(cx, c.y, 1, cx, c.y, c.rx);
      cg.addColorStop(0, rgba(c.c, 0.24)); cg.addColorStop(0.6, rgba(c.c, 0.10)); cg.addColorStop(1, rgba(c.c, 0));
      g.save(); g.translate(cx, c.y); g.scale(1, c.ry / c.rx); g.translate(-cx, -c.y);
      g.fillStyle = cg; g.beginPath(); g.arc(cx, c.y, c.rx, 0, 6.283); g.fill(); g.restore();
    }

    /* 飞鸟 */
    g.strokeStyle = 'rgba(30,14,40,.85)'; g.lineWidth = 1.4; g.lineCap = 'round';
    for (var b = 0; b < data.birds.length; b++) {
      var bd = data.birds[b];
      var bx2 = ((bd.x0 + t * bd.v) % (W + 80)) - 40;
      var by = bd.y0 + Math.sin(t * 0.7 + bd.ph) * 5;
      var flap = Math.sin(t * 5.2 + bd.ph) * 0.5 + 0.5;
      var ws = 7.5 * bd.scale;
      g.beginPath();
      g.moveTo(bx2 - ws, by - ws * 0.45 * flap);
      g.quadraticCurveTo(bx2 - ws * 0.4, by - ws * 0.05, bx2, by);
      g.quadraticCurveTo(bx2 + ws * 0.4, by - ws * 0.05, bx2 + ws, by - ws * 0.45 * flap);
      g.stroke();
    }
    g.lineCap = 'butt';

    /* 海 */
    var sea = g.createLinearGradient(0, horizon, 0, H);
    sea.addColorStop(0, '#8a3d63'); sea.addColorStop(0.25, '#5a2757'); sea.addColorStop(0.65, '#2a1840'); sea.addColorStop(1, '#120b22');
    g.fillStyle = sea; g.fillRect(0, horizon, W, H - horizon);

    g.lineWidth = 1;
    for (var k = 0; k < 8; k++) {
      var wy = horizon + (k + 1) * (H - horizon) / 9;
      g.strokeStyle = 'rgba(255,175,130,' + (0.16 - k * 0.014) + ')';
      g.beginPath();
      for (var x = 0; x <= W; x += 12) {
        var yy = wy + Math.sin(x * 0.03 - t * 0.8 + k * 1.7) * (1.0 + k * 0.3);
        if (x === 0) g.moveTo(x, yy); else g.lineTo(x, yy);
      }
      g.stroke();
    }

    /* 日光碎金 */
    g.globalCompositeOperation = 'lighter';
    for (var q = 0; q < 16; q++) {
      var gy = horizon + 3 + q * ((H - horizon - 6) / 16);
      var wob = Math.sin(t * 1.6 + q * 1.1) * (sunR * 0.14);
      var gw = sunR * (0.32 + q * 0.075) * (0.7 + 0.3 * Math.sin(t * 2.1 + q * 0.9));
      g.fillStyle = 'rgba(255,190,120,' + (0.4 * (1 - q / 18)) + ')';
      g.beginPath();
      g.ellipse(sunX + wob, gy, gw, 1.4 + q * 0.05, 0, 0, 6.283);
      g.fill();
    }
    g.globalCompositeOperation = 'source-over';

    /* 帆船剪影 */
    var boatX = W * (0.24 + 0.03 * Math.sin(t * 0.22));
    var boatY = horizon + H * 0.02 + Math.sin(t * 1.1) * 1.2;
    g.fillStyle = 'rgba(16,8,24,.9)';
    g.beginPath(); g.moveTo(boatX - 9, boatY); g.lineTo(boatX + 10, boatY); g.lineTo(boatX + 7, boatY + 3.2); g.lineTo(boatX - 6, boatY + 3.2); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(boatX, boatY - 1); g.lineTo(boatX, boatY - 15); g.lineTo(boatX + 8, boatY - 2); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(boatX - 1.5, boatY - 2); g.lineTo(boatX - 1.5, boatY - 10); g.lineTo(boatX - 7, boatY - 2); g.closePath(); g.fill();
  }

  function renderScene(g, idx, t) {
    g.save();
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, W, H);
    if (idx === 0) drawHarbor(g, t);
    else if (idx === 1) drawAurora(g, t);
    else drawSunset(g, t);
    g.restore();
  }

  function setCaption(i, animate) {
    if (nameEl) nameEl.textContent = SCENES[i].name;
    if (descEl) descEl.textContent = SCENES[i].desc;
    if (dotsEl) {
      Array.prototype.forEach.call(dotsEl.children, function (b, j) {
        if (j === i) b.classList.add('active'); else b.classList.remove('active');
      });
    }
    if (animate && capMain) {
      capMain.classList.remove('swap');
      void capMain.offsetWidth;
      capMain.classList.add('swap');
    }
  }

  function resize() {
    var rect = stage.getBoundingClientRect();
    W = Math.max(1, Math.round(rect.width));
    H = Math.max(1, Math.round(rect.height));
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    off.width = canvas.width;
    off.height = canvas.height;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    offCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildData();
    if (reduce || !running) renderScene(ctx, cur, 2.4);
  }

  function frame(now) {
    if (!running) return;
    var el = (now - segStart) / 1000;
    if (el >= SEG) {
      cur = (cur + 1) % COUNT;
      segStart = now;
      el = 0;
      setCaption(cur, true);
    }
    if (el < FADE) {
      var prev = (cur + COUNT - 1) % COUNT;
      var p = el / FADE;
      renderScene(ctx, prev, FADE + el);
      renderScene(offCtx, cur, el);
      ctx.save();
      ctx.globalAlpha = p * p * (3 - 2 * p);
      ctx.drawImage(off, 0, 0, W, H);
      ctx.restore();
    } else {
      renderScene(ctx, cur, el);
    }
    raf = requestAnimationFrame(frame);
  }

  function startLoop() {
    if (running || reduce) return;
    if (!visible || document.hidden) return;
    running = true;
    segStart = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function stopLoop() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = null;
  }

  function goScene(i) {
    cur = i;
    setCaption(i, true);
    var now = performance.now();
    if (running) {
      segStart = now - FADE * 1000;
      renderScene(ctx, cur, FADE);
    } else {
      renderScene(ctx, cur, 2.4);
    }
  }

  if (dotsEl) {
    SCENES.forEach(function (s, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'hero-dot' + (i === 0 ? ' active' : '');
      b.setAttribute('aria-label', '切换到第 ' + (i + 1) + ' 段动态壁纸：' + s.name);
      b.title = '切换到 ' + s.name;
      b.addEventListener('click', function () { goScene(i); });
      dotsEl.appendChild(b);
    });
  }

  card.classList.add('live');
  resize();

  if ('ResizeObserver' in window) {
    var ro = new ResizeObserver(function () { resize(); });
    ro.observe(stage);
  } else {
    window.addEventListener('resize', resize);
  }

  if (reduce) {
    renderScene(ctx, cur, 2.4);
  } else {
    if ('IntersectionObserver' in window) {
      var vio = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          visible = en.isIntersecting;
          if (visible) startLoop(); else stopLoop();
        });
      }, { threshold: 0.02 });
      vio.observe(stage);
    }
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stopLoop(); else startLoop();
    });
    startLoop();
  }
})();
