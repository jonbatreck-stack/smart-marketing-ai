/* ============================================================
   section scenes — canvas 2D only, no libraries
   rules: load on entry, stop off-screen, never run under
   prefers-reduced-motion, static fallback stays underneath.
   ============================================================ */
(function () {
  "use strict";
  var REDUCED = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (REDUCED) return;                       // no scene at all, the static art stays

  var C = { gold: "#E4C77B", gold2: "#C9A24B", blue: "#4C86FF", blue2: "#8FB6FF", plat: "#EDF0F5", silver: "#C9CFD8", ink: "#05060A", navy: "#0A1024" };
  function readTheme() {
    var cs = getComputedStyle(document.documentElement);
    var bg = (cs.getPropertyValue("--bg") || "").trim();
    var fg = (cs.getPropertyValue("--fg") || "").trim();
    var light = document.documentElement.getAttribute("data-theme") === "light";
    C.ink = bg || C.ink;
    C.plat = fg || C.plat;
    C.grid = light ? "rgba(11,14,21,.10)" : "rgba(237,240,245,.05)";
    C.smoke = light ? "rgba(11,14,21,.05)" : "rgba(201,207,216,.055)";
    C.net = light ? "rgba(11,14,21,.22)" : "rgba(237,240,245,.22)";
    C.netHard = light ? "rgba(11,14,21,.45)" : "rgba(237,240,245,.5)";
    C.bar = light ? "rgba(11,14,21,.22)" : "rgba(201,207,216,.28)";
    C.timeline = light ? "rgba(11,14,21,.14)" : "rgba(237,240,245,.14)";
    C.ui = light ? "rgba(11,14,21,.06)" : "rgba(237,240,245,.06)";
    C.ui2 = light ? "rgba(11,14,21,.16)" : "rgba(237,240,245,.16)";
  }
  readTheme();
  if (window.MutationObserver) new MutationObserver(readTheme).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  function fit(cv) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var r = cv.getBoundingClientRect();
    cv.width = Math.max(1, Math.round(r.width * dpr));
    cv.height = Math.max(1, Math.round(r.height * dpr));
    var ctx = cv.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w: r.width, h: r.height, ctx: ctx };
  }
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /* ---------------- 1. games: tracers, muzzle, crosshair, smoke ---------------- */
  function games(ctx, w, h, t) {
    ctx.fillStyle = C.ink; ctx.fillRect(0, 0, w, h);
    // grid
    ctx.strokeStyle = C.grid; ctx.lineWidth = 1;
    for (var x = 0; x < w; x += 34) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (var y = 0; y < h; y += 34) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }

    // tracers: each one fires, crosses the frame, leaves a fading tail
    var shots = 4;
    for (var i = 0; i < shots; i++) {
      var period = 1700 + i * 380, k = ((t + i * 900) % period) / period;
      if (k > 0.62) continue;
      var p = k / 0.62;
      var sx = w * (0.06 + i * 0.06), sy = h * (0.86 - i * 0.05);
      var ex = w * (0.62 + i * 0.1), ey = h * (0.22 + i * 0.06);
      var cx = sx + (ex - sx) * p, cy = sy + (ey - sy) * p;
      var tail = 0.16;
      var tx = sx + (ex - sx) * Math.max(0, p - tail), ty = sy + (ey - sy) * Math.max(0, p - tail);
      var g = ctx.createLinearGradient(tx, ty, cx, cy);
      g.addColorStop(0, "rgba(228,199,123,0)");
      g.addColorStop(1, i % 2 ? "rgba(76,134,255,.95)" : "rgba(228,199,123,.95)");
      ctx.strokeStyle = g; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(cx, cy); ctx.stroke();
      // muzzle flash at the start of each shot
      if (p < 0.14) {
        var a = 1 - p / 0.14;
        ctx.fillStyle = "rgba(228,199,123," + (0.55 * a) + ")";
        ctx.beginPath(); ctx.arc(sx, sy, 3 + 7 * a, 0, 6.283); ctx.fill();
        ctx.strokeStyle = "rgba(237,240,245," + (0.5 * a) + ")"; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(sx - 14, sy); ctx.lineTo(sx + 14, sy); ctx.moveTo(sx, sy - 14); ctx.lineTo(sx, sy + 14); ctx.stroke();
      }
    }
    // smoke: soft low-alpha discs drifting up
    for (var s = 0; s < 7; s++) {
      var life = ((t / 2600) + s * 0.17) % 1;
      var px = w * (0.15 + ((s * 0.13) % 0.7)) + Math.sin(t / 900 + s) * 8;
      var py = h * (0.95 - life * 0.85);
      ctx.fillStyle = C.smoke.replace(/[\d.]+\)$/, (0.055 * (1 - life)) + ")").replace("rgba(", "rgba(");
      ctx.beginPath(); ctx.arc(px, py, 14 + life * 26, 0, 6.283); ctx.fill();
    }
    // crosshair drifting, snapping
    var snap = Math.floor(t / 1400) % 4;
    var hx = w * (0.3 + 0.14 * ((snap * 37) % 3)), hy = h * (0.4 + 0.1 * ((snap * 53) % 2));
    ctx.strokeStyle = "rgba(228,199,123,.85)"; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(hx, hy, 13, 0, 6.283); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(hx - 20, hy); ctx.lineTo(hx - 6, hy); ctx.moveTo(hx + 6, hy); ctx.lineTo(hx + 20, hy);
    ctx.moveTo(hx, hy - 20); ctx.lineTo(hx, hy - 6); ctx.moveTo(hx, hy + 6); ctx.lineTo(hx, hy + 20); ctx.stroke();
    ctx.fillStyle = "rgba(228,199,123,.9)"; ctx.fillRect(hx - 1, hy - 1, 2, 2);
  }

  /* ---------------- 2. football: arc, net ripple ---------------- */
  function pitch(ctx, w, h, t) {
    ctx.fillStyle = C.ink; ctx.fillRect(0, 0, w, h);
    var gx = w * 0.52, gy = h * 0.2, gw = w * 0.42, gh = h * 0.56;
    // net
    var cells = 9, rows = 6;
    var ripple = Math.max(0, Math.sin((t % 3600) / 3600 * Math.PI * 6)) * (t % 3600 > 1500 ? 0 : 1);
    var hit = ((t % 3600) / 3600);
    var amp = hit > 0.42 ? Math.max(0, 1 - (hit - 0.42) / 0.3) : 0;
    ctx.strokeStyle = C.net; ctx.lineWidth = 1;
    for (var c = 0; c <= cells; c++) {
      var x = gx + (gw / cells) * c;
      ctx.beginPath(); ctx.moveTo(x, gy);
      for (var yy = gy; yy <= gy + gh; yy += 8) {
        var d = Math.sin((yy - gy) / gh * Math.PI) * amp * 10 * Math.cos(c * 0.9);
        ctx.lineTo(x + d, yy);
      }
      ctx.stroke();
    }
    for (var r = 0; r <= rows; r++) {
      var y2 = gy + (gh / rows) * r;
      ctx.beginPath(); ctx.moveTo(gx, y2);
      for (var xx = gx; xx <= gx + gw; xx += 8) {
        var d2 = Math.sin((xx - gx) / gw * Math.PI) * amp * 9 * Math.sin(r * 1.1);
        ctx.lineTo(xx, y2 + d2);
      }
      ctx.stroke();
    }
    // posts
    ctx.strokeStyle = C.netHard; ctx.lineWidth = 2;
    ctx.strokeRect(gx, gy, gw, gh);
    // ball: one arc per cycle
    var k = (t % 3600) / 3600;
    var bx, by, spin = t / 90;
    if (k < 0.42) {
      var p = k / 0.42;
      bx = w * 0.08 + (gx + gw * 0.42 - w * 0.08) * p;
      by = h * 0.86 - Math.sin(p * Math.PI) * h * 0.52 - (h * 0.86 - (gy + gh * 0.55)) * p;
    } else {
      bx = gx + gw * 0.42 + (1 - (k - 0.42) / 0.58) * 26;
      by = gy + gh * 0.62;
    }
    ctx.save(); ctx.translate(bx, by); ctx.rotate(spin * 0.02);
    ctx.fillStyle = C.plat; ctx.beginPath(); ctx.arc(0, 0, 9, 0, 6.283); ctx.fill();
    ctx.fillStyle = C.ink;
    for (var s = 0; s < 5; s++) {
      var a = s * 1.2566;
      ctx.beginPath(); ctx.arc(Math.cos(a) * 4.2, Math.sin(a) * 4.2, 1.7, 0, 6.283); ctx.fill();
    }
    ctx.restore();
    // trail
    ctx.strokeStyle = "rgba(228,199,123,.35)"; ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (var q = 0; q < 10; q++) {
      var pk = Math.max(0, (k < 0.42 ? k : 0.42) - q * 0.012) / 0.42;
      var tx = w * 0.08 + (gx + gw * 0.42 - w * 0.08) * pk;
      var ty = h * 0.86 - Math.sin(pk * Math.PI) * h * 0.52 - (h * 0.86 - (gy + gh * 0.55)) * pk;
      q ? ctx.lineTo(tx, ty) : ctx.moveTo(tx, ty);
    }
    ctx.stroke();
  }

  /* ---------------- 3. studio: waveform, hearts, edit cursor ---------------- */
  function studio(ctx, w, h, t) {
    ctx.fillStyle = C.ink; ctx.fillRect(0, 0, w, h);
    // waveform
    var bars = Math.floor(w / 7);
    for (var i = 0; i < bars; i++) {
      var v = (Math.sin(t / 320 + i * 0.55) * 0.5 + Math.sin(t / 780 + i * 0.21) * 0.5);
      var bh = Math.max(3, Math.abs(v) * h * 0.3);
      ctx.fillStyle = i % 7 === 0 ? "rgba(228,199,123,.85)" : C.bar;
      ctx.fillRect(i * 7, h * 0.62 - bh / 2, 3, bh);
    }
    // timeline + cursor
    ctx.strokeStyle = C.timeline; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, h * 0.82); ctx.lineTo(w, h * 0.82); ctx.stroke();
    var cx = ((t / 2600) % 1) * w;
    ctx.fillStyle = "rgba(228,199,123,.9)"; ctx.fillRect(cx, h * 0.74, 1.5, h * 0.16);
    ctx.fillRect(cx - 4, h * 0.74, 9, 3);
    // hearts rising
    for (var k = 0; k < 6; k++) {
      var life = ((t / 3000) + k * 0.16) % 1;
      var x = w * (0.12 + k * 0.14) + Math.sin(t / 700 + k) * 10;
      var y = h * 0.56 - life * h * 0.42;
      ctx.globalAlpha = 0.85 * (1 - life);
      ctx.fillStyle = k % 3 === 0 ? C.blue2 : C.gold;
      ctx.beginPath();
      var s2 = 7;
      ctx.moveTo(x, y + s2 * 0.7);
      ctx.bezierCurveTo(x + s2, y - s2 * 0.3, x + s2 * 0.4, y - s2, x, y - s2 * 0.35);
      ctx.bezierCurveTo(x - s2 * 0.4, y - s2, x - s2, y - s2 * 0.3, x, y + s2 * 0.7);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  /* ---------------- 4. desk: phone feed + dashboard ---------------- */
  function desk(ctx, w, h, t) {
    ctx.fillStyle = C.ink; ctx.fillRect(0, 0, w, h);
    // phone
    var pw = Math.min(w * 0.34, 120), ph = Math.min(h * 0.86, 190), px = w * 0.12, py = (h - ph) / 2;
    ctx.fillStyle = C.ui; rr(ctx, px, py, pw, ph, 12); ctx.fill();
    ctx.strokeStyle = "rgba(237,240,245,.22)"; ctx.lineWidth = 1; ctx.stroke();
    ctx.save(); ctx.beginPath(); rr(ctx, px + 6, py + 10, pw - 12, ph - 20, 8); ctx.clip();
    var off = (t / 26) % 44;
    for (var i = -1; i < 6; i++) {
      var ry = py + 14 + i * 44 - off;
      ctx.fillStyle = C.ui; ctx.fillRect(px + 10, ry, pw - 20, 16);
      ctx.fillStyle = C.ui2; ctx.fillRect(px + 10, ry + 20, (pw - 20) * 0.6, 6);
    }
    ctx.restore();
    // dashboard
    var dx = w * 0.56, dy = h * 0.22, dw = w * 0.36, dh = h * 0.56;
    ctx.fillStyle = C.ui; rr(ctx, dx, dy, dw, dh, 6); ctx.fill();
    ctx.strokeStyle = C.ui2; ctx.stroke();
    for (var b = 0; b < 6; b++) {
      var bh2 = (0.25 + 0.6 * Math.abs(Math.sin(t / 900 + b * 0.8))) * dh * 0.5;
      ctx.fillStyle = b === 4 ? "rgba(228,199,123,.9)" : "rgba(76,134,255,.5)";
      ctx.fillRect(dx + 10 + b * ((dw - 20) / 6), dy + dh - 12 - bh2, (dw - 20) / 6 - 4, bh2);
    }
    ctx.strokeStyle = C.ui2; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(dx + 8, dy + 26); ctx.lineTo(dx + dw - 8, dy + 26); ctx.stroke();
    // live dot
    var pulse = 0.5 + 0.5 * Math.sin(t / 420);
    ctx.fillStyle = "rgba(139,227,176," + (0.4 + 0.5 * pulse) + ")";
    ctx.beginPath(); ctx.arc(dx + dw - 14, dy + 14, 3, 0, 6.283); ctx.fill();
  }

  var MAP = { games: games, pitch: pitch, studio: studio, desk: desk };
  var live = new Set();

  function start(cv) {
    var name = cv.getAttribute("data-scene");
    var draw = MAP[name]; if (!draw) return;
    var state = { raf: 0, t0: performance.now(), on: true };
    function frame(now) {
      if (!state.on) return;
      var r = fit(cv);
      draw(r.ctx, r.w, r.h, now - state.t0);
      state.raf = requestAnimationFrame(frame);
    }
    cv.__s = state;
    state.raf = requestAnimationFrame(frame);
    live.add(cv);
  }
  function stop(cv) {
    if (!cv.__s) return;
    cv.__s.on = false;
    cancelAnimationFrame(cv.__s.raf);
    cv.__s = null;
    live.delete(cv);
  }

  var cvs = [].slice.call(document.querySelectorAll("canvas[data-scene]"));
  if (!cvs.length) return;
  if (!("IntersectionObserver" in window)) { cvs.forEach(start); return; }

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) start(e.target); else stop(e.target);
    });
  }, { rootMargin: "120px" });

  cvs.forEach(function (cv) {
    cv.classList.add("is-ready");
    io.observe(cv);
  });

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) live.forEach(function (cv) { cancelAnimationFrame(cv.__s && cv.__s.raf); });
    else live.forEach(function (cv) { if (cv.__s && !cv.__s.raf) cv.__s.raf = requestAnimationFrame(function () {}); });
  });
})();
