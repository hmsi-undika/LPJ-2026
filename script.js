(function () {
  'use strict';

  /* ═══════════════════════════════════════════════
     STARFIELD — Multi-layer Night Sky & Constellations
     Inspired by Kabinet POLARIS night sky reference
     ═══════════════════════════════════════════════ */

  var canvas = document.getElementById('starfield');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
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

  var STAR_COLORS = [
    '#FFFFFF',
    '#E8F0FF',
    '#CFE0FF',
    '#B4CEFF',
    '#FFF5E8'
  ];

  function resize() {
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /* Pick horizontal positions biased toward outer sky or full sky */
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
    // Dense field: ~240 on mobile, up to ~480 on large desktop
    var count = Math.max(220, Math.min(480, Math.floor(area / 3600)));

    for (var i = 0; i < count; i++) {
      var roll = Math.random();
      var isDiamond = roll > 0.84;
      var depth = 0.06 + Math.random() * 0.28;

      stars.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: isDiamond
          ? 2.2 + Math.random() * 3.4
          : 0.45 + Math.random() * 1.25,
        diamond: isDiamond,
        color: STAR_COLORS[Math.floor(Math.random() * STAR_COLORS.length)],
        alpha: isDiamond
          ? 0.35 + Math.random() * 0.55
          : 0.16 + Math.random() * 0.62,
        phase: Math.random() * Math.PI * 2,
        speed: 0.35 + Math.random() * 1.15,
        depth: depth
      });
    }

    // Signature Polaris cross-flare stars framing the reading column
    var flarePresets = [
      { x: pickFlareX('right'), y: h * 0.24, r: 22, rot: Math.PI / 4, alpha: 0.85, depth: 0.18 },
      { x: pickFlareX('right'), y: h * 0.58, r: 16, rot: Math.PI / 4, alpha: 0.65, depth: 0.14 },
      { x: pickFlareX('left'),  y: h * 0.78, r: 24, rot: 0,           alpha: 0.82, depth: 0.20 },
      { x: pickFlareX('left'),  y: h * 0.18, r: 13, rot: Math.PI / 4, alpha: 0.55, depth: 0.12 }
    ];

    flarePresets.forEach(function (p, idx) {
      flareStars.push({
        x: p.x,
        y: p.y,
        r: w < 640 ? p.r * 0.68 : p.r,
        rot: p.rot,
        alpha: p.alpha,
        depth: p.depth,
        phase: idx * 1.7,
        speed: 0.45 + idx * 0.12
      });
    });

    // Subtle constellations (Ursa Minor / Polaris motif on left, geometric arc on right)
    if (w >= 760) {
      constellations.push({
        depth: 0.1,
        alpha: 0.16,
        points: [
          { x: w * 0.04, y: h * 0.18, star: true, size: 4.5 }, // Polaris tip
          { x: w * 0.065, y: h * 0.36, star: false, size: 2.2 },
          { x: w * 0.115, y: h * 0.43, star: false, size: 2.2 },
          { x: w * 0.155, y: h * 0.52, star: true, size: 4.0 },
          { x: w * 0.135, y: h * 0.64, star: false, size: 2.2 },
          { x: w * 0.205, y: h * 0.68, star: false, size: 2.2 },
          { x: w * 0.225, y: h * 0.56, star: true, size: 3.6 },
          { x: w * 0.155, y: h * 0.52, star: false, size: 0 } // close dipper bowl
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

  /* Sharp four-pointed diamond sparkle */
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

  /* Luminous Polaris lens-flare star */
  function drawFlareStar(s, time) {
    var y = wrapY(s.y, scrollY * s.depth);
    var twinkle = prefersReducedMotion
      ? 1
      : 0.78 + 0.22 * Math.sin(s.phase + time * 0.001 * s.speed);
    var alpha = s.alpha * twinkle;

    ctx.save();
    ctx.translate(s.x, y);

    // Soft radial halo
    var grad = ctx.createRadialGradient(0, 0, 0, 0, 0, s.r * 2.1);
    grad.addColorStop(0, 'rgba(240, 246, 255, ' + (0.65 * alpha) + ')');
    grad.addColorStop(0.22, 'rgba(165, 200, 255, ' + (0.28 * alpha) + ')');
    grad.addColorStop(0.55, 'rgba(110, 160, 245, ' + (0.07 * alpha) + ')');
    grad.addColorStop(1, 'rgba(110, 160, 245, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, s.r * 2.1, 0, Math.PI * 2);
    ctx.fill();

    // Long slender diffraction cross spikes (rotated like reference banner)
    ctx.rotate(s.rot);
    ctx.globalAlpha = alpha * 0.78;
    ctx.fillStyle = '#EBF2FF';
    drawDiamond(0, 0, s.r * 2.6, 0.032);

    // Subtle secondary upright glint
    ctx.rotate(-s.rot);
    ctx.globalAlpha = alpha * 0.9;
    ctx.fillStyle = '#FFFFFF';
    drawDiamond(0, 0, s.r * 0.42, 0.24);

    ctx.restore();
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
      // Wrap the entire constellation cleanly once it passes above the viewport
      if (maxY - offset < -40) {
        offset -= cycle;
      }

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

      // Star vertices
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

      // Tiny bright meteor head
      ctx.fillStyle = 'rgba(255, 255, 255, ' + alpha + ')';
      ctx.beginPath();
      ctx.arc(m.x, m.y, 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  var lastTime = 0;
  function draw(time) {
    if (!time) time = 0;
    var dt = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 0.016;
    lastTime = time;

    ctx.clearRect(0, 0, w, h);

    // 1. Constellations
    drawConstellations();

    // 2. Dense dust & diamond stars with subtle scroll parallax
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var sy = wrapY(s.y, scrollY * s.depth);
      var twinkle = prefersReducedMotion
        ? 1
        : 0.55 + 0.45 * Math.sin(s.phase + time * 0.001 * s.speed);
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

    // 3. Signature Polaris flare stars
    for (var j = 0; j < flareStars.length; j++) {
      drawFlareStar(flareStars[j], time);
    }

    // 4. Occasional shooting star
    drawShootingStars(dt, time);

    if (!prefersReducedMotion) {
      requestAnimationFrame(draw);
    }
  }

  function init() {
    resize();
    seed();
    draw(0);
  }

  window.addEventListener('scroll', function () {
    scrollY = window.scrollY || window.pageYOffset || 0;
    if (prefersReducedMotion) {
      draw(0);
    }
  }, { passive: true });

  var resizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      resize();
      seed();
      if (prefersReducedMotion) draw(0);
    }, 180);
  });

  init();


  /* ═══════════════════════════════════════════════
     SCROLL REVEAL
     ═══════════════════════════════════════════════ */

  if (!prefersReducedMotion && 'IntersectionObserver' in window) {
    var revealObs = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) {
            e.target.classList.add('is-visible');
            revealObs.unobserve(e.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
    );

    document.querySelectorAll('.reveal').forEach(function (el) {
      revealObs.observe(el);
    });
  } else {
    document.querySelectorAll('.reveal').forEach(function (el) {
      el.classList.add('is-visible');
    });
  }


  /* ═══════════════════════════════════════════════
     VOTING BAR ANIMATION
     ═══════════════════════════════════════════════ */

  document.querySelectorAll('.bar__fill').forEach(function (fill) {
    var targetW = fill.getAttribute('data-width');
    if (targetW) {
      fill.style.setProperty('--target-w', targetW + '%');
    }
  });

  if (!prefersReducedMotion && 'IntersectionObserver' in window) {
    var barObs = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) {
            var fill = e.target.querySelector('.bar__fill');
            if (fill) {
              setTimeout(function () {
                fill.classList.add('is-animated');
              }, 350);
            }
            barObs.unobserve(e.target);
          }
        });
      },
      { threshold: 0.3 }
    );

    document.querySelectorAll('.bar').forEach(function (bar) {
      barObs.observe(bar);
    });
  } else {
    document.querySelectorAll('.bar__fill').forEach(function (fill) {
      fill.classList.add('is-animated');
    });
  }

})();
