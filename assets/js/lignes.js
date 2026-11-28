/* Lignes d'air chaud — « Background Paths » (Kokonut UI, MIT, @dorianbaffier), porté en JavaScript sans React
   depuis items/backgrounds/background-paths du design system. Même géométrie (3 couches, 64 échantillons,
   tracé à l'entrée, écartement au passage de la souris), même comportement : pause hors écran ou onglet caché,
   une seule image fixe en mouvement réduit. Couleur = la couleur de texte héritée par le <canvas>.
   Usage : <div data-lignes-air><div class="lignes-masque" aria-hidden="true"><canvas></canvas></div>…</div> */
(function () {
  "use strict";
  var SAMPLES = 64, OVERSCAN = 0.06, DRAW_MS = 1400, DRAW_STAGGER_MS = 40, PART_RADIUS = 150, PART_PUSH = 56;
  var LAYERS = [
    { width: 1, opacity: 0.16, phase: 0.6, pace: 0.7, part: 0.45 },
    { width: 1.25, opacity: 0.26, phase: 0.3, pace: 0.85, part: 0.75 },
    { width: 1.5, opacity: 0.4, phase: 0, pace: 1, part: 1 },
  ];
  var easeOut = function (t) { return 1 - Math.pow(1 - t, 3); };

  function lineY(s, u, layer, frame, shape, band) {
    var t = frame.time * layer.pace, x = u * frame.width;
    var center = frame.height * 0.5 + shape.slope * (x - frame.width / 2) +
      band * 0.1 * Math.sin(Math.PI * 2 * (0.75 * u + 0.1) + layer.phase + t * 0.35);
    var turn = 0.22 + 0.09 * Math.sin(t * 0.21 + layer.phase);
    var breathe = 0.3 * Math.sin(t * 0.5 + s * 4 + layer.phase);
    var twist = Math.cos(Math.PI * (u - turn) + s * (0.6 + breathe) + layer.phase);
    return center + s * shape.spread * band * twist;
  }
  function part(x, y, frame, strength) {
    var p = frame.pointer;
    if (p.amount < 0.001) return y;
    var dx = x - p.x, dy = y - p.y;
    var falloff = Math.exp(-(dx * dx + dy * dy) / (PART_RADIUS * PART_RADIUS));
    return y + (dy / (Math.abs(dy) + 24)) * falloff * PART_PUSH * strength * p.amount;
  }
  function draw(ctx, frame, shape, color) {
    var w = frame.width, h = frame.height;
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = color; ctx.lineCap = "round"; ctx.lineJoin = "round";
    var band = Math.min(h, w * 1.1);
    var perLayer = Math.max(1, Math.round(shape.count / LAYERS.length));
    var xs = new Float32Array(SAMPLES + 1), ys = new Float32Array(SAMPLES + 1);
    LAYERS.forEach(function (layer, li) {
      ctx.lineWidth = layer.width;
      for (var i = 0; i < perLayer; i++) {
        var drawn = frame.drawn[li * perLayer + i];
        if (drawn === undefined) drawn = 1;
        if (drawn <= 0) continue;
        var s = perLayer === 1 ? 0 : i / (perLayer - 1) - 0.5;
        var last = Math.max(1, Math.ceil(SAMPLES * drawn));
        for (var k = 0; k <= last; k++) {
          var u = -OVERSCAN + (k / SAMPLES) * (1 + OVERSCAN * 2), x = u * w, y = lineY(s, u, layer, frame, shape, band);
          xs[k] = x; ys[k] = shape.interactive ? part(x, y, frame, layer.part) : y;
        }
        ctx.globalAlpha = layer.opacity * (0.45 + 0.55 * (1 - Math.abs(s) * 2));
        ctx.beginPath(); ctx.moveTo(xs[0], ys[0]);
        for (var j = 1; j < last; j++) ctx.quadraticCurveTo(xs[j], ys[j], (xs[j] + xs[j + 1]) / 2, (ys[j] + ys[j + 1]) / 2);
        ctx.lineTo(xs[last], ys[last]); ctx.stroke();
      }
    });
    ctx.globalAlpha = 1;
  }

  function monter(root) {
    var canvas = root.querySelector("canvas"), ctx = canvas && canvas.getContext("2d");
    if (!ctx) return;
    var reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var count = Number(root.getAttribute("data-lignes-nombre")) || 36;
    var speed = Number(root.getAttribute("data-lignes-vitesse") || 0.6);
    var angle = Number(root.getAttribute("data-lignes-angle") || -8);
    var shape = { count: count, spread: 1, slope: Math.tan((angle * Math.PI) / 180), interactive: !reduit };
    var perLayer = Math.max(1, Math.round(count / LAYERS.length));
    var frame = { width: 0, height: 0, time: 40, drawn: new Array(perLayer * LAYERS.length).fill(reduit ? 1 : 0), pointer: { x: 0, y: 0, amount: 0, on: false } };
    var color = getComputedStyle(canvas).color, start = 0, last = 0, raf = 0, visible = true, onScreen = true;
    var paint = function () { draw(ctx, frame, shape, color); };
    var resize = function () {
      var r = canvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
      frame.width = r.width; frame.height = r.height;
      canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); paint();
    };
    var loop = function (now) {
      raf = 0;
      if (!start) { start = now; last = now; }
      var dt = Math.min((now - last) / 1000, 0.05); last = now;
      frame.time += dt * speed;
      var elapsed = now - start;
      for (var i = 0; i < frame.drawn.length; i++) {
        if (frame.drawn[i] < 1) frame.drawn[i] = easeOut(Math.min(Math.max((elapsed - (i % perLayer) * DRAW_STAGGER_MS) / DRAW_MS, 0), 1));
      }
      var p = frame.pointer; p.amount += ((p.on ? 1 : 0) - p.amount) * 0.08;
      paint();
      if (visible && (speed > 0 || frame.drawn.some(function (d) { return d < 1; }) || p.on || p.amount > 0.001)) raf = requestAnimationFrame(loop);
    };
    var play = function () { if (!raf && visible && !reduit) { last = performance.now(); raf = requestAnimationFrame(loop); } };
    resize();
    canvas.style.opacity = "1";
    if ("MutationObserver" in window) {
      new MutationObserver(function () { color = getComputedStyle(canvas).color; paint(); })
        .observe(root, { attributes: true, attributeFilter: ["data-resultat", "data-fond", "hidden"] });
    }
    if ("ResizeObserver" in window) new ResizeObserver(resize).observe(canvas);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (e) { onScreen = e[0].isIntersecting; visible = onScreen && !document.hidden; if (visible) play(); }).observe(root);
    }
    document.addEventListener("visibilitychange", function () { visible = onScreen && !document.hidden; if (visible) play(); });
    root.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse" || !shape.interactive) return;
      var r = canvas.getBoundingClientRect();
      frame.pointer.x = e.clientX - r.left; frame.pointer.y = e.clientY - r.top; frame.pointer.on = true; play();
    });
    root.addEventListener("pointerleave", function () { frame.pointer.on = false; play(); });
    play();
  }
  document.querySelectorAll("[data-lignes-air]").forEach(monter);
})();
