/* Beyond Virality · site behaviour and charts.
   Charts are hand-built SVG (no external libraries), so the page works fully offline
   when opened as a local file. All numbers are the verified aggregates in COORDINATION.md. */
(function () {
  "use strict";

  var NS = "http://www.w3.org/2000/svg";
  var C = {
    canvas: "#111827", surface: "#1C2737", text: "#F5F7FA", muted: "#B8C4D2",
    divider: "#344255", accent: "#62D1AD", focus: "#648CBE", feat: "#61C8A5",
    bg: "#D5A15B", unclear: "#9DA5B3", warn: "#F2C46D", fail: "#F2A99A", ink: "#0b1220"
  };
  var CLASSES = [
    { key: "focus", name: "Music-focused", color: C.focus },
    { key: "feat", name: "Music-featured", color: C.feat },
    { key: "bg", name: "Background audio", color: C.bg }
  ];
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------- helpers ---------------- */
  function el(tag, attrs, parent, text) {
    var n = document.createElementNS(NS, tag);
    if (attrs) for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }
  function svgFor(container, h) {
    container.innerHTML = "";
    var w = Math.max(280, container.clientWidth);
    var s = el("svg", { viewBox: "0 0 " + w + " " + h, width: "100%", height: h, "aria-hidden": "true", focusable: "false" }, container);
    return { svg: s, w: w, h: h };
  }
  function textW(t, fallback) { try { var n = t.getComputedTextLength(); return n > 0 ? n : fallback; } catch (e) { return fallback; } }
  function pct(v, d) { var s = v.toFixed(d == null ? 1 : d); return (v > 0 ? "+" : v < 0 ? "−" : "") + s.replace("-", "") + "%"; }
  function hatch(svg, id, color) {
    var defs = svg.querySelector("defs") || el("defs", null, svg);
    var p = el("pattern", { id: id, width: 6, height: 6, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" }, defs);
    el("rect", { width: 6, height: 6, fill: color, "fill-opacity": 0.18 }, p);
    el("rect", { width: 2.4, height: 6, fill: color }, p);
    return "url(#" + id + ")";
  }
  function roundedBarH(x, y, w, h, r, left, right) {
    // horizontal bar path with optional rounded left/right ends
    r = Math.min(r, h / 2, w / 2);
    var rl = left ? r : 0, rr = right ? r : 0;
    return "M" + (x + rl) + "," + y + "H" + (x + w - rr) +
      (rr ? "Q" + (x + w) + "," + y + " " + (x + w) + "," + (y + rr) : "") +
      "V" + (y + h - rr) + (rr ? "Q" + (x + w) + "," + (y + h) + " " + (x + w - rr) + "," + (y + h) : "") +
      "H" + (x + rl) + (rl ? "Q" + x + "," + (y + h) + " " + x + "," + (y + h - rl) : "") +
      "V" + (y + rl) + (rl ? "Q" + x + "," + y + " " + (x + rl) + "," + y : "") + "Z";
  }
  function roundedBarV(x, y, w, h, r) {
    // vertical bar rounded at the top only (data end), anchored to the baseline
    r = Math.min(r, w / 2, h);
    if (h <= 0) return "";
    return "M" + x + "," + (y + h) + "V" + (y + r) + "Q" + x + "," + y + " " + (x + r) + "," + y +
      "H" + (x + w - r) + "Q" + (x + w) + "," + y + " " + (x + w) + "," + (y + r) + "V" + (y + h) + "Z";
  }

  /* ---------------- tooltip ---------------- */
  var tip = document.getElementById("tooltip");
  function showTip(html, evt, target) {
    tip.innerHTML = html; tip.hidden = false;
    var x, y;
    if (evt && evt.clientX != null && evt.type.indexOf("mouse") === 0) { x = evt.clientX; y = evt.clientY; }
    else { var r = target.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top; }
    var tw = tip.offsetWidth, th = tip.offsetHeight;
    var left = Math.min(window.innerWidth - tw - 10, Math.max(10, x + 14));
    var top = y - th - 14; if (top < 70) top = y + 18;
    tip.style.left = left + "px"; tip.style.top = top + "px";
  }
  function hideTip() { tip.hidden = true; }
  function interactive(node, html, label, chart) {
    node.setAttribute("class", (node.getAttribute("class") || "") + " mark");
    node.setAttribute("tabindex", "0");
    node.setAttribute("role", "img");
    node.setAttribute("aria-label", label);
    node.addEventListener("mousemove", function (e) { showTip(html, e, node); });
    node.addEventListener("mouseenter", function () { if (chart) chart.classList.add("is-hovering"); });
    node.addEventListener("mouseleave", function () { hideTip(); if (chart) chart.classList.remove("is-hovering"); });
    node.addEventListener("focus", function (e) { showTip(html, e, node); if (chart) chart.classList.add("is-hovering"); });
    node.addEventListener("blur", function () { hideTip(); if (chart) chart.classList.remove("is-hovering"); });
  }
  function sw(color, hatched) {
    return '<i style="display:inline-block;width:10px;height:10px;border-radius:2px;background:' +
      (hatched ? "repeating-linear-gradient(45deg," + color + " 0 2px,transparent 2px 4px);outline:1px solid " + color : color) + '"></i>';
  }
  window.addEventListener("scroll", hideTip, { passive: true });

  /* ---------------- hero illustration ---------------- */
  function drawHero() {
    var s = document.getElementById("heroWindow"); if (!s) return;
    var base = 236, k = 2.5, x0 = 22, bw = 40, gap = 14;
    var vals = [52, 47, 51, null, 66, 73, 69];
    var labels = ["D−3", "D−2", "D−1", "Post", "D+1", "D+2", "D+3"];
    var g = el("g", null, s);
    el("line", { x1: 10, x2: 400, y1: base, y2: base, stroke: C.divider }, g);
    vals.forEach(function (v, i) {
      var x = x0 + i * (bw + gap);
      if (v == null) {
        var pat = hatch(s, "heroHatch", C.unclear);
        el("rect", { x: x, y: base - 150, width: bw, height: 150, rx: 6, fill: pat, opacity: 0.55 }, g);
        el("text", { x: x + bw / 2, y: base - 160, "text-anchor": "middle", fill: C.muted, "font-size": 11 }, g, "excluded");
        // post marker
        el("circle", { cx: x + bw / 2, cy: 44, r: 13, fill: C.canvas, stroke: C.accent, "stroke-width": 2 }, g);
        el("path", { d: "M" + (x + bw / 2 - 4) + ",38 L" + (x + bw / 2 + 6) + ",44 L" + (x + bw / 2 - 4) + ",50 Z", fill: C.accent }, g);
        el("line", { x1: x + bw / 2, x2: x + bw / 2, y1: 57, y2: base - 168, stroke: C.accent, "stroke-dasharray": "2 4" }, g);
      } else {
        var h = v * k;
        var r = el("path", { d: roundedBarV(x, base - h, bw, h, 5), fill: i < 3 ? C.focus : C.feat, "fill-opacity": i < 3 ? 0.75 : 1, class: "hbar" }, g);
        r.style.transformOrigin = (x + bw / 2) + "px " + base + "px";
      }
      el("text", { x: x + bw / 2, y: base + 20, "text-anchor": "middle", fill: C.muted, "font-size": 12 }, g, labels[i]);
    });
    var preY = base - 50 * k, postY = base - 69.3 * k, typY = base - 56 * k;
    var xPre1 = x0, xPre2 = x0 + 3 * (bw + gap) - gap, xPost1 = x0 + 4 * (bw + gap), xPost2 = x0 + 7 * (bw + gap) - gap;
    el("line", { x1: xPre1, x2: xPre2, y1: preY, y2: preY, stroke: C.text, "stroke-width": 2, "stroke-dasharray": "5 4" }, g);
    el("line", { x1: xPost1, x2: xPost2, y1: postY, y2: postY, stroke: C.text, "stroke-width": 2 }, g);
    el("line", { x1: xPost1, x2: xPost2, y1: typY, y2: typY, stroke: C.warn, "stroke-width": 2, "stroke-dasharray": "3 3" }, g);
    el("text", { x: xPre1, y: preY - 10, fill: C.text, "font-size": 12, "font-weight": 600 }, g, "before");
    el("text", { x: xPost2, y: postY - 10, fill: C.text, "font-size": 12, "font-weight": 600, "text-anchor": "end" }, g, "after");
    // legend for the typical line
    el("line", { x1: 12, x2: 34, y1: 18, y2: 18, stroke: C.warn, "stroke-width": 2, "stroke-dasharray": "3 3" }, g);
    el("text", { x: 40, y: 22, fill: C.muted, "font-size": 11.5 }, g, "typical growth for this song");
    // bracket for adjusted growth
    var bx = xPost2 + 8;
    el("path", { d: "M" + bx + "," + postY + " h6 V" + typY + " h-6", fill: "none", stroke: C.accent, "stroke-width": 2 }, g);
    el("text", { x: bx + 12, y: (postY + typY) / 2 - 2, fill: C.accent, "font-size": 11, "font-weight": 700 }, g, "adjusted");
    el("text", { x: bx + 12, y: (postY + typY) / 2 + 11, fill: C.accent, "font-size": 11, "font-weight": 700 }, g, "growth");
    if (!reduceMotion) {
      s.querySelectorAll(".hbar").forEach(function (b, i) {
        b.style.transform = "scaleY(0)"; b.style.transition = "transform .9s cubic-bezier(.2,.8,.2,1) " + (i * 0.08) + "s";
      });
      requestAnimationFrame(function () { requestAnimationFrame(function () {
        s.querySelectorAll(".hbar").forEach(function (b) { b.style.transform = "scaleY(1)"; });
      }); });
    }
  }

  /* ---------------- chart A: creator mix ---------------- */
  var MIX = [
    { name: "Artist-owned", total: 132, v: [[106, 80.3], [21, 15.9], [5, 3.8]] },
    { name: "Third-party", total: 159, v: [[44, 27.7], [29, 18.2], [86, 54.1]] }
  ];
  function drawMix(box) {
    var narrow = box.clientWidth < 520;
    var legendRows = box.clientWidth < 440 ? 2 : 1;
    var rowH = 44, top = 30 + (legendRows - 1) * 20, h = top + MIX.length * (rowH + 46) - 10;
    var o = svgFor(box, h), s = o.svg, w = o.w;
    // legend (wraps to a second line on narrow screens)
    var lx = 0, ly = 0;
    CLASSES.forEach(function (c) {
      var probe = el("text", { x: -999, y: -999, "font-size": 12.5 }, s, c.name), tw = textW(probe, c.name.length * 7.2); s.removeChild(probe);
      if (lx + 18 + tw > w) { lx = 0; ly += 20; }
      el("rect", { x: lx, y: 2 + ly, width: 12, height: 12, rx: 3, fill: c.color }, s);
      el("text", { x: lx + 18, y: 12.5 + ly, fill: C.muted, "font-size": 12.5 }, s, c.name);
      lx += 18 + tw + 18;
    });
    MIX.forEach(function (row, r) {
      var y = top + r * (rowH + 46) + 20;
      el("text", { x: 0, y: y - 8, fill: C.text, "font-size": 14, "font-weight": 600 }, s, row.name);
      el("text", { x: w, y: y - 8, fill: C.muted, "font-size": 12.5, "text-anchor": "end" }, s, row.total + " posts");
      var x = 0;
      row.v.forEach(function (cell, i) {
        var sw_ = (w - 4) * cell[1] / 100;
        var g = el("g", null, s);
        el("path", { class: "mark__shape", d: roundedBarH(x, y, Math.max(sw_, 1), rowH, 5, i === 0, i === 2), fill: CLASSES[i].color }, g);
        if (sw_ > (narrow ? 46 : 120)) {
          el("text", { x: x + 10, y: y + rowH / 2 + 5, fill: C.ink, "font-size": 13.5, "font-weight": 700 }, g,
            (narrow || sw_ < 170 ? "" : CLASSES[i].name + "  ") + cell[1].toFixed(1) + "%");
        } else if (sw_ > 46) {
          el("text", { x: x + 8, y: y + rowH / 2 + 5, fill: C.ink, "font-size": 13, "font-weight": 700 }, g, cell[1].toFixed(1) + "%");
        }
        interactive(g, "<b>" + row.name + " · " + CLASSES[i].name + "</b>" + cell[0] + " of " + row.total + " posts (" + cell[1].toFixed(1) + "%)",
          row.name + ", " + CLASSES[i].name + ": " + cell[0] + " posts, " + cell[1].toFixed(1) + " percent", box);
        x += sw_ + 2;
      });
    });
  }

  /* ---------------- chart B1: pooled ---------------- */
  var POOLED = [[8.0, 54], [15.5, 25], [6.5, 46]];
  function hBars(box, rows, opts) {
    var narrow = box.clientWidth < 460;
    var labelW = narrow ? 112 : 136, valW = 96, rowH = 30, gap = 10;
    var h = rows.length * (rowH + gap);
    var o = svgFor(box, h), s = o.svg, w = o.w;
    var plotW = w - labelW - valW;
    rows.forEach(function (r, i) {
      var y = i * (rowH + gap);
      var g = el("g", null, s);
      el("text", { x: 0, y: y + rowH / 2 + 5, fill: C.text, "font-size": narrow ? 12.5 : 13.5 }, g, r.label);
      var bw = plotW * r.value / opts.max;
      if (r.value > 0) el("path", { class: "mark__shape", d: roundedBarH(labelW, y + 3, Math.max(bw, 2), rowH - 6, 4, false, true), fill: r.color }, g);
      else el("rect", { class: "mark__shape", x: labelW, y: y + 3, width: 3, height: rowH - 6, fill: r.color }, g);
      var vt = el("text", { x: labelW + bw + 8, y: y + rowH / 2 + 5, fill: C.text, "font-size": 13.5, "font-weight": 700 }, g, r.valueLabel);
      el("text", { x: labelW + bw + 8 + textW(vt, r.valueLabel.length * 9) + 6, y: y + rowH / 2 + 5, fill: C.muted, "font-size": 12 }, g, "n " + r.n);
      el("rect", { x: 0, y: y, width: w, height: rowH, fill: "transparent" }, g);
      interactive(g, r.tip, r.aria, box);
    });
    el("line", { x1: labelW, x2: labelW, y1: -2, y2: h - gap + 2, stroke: C.divider }, s);
  }
  function drawPooled(box) {
    hBars(box, POOLED.map(function (p, i) {
      return { label: CLASSES[i].name, value: p[0], n: p[1], color: CLASSES[i].color, valueLabel: pct(p[0]),
        tip: "<b>" + CLASSES[i].name + " (pooled)</b>Median adjusted growth " + pct(p[0]) + "<br>n = " + p[1] + " matched primary events",
        aria: CLASSES[i].name + " pooled: " + pct(p[0]) + ", n " + p[1] };
    }), { max: 22 });
  }

  /* ---------------- chart B2: robustness lollipop ---------------- */
  var ROBUST = [
    ["Pooled", 15.5, 25, "ref"], ["Core cohort only", 15.5, 23, "holds"], ["Two-day window", 13.6, 27, "holds"],
    ["Excl. launch week", 15.5, 25, "holds"], ["Strict benchmark", 13.8, 9, "sparse"], ["Momentum-matched", 12.5, 12, "sparse"],
    ["Discovery cohort", 3.5, 7, "fails"], ["Isolated events", 6.4, 6, "fails"]
  ];
  var STATUS = { ref: "Reference", holds: "Holds", sparse: "Sparse", fails: "Fails" };
  function drawRobust(box) {
    var narrow = box.clientWidth < 520;
    var labelW = narrow ? 0 : 146, rightW = narrow ? 108 : 168, rowH = narrow ? 44 : 30, top = 22;
    var h = top + ROBUST.length * rowH + 6;
    var o = svgFor(box, h), s = o.svg, w = o.w;
    var plotW = w - labelW - rightW - (narrow ? 8 : 0), max = 20;
    var X = function (v) { return labelW + 4 + (plotW - 8) * v / max; };
    [0, 5, 10, 15, 20].forEach(function (t) {
      el("line", { x1: X(t), x2: X(t), y1: top - 6, y2: h - 4, stroke: C.divider, "stroke-opacity": t === 0 ? 1 : 0.45 }, s);
      el("text", { x: X(t), y: 10, fill: C.muted, "font-size": 11, "text-anchor": "middle" }, s, (t ? "+" : "") + t + "%");
    });
    el("line", { x1: X(15.5), x2: X(15.5), y1: top - 6, y2: h - 4, stroke: C.text, "stroke-dasharray": "4 4", "stroke-opacity": 0.6 }, s);
    ROBUST.forEach(function (r, i) {
      var rowTop = top + i * rowH, st = r[3];
      var y = narrow ? rowTop + 31 : rowTop + rowH / 2;
      var g = el("g", null, s);
      el("rect", { x: 0, y: rowTop, width: w, height: rowH - 2, fill: st === "fails" ? "rgba(242,169,154,0.07)" : "transparent", rx: 6 }, g);
      el("text", { x: 4, y: narrow ? rowTop + 15 : y + 4.5, fill: st === "fails" ? C.fail : C.text, "font-size": narrow ? 12.5 : 13, "font-weight": st === "ref" ? 700 : 400 }, g, r[0]);
      el("line", { x1: X(0), x2: X(r[1]), y1: y, y2: y, stroke: st === "fails" ? C.fail : C.feat, "stroke-width": 2, "stroke-opacity": 0.7 }, g);
      var filled = st === "ref" || st === "holds";
      el("circle", { class: "mark__shape", cx: X(r[1]), cy: y, r: 6.5, fill: st === "ref" ? C.text : filled ? C.feat : C.surface,
        stroke: st === "fails" ? C.fail : st === "ref" ? C.text : C.feat, "stroke-width": 2 }, g);
      el("text", { x: w - rightW + 10, y: y + 4.5, fill: C.text, "font-size": 12.5, "font-weight": 700 }, g, pct(r[1]));
      el("text", { x: w - rightW + (narrow ? 60 : 66), y: y + 4.5, fill: st === "fails" ? C.fail : C.muted, "font-size": 11.5, "font-weight": st === "fails" ? 700 : 400 }, g,
        (st === "fails" ? "✕ " : "") + (narrow ? "n " + r[2] : STATUS[st] + " · n " + r[2]));
      interactive(g, "<b>" + r[0] + "</b>Music-featured median adjusted growth " + pct(r[1]) + "<br>n = " + r[2] + " · " + STATUS[st] +
        (st === "sparse" ? " (n too small to judge)" : ""), r[0] + ": " + pct(r[1]) + ", n " + r[2] + ", " + STATUS[st], box);
    });
  }

  /* ---------------- chart C: creator x class ---------------- */
  var CREATOR = {
    own: { name: "Artist-owned", v: [[11.3, 31, 43], [38.0, 10, 13], [4.6, 5, 5]] },
    third: { name: "Third-party", v: [[5.7, 23, 24], [3.5, 15, 20], [7.0, 41, 54]] }
  };
  var BEAT = { own: [null, "9 of 10", null], third: [null, "8 of 15", null] };
  var seriesOn = { own: true, third: true };
  function drawCreator(box) {
    var narrow = box.clientWidth < 460;
    var h = 300, top = 24, bottom = 64, left = 40;
    var o = svgFor(box, h), s = o.svg, w = o.w;
    var plotH = h - top - bottom, plotW = w - left - 4, max = 40;
    var Y = function (v) { return top + plotH * (1 - v / max); };
    [0, 10, 20, 30, 40].forEach(function (t) {
      el("line", { x1: left, x2: w, y1: Y(t), y2: Y(t), stroke: C.divider, "stroke-opacity": t === 0 ? 1 : 0.4 }, s);
      el("text", { x: left - 8, y: Y(t) + 4, fill: C.muted, "font-size": 11, "text-anchor": "end" }, s, (t ? "+" : "") + t + "%");
    });
    var keys = ["own", "third"].filter(function (k) { return seriesOn[k]; });
    var gw = plotW / 3, inner = Math.min(gw * 0.78, 190), bw = keys.length ? Math.min((inner - 8 * (keys.length - 1)) / keys.length, 72) : 0;
    CLASSES.forEach(function (c, ci) {
      var gx = left + gw * ci + gw / 2;
      var tot = keys.length * bw + (keys.length - 1) * 8;
      el("text", { x: gx, y: h - bottom + 40, fill: C.text, "font-size": narrow ? 11.5 : 13, "font-weight": 600, "text-anchor": "middle" }, s,
        narrow ? ["Focused", "Featured", "Background"][ci] : c.name);
      keys.forEach(function (k, ki) {
        var d = CREATOR[k].v[ci], x = gx - tot / 2 + ki * (bw + 8);
        var g = el("g", null, s);
        var fill = k === "own" ? c.color : hatch(s, "h-" + c.key, c.color);
        el("path", { class: "mark__shape", d: roundedBarV(x, Y(d[0]), bw, Y(0) - Y(d[0]), 4), fill: fill, stroke: k === "third" ? c.color : "none", "stroke-width": k === "third" ? 1.5 : 0 }, g);
        el("text", { x: x + bw / 2, y: Y(d[0]) - 7, fill: C.text, "font-size": narrow ? 11.5 : 13, "font-weight": 700, "text-anchor": "middle" }, g, pct(d[0]));
        var small = d[1] < 10;
        el("text", { x: x + bw / 2, y: Y(0) + 16, fill: small ? C.warn : C.muted, "font-size": 11, "text-anchor": "middle", "font-weight": small ? 700 : 400 }, g, "n " + d[1] + (small ? "*" : ""));
        el("rect", { x: x - 3, y: top, width: bw + 6, height: plotH + 20, fill: "transparent" }, g);
        var beat = BEAT[k][ci];
        interactive(g, "<b>" + sw(c.color, k === "third") + " " + CREATOR[k].name + " · " + c.name + "</b>Median adjusted growth " + pct(d[0]) +
          "<br>n = " + d[1] + " matched of " + d[2] + " primary events" + (beat ? "<br>" + beat + " beat their benchmark" : "") +
          (ci === 1 && k === "own" ? "<br>From 5 artists (13 primary events, 6 artists)" : "") + (small ? "<br><span style='color:" + C.warn + "'>Small sample (n &lt; 10)</span>" : ""),
          CREATOR[k].name + ", " + c.name + ": " + pct(d[0]) + ", n " + d[1] + (small ? ", small sample" : ""), box);
      });
    });
    el("text", { x: w, y: h - 4, fill: C.muted, "font-size": 10.5, "text-anchor": "end" }, s, "* n < 10: read with caution");
  }
  document.querySelectorAll(".toggle__btn").forEach(function (b) {
    b.addEventListener("click", function () {
      var k = b.getAttribute("data-series");
      var other = k === "own" ? "third" : "own";
      if (seriesOn[k] && !seriesOn[other]) return; // keep at least one series
      seriesOn[k] = !seriesOn[k];
      b.setAttribute("aria-pressed", seriesOn[k]); b.classList.toggle("is-on", seriesOn[k]);
      drawCreator(document.getElementById("chartCreator"));
    });
  });

  /* ---------------- chart D: correlations ---------------- */
  var CORR = [
    ["Views × music-comment share", -0.172, 165, false], ["Within Music-featured posts", -0.563, 31, true],
    ["Views × adjusted growth", 0.217, 125, false], ["Music share × adjusted growth", 0.127, 121, false]
  ];
  function drawCorr(box) {
    var rowH = 50, h = CORR.length * rowH + 22;
    var o = svgFor(box, h), s = o.svg, w = o.w;
    var mid = w / 2, half = w / 2 - 46;
    var X = function (v) { return mid + half * v; };
    [-1, -0.5, 0, 0.5, 1].forEach(function (t) {
      el("line", { x1: X(t), x2: X(t), y1: 0, y2: h - 20, stroke: C.divider, "stroke-opacity": t === 0 ? 1 : 0.35 }, s);
      el("text", { x: X(t), y: h - 4, fill: C.muted, "font-size": 11, "text-anchor": "middle" }, s, t === 0 ? "0" : (t > 0 ? "+" : "−") + Math.abs(t));
    });
    CORR.forEach(function (r, i) {
      var y = i * rowH, g = el("g", null, s);
      el("text", { x: 0, y: y + 14, fill: C.text, "font-size": 12.5 }, g, r[0]);
      el("text", { x: w, y: y + 14, fill: C.muted, "font-size": 11.5, "text-anchor": "end" }, g, "n " + r[2]);
      var x1 = Math.min(X(0), X(r[1])), bw = Math.abs(X(r[1]) - X(0));
      el("path", { class: "mark__shape", d: roundedBarH(x1, y + 22, bw, 16, 4, r[1] < 0, r[1] > 0), fill: r[3] ? C.feat : C.unclear }, g);
      el("text", { x: r[1] < 0 ? x1 - 6 : x1 + bw + 6, y: y + 34.5, fill: C.text, "font-size": 12.5, "font-weight": 700, "text-anchor": r[1] < 0 ? "end" : "start" }, g,
        "ρ " + (r[1] < 0 ? "−" : "") + Math.abs(r[1]).toFixed(3));
      el("rect", { x: 0, y: y, width: w, height: rowH - 4, fill: "transparent" }, g);
      interactive(g, "<b>" + r[0] + "</b>Spearman ρ = " + (r[1] < 0 ? "−" : "") + Math.abs(r[1]).toFixed(3) + "<br>n = " + r[2],
        r[0] + ": rho " + r[1] + ", n " + r[2], box);
    });
  }

  /* ---------------- chart D: music-comment share ---------------- */
  var SHARE = [[49.1, 74], [13.3, 31], [0.0, 60]];
  function drawShare(box) {
    hBars(box, SHARE.map(function (p, i) {
      return { label: CLASSES[i].name, value: p[0], n: p[1], color: CLASSES[i].color, valueLabel: p[0].toFixed(1) + "%",
        tip: "<b>" + CLASSES[i].name + "</b>Median share of sampled comments about the music: " + p[0].toFixed(1) + "%<br>n = " + p[1] + " posts" +
          (p[0] === 0 ? "<br>A true zero: most of these posts had no music comments." : ""),
        aria: CLASSES[i].name + ": " + p[0].toFixed(1) + " percent, n " + p[1] };
    }), { max: 60 });
  }

  /* ---------------- heat grid ---------------- */
  var HEAT = [
    ["Low", [[4.9, 20, null], [7.9, 21, null]]],
    ["Mid", [[7.0, 23, null], [30.0, 17, "94%"]]],
    ["High", [[11.4, 33, null], [86.6, 7, "100%"]]]
  ];
  function mix(a, b, t) {
    var pa = [1, 3, 5].map(function (i) { return parseInt(a.substr(i, 2), 16); });
    var pb = [1, 3, 5].map(function (i) { return parseInt(b.substr(i, 2), 16); });
    return "rgb(" + pa.map(function (v, i) { return Math.round(v + (pb[i] - v) * t); }).join(",") + ")";
  }
  function drawHeat() {
    var g = document.getElementById("heatGrid"); if (!g) return;
    g.innerHTML = "";
    function add(cls, html, role) { var d = document.createElement("div"); d.className = cls; d.innerHTML = html; if (role) d.setAttribute("role", role); g.appendChild(d); return d; }
    var hr = document.createElement("div"); hr.setAttribute("role", "row"); hr.style.display = "contents"; g.appendChild(hr);
    [["Reach", ""], ["Music talk &lt; 25%", ""], ["Music talk ≥ 25%", ""]].forEach(function (h) {
      var d = document.createElement("div"); d.className = "heat__h"; d.setAttribute("role", "columnheader"); d.innerHTML = h[0]; hr.appendChild(d);
    });
    HEAT.forEach(function (row) {
      var r = document.createElement("div"); r.setAttribute("role", "row"); r.style.display = "contents"; g.appendChild(r);
      var rh = document.createElement("div"); rh.className = "heat__r"; rh.setAttribute("role", "rowheader"); rh.textContent = row[0]; r.appendChild(rh);
      row[1].forEach(function (c, ci) {
        var t = Math.sqrt(c[0] / 86.6);
        var cell = document.createElement("div");
        var warn = c[1] < 10;
        cell.className = "heat__c" + (warn ? " heat__c--warn" : "");
        cell.setAttribute("role", "cell"); cell.tabIndex = 0;
        cell.style.background = mix("#203046", C.feat, Math.max(0.06, t));
        cell.style.color = t > 0.5 ? C.ink : C.text;
        cell.innerHTML = '<span class="heat__v">' + pct(c[0]) + '</span><span class="heat__n">n ' + c[1] + (c[2] ? " · " + c[2] + " beat" : "") + "</span>" +
          (warn ? '<span class="heat__badge">n &lt; 10</span>' : "");
        cell.setAttribute("aria-label", row[0] + " reach, music talk " + (ci ? "25% or more" : "under 25%") + ": " + pct(c[0]) + ", n " + c[1] + (warn ? ", small sample under 10" : ""));
        var html = "<b>" + row[0] + " reach · music talk " + (ci ? "≥ 25%" : "&lt; 25%") + "</b>Median adjusted growth " + pct(c[0]) + "<br>n = " + c[1] + " events" +
          (c[2] ? "<br>" + c[2] + " beat their benchmark" : "") + (warn ? "<br><span style='color:" + C.warn + "'>Fewer than 10 events: treat as a lead, not a result.</span>" : "");
        cell.addEventListener("mousemove", function (e) { showTip(html, e, cell); });
        cell.addEventListener("mouseleave", hideTip);
        cell.addEventListener("focus", function (e) { showTip(html, e, cell); });
        cell.addEventListener("blur", hideTip);
        r.appendChild(cell);
      });
    });
  }

  /* ---------------- final label sources bar ---------------- */
  function drawSources() {
    var b = document.getElementById("sourcesBar"); if (!b) return;
    [["AI model", 242, C.accent], ["Human audit or ruling", 36, C.muted], ["H10 rule", 13, C.warn], ["Out of scope", 27, "#4a5a70"]].forEach(function (s) {
      var sp = document.createElement("span");
      sp.style.flex = s[1]; sp.style.background = s[2]; sp.title = s[0] + ": " + s[1];
      b.appendChild(sp);
    });
  }

  /* ---------------- render + resize ---------------- */
  var CHARTS = { mix: drawMix, pooled: drawPooled, robust: drawRobust, creator: drawCreator, corr: drawCorr, share: drawShare };
  function renderAll() {
    document.querySelectorAll("[data-chart]").forEach(function (box) {
      var fn = CHARTS[box.getAttribute("data-chart")];
      if (fn) { try { fn(box); } catch (e) { box.innerHTML = '<p class="small muted">Chart unavailable; see the table below.</p>'; } }
    });
  }
  drawHero(); drawHeat(); drawSources(); renderAll();
  var lastW = window.innerWidth, rt;
  window.addEventListener("resize", function () {
    clearTimeout(rt);
    rt = setTimeout(function () { if (Math.abs(window.innerWidth - lastW) > 4) { lastW = window.innerWidth; renderAll(); } }, 150);
  });

  /* ---------------- nav ---------------- */
  var nav = document.querySelector(".nav"), toggle = document.querySelector(".nav__toggle");
  toggle.addEventListener("click", function () {
    var open = nav.classList.toggle("is-open"); toggle.setAttribute("aria-expanded", open);
  });
  document.querySelectorAll(".nav__links a").forEach(function (a) {
    a.addEventListener("click", function () { nav.classList.remove("is-open"); toggle.setAttribute("aria-expanded", "false"); });
  });
  var bar = document.querySelector(".progress span");
  var links = Array.prototype.slice.call(document.querySelectorAll(".nav__links a"));
  var secs = links.map(function (a) { return document.querySelector(a.getAttribute("href")); });
  function onScroll() {
    var st = window.scrollY, max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.width = (max > 0 ? (st / max) * 100 : 0) + "%";
    var cur = -1;
    secs.forEach(function (s, i) { if (s && s.getBoundingClientRect().top < 120) cur = i; });
    links.forEach(function (a, i) { a.classList.toggle("is-active", i === cur); if (i === cur) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
  }
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();

  /* ---------------- count-up stats ---------------- */
  var nums = document.querySelectorAll("[data-count]");
  function fmt(n) { return Math.round(n).toLocaleString("en-US"); }
  if (!reduceMotion && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var n = e.target, target = +n.getAttribute("data-count"), t0 = performance.now();
        (function step(t) {
          var p = Math.min(1, (t - t0) / 1100), ease = 1 - Math.pow(1 - p, 3);
          n.textContent = fmt(target * ease);
          if (p < 1) requestAnimationFrame(step); else n.textContent = fmt(target);
        })(t0);
        io.unobserve(n);
      });
    }, { threshold: 0.6 });
    nums.forEach(function (n) { io.observe(n); });
  }

  /* ---------------- reveal on scroll ---------------- */
  if (!reduceMotion && "IntersectionObserver" in window) {
    var targets = document.querySelectorAll(".card, .finding, .mcard, .timeline__step, .vignette__item, .gallery, .selection");
    var ro = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("is-in"); ro.unobserve(e.target); } });
    }, { threshold: 0.08, rootMargin: "0px 0px -40px 0px" });
    targets.forEach(function (t) { t.classList.add("reveal"); ro.observe(t); });
  }

  /* ---------------- Power BI gallery ---------------- */
  var PAGES = [
    { name: "01 Overview", alt: "Power BI report page 01, Overview: headline scope cards and the class mix.",
      cap: "Headline scope (37 artists, 318 sampled posts, 291 classified videos, 2,892 track-days, 159 primary and 125 matched events), the class mix and the exploratory comparison." },
    { name: "02 Track Explorer", alt: "Power BI report page 02, Track Explorer: one song's daily Spotify streams with TikTok events marked by class.",
      cap: "Pick any of the 37 songs to see its daily streams, with each sampled TikTok event marked by content class and its benchmark details below. Song and account names are masked in this image." },
    { name: "03 Content & Creator", alt: "Power BI report page 03, Content and Creator: class mix by creator and median adjusted growth by class and creator.",
      cap: "Class mix by creator type and the exploratory artist-owned Music-featured comparison, with sample sizes beside every value." },
    { name: "04 Reach & Discussion", alt: "Power BI report page 04, Reach and Discussion: music-comment share by class and the reach by discussion grid.",
      cap: "Views against music-comment share, median share by class, and the reach × discussion grid with its small-sample warning." },
    { name: "05 Methods & Validation", alt: "Power BI report page 05, Methods and Validation: benchmark definition, audit agreement and robustness checks.",
      cap: "How the benchmark works, original AI vs human agreement on audited posts, the robustness checks and the regression estimates." }
  ];
  var tabs = Array.prototype.slice.call(document.querySelectorAll(".gallery__tabs [role=tab]"));
  var img = document.getElementById("pbiImg"), link = document.getElementById("pbiLink"), cap = document.getElementById("pbiCaption");
  var frame = document.querySelector(".gallery__frame"), panel = document.getElementById("panel-pbi");
  function select(i, focus) {
    tabs.forEach(function (t, j) { t.setAttribute("aria-selected", j === i); t.tabIndex = j === i ? 0 : -1; });
    if (focus) tabs[i].focus();
    panel.setAttribute("aria-labelledby", tabs[i].id);
    var src = "assets/page" + (i + 1) + ".png";
    frame.classList.add("is-swapping");
    var pre = new Image();
    pre.onload = pre.onerror = function () {
      img.src = src; img.alt = PAGES[i].alt; link.href = src; cap.textContent = PAGES[i].cap;
      frame.classList.remove("is-swapping");
    };
    pre.src = src;
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { select(i); });
    t.addEventListener("keydown", function (e) {
      var k = e.key, n = tabs.length, j = null;
      if (k === "ArrowDown" || k === "ArrowRight") j = (i + 1) % n;
      if (k === "ArrowUp" || k === "ArrowLeft") j = (i - 1 + n) % n;
      if (k === "Home") j = 0; if (k === "End") j = n - 1;
      if (j != null) { e.preventDefault(); select(j, true); }
    });
  });

  /* ---------------- placeholder links ---------------- */
  document.querySelectorAll("[data-placeholder]").forEach(function (a) {
    a.addEventListener("click", function (e) {
      if (a.getAttribute("href").indexOf("placeholder") === -1) return;
      e.preventDefault();
      var old = a.getAttribute("data-label") || a.firstChild.textContent;
      a.setAttribute("data-label", old);
      a.firstChild.textContent = "Link coming soon ";
      setTimeout(function () { a.firstChild.textContent = old; }, 1800);
    });
  });
})();
