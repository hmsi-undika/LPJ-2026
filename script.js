(function () {
  'use strict';

  /* ═══════════════════════════════════════════════
     STARFIELD — Multi-layer Night Sky & Constellations
     Preserved from Kabinet POLARIS theme
     ═══════════════════════════════════════════════ */

  var canvas = document.getElementById('starfield');
  var ctx = canvas ? canvas.getContext('2d') : null;
  var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  var prefersReducedMotion = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var w = 0;
  var h = 0;
  var stars = [];
  var flareStars = [];
  var constellations = [];
  var shootingStars = [];
  var nextMeteorAt = 2400;
  var scrollY = window.scrollY || window.pageYOffset || 0;

  var STAR_COLORS = ['#FFFFFF', '#E8F0FF', '#CFE0FF', '#B4CEFF', '#FFF5E8'];

  function resize() {
    if (!canvas || !ctx) return;
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function pickFlareX(side) {
    if (w >= 1024) {
      if (side === 'left') return w * (0.05 + Math.random() * 0.16);
      if (side === 'right') return w * (0.79 + Math.random() * 0.16);
    }
    return w * (side === 'left' ? 0.08 + Math.random() * 0.14 : 0.78 + Math.random() * 0.15);
  }

  function seed() {
    stars = [];
    flareStars = [];
    constellations = [];

    var area = w * h;
    var compact = w < 640;
    var count = Math.max(compact ? 48 : 120, Math.min(compact ? 90 : 240, Math.floor(area / 6800)));

    for (var i = 0; i < count; i++) {
      var roll = Math.random();
      var isDiamond = roll > 0.84;
      stars.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: isDiamond ? 2.2 + Math.random() * 3.4 : 0.45 + Math.random() * 1.25,
        diamond: isDiamond,
        color: STAR_COLORS[Math.floor(Math.random() * STAR_COLORS.length)],
        alpha: isDiamond ? 0.35 + Math.random() * 0.55 : 0.16 + Math.random() * 0.62,
        phase: Math.random() * Math.PI * 2,
        speed: 0.35 + Math.random() * 1.15,
        depth: 0.06 + Math.random() * 0.28
      });
    }

    var flarePresets = [
      { x: pickFlareX('right'), y: h * 0.24, r: 22, rot: Math.PI / 4, alpha: 0.85, depth: 0.18 },
      { x: pickFlareX('right'), y: h * 0.58, r: 16, rot: Math.PI / 4, alpha: 0.65, depth: 0.14 },
      { x: pickFlareX('left'),  y: h * 0.78, r: 24, rot: 0,           alpha: 0.82, depth: 0.20 },
      { x: pickFlareX('left'),  y: h * 0.18, r: 13, rot: Math.PI / 4, alpha: 0.55, depth: 0.12 }
    ];

    flarePresets.forEach(function (p, idx) {
      var r = w < 640 ? p.r * 0.68 : p.r;
      flareStars.push({
        x: p.x,
        y: p.y,
        r: r,
        rot: p.rot,
        alpha: p.alpha,
        depth: p.depth,
        phase: idx * 1.7,
        speed: 0.45 + idx * 0.12,
        sprite: createFlareSprite(r, p.rot)
      });
    });

    if (w >= 760) {
      constellations.push({
        depth: 0.1,
        alpha: 0.16,
        points: [
          { x: w * 0.04, y: h * 0.18, star: true, size: 4.5 },
          { x: w * 0.065, y: h * 0.36, star: false, size: 2.2 },
          { x: w * 0.115, y: h * 0.43, star: false, size: 2.2 },
          { x: w * 0.155, y: h * 0.52, star: true, size: 4.0 },
          { x: w * 0.135, y: h * 0.64, star: false, size: 2.2 },
          { x: w * 0.205, y: h * 0.68, star: false, size: 2.2 },
          { x: w * 0.225, y: h * 0.56, star: true, size: 3.6 },
          { x: w * 0.155, y: h * 0.52, star: false, size: 0 }
        ]
      });

      constellations.push({
        depth: 0.08,
        alpha: 0.11,
        points: [
          { x: w * 0.82, y: h * 0.70, star: false, size: 2.0 },
          { x: w * 0.88, y: h * 0.64, star: true, size: 3.4 },
          { x: w * 0.93, y: h * 0.72, star: false, size: 2.0 },
          { x: w * 0.90, y: h * 0.83, star: false, size: 2.0 },
          { x: w * 0.82, y: h * 0.70, star: false, size: 0 }
        ]
      });
    }
  }

  function wrapY(y, offset) {
    var shifted = (y - offset) % h;
    return shifted < 0 ? shifted + h : shifted;
  }

  function drawDiamond(cx, cy, size, ratio) {
    var arm = size * (ratio || 0.22);
    ctx.beginPath();
    ctx.moveTo(cx, cy - size);
    ctx.lineTo(cx + arm, cy - arm);
    ctx.lineTo(cx + size, cy);
    ctx.lineTo(cx + arm, cy + arm);
    ctx.lineTo(cx, cy + size);
    ctx.lineTo(cx - arm, cy + arm);
    ctx.lineTo(cx - size, cy);
    ctx.lineTo(cx - arm, cy - arm);
    ctx.closePath();
    ctx.fill();
  }

  function createFlareSprite(r, rot) {
    var size = Math.ceil(r * 5.4);
    var off = document.createElement('canvas');
    off.width = size;
    off.height = size;
    var octx = off.getContext('2d');
    var half = size / 2;

    octx.translate(half, half);
    var grad = octx.createRadialGradient(0, 0, 0, 0, 0, r * 2.1);
    grad.addColorStop(0, 'rgba(240, 246, 255, 0.65)');
    grad.addColorStop(0.22, 'rgba(165, 200, 255, 0.28)');
    grad.addColorStop(0.55, 'rgba(110, 160, 245, 0.07)');
    grad.addColorStop(1, 'rgba(110, 160, 245, 0)');
    octx.fillStyle = grad;
    octx.beginPath();
    octx.arc(0, 0, r * 2.1, 0, Math.PI * 2);
    octx.fill();

    function diamondOn(c, sz, ratio) {
      var arm = sz * ratio;
      c.beginPath();
      c.moveTo(0, -sz);
      c.lineTo(arm, -arm);
      c.lineTo(sz, 0);
      c.lineTo(arm, arm);
      c.lineTo(0, sz);
      c.lineTo(-arm, arm);
      c.lineTo(-sz, 0);
      c.lineTo(-arm, -arm);
      c.closePath();
      c.fill();
    }

    octx.rotate(rot);
    octx.globalAlpha = 0.78;
    octx.fillStyle = '#EBF2FF';
    diamondOn(octx, r * 2.6, 0.032);

    octx.rotate(-rot);
    octx.globalAlpha = 0.9;
    octx.fillStyle = '#FFFFFF';
    diamondOn(octx, r * 0.42, 0.24);

    return off;
  }

  function drawFlareStar(s, time) {
    var y = wrapY(s.y, scrollY * s.depth);
    var twinkle = prefersReducedMotion ? 1 : 0.78 + 0.22 * Math.sin(s.phase + time * 0.001 * s.speed);
    ctx.globalAlpha = s.alpha * twinkle;
    var half = s.sprite.width / 2;
    ctx.drawImage(s.sprite, s.x - half, y - half);
    ctx.globalAlpha = 1;
  }

  function drawConstellations() {
    for (var i = 0; i < constellations.length; i++) {
      var c = constellations[i];
      var pts = c.points;
      var minY = h;
      var maxY = 0;
      for (var k = 0; k < pts.length; k++) {
        if (pts[k].y < minY) minY = pts[k].y;
        if (pts[k].y > maxY) maxY = pts[k].y;
      }
      var span = maxY - minY;
      var cycle = h + span + 120;
      var offset = (scrollY * c.depth) % cycle;
      if (maxY - offset < -40) offset -= cycle;

      ctx.save();
      ctx.strokeStyle = 'rgba(165, 198, 255, ' + c.alpha + ')';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      for (var p = 0; p < pts.length; p++) {
        var py = pts[p].y - offset;
        if (p === 0) ctx.moveTo(pts[p].x, py);
        else ctx.lineTo(pts[p].x, py);
      }
      ctx.stroke();

      for (var j = 0; j < pts.length; j++) {
        if (pts[j].size <= 0) continue;
        var vy = pts[j].y - offset;
        ctx.fillStyle = 'rgba(225, 238, 255, ' + (c.alpha * 2.3) + ')';
        if (pts[j].star) {
          drawDiamond(pts[j].x, vy, pts[j].size, 0.22);
        } else {
          ctx.beginPath();
          ctx.arc(pts[j].x, vy, pts[j].size, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
  }

  function spawnShootingStar() {
    var fromRight = Math.random() > 0.4;
    var startX = fromRight ? w * (0.55 + Math.random() * 0.4) : w * (0.05 + Math.random() * 0.4);
    var startY = h * (0.04 + Math.random() * 0.36);
    var angle = fromRight ? Math.PI * 0.78 : Math.PI * 0.22;
    var speed = 520 + Math.random() * 280;

    shootingStars.push({
      x: startX,
      y: startY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      len: 85 + Math.random() * 65,
      life: 0,
      maxLife: 0.75 + Math.random() * 0.4
    });
  }

  function drawShootingStars(dt, time) {
    if (prefersReducedMotion) return;
    if (time > nextMeteorAt) {
      spawnShootingStar();
      nextMeteorAt = time + 5500 + Math.random() * 6500;
    }

    for (var i = shootingStars.length - 1; i >= 0; i--) {
      var m = shootingStars[i];
      m.life += dt;
      m.x += m.vx * dt;
      m.y += m.vy * dt;

      var progress = m.life / m.maxLife;
      if (progress >= 1) {
        shootingStars.splice(i, 1);
        continue;
      }

      var alpha = Math.sin(progress * Math.PI) * 0.75;
      var mag = Math.hypot(m.vx, m.vy);
      var tx = m.x - (m.vx / mag) * m.len;
      var ty = m.y - (m.vy / mag) * m.len;

      var grad = ctx.createLinearGradient(tx, ty, m.x, m.y);
      grad.addColorStop(0, 'rgba(180, 210, 255, 0)');
      grad.addColorStop(0.7, 'rgba(205, 226, 255, ' + (alpha * 0.45) + ')');
      grad.addColorStop(1, 'rgba(255, 255, 255, ' + alpha + ')');

      ctx.save();
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(m.x, m.y);
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 255, 255, ' + alpha + ')';
      ctx.beginPath();
      ctx.arc(m.x, m.y, 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  var lastTime = 0;
  function draw(time) {
    if (!ctx) return;
    if (!time) time = 0;
    if (!prefersReducedMotion && document.hidden) {
      lastTime = time;
      requestAnimationFrame(draw);
      return;
    }
    if (lastTime && time - lastTime < 32 && !prefersReducedMotion) {
      requestAnimationFrame(draw);
      return;
    }
    var dt = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 0.032;
    lastTime = time;

    ctx.clearRect(0, 0, w, h);
    drawConstellations();

    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var sy = wrapY(s.y, scrollY * s.depth);
      var twinkle = prefersReducedMotion ? 1 : 0.55 + 0.45 * Math.sin(s.phase + time * 0.001 * s.speed);
      var alpha = s.alpha * twinkle;
      if (alpha < 0.03) continue;

      ctx.globalAlpha = alpha;
      ctx.fillStyle = s.color;
      if (s.diamond) {
        drawDiamond(s.x, sy, s.r, 0.22);
      } else {
        ctx.beginPath();
        ctx.arc(s.x, sy, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    for (var j = 0; j < flareStars.length; j++) {
      drawFlareStar(flareStars[j], time);
    }

    drawShootingStars(dt, time);

    if (!prefersReducedMotion) {
      requestAnimationFrame(draw);
    }
  }

  if (canvas && ctx) {
    resize();
    seed();
    draw(0);

    var resizeTimer;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        resize();
        seed();
        if (prefersReducedMotion) draw(0);
      }, 180);
    });
  }


  /* ═══════════════════════════════════════════════
     TOPNAV SCROLL STATE, MOBILE DRAWER & SCROLL-SPY
     ═══════════════════════════════════════════════ */
  var topnav = document.getElementById('topnav');
  var navToggle = document.getElementById('nav-toggle');
  var navLinksWrap = document.getElementById('nav-links');
  var navLinks = document.querySelectorAll('.topnav__link');
  var trackedSections = Array.prototype.map.call(navLinks, function (link) {
    var id = link.getAttribute('href').slice(1);
    return { link: link, el: document.getElementById(id) };
  }).filter(function (item) { return Boolean(item.el); });

  function updateNavOnScroll() {
    scrollY = window.scrollY || window.pageYOffset || 0;
    if (topnav) {
      topnav.classList.toggle('is-scrolled', scrollY > 40);
    }
    var marker = scrollY + 140;
    var activeItem = null;
    for (var i = 0; i < trackedSections.length; i++) {
      if (trackedSections[i].el.offsetTop <= marker) {
        activeItem = trackedSections[i];
      }
    }
    trackedSections.forEach(function (item) {
      item.link.classList.toggle('is-active', item === activeItem);
    });

    if (prefersReducedMotion && ctx) {
      draw(0);
    }
  }

  window.addEventListener('scroll', updateNavOnScroll, { passive: true });
  updateNavOnScroll();

  if (navToggle && navLinksWrap) {
    navToggle.addEventListener('click', function () {
      var expanded = navToggle.getAttribute('aria-expanded') === 'true';
      navToggle.setAttribute('aria-expanded', String(!expanded));
      navLinksWrap.classList.toggle('is-open', !expanded);
    });

    navLinks.forEach(function (link) {
      link.addEventListener('click', function () {
        navToggle.setAttribute('aria-expanded', 'false');
        navLinksWrap.classList.remove('is-open');
      });
    });
  }


  /* ═══════════════════════════════════════════════
     SCROLL REVEAL & PROGRESS BARS
     ═══════════════════════════════════════════════ */
  if (!prefersReducedMotion && 'IntersectionObserver' in window) {
    var revealObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('is-visible');
          revealObs.unobserve(e.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -30px 0px' });

    document.querySelectorAll('.reveal').forEach(function (el) {
      revealObs.observe(el);
    });
  } else {
    document.querySelectorAll('.reveal').forEach(function (el) {
      el.classList.add('is-visible');
    });
  }

  document.querySelectorAll('.bar__fill').forEach(function (fill) {
    var targetW = fill.getAttribute('data-width');
    if (targetW) fill.style.setProperty('--target-w', targetW + '%');
  });

  if (!prefersReducedMotion && 'IntersectionObserver' in window) {
    var barObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          var fill = e.target.querySelector('.bar__fill');
          if (fill) {
            setTimeout(function () { fill.classList.add('is-animated'); }, 250);
          }
          barObs.unobserve(e.target);
        }
      });
    }, { threshold: 0.25 });

    document.querySelectorAll('.bar').forEach(function (bar) {
      barObs.observe(bar);
    });
  } else {
    document.querySelectorAll('.bar__fill').forEach(function (fill) {
      fill.classList.add('is-animated');
    });
  }


  /* ═══════════════════════════════════════════════
     FILTERING (PROKER DIRENCANAKAN, CAPAIAN, FINANCE TABS)
     ═══════════════════════════════════════════════ */
  function bindFilterGroup(buttonSelector, itemSelector, attrName) {
    var buttons = document.querySelectorAll(buttonSelector);
    var items = document.querySelectorAll(itemSelector);
    if (!buttons.length || !items.length) return;

    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var val = btn.getAttribute(attrName);
        buttons.forEach(function (b) { b.classList.toggle('is-active', b === btn); });
        items.forEach(function (item) {
          var cat = item.getAttribute(attrName === 'data-proker-filter' ? 'data-div' : 'data-award-cat');
          item.hidden = !(val === 'all' || cat === val);
        });
      });
    });
  }

  bindFilterGroup('[data-proker-filter]', '#planned-proker-table tbody tr', 'data-proker-filter');
  bindFilterGroup('[data-award-filter]', '#awards-list .award-row', 'data-award-filter');

  var financeTabs = document.querySelectorAll('[data-finance-tab]');
  financeTabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      var target = tab.getAttribute('data-finance-tab');
      financeTabs.forEach(function (t) {
        var active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      document.querySelectorAll('.finance-pane').forEach(function (pane) {
        var match = pane.id === 'pane-' + target;
        pane.hidden = !match;
        pane.classList.toggle('is-active', match);
      });
    });
  });


  /* ═══════════════════════════════════════════════
     REALISASI ANGGARAN INTERACTIVE SVG CHARTS
     ═══════════════════════════════════════════════ */
  var tooltipEl = document.getElementById('chart-tooltip');

  function formatRupiah(amount) {
    return 'Rp ' + amount.toLocaleString('id-ID');
  }

  function showTooltip(evt, html) {
    if (!tooltipEl) return;
    tooltipEl.innerHTML = html;
    tooltipEl.hidden = false;
    positionTooltip(evt);
  }

  function positionTooltip(evt) {
    if (!tooltipEl || tooltipEl.hidden) return;
    var pad = 14;
    var left = evt.clientX + pad;
    var top = evt.clientY - 12;
    var rect = tooltipEl.getBoundingClientRect();
    if (left + rect.width > window.innerWidth - 12) {
      left = evt.clientX - rect.width - pad;
    }
    if (top + rect.height > window.innerHeight - 12) {
      top = window.innerHeight - rect.height - 12;
    }
    tooltipEl.style.left = Math.max(8, left) + 'px';
    tooltipEl.style.top = Math.max(8, top) + 'px';
  }

  function hideTooltip() {
    if (tooltipEl) tooltipEl.hidden = true;
  }

  function svgEl(tag, attrs) {
    var el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (var k in attrs) {
      if (Object.prototype.hasOwnProperty.call(attrs, k)) {
        el.setAttribute(k, attrs[k]);
      }
    }
    return el;
  }

  function renderProdiChart() {
    var host = document.getElementById('chart-prodi');
    if (!host) return;
    host.innerHTML = '';

    var data = [
      { label: 'LKMM & Kaderisasi', short: 'LKMM',     pagu: 3500000, used: 3250000 },
      { label: 'Workshop Teknis',   short: 'Workshop', pagu: 2500000, used: 2150000 },
      { label: 'Semnas SI',         short: 'Semnas',   pagu: 4000000, used: 3850000 },
      { label: 'Pengmas SI',        short: 'Pengmas',  pagu: 2000000, used: 1800000 },
      { label: 'Dies Natalis',      short: 'Dies Nat', pagu: 3000000, used: 2750000 }
    ];

    var isCompact = window.innerWidth < 600;
    var maxVal = 4500000;

    if (isCompact) {
      // Horizontal paired bars for mobile HP — zero horizontal scroll, full readability
      var W = 380, H = 290;
      var m = { top: 10, right: 48, bottom: 26, left: 82 };
      var cw = W - m.left - m.right;
      var ch = H - m.top - m.bottom;
      var svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'chart-svg', role: 'img' });
      var rowH = ch / data.length;

      data.forEach(function (d, idx) {
        var cy = m.top + rowH * idx + rowH / 2;
        var paguW = (d.pagu / maxVal) * cw;
        var usedW = (d.used / maxVal) * cw;
        var pct = ((d.used / d.pagu) * 100).toFixed(1);

        var yLbl = svgEl('text', {
          x: m.left - 8, y: cy + 4, 'text-anchor': 'end',
          fill: 'rgba(245,247,255,0.85)', 'font-size': 11, 'font-family': 'Space Grotesk, sans-serif'
        });
        yLbl.textContent = d.short;

        var paguRect = svgEl('rect', {
          x: m.left, y: cy - 11, width: paguW, height: 9, rx: 3,
          fill: 'rgba(255,255,255,0.22)', class: 'chart-bar-hit'
        });
        var usedRect = svgEl('rect', {
          x: m.left, y: cy + 1, width: usedW, height: 11, rx: 3,
          fill: '#A3C4FF', class: 'chart-bar-hit'
        });
        var pctLbl = svgEl('text', {
          x: m.left + Math.max(paguW, usedW) + 6, y: cy + 10, 'text-anchor': 'start',
          fill: '#ECC365', 'font-size': 10.5, 'font-weight': 600, 'font-family': 'Space Grotesk, sans-serif'
        });
        pctLbl.textContent = pct + '%';

        var tipHtml = '<strong>' + d.label + '</strong>' +
          'Pagu Prodi: ' + formatRupiah(d.pagu) + '<br>' +
          'Terpakai: ' + formatRupiah(d.used) + ' (' + pct + '%)<br>' +
          'Sisa: ' + formatRupiah(d.pagu - d.used);

        [paguRect, usedRect].forEach(function (node) {
          node.addEventListener('mouseenter', function (e) { showTooltip(e, tipHtml); });
          node.addEventListener('mousemove', positionTooltip);
          node.addEventListener('mouseleave', hideTooltip);
          node.addEventListener('click', function (e) { e.stopPropagation(); showTooltip(e, tipHtml); });
        });

        svg.appendChild(yLbl);
        svg.appendChild(paguRect);
        svg.appendChild(usedRect);
        svg.appendChild(pctLbl);
      });

      host.appendChild(svg);
      return;
    }

    var W = 760, H = 290;
    var m = { top: 24, right: 20, bottom: 48, left: 56 };
    var cw = W - m.left - m.right;
    var ch = H - m.top - m.bottom;

    var svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'chart-svg', role: 'img' });

    for (var g = 0; g <= 4; g++) {
      var val = (maxVal / 4) * g;
      var y = m.top + ch - (val / maxVal) * ch;
      svg.appendChild(svgEl('line', {
        x1: m.left, y1: y, x2: W - m.right, y2: y,
        stroke: 'rgba(255,255,255,0.08)', 'stroke-width': 1
      }));
      var tick = svgEl('text', {
        x: m.left - 10, y: y + 4, 'text-anchor': 'end',
        fill: 'rgba(235,240,255,0.55)', 'font-size': 11, 'font-family': 'Space Grotesk, sans-serif'
      });
      tick.textContent = (val / 1000000).toFixed(1).replace('.0', '') + ' jt';
      svg.appendChild(tick);
    }

    var groupW = cw / data.length;
    var barW = Math.min(34, groupW * 0.26);

    data.forEach(function (d, idx) {
      var cx = m.left + groupW * idx + groupW / 2;
      var paguH = (d.pagu / maxVal) * ch;
      var usedH = (d.used / maxVal) * ch;
      var paguY = m.top + ch - paguH;
      var usedY = m.top + ch - usedH;
      var pct = ((d.used / d.pagu) * 100).toFixed(1);

      var paguRect = svgEl('rect', {
        x: cx - barW - 3, y: paguY, width: barW, height: paguH, rx: 4,
        fill: 'rgba(255,255,255,0.22)', class: 'chart-bar-hit'
      });

      var usedRect = svgEl('rect', {
        x: cx + 3, y: usedY, width: barW, height: usedH, rx: 4,
        fill: '#A3C4FF', class: 'chart-bar-hit'
      });

      var pctLabel = svgEl('text', {
        x: cx + 3 + barW / 2, y: usedY - 7, 'text-anchor': 'middle',
        fill: '#ECC365', 'font-size': 11, 'font-weight': 600, 'font-family': 'Space Grotesk, sans-serif'
      });
      pctLabel.textContent = pct + '%';

      var xLabel = svgEl('text', {
        x: cx, y: H - 16, 'text-anchor': 'middle',
        fill: 'rgba(245,247,255,0.82)', 'font-size': 11.5, 'font-family': 'Space Grotesk, sans-serif'
      });
      xLabel.textContent = d.label;

      var tipHtml = '<strong>' + d.label + '</strong>' +
        'Pagu Prodi: ' + formatRupiah(d.pagu) + '<br>' +
        'Terpakai: ' + formatRupiah(d.used) + ' (' + pct + '%)<br>' +
        'Sisa: ' + formatRupiah(d.pagu - d.used);

      [paguRect, usedRect].forEach(function (node) {
        node.addEventListener('mouseenter', function (e) { showTooltip(e, tipHtml); });
        node.addEventListener('mousemove', positionTooltip);
        node.addEventListener('mouseleave', hideTooltip);
        node.addEventListener('click', function (e) { e.stopPropagation(); showTooltip(e, tipHtml); });
      });

      svg.appendChild(paguRect);
      svg.appendChild(usedRect);
      svg.appendChild(pctLabel);
      svg.appendChild(xLabel);
    });

    host.appendChild(svg);
  }

  function renderKasChart() {
    var host = document.getElementById('chart-kas');
    if (!host) return;
    host.innerHTML = '';

    // Total Masuk = 6.400.000 | Total Keluar = 4.950.000 | Saldo Akhir = 1.450.000
    var months = [
      { m: 'Feb', s: 'F', in: 600000,  out: 250000 },
      { m: 'Mar', s: 'M', in: 550000,  out: 400000 },
      { m: 'Apr', s: 'A', in: 500000,  out: 350000 },
      { m: 'Mei', s: 'M', in: 950000,  out: 600000 },
      { m: 'Jun', s: 'J', in: 1100000, out: 700000 },
      { m: 'Jul', s: 'J', in: 400000,  out: 300000 },
      { m: 'Agu', s: 'A', in: 650000,  out: 750000 },
      { m: 'Sep', s: 'S', in: 550000,  out: 500000 },
      { m: 'Okt', s: 'O', in: 500000,  out: 550000 },
      { m: 'Nov', s: 'N', in: 600000,  out: 550000 }
    ];

    var running = 0;
    months.forEach(function (d) {
      running += d.in - d.out;
      d.balance = running;
    });

    var isCompact = window.innerWidth < 600;
    var W = isCompact ? 380 : 760;
    var H = isCompact ? 230 : 300;
    var m = isCompact
      ? { top: 18, right: 10, bottom: 32, left: 42 }
      : { top: 26, right: 20, bottom: 44, left: 60 };
    var cw = W - m.left - m.right;
    var ch = H - m.top - m.bottom;
    var maxVal = 1600000;

    var svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'chart-svg', role: 'img' });

    for (var g = 0; g <= 4; g++) {
      var val = (maxVal / 4) * g;
      var y = m.top + ch - (val / maxVal) * ch;
      svg.appendChild(svgEl('line', {
        x1: m.left, y1: y, x2: W - m.right, y2: y,
        stroke: 'rgba(255,255,255,0.08)', 'stroke-width': 1
      }));
      var tick = svgEl('text', {
        x: m.left - 7, y: y + 4, 'text-anchor': 'end',
        fill: 'rgba(235,240,255,0.55)', 'font-size': isCompact ? 9.5 : 11, 'font-family': 'Space Grotesk, sans-serif'
      });
      tick.textContent = val === 0 ? '0' : (val / 1000).toFixed(0) + (isCompact ? 'k' : ' rb');
      svg.appendChild(tick);
    }

    var groupW = cw / months.length;
    var barW = isCompact ? Math.min(9, groupW * 0.28) : Math.min(16, groupW * 0.24);
    var linePoints = [];

    months.forEach(function (d, idx) {
      var cx = m.left + groupW * idx + groupW / 2;
      var inH = (d.in / maxVal) * ch;
      var outH = (d.out / maxVal) * ch;
      var balY = m.top + ch - (d.balance / maxVal) * ch;
      linePoints.push(cx + ',' + balY);

      var inRect = svgEl('rect', {
        x: cx - barW - 1.5, y: m.top + ch - inH, width: barW, height: inH, rx: 2,
        fill: '#A3C4FF', class: 'chart-bar-hit'
      });

      var outRect = svgEl('rect', {
        x: cx + 1.5, y: m.top + ch - outH, width: barW, height: outH, rx: 2,
        fill: '#F28B82', class: 'chart-bar-hit'
      });

      var xLabel = svgEl('text', {
        x: cx, y: H - (isCompact ? 10 : 14), 'text-anchor': 'middle',
        fill: 'rgba(245,247,255,0.8)', 'font-size': isCompact ? 10 : 11.5, 'font-family': 'Space Grotesk, sans-serif'
      });
      xLabel.textContent = isCompact ? d.s : d.m;

      var hitArea = svgEl('rect', {
        x: m.left + groupW * idx, y: m.top, width: groupW, height: ch,
        fill: 'transparent', class: 'chart-bar-hit'
      });

      var tipHtml = '<strong>Kas Internal · ' + d.m + ' 2026</strong>' +
        'Pemasukan: ' + formatRupiah(d.in) + '<br>' +
        'Pengeluaran: ' + formatRupiah(d.out) + '<br>' +
        'Saldo Akhir: ' + formatRupiah(d.balance);

      hitArea.addEventListener('mouseenter', function (e) { showTooltip(e, tipHtml); });
      hitArea.addEventListener('mousemove', positionTooltip);
      hitArea.addEventListener('mouseleave', hideTooltip);
      hitArea.addEventListener('click', function (e) { e.stopPropagation(); showTooltip(e, tipHtml); });

      svg.appendChild(inRect);
      svg.appendChild(outRect);
      svg.appendChild(xLabel);
      svg.appendChild(hitArea);
    });

    svg.appendChild(svgEl('polyline', {
      points: linePoints.join(' '),
      fill: 'none',
      stroke: '#ECC365',
      'stroke-width': isCompact ? 1.8 : 2.2,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'pointer-events': 'none'
    }));

    linePoints.forEach(function (pt) {
      var coords = pt.split(',');
      svg.appendChild(svgEl('circle', {
        cx: coords[0], cy: coords[1], r: isCompact ? 2.8 : 3.6,
        fill: '#070e22', stroke: '#ECC365', 'stroke-width': 2,
        'pointer-events': 'none'
      }));
    });

    host.appendChild(svg);
  }

  var lastCompactState = window.innerWidth < 600;
  renderProdiChart();
  renderKasChart();

  document.addEventListener('click', hideTooltip);
  window.addEventListener('resize', function () {
    var nowCompact = window.innerWidth < 600;
    if (nowCompact !== lastCompactState) {
      lastCompactState = nowCompact;
      renderProdiChart();
      renderKasChart();
    }
  });


  /* ═══════════════════════════════════════════════
     MODALS: SALINAN SK & GALERI DOKUMENTASI PROKER
     ═══════════════════════════════════════════════ */
  var lastFocusedTrigger = null;

  function openModal(modalEl, triggerEl) {
    if (!modalEl) return;
    lastFocusedTrigger = triggerEl || document.activeElement;
    modalEl.hidden = false;
    document.body.classList.add('modal-open');
    var closeBtn = modalEl.querySelector('.modal__close');
    if (closeBtn) closeBtn.focus();
  }

  function closeModal(modalEl) {
    if (!modalEl || modalEl.hidden) return;
    modalEl.hidden = true;
    document.body.classList.remove('modal-open');
    if (lastFocusedTrigger && typeof lastFocusedTrigger.focus === 'function') {
      lastFocusedTrigger.focus();
    }
  }

  // SK Modal triggers
  var skModal = document.getElementById('sk-modal');
  document.querySelectorAll('[data-open-sk]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      openModal(skModal, btn);
    });
  });

  // Documentation gallery data (matches section 04 items)
  var docCollections = [
    {
      title: '[Nama Proker 01 — LKMM & Kaderisasi SI]',
      meta: 'PSDM · XX Februari 2026 · Gedung Auditorium',
      slides: [
        { label: '[Placeholder Foto 01 — Pembukaan Acara]', caption: 'Pembukaan resmi kegiatan LKMM & Kaderisasi oleh Ketua Program Studi dan Ketua HIMA.' },
        { label: '[Placeholder Foto 02 — Sesi Materi]', caption: 'Penyampaian materi dasar manajemen organisasi dan kepemimpinan mahasiswa Sistem Informasi.' },
        { label: '[Placeholder Foto 03 — Penutupan & Panitia]', caption: 'Sesi foto bersama seluruh peserta mahasiswa baru dan jajaran panitia pelaksana.' }
      ]
    },
    {
      title: '[Nama Proker 02 — Workshop Full-Stack & Cloud]',
      meta: 'Ristek · XX April 2026 · Lab Komputer Terpadu',
      slides: [
        { label: '[Placeholder Foto 01 — Praktik Lab]', caption: 'Peserta mengikuti sesi hands-on pengembangan backend dan integrasi database.' },
        { label: '[Placeholder Foto 02 — Pemateri Industri]', caption: 'Pemaparan arsitektur cloud deployment oleh praktisi alumni S1 Sistem Informasi.' },
        { label: '[Placeholder Foto 03 — Demo Proyek]', caption: 'Presentasi hasil mini project terbaik dari kelompok peserta workshop.' }
      ]
    },
    {
      title: '[Nama Proker 06 — Seminar Nasional Sistem Informasi]',
      meta: 'Ristek · XX Agustus 2026 · Aula Fakultas & Hybrid',
      slides: [
        { label: '[Placeholder Foto 01 — Keynote Speaker]', caption: 'Sesi pemaparan materi utama bertema AI & Tata Kelola Data oleh pembicara nasional.' },
        { label: '[Placeholder Foto 02 — Antusiasme Peserta]', caption: 'Diskusi interaktif dan sesi tanya jawab bersama 240 peserta luring dan daring.' },
        { label: '[Placeholder Foto 03 — Penyerahan Plakat]', caption: 'Penyerahan cendera mata dan sertifikat apresiasi kepada pembicara seminar.' }
      ]
    },
    {
      title: '[Nama Proker 08 — SI Mengajar & Literasi Digital]',
      meta: 'Pengmas · XX September 2026 · SMA/SMK Mitra',
      slides: [
        { label: '[Placeholder Foto 01 — Penyuluhan Kelas]', caption: 'Edukasi keamanan data pribadi dan etika bermedia sosial kepada siswa sekolah mitra.' },
        { label: '[Placeholder Foto 02 — Pendampingan Siswa]', caption: 'Pengurus HIMA mendampingi siswa mempraktikkan simulasi logika pemrograman dasar.' },
        { label: '[Placeholder Foto 03 — Foto Bersama Sekolah Mitra]', caption: 'Penyerahan kenang-kenangan kepada pihak sekolah dan foto bersama seluruh relawan.' }
      ]
    }
  ];

  var docModal = document.getElementById('doc-modal');
  var docTitleEl = document.getElementById('doc-modal-title');
  var docMetaEl = document.getElementById('doc-modal-meta');
  var docBadgeEl = document.getElementById('doc-stage-badge');
  var docPlaceholderEl = document.getElementById('doc-stage-placeholder');
  var docCaptionEl = document.getElementById('doc-stage-caption');
  var docCountEl = document.getElementById('doc-count');
  var activeDocIndex = 0;
  var activeSlideIndex = 0;

  function renderDocSlide() {
    var col = docCollections[activeDocIndex];
    if (!col) return;
    var slide = col.slides[activeSlideIndex];
    docTitleEl.textContent = col.title;
    docMetaEl.textContent = col.meta;
    docBadgeEl.textContent = 'FOTO 0' + (activeSlideIndex + 1) + ' / 0' + col.slides.length;
    docPlaceholderEl.textContent = slide.label;
    docCaptionEl.textContent = slide.caption;
    docCountEl.textContent = (activeSlideIndex + 1) + ' / ' + col.slides.length;
  }

  document.querySelectorAll('[data-doc-index]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      activeDocIndex = parseInt(btn.getAttribute('data-doc-index'), 10) || 0;
      activeSlideIndex = parseInt(btn.getAttribute('data-slide'), 10) || 0;
      renderDocSlide();
      openModal(docModal, btn);
    });
  });

  var docPrev = document.getElementById('doc-prev');
  var docNext = document.getElementById('doc-next');

  if (docPrev) {
    docPrev.addEventListener('click', function () {
      var slides = docCollections[activeDocIndex].slides;
      activeSlideIndex = (activeSlideIndex - 1 + slides.length) % slides.length;
      renderDocSlide();
    });
  }

  if (docNext) {
    docNext.addEventListener('click', function () {
      var slides = docCollections[activeDocIndex].slides;
      activeSlideIndex = (activeSlideIndex + 1) % slides.length;
      renderDocSlide();
    });
  }

  // Close controls & keyboard support
  document.querySelectorAll('.modal').forEach(function (modalEl) {
    modalEl.querySelectorAll('[data-close-modal]').forEach(function (closeTrigger) {
      closeTrigger.addEventListener('click', function () {
        closeModal(modalEl);
      });
    });
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      closeModal(skModal);
      closeModal(docModal);
    } else if (docModal && !docModal.hidden) {
      if (e.key === 'ArrowLeft' && docPrev) docPrev.click();
      if (e.key === 'ArrowRight' && docNext) docNext.click();
    }
  });

})();
