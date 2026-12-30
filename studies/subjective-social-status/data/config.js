window.STUDY_EXPLORER_CONFIG = {
  csvName: "macarthur-ladder-summary.csv",
  downloads: [
    { label: "Cross-cultural MacArthur Ladder dataset (CSV)", href: "../files/sesladder.csv" },
    { label: "India 1-week test–retest (CSV)", href: "../files/india_one_week.csv" },
    { label: "India 1-year test–retest (CSV)", href: "../files/india_one_year.csv" },
    { label: "India 1-year ages (CSV)", href: "../files/india_one_year_ages.csv" }
  ],
  defaultSortKey: "society",
  filters: [
    { id: "society", field: "society" },
    { id: "ageBand", field: "ageBand" },
    { id: "sex", field: "sex" }
  ],
  columns: [
    ["pid", "Participant"],
    ["society", "Population"],
    ["age", "Age (yrs)"],
    ["ageBand", "Age band"],
    ["sex", "Gender"],
    ["ladder", "Worksheet rung (1=top, 10=bottom)"],
    ["sci", "SCI score (4=more, 12=less)"],
    ["sciTier", "Relative material standing"]
  ],
  summaryText: function (rows, h) {
    var topRung = h.meanOf(rows, function (r) { return r.ladder != null ? 11 - r.ladder : null; });
    return rows.length + " children/adolescents · mean perceived standing = " + h.formatNum(topRung, 2) + " / 10 (10 = top rung)";
  },
  computeStats: function (rows, h) {
    var standing = h.meanOf(rows, function (r) { return r.ladder != null ? 11 - r.ladder : null; });
    var sci = h.meanOf(rows, "sci");
    return [
      [h.formatNum(standing, 2) + " / 10", "mean MacArthur Ladder standing (oriented 10 = top rung, 1 = bottom)"],
      [h.formatNum(sci, 2) + " / 12", "mean Social Comparison Index (8.0 = 'same as most families' across house, food, money, things)"],
      ["ρ = 0.47 / 0.32", "test–retest reliability in India at 1 week (N = 43) and 1 year (N = 665)"]
    ];
  },
  renderCharts: function (rows, h) {
    var pops = [
      ["USA", "USA", "#285c3f"],
      ["India", "India", "#5d748a"],
      ["Argentina", "Argentina", "#d9842b"],
      ["Ecuador (Upano Valley)", "Upano Shuar", "#6aa7ae"],
      ["Ecuador (Cross-Cutucú)", "Cross-Cutucú", "#c9643b"]
    ].filter(function (p) {
      return rows.some(function (r) { return r.society === p[0]; });
    });
    function standing(row) {
      return row.ladder != null ? 11 - row.ladder : null;
    }
    var bands = ["4–7 yrs", "8–11 yrs", "12–18 yrs"].filter(function (b) {
      return rows.some(function (r) { return r.ageBand === b; });
    });
    h.renderMarkedLines({
      hostId: "chart-ladder",
      tableHostId: "chart-ladder-table",
      yMin: 0,
      yMax: 10,
      yTicks: [0, 2, 4, 6, 8, 10],
      yUnit: "",
      referenceLine: 5.5,
      ariaLabel: "Mean ladder standing by age, with one line per society. Whiskers are 95% confidence intervals.",
      xLabels: bands,
      series: pops.map(function (p) {
        var stats = bands.map(function (b) {
          return h.statsOf(rows.filter(function (r) { return r.society === p[0] && r.ageBand === b; }), standing);
        });
        return {
          key: p[0],
          label: p[1],
          color: p[2],
          values: stats.map(function (s) { return s && s.mean; }),
          lo: stats.map(function (s) { return s && s.lo; }),
          hi: stats.map(function (s) { return s && s.hi; })
        };
      }),
      tableHeaders: ["Population", "n", "4–11 yrs standing (/10)", "12–18 yrs standing (/10)", "Overall mean (/10)"],
      tableRows: pops.map(function (p) {
        var sub = rows.filter(function (r) { return r.society === p[0]; });
        var young = sub.filter(function (r) { return r.age <= 11; });
        var older = sub.filter(function (r) { return r.age >= 12; });
        return [
          p[0],
          String(sub.length),
          h.formatNum(h.meanOf(young, standing), 2),
          h.formatNum(h.meanOf(older, standing), 2),
          h.formatNum(h.meanOf(sub, standing), 2)
        ];
      })
    });

    h.renderScatter({
      hostId: "chart-sci",
      tableHostId: "chart-sci-table",
      xMin: 3.5,
      xMax: 12.5,
      yMin: 0,
      yMax: 10,
      xTicks: [4, 6, 8, 10, 12],
      yTicks: [0, 2, 4, 6, 8, 10],
      xLabel: "Social Comparison Index (4 = more than peers, 12 = less)",
      yLabel: "Ladder standing (10 = top)",
      fit: true,
      ariaLabel: "Each dot is one child. The line is the fit between concrete comparisons and ladder standing.",
      series: pops.map(function (p) { return { key: p[0], label: p[1], color: p[2] }; }),
      points: rows.filter(function (r) { return r.sci != null && r.ladder != null; }).map(function (r) {
        return { x: r.sci, y: standing(r), series: r.society, opacity: "0.55" };
      }),
      tableHeaders: ["Age band", "n", "Mean standing (10 = top)", "Mean SCI"],
      tableRows: bands.map(function (b) {
        var sub = rows.filter(function (r) { return r.ageBand === b; });
        return [b, String(sub.length), h.formatNum(h.meanOf(sub, standing), 2), h.formatNum(h.meanOf(sub, "sci"), 2)];
      })
    });
  }
};
