(function () {
  var cfg = window.STUDY_EXPLORER_CONFIG;
  if (!cfg) return;

  var SVG = "http://www.w3.org/2000/svg";
  var records = [];
  var meta = null;
  var sortKey = cfg.defaultSortKey || (cfg.columns && cfg.columns[0] ? cfg.columns[0][0] : "id");
  var sortDir = cfg.defaultSortDir || 1;
  var summary = document.getElementById("summary");
  var views = document.getElementById("views");
  var filtersForm = document.getElementById("filters");
  var sheetRows = [];
  var sheetReady = false;

  function svgEl(name, attrs) {
    var node = document.createElementNS(SVG, name);
    Object.keys(attrs).forEach(function (key) {
      node.setAttribute(key, attrs[key]);
    });
    return node;
  }

  function text(parent, value, attrs) {
    var node = svgEl("text", attrs);
    node.textContent = value;
    parent.appendChild(node);
    return node;
  }

  function clear(node) {
    if (!node) return;
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  function formatPct(value, digits) {
    if (value == null || isNaN(value)) return "—";
    var d = digits === undefined ? 1 : digits;
    var factor = Math.pow(10, d);
    var rounded = Math.round(value * factor) / factor;
    return rounded.toFixed(d).replace(/\.0+$/, "") + "%";
  }

  function formatNum(value, digits) {
    if (value == null || isNaN(value)) return "—";
    var d = digits === undefined ? 2 : digits;
    var factor = Math.pow(10, d);
    var rounded = Math.round(value * factor) / factor;
    return rounded.toFixed(d).replace(/(\.\d*?[1-9])0+$/, "$1").replace(/\.0+$/, "");
  }

  function numericValues(rows, getter) {
    var vals = [];
    rows.forEach(function (r) {
      var v = typeof getter === "function" ? getter(r) : r[getter];
      if (v != null && v !== "" && !isNaN(Number(v))) vals.push(Number(v));
    });
    return vals;
  }

  function meanOf(rows, getter) {
    var vals = numericValues(rows, getter);
    if (!vals.length) return null;
    var sum = vals.reduce(function (a, b) { return a + b; }, 0);
    return sum / vals.length;
  }

  function statsOf(rows, getter) {
    var vals = numericValues(rows, getter);
    if (!vals.length) return null;
    var n = vals.length;
    var mean = vals.reduce(function (a, b) { return a + b; }, 0) / n;
    if (n < 2) return { n: n, mean: mean, lo: mean, hi: mean };
    var ss = 0;
    vals.forEach(function (v) { ss += (v - mean) * (v - mean); });
    var se = Math.sqrt(ss / (n - 1)) / Math.sqrt(n);
    return { n: n, mean: mean, lo: mean - 1.96 * se, hi: mean + 1.96 * se };
  }

  function countValid(rows, getter) {
    var n = 0;
    rows.forEach(function (r) {
      var v = typeof getter === "function" ? getter(r) : r[getter];
      if (v != null && v !== "" && !isNaN(Number(v))) n += 1;
    });
    return n;
  }

  function buildTable(headers, tableRows) {
    var tableNode = document.createElement("table");
    tableNode.className = "chart-table";
    var head = document.createElement("thead");
    var headRow = document.createElement("tr");
    headers.forEach(function (header) {
      var cell = document.createElement("th");
      cell.scope = "col";
      cell.textContent = header;
      headRow.appendChild(cell);
    });
    head.appendChild(headRow);
    tableNode.appendChild(head);
    var body = document.createElement("tbody");
    tableRows.forEach(function (record) {
      var row = document.createElement("tr");
      record.forEach(function (value) {
        var cell = document.createElement("td");
        cell.textContent = value;
        row.appendChild(cell);
      });
      body.appendChild(row);
    });
    tableNode.appendChild(body);
    var wrap = document.createElement("div");
    wrap.className = "chart-scroll";
    wrap.appendChild(tableNode);
    return wrap;
  }

  /*
   * Renders a clean single-series or grouped-series SVG bar chart + companion table.
   * spec: {
   *   hostId, tableHostId,
   *   yMax: 100 (default), yTicks: [0,25,50,75,100], yUnit: "%" | "", referenceLine: number|null,
   *   series: [{ key, label, color }],
   *   groups: [{ lines: ["Line 1", "Line 2"], values: { [seriesKey]: number|null }, tableRow: [...] }],
   *   tableHeaders: [...]
   * }
   */
  function renderBarChart(spec) {
    var host = document.getElementById(spec.hostId);
    var tableHost = document.getElementById(spec.tableHostId);
    clear(host);
    clear(tableHost);
    if (!host || !spec.groups || !spec.groups.length) return;

    var series = spec.series || [{ key: "val", label: "", color: "#2f6b4a" }];
    var hasLegend = series.length > 1 || Boolean(spec.showLegend);
    var width = 760;
    var height = hasLegend ? 352 : 322;
    var margin = {
      top: hasLegend ? 48 : 28,
      right: 18,
      bottom: 74,
      left: 54
    };
    var plotWidth = width - margin.left - margin.right;
    var plotHeight = height - margin.top - margin.bottom;
    var yMax = spec.yMax || 100;
    var yMin = spec.yMin || 0;
    var ySpan = yMax - yMin || 1;
    var ticks = spec.yTicks || [0, 25, 50, 75, 100];
    var unit = spec.yUnit !== undefined ? spec.yUnit : "%";
    var digits = spec.valueDigits !== undefined ? spec.valueDigits : (unit === "%" ? 1 : 2);

    var svg = svgEl("svg", {
      class: "plot",
      viewBox: "0 0 " + width + " " + height,
      role: "img",
      "aria-hidden": "true"
    });

    if (hasLegend) {
      var cursorX = margin.left;
      series.forEach(function (s) {
        svg.appendChild(svgEl("rect", {
          x: cursorX,
          y: 10,
          width: 14,
          height: 14,
          rx: "3.5",
          fill: s.color
        }));
        text(svg, s.label, {
          x: cursorX + 20,
          y: 22,
          "font-size": "12.5",
          "font-weight": "600",
          fill: "#1c1a17",
          "font-family": "Source Sans 3, Helvetica, sans-serif"
        });
        cursorX += Math.max(115, s.label.length * 7.4 + 38);
      });
    }

    ticks.forEach(function (tick) {
      var y = margin.top + plotHeight - ((tick - yMin) / ySpan) * plotHeight;
      var isRef = spec.referenceLine != null && Math.abs(tick - spec.referenceLine) < 0.001;
      svg.appendChild(svgEl("line", {
        x1: margin.left,
        x2: width - margin.right,
        y1: y,
        y2: y,
        stroke: isRef ? "rgba(28, 26, 23, 0.28)" : "rgba(28, 26, 23, 0.11)",
        "stroke-dasharray": isRef ? "5 4" : "none",
        "stroke-width": "1"
      }));
      text(svg, formatNum(tick, unit === "%" ? 0 : 1) + unit, {
        x: margin.left - 10,
        y: y + 4,
        "text-anchor": "end",
        "font-size": "12.5",
        fill: "#5e584f",
        "font-family": "Source Sans 3, Helvetica, sans-serif"
      });
    });

    if (spec.referenceLine != null && ticks.indexOf(spec.referenceLine) === -1) {
      var ry = margin.top + plotHeight - ((spec.referenceLine - yMin) / ySpan) * plotHeight;
      svg.appendChild(svgEl("line", {
        x1: margin.left,
        x2: width - margin.right,
        y1: ry,
        y2: ry,
        stroke: "rgba(28, 26, 23, 0.28)",
        "stroke-dasharray": "5 4",
        "stroke-width": "1"
      }));
    }

    var groupCount = spec.groups.length;
    var slot = plotWidth / groupCount;
    var clusterWidth = Math.min(series.length * 46, slot * 0.74);
    var gap = series.length > 1 ? 5 : 0;
    var barWidth = Math.max(12, Math.min(64, (clusterWidth - gap * (series.length - 1)) / series.length));
    var actualCluster = barWidth * series.length + gap * (series.length - 1);

    spec.groups.forEach(function (group, gIndex) {
      var center = margin.left + slot * gIndex + slot / 2;
      var startX = center - actualCluster / 2;

      series.forEach(function (s, sIndex) {
        var raw = group.values[s.key];
        if (raw == null || isNaN(raw)) return;
        var clamped = Math.max(yMin, Math.min(yMax, raw));
        var h = ((clamped - yMin) / ySpan) * plotHeight;
        var bx = startX + sIndex * (barWidth + gap);
        var by = margin.top + plotHeight - h;
        var fill = (group.colors && group.colors[s.key]) || s.color;

        svg.appendChild(svgEl("rect", {
          x: bx,
          y: by,
          width: barWidth,
          height: Math.max(h, 1.5),
          rx: series.length > 2 ? "4" : "6",
          fill: fill
        }));

        if (series.length <= 3 || groupCount <= 5) {
          var valLabel = unit === "%" ? formatPct(raw, digits) : formatNum(raw, digits);
          text(svg, valLabel, {
            x: bx + barWidth / 2,
            y: by - 6,
            "text-anchor": "middle",
            "font-size": series.length > 2 ? "10.5" : (series.length === 2 ? "11.5" : "13"),
            "font-weight": "700",
            fill: "#1c1a17",
            "font-family": "Source Sans 3, Helvetica, sans-serif"
          });
        }
      });

      (group.lines || []).forEach(function (line, lineIdx) {
        text(svg, line, {
          x: center,
          y: height - 46 + lineIdx * 17,
          "text-anchor": "middle",
          "font-size": groupCount > 6 ? "11.5" : "12.5",
          "font-weight": lineIdx === 0 ? "600" : "500",
          fill: lineIdx === 0 ? "#1c1a17" : "#5e584f",
          "font-family": "Source Sans 3, Helvetica, sans-serif"
        });
      });
    });

    host.appendChild(svg);

    if (tableHost && spec.tableHeaders && spec.groups.some(function (g) { return g.tableRow; })) {
      tableHost.appendChild(
        buildTable(
          spec.tableHeaders,
          spec.groups.map(function (g) { return g.tableRow; }).filter(Boolean)
        )
      );
    }
  }

  /*
   * Small-multiples line plot: one panel per measure, one line per group (e.g. society)
   * over an x variable (e.g. age). Each line is an ordinary least-squares fit to the
   * children in that group, drawn with its 95% confidence band (same construction as
   * ggplot2's geom_smooth(method = "lm")).
   * spec: {
   *   hostId, rows are supplied by the caller,
   *   groupField: "country", xField: "age", xMin, xMax, xTicks: [..],
   *   series: [{ key, label, color }],
   *   panels: [{ title, yLabel, yMin, yMax, yTicks, digits, getY(row) -> number|null }],
   *   ariaLabel
   * }
   */
  function tQuantile975(df) {
    // Cornish-Fisher expansion of the 97.5% t quantile (accurate for df >= ~10)
    var z = 1.959964;
    var z3 = Math.pow(z, 3);
    var z5 = Math.pow(z, 5);
    var z7 = Math.pow(z, 7);
    return z +
      (z3 + z) / (4 * df) +
      (5 * z5 + 16 * z3 + 3 * z) / (96 * df * df) +
      (3 * z7 + 19 * z5 + 17 * z3 - 15 * z) / (384 * Math.pow(df, 3));
  }

  function fitLine(points) {
    var n = points.length;
    if (n < 3) return null;
    var sx = 0;
    var sy = 0;
    points.forEach(function (p) { sx += p.x; sy += p.y; });
    var xbar = sx / n;
    var ybar = sy / n;
    var sxx = 0;
    var sxy = 0;
    points.forEach(function (p) {
      sxx += (p.x - xbar) * (p.x - xbar);
      sxy += (p.x - xbar) * (p.y - ybar);
    });
    if (sxx === 0) return null;
    var slope = sxy / sxx;
    var intercept = ybar - slope * xbar;
    var sse = 0;
    points.forEach(function (p) {
      var r = p.y - (intercept + slope * p.x);
      sse += r * r;
    });
    return {
      n: n,
      xbar: xbar,
      sxx: sxx,
      slope: slope,
      intercept: intercept,
      s: Math.sqrt(sse / (n - 2)),
      t: tQuantile975(n - 2)
    };
  }

  function fitBand(fit, x) {
    var se = fit.s * Math.sqrt(1 / fit.n + ((x - fit.xbar) * (x - fit.xbar)) / fit.sxx);
    var yhat = fit.intercept + fit.slope * x;
    return [yhat - fit.t * se, yhat + fit.t * se];
  }

  function renderLineGridChart(spec) {
    var host = document.getElementById(spec.hostId);
    clear(host);
    if (!host || !spec.panels || !spec.panels.length) return;
    var rows = spec.rows || [];
    var font = "Source Sans 3, Helvetica, sans-serif";
    var serif = "Fraunces, Georgia, serif";

    var width = 960;
    var pw = 380;
    var ph = 214;
    var colX = [78, 532];
    var nRows = Math.ceil(spec.panels.length / 2);
    var rowGap = 72;
    var rowTop = 86;
    var rowY = [];
    for (var row = 0; row < nRows; row++) rowY.push(rowTop + row * (ph + rowGap));
    var height = rowY[nRows - 1] + ph + 58;
    var xMin = spec.xMin;
    var xMax = spec.xMax;

    var svg = svgEl("svg", {
      class: "plot plot-lines",
      viewBox: "0 0 " + width + " " + height,
      role: "img",
      "aria-label": spec.ariaLabel || "Line plots by group"
    });

    // Legend: one swatch per group that has data
    var present = (spec.series || []).filter(function (s) {
      return rows.some(function (r) { return r[spec.groupField] === s.key; });
    });
    var lx = colX[0];
    var legendLabel = spec.legendTitle || "Society";
    text(svg, legendLabel + ":", {
      x: lx, y: 35, "font-size": "15", "font-weight": "700",
      fill: "#5e584f", "font-family": font
    });
    lx += legendLabel.length * 8.6 + 26;
    present.forEach(function (s) {
      svg.appendChild(svgEl("line", {
        x1: lx, x2: lx + 26, y1: 30, y2: 30,
        stroke: s.color, "stroke-width": "4", "stroke-linecap": "round"
      }));
      text(svg, s.label, {
        x: lx + 34, y: 35, "font-size": "15", "font-weight": "600",
        fill: "#1c1a17", "font-family": font
      });
      lx += 34 + s.label.length * 8 + 26;
    });

    spec.panels.forEach(function (panel, i) {
      var x0 = colX[i % 2];
      var y0 = rowY[Math.floor(i / 2)];
      var yMin = panel.yMin;
      var yMax = panel.yMax;
      var sx = function (x) { return x0 + ((x - xMin) / (xMax - xMin)) * pw; };
      var sy = function (y) { return y0 + ph - ((y - yMin) / (yMax - yMin)) * ph; };

      text(svg, panel.title, {
        x: x0, y: y0 - 20, "font-size": "20", "font-weight": "700",
        fill: "#1c1a17", "font-family": serif
      });

      (panel.yTicks || []).forEach(function (tick) {
        var y = sy(tick);
        svg.appendChild(svgEl("line", {
          x1: x0, x2: x0 + pw, y1: y, y2: y,
          stroke: "rgba(28, 26, 23, 0.08)", "stroke-width": "1"
        }));
        text(svg, formatNum(tick, panel.digits === undefined ? 0 : panel.digits), {
          x: x0 - 9, y: y + 4.5, "text-anchor": "end", "font-size": "13",
          fill: "#5e584f", "font-family": font
        });
      });

      (spec.xTicks || []).forEach(function (tick) {
        var x = sx(tick);
        text(svg, String(tick), {
          x: x, y: y0 + ph + 20, "text-anchor": "middle", "font-size": "13",
          fill: "#5e584f", "font-family": font
        });
      });

      // Axis lines
      svg.appendChild(svgEl("line", {
        x1: x0, x2: x0, y1: y0, y2: y0 + ph,
        stroke: "rgba(28, 26, 23, 0.5)", "stroke-width": "1"
      }));
      svg.appendChild(svgEl("line", {
        x1: x0, x2: x0 + pw, y1: y0 + ph, y2: y0 + ph,
        stroke: "rgba(28, 26, 23, 0.5)", "stroke-width": "1"
      }));

      var yLab = text(svg, panel.yLabel, {
        x: 0, y: 0, "text-anchor": "middle", "font-size": "14",
        fill: "#1c1a17", "font-family": font
      });
      yLab.setAttribute("transform", "translate(" + (x0 - 52) + " " + (y0 + ph / 2) + ") rotate(-90)");

      // Clip lines and bands to the plotting area
      var clipId = spec.hostId + "-clip-" + i;
      var defs = svgEl("defs", {});
      var clip = svgEl("clipPath", { id: clipId });
      clip.appendChild(svgEl("rect", { x: x0, y: y0, width: pw, height: ph }));
      defs.appendChild(clip);
      svg.appendChild(defs);
      var layer = svgEl("g", { "clip-path": "url(#" + clipId + ")" });
      svg.appendChild(layer);

      present.forEach(function (s) {
        var pts = [];
        rows.forEach(function (r) {
          if (r[spec.groupField] !== s.key) return;
          var x = Number(r[spec.xField]);
          var y = panel.getY(r);
          if (y == null || isNaN(y) || isNaN(x)) return;
          pts.push({ x: x, y: y });
        });
        var fit = fitLine(pts);
        if (!fit) return;
        var xa = Math.min.apply(null, pts.map(function (p) { return p.x; }));
        var xb = Math.max.apply(null, pts.map(function (p) { return p.x; }));
        var steps = 40;
        var upper = [];
        var lower = [];
        for (var k = 0; k <= steps; k++) {
          var xv = xa + ((xb - xa) * k) / steps;
          var band = fitBand(fit, xv);
          upper.push(sx(xv).toFixed(1) + "," + sy(band[1]).toFixed(1));
          lower.push(sx(xv).toFixed(1) + "," + sy(band[0]).toFixed(1));
        }
        layer.appendChild(svgEl("path", {
          d: "M" + upper.join(" L") + " L" + lower.reverse().join(" L") + " Z",
          fill: s.color,
          "fill-opacity": "0.2",
          stroke: "none"
        }));
        var lineD = [];
        for (var j = 0; j <= steps; j++) {
          var xl = xa + ((xb - xa) * j) / steps;
          lineD.push(sx(xl).toFixed(1) + "," + sy(fit.intercept + fit.slope * xl).toFixed(1));
        }
        layer.appendChild(svgEl("path", {
          d: "M" + lineD.join(" L"),
          fill: "none",
          stroke: s.color,
          "stroke-width": "3",
          "stroke-linecap": "round",
          "stroke-linejoin": "round"
        }));
      });
    });

    var usedCols = Math.min(2, spec.panels.length);
    text(svg, spec.xLabel || "Age", {
      x: (colX[0] + colX[usedCols - 1] + pw) / 2, y: height - 12, "text-anchor": "middle",
      "font-size": "15", "font-weight": "600", fill: "#1c1a17", "font-family": font
    });

    host.appendChild(svg);
  }

  var plotFont = "Source Sans 3, Helvetica, sans-serif";

  function appendChartTable(spec, tableHost) {
    if (!tableHost || !spec.tableHeaders || !spec.tableRows) return;
    tableHost.appendChild(buildTable(spec.tableHeaders, spec.tableRows));
  }

  function yScale(yMin, yMax, plotTop, plotHeight) {
    var span = yMax - yMin || 1;
    return function (y) {
      return plotTop + plotHeight - ((y - yMin) / span) * plotHeight;
    };
  }

  /*
   * Means across ordered categories, drawn as points with 95% CI whiskers.
   * connect: false leaves the points unjoined (societies). connect defaults to true (age).
   */
  function renderMarkedLines(spec) {
    var host = document.getElementById(spec.hostId);
    var tableHost = document.getElementById(spec.tableHostId);
    clear(host);
    clear(tableHost);
    if (!host || !spec.series || !spec.xLabels || !spec.xLabels.length) return;

    var series = spec.series.filter(function (s) {
      return (s.values || []).some(function (v) { return v != null && !isNaN(v); });
    });
    var width = 760;
    var height = 360;
    var margin = { top: 46, right: 22, bottom: 64, left: 58 };
    var plotWidth = width - margin.left - margin.right;
    var plotHeight = height - margin.top - margin.bottom;
    var yMin = spec.yMin;
    var yMax = spec.yMax;
    var sy = yScale(yMin, yMax, margin.top, plotHeight);
    var nX = spec.xLabels.length;
    var slot = plotWidth / Math.max(nX, 1);
    function sx(i) { return margin.left + slot * i + slot / 2; }

    var svg = svgEl("svg", {
      class: "plot plot-lines",
      viewBox: "0 0 " + width + " " + height,
      role: "img",
      "aria-label": spec.ariaLabel || "Means with confidence intervals"
    });

    var cursorX = margin.left;
    series.forEach(function (s) {
      svg.appendChild(svgEl("circle", { cx: cursorX + 6, cy: 16, r: 5, fill: s.color }));
      text(svg, s.label, {
        x: cursorX + 16, y: 21, "font-size": "12.5", "font-weight": "600",
        fill: "#1c1a17", "font-family": plotFont
      });
      cursorX += Math.max(120, s.label.length * 7.2 + 36);
    });

    (spec.yTicks || []).forEach(function (tick) {
      var y = sy(tick);
      var isRef = spec.referenceLine != null && Math.abs(tick - spec.referenceLine) < 0.001;
      svg.appendChild(svgEl("line", {
        x1: margin.left, x2: width - margin.right, y1: y, y2: y,
        stroke: isRef ? "rgba(28, 26, 23, 0.28)" : "rgba(28, 26, 23, 0.1)",
        "stroke-dasharray": isRef ? "5 4" : "none", "stroke-width": "1"
      }));
      text(svg, formatNum(tick, spec.yUnit === "%" ? 0 : 1) + (spec.yUnit || ""), {
        x: margin.left - 8, y: y + 4, "text-anchor": "end", "font-size": "12",
        fill: "#5e584f", "font-family": plotFont
      });
    });
    if (spec.referenceLine != null) {
      var ry = sy(spec.referenceLine);
      svg.appendChild(svgEl("line", {
        x1: margin.left, x2: width - margin.right, y1: ry, y2: ry,
        stroke: "rgba(28, 26, 23, 0.35)", "stroke-dasharray": "5 4", "stroke-width": "1.25"
      }));
    }

    var connect = spec.connect !== false;
    var dodge = series.length > 1 ? Math.min(10, slot * 0.08) : 0;
    series.forEach(function (s, sIdx) {
      var shift = (sIdx - (series.length - 1) / 2) * dodge;
      var d = [];
      s.values.forEach(function (v, i) {
        if (v == null || isNaN(v)) {
          d.push(null);
          return;
        }
        var x = sx(i) + shift;
        var y = sy(v);
        if (s.lo && s.hi && s.lo[i] != null && s.hi[i] != null) {
          svg.appendChild(svgEl("line", {
            x1: x, x2: x, y1: sy(s.lo[i]), y2: sy(s.hi[i]),
            stroke: s.color, "stroke-width": "1.6", "stroke-linecap": "round"
          }));
        }
        svg.appendChild(svgEl("circle", {
          cx: x, cy: y, r: 5.5, fill: "#fffefb", stroke: s.color, "stroke-width": "2.6"
        }));
        if (connect) d.push(x.toFixed(1) + "," + y.toFixed(1));
      });
      if (connect && d.length > 1) {
        var path = "";
        var open = false;
        s.values.forEach(function (v, i) {
          if (v == null || isNaN(v)) { open = false; return; }
          var x = sx(i) + shift;
          var y = sy(v);
          path += (open ? " L" : " M") + x.toFixed(1) + "," + y.toFixed(1);
          open = true;
        });
        svg.insertBefore(svgEl("path", {
          d: path, fill: "none", stroke: s.color, "stroke-width": "2.4",
          "stroke-linejoin": "round", "stroke-linecap": "round"
        }), svg.querySelector("circle"));
      }
    });

    spec.xLabels.forEach(function (label, i) {
      var lines = String(label).split("\n");
      lines.forEach(function (line, li) {
        text(svg, line, {
          x: sx(i), y: margin.top + plotHeight + 22 + li * 16,
          "text-anchor": "middle", "font-size": "12.5",
          "font-weight": li === 0 ? "600" : "500",
          fill: li === 0 ? "#1c1a17" : "#5e584f", "font-family": plotFont
        });
      });
    });

    host.appendChild(svg);
    appendChartTable(spec, tableHost);
  }

  function renderScatter(spec) {
    var host = document.getElementById(spec.hostId);
    var tableHost = document.getElementById(spec.tableHostId);
    clear(host);
    clear(tableHost);
    if (!host || !spec.points || !spec.points.length) return;

    var width = 760;
    var height = 420;
    var margin = { top: 48, right: 24, bottom: 58, left: 64 };
    var plotWidth = width - margin.left - margin.right;
    var plotHeight = height - margin.top - margin.bottom;
    var xMin = spec.xMin;
    var xMax = spec.xMax;
    var yMin = spec.yMin;
    var yMax = spec.yMax;
    function sx(x) { return margin.left + ((x - xMin) / (xMax - xMin || 1)) * plotWidth; }
    var sy = yScale(yMin, yMax, margin.top, plotHeight);
    var series = spec.series || [{ key: "all", label: "", color: "#285c3f" }];
    var colorOf = {};
    series.forEach(function (s) { colorOf[s.key] = s.color; });

    var svg = svgEl("svg", {
      class: "plot plot-scatter",
      viewBox: "0 0 " + width + " " + height,
      role: "img",
      "aria-label": spec.ariaLabel || "Scatter plot"
    });

    var cursorX = margin.left;
    series.forEach(function (s) {
      if (!s.label) return;
      svg.appendChild(svgEl("circle", { cx: cursorX + 5, cy: 16, r: 5, fill: s.color }));
      text(svg, s.label, {
        x: cursorX + 16, y: 21, "font-size": "12.5", "font-weight": "600",
        fill: "#1c1a17", "font-family": plotFont
      });
      cursorX += Math.max(100, s.label.length * 7 + 32);
    });

    (spec.xTicks || []).forEach(function (tick) {
      var x = sx(tick);
      svg.appendChild(svgEl("line", {
        x1: x, x2: x, y1: margin.top, y2: margin.top + plotHeight,
        stroke: "rgba(28, 26, 23, 0.08)", "stroke-width": "1"
      }));
      text(svg, String(tick), {
        x: x, y: margin.top + plotHeight + 20, "text-anchor": "middle",
        "font-size": "12", fill: "#5e584f", "font-family": plotFont
      });
    });
    (spec.yTicks || []).forEach(function (tick) {
      var y = sy(tick);
      svg.appendChild(svgEl("line", {
        x1: margin.left, x2: width - margin.right, y1: y, y2: y,
        stroke: "rgba(28, 26, 23, 0.08)", "stroke-width": "1"
      }));
      text(svg, String(tick), {
        x: margin.left - 8, y: y + 4, "text-anchor": "end", "font-size": "12",
        fill: "#5e584f", "font-family": plotFont
      });
    });

    if (spec.identity) {
      var a = Math.max(xMin, yMin);
      var b = Math.min(xMax, yMax);
      svg.appendChild(svgEl("line", {
        x1: sx(a), y1: sy(a), x2: sx(b), y2: sy(b),
        stroke: "rgba(28, 26, 23, 0.35)", "stroke-dasharray": "5 4", "stroke-width": "1.25"
      }));
    }

    if (spec.fit) {
      var pts = spec.points.filter(function (p) { return p.x != null && p.y != null && !isNaN(p.x) && !isNaN(p.y); });
      var fit = fitLine(pts);
      if (fit) {
        var xs = pts.map(function (p) { return p.x; });
        var xa = Math.min.apply(null, xs);
        var xb = Math.max.apply(null, xs);
        svg.appendChild(svgEl("line", {
          x1: sx(xa), y1: sy(fit.intercept + fit.slope * xa),
          x2: sx(xb), y2: sy(fit.intercept + fit.slope * xb),
          stroke: "#1c1a17", "stroke-width": "2", "stroke-linecap": "round"
        }));
      }
    }

    var labeled = [];
    spec.points.forEach(function (p) {
      if (p.x == null || p.y == null || isNaN(p.x) || isNaN(p.y)) return;
      svg.appendChild(svgEl("circle", {
        cx: sx(p.x), cy: sy(p.y), r: p.r || 4.2,
        fill: colorOf[p.series] || "#285c3f", "fill-opacity": p.opacity || "0.72"
      }));
      if (p.label) labeled.push(p);
    });
    var taken = [];
    labeled.slice().sort(function (a, b) { return sy(a.y) - sy(b.y); }).forEach(function (p) {
      var placeLeft = sx(p.x) > margin.left + plotWidth * 0.62;
      var ly = sy(p.y) - 4;
      taken.forEach(function (slot) {
        if (Math.abs(slot - ly) < 16) ly = slot + 16;
      });
      ly = Math.max(margin.top + 8, Math.min(margin.top + plotHeight - 6, ly));
      taken.push(ly);
      text(svg, p.label, {
        x: sx(p.x) + (placeLeft ? -10 : 10),
        y: ly,
        "text-anchor": placeLeft ? "end" : "start",
        "font-size": "12",
        "font-weight": "700",
        fill: "#1c1a17",
        "font-family": plotFont
      });
    });

    text(svg, spec.xLabel || "", {
      x: margin.left + plotWidth / 2, y: height - 12, "text-anchor": "middle",
      "font-size": "13", "font-weight": "600", fill: "#1c1a17", "font-family": plotFont
    });
    var yLab = text(svg, spec.yLabel || "", {
      x: 0, y: 0, "text-anchor": "middle", "font-size": "13", "font-weight": "600",
      fill: "#1c1a17", "font-family": plotFont
    });
    yLab.setAttribute("transform", "translate(16 " + (margin.top + plotHeight / 2) + ") rotate(-90)");

    host.appendChild(svg);
    appendChartTable(spec, tableHost);
  }

  function renderStrip(spec) {
    var host = document.getElementById(spec.hostId);
    var tableHost = document.getElementById(spec.tableHostId);
    clear(host);
    clear(tableHost);
    if (!host || !spec.groups || !spec.groups.length) return;

    var series = spec.series || [];
    var width = 760;
    var height = 360;
    var margin = { top: 46, right: 20, bottom: 58, left: 54 };
    var plotWidth = width - margin.left - margin.right;
    var plotHeight = height - margin.top - margin.bottom;
    var sy = yScale(spec.yMin, spec.yMax, margin.top, plotHeight);
    var slot = plotWidth / spec.groups.length;
    function sx(i) { return margin.left + slot * i + slot / 2; }

    var svg = svgEl("svg", {
      class: "plot plot-strip",
      viewBox: "0 0 " + width + " " + height,
      role: "img",
      "aria-label": spec.ariaLabel || "Individual values with means"
    });
    var cursorX = margin.left;
    series.forEach(function (s) {
      svg.appendChild(svgEl("circle", { cx: cursorX + 5, cy: 16, r: 5, fill: s.color }));
      text(svg, s.label, {
        x: cursorX + 16, y: 21, "font-size": "12.5", "font-weight": "600",
        fill: "#1c1a17", "font-family": plotFont
      });
      cursorX += Math.max(130, s.label.length * 7.2 + 34);
    });
    (spec.yTicks || []).forEach(function (tick) {
      var y = sy(tick);
      svg.appendChild(svgEl("line", {
        x1: margin.left, x2: width - margin.right, y1: y, y2: y,
        stroke: "rgba(28, 26, 23, 0.1)", "stroke-width": "1"
      }));
      text(svg, String(tick), {
        x: margin.left - 8, y: y + 4, "text-anchor": "end", "font-size": "12",
        fill: "#5e584f", "font-family": plotFont
      });
    });

    spec.groups.forEach(function (group, gi) {
      series.forEach(function (s, si) {
        var values = (group.points && group.points[s.key]) || [];
        var shift = (si - (series.length - 1) / 2) * Math.min(36, slot * 0.22);
        values.forEach(function (v, i) {
          if (v == null || isNaN(v)) return;
          var jitter = ((i * 17) % 9 - 4) * 1.6;
          svg.appendChild(svgEl("circle", {
            cx: sx(gi) + shift + jitter, cy: sy(v), r: 3.4,
            fill: s.color, "fill-opacity": "0.45"
          }));
        });
        var mean = group.means ? group.means[s.key] : null;
        if (mean != null && !isNaN(mean)) {
          svg.appendChild(svgEl("line", {
            x1: sx(gi) + shift - 14, x2: sx(gi) + shift + 14,
            y1: sy(mean), y2: sy(mean),
            stroke: s.color, "stroke-width": "3.2", "stroke-linecap": "round"
          }));
        }
      });
      text(svg, group.label, {
        x: sx(gi), y: margin.top + plotHeight + 24, "text-anchor": "middle",
        "font-size": "13", "font-weight": "600", fill: "#1c1a17", "font-family": plotFont
      });
    });

    host.appendChild(svg);
    appendChartTable(spec, tableHost);
  }

  function selectedFilters() {
    var out = {};
    (cfg.filters || []).forEach(function (f) {
      var el = document.getElementById(f.id);
      out[f.id] = el ? el.value : "";
    });
    return out;
  }

  function filteredRecords() {
    var sel = selectedFilters();
    return records.filter(function (row) {
      for (var i = 0; i < (cfg.filters || []).length; i++) {
        var f = cfg.filters[i];
        var val = sel[f.id];
        if (!val) continue;
        if (typeof f.match === "function") {
          if (!f.match(row, val)) return false;
        } else {
          var key = f.field || f.id;
          if (String(row[key]) !== val) return false;
        }
      }
      return true;
    });
  }

  function renderStats(rows) {
    var statsHost = document.getElementById("stats");
    clear(statsHost);
    if (!statsHost || typeof cfg.computeStats !== "function") return;
    var items = cfg.computeStats(rows, {
      meanOf: meanOf,
      countValid: countValid,
      formatPct: formatPct,
      formatNum: formatNum,
      meta: meta
    });
    items.forEach(function (pair) {
      var block = document.createElement("p");
      block.className = "stat";
      var strong = document.createElement("strong");
      strong.textContent = pair[0];
      var span = document.createElement("span");
      span.textContent = pair[1];
      block.appendChild(strong);
      block.appendChild(span);
      statsHost.appendChild(block);
    });
  }

  function formatCell(row, col) {
    var key = col[0];
    var fmt = col[2];
    var raw = row[key];
    if (typeof fmt === "function") return fmt(raw, row);
    if (raw == null || raw === "") return "—";
    if (fmt === "pct") return formatPct(Number(raw), 1);
    if (fmt === "num1") return formatNum(Number(raw), 1);
    if (fmt === "num2") return formatNum(Number(raw), 2);
    return String(raw);
  }

  function renderSheet(rows) {
    var host = document.getElementById("sheet");
    clear(host);
    if (!host || !cfg.columns) return;

    var sorted = rows.slice().sort(function (a, b) {
      var av = a[sortKey];
      var bv = b[sortKey];
      var aMissing = av == null || av === "";
      var bMissing = bv == null || bv === "";
      if (aMissing && bMissing) return 0;
      if (aMissing) return 1;
      if (bMissing) return -1;
      if (typeof av === "string" || typeof bv === "string") {
        var as = String(av).toLowerCase();
        var bs = String(bv).toLowerCase();
        if (as < bs) return -sortDir;
        if (as > bs) return sortDir;
        return 0;
      }
      if (av < bv) return -sortDir;
      if (av > bv) return sortDir;
      return 0;
    });

    var limit = cfg.maxSheetRows || 600;
    var shown = sorted.slice(0, limit);

    var sheet = document.createElement("table");
    var head = document.createElement("thead");
    var headRow = document.createElement("tr");
    var idxHead = document.createElement("th");
    idxHead.scope = "col";
    idxHead.textContent = "#";
    headRow.appendChild(idxHead);

    cfg.columns.forEach(function (col) {
      var th = document.createElement("th");
      th.scope = "col";
      var btn = document.createElement("button");
      btn.type = "button";
      btn.setAttribute("data-sort", col[0]);
      btn.textContent = col[1];
      if (sortKey === col[0]) {
        th.setAttribute("aria-sort", sortDir === 1 ? "ascending" : "descending");
        btn.textContent = col[1] + (sortDir === 1 ? " ↑" : " ↓");
      }
      th.appendChild(btn);
      headRow.appendChild(th);
    });
    head.appendChild(headRow);
    sheet.appendChild(head);

    var body = document.createElement("tbody");
    shown.forEach(function (row, idx) {
      var tr = document.createElement("tr");
      var tdIdx = document.createElement("td");
      tdIdx.textContent = String(idx + 1);
      tr.appendChild(tdIdx);
      cfg.columns.forEach(function (col) {
        var td = document.createElement("td");
        td.textContent = formatCell(row, col);
        tr.appendChild(td);
      });
      body.appendChild(tr);
    });
    sheet.appendChild(body);
    host.appendChild(sheet);

    var truncNote = document.getElementById("sheet-trunc-note");
    if (truncNote) {
      truncNote.textContent = sorted.length > limit
        ? "Showing first " + limit + " of " + sorted.length + " matching rows. The CSV download includes every matching row."
        : "";
    }
    sheetRows = sorted;
    sheetReady = true;
    renderDownloads();
  }

  function csvEscape(value) {
    var text = value == null ? "" : String(value);
    if (/[",\n\r]/.test(text)) return '"' + text.replace(/"/g, '""') + '"';
    return text;
  }

  function downloadSummaryCsv() {
    if (!sheetReady || !cfg.columns) return;
    var lines = [cfg.columns.map(function (col) { return csvEscape(col[1]); }).join(",")];
    sheetRows.forEach(function (row) {
      lines.push(cfg.columns.map(function (col) { return csvEscape(row[col[0]]); }).join(","));
    });
    var blob = new Blob([lines.join("\n") + "\n"], { type: "text/csv;charset=utf-8" });
    var link = document.createElement("a");
    var href = URL.createObjectURL(blob);
    link.href = href;
    link.download = cfg.csvName || "summary-dataset.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(href);
  }

  function renderDownloads() {
    var sheet = document.getElementById("sheet");
    if (!sheet || !sheet.parentNode) return;
    var bar = document.getElementById("dataset-downloads");
    if (!bar) {
      bar = document.createElement("nav");
      bar.id = "dataset-downloads";
      bar.className = "dataset-downloads";
      bar.setAttribute("aria-label", "Download dataset");
      sheet.parentNode.insertBefore(bar, sheet);
    }
    bar.replaceChildren();
    var button = document.createElement("button");
    button.type = "button";
    button.className = "dataset-download";
    button.textContent = "Summary dataset (CSV)";
    button.disabled = !sheetReady;
    button.addEventListener("click", downloadSummaryCsv);
    bar.appendChild(button);
    (cfg.downloads || []).forEach(function (item) {
      var link = document.createElement("a");
      link.href = item.href;
      link.textContent = item.label;
      bar.appendChild(link);
    });
  }

  function update() {
    var rows = filteredRecords();
    if (!rows.length) {
      if (views) views.hidden = true;
      if (summary) summary.textContent = "Nothing in the dataset matches these filters.";
      return;
    }
    if (views) views.hidden = false;
    var helpers = {
      meanOf: meanOf,
      statsOf: statsOf,
      countValid: countValid,
      formatPct: formatPct,
      formatNum: formatNum,
      renderBarChart: renderBarChart,
      renderLineGridChart: renderLineGridChart,
      renderMarkedLines: renderMarkedLines,
      renderScatter: renderScatter,
      renderStrip: renderStrip,
      meta: meta
    };
    if (summary && typeof cfg.summaryText === "function") {
      summary.textContent = cfg.summaryText(rows, helpers);
    }
    renderStats(rows);
    if (typeof cfg.renderCharts === "function") {
      cfg.renderCharts(rows, helpers);
    }
    renderSheet(rows);
  }

  if (filtersForm) {
    filtersForm.addEventListener("change", update);
  }
  var sheetEl = document.getElementById("sheet");
  if (sheetEl) {
    sheetEl.addEventListener("click", function (event) {
      var button = event.target.closest("button[data-sort]");
      if (!button) return;
      var key = button.getAttribute("data-sort");
      if (sortKey === key) {
        sortDir = -sortDir;
      } else {
        sortKey = key;
        sortDir = 1;
      }
      update();
    });
  }

  renderDownloads();

  fetch(cfg.dataUrl || "records.json")
    .then(function (resp) {
      if (!resp.ok) throw new Error("missing");
      return resp.json();
    })
    .then(function (payload) {
      if (Array.isArray(payload)) {
        records = payload;
      } else {
        records = payload.records || [];
        meta = payload.meta || null;
      }
      update();
    })
    .catch(function () {
      if (views) views.hidden = true;
      if (summary) summary.textContent = "The recorded scores did not load.";
    });
})();
