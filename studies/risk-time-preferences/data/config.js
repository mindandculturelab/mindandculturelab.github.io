window.STUDY_EXPLORER_CONFIG = {
  csvName: "risk-time-summary.csv",
  downloads: [
    { label: "Full cross-cultural sample (CSV)", href: "../files/fullsample_data.csv" },
    { label: "Study 1 four-country dataset (CSV)", href: "../files/study1_data.csv" },
    { label: "Study 2 Shuar dataset (CSV)", href: "../files/study2_data.csv" }
  ],
  defaultSortKey: "society",
  filters: [
    { id: "societyShort", field: "societyShort" },
    { id: "ageBand", field: "ageBand" },
    { id: "sex", field: "sex" }
  ],
  columns: [
    ["pid", "Participant"],
    ["society", "Society / Region"],
    ["marketContext", "Market context"],
    ["age", "Age (yrs)"],
    ["sex", "Gender"],
    ["futureChoices", "Tomorrow (/5)"],
    ["futurePct", "Future share (%)", "pct"],
    ["riskyChoices", "Risky (/5)"],
    ["riskPct", "Risk share (%)", "pct"]
  ],
  summaryText: function (rows, h) {
    return rows.length + " participants · " + h.formatPct(h.meanOf(rows, "futurePct"), 1) + " future-oriented · " + h.formatPct(h.meanOf(rows, "riskPct"), 1) + " risk-seeking";
  },
  computeStats: function (rows, h) {
    var mf = h.meanOf(rows, "futureChoices");
    var mr = h.meanOf(rows, "riskyChoices");
    return [
      [h.formatNum(mf, 2) + " / 5", "mean delayed ('tomorrow') choices (" + h.formatPct(h.meanOf(rows, "futurePct"), 1) + ")"],
      [h.formatNum(mr, 2) + " / 5", "mean risky marble-draw choices (" + h.formatPct(h.meanOf(rows, "riskPct"), 1) + ")"],
      [h.formatNum(h.meanOf(rows, "age"), 1) + " yrs", "mean participant age in filtered sample (n = " + rows.length + ")"]
    ];
  },
  renderCharts: function (rows, h) {
    var order = [
      ["USA", "USA", "#285c3f"],
      ["India", "India", "#5d748a"],
      ["Argentina", "Argentina", "#d9842b"],
      ["UV Shuar", "Upano Shuar", "#6aa7ae"],
      ["CC Shuar", "Cross-Cutucú", "#c9643b"]
    ].filter(function (o) {
      return rows.some(function (r) { return r.societyShort === o[0]; });
    });
    h.renderScatter({
      hostId: "chart-society",
      tableHostId: "chart-society-table",
      xMin: 0,
      xMax: 100,
      yMin: 0,
      yMax: 100,
      xTicks: [0, 25, 50, 75, 100],
      yTicks: [0, 25, 50, 75, 100],
      xLabel: "Future-oriented choices (%)",
      yLabel: "Risk-seeking choices (%)",
      identity: true,
      ariaLabel: "Each point is one society's mean. The dashed line is equal future-oriented and risk-seeking choice.",
      series: order.map(function (o) { return { key: o[0], label: o[1], color: o[2] }; }),
      points: order.map(function (o) {
        var sub = rows.filter(function (r) { return r.societyShort === o[0]; });
        return {
          x: h.meanOf(sub, "futurePct"),
          y: h.meanOf(sub, "riskPct"),
          series: o[0],
          r: 8,
          label: o[1]
        };
      }),
      tableHeaders: ["Population", "n", "Tomorrow choices (/5)", "Future share (%)", "Risky choices (/5)", "Risk share (%)"],
      tableRows: order.map(function (o) {
        var sub = rows.filter(function (r) { return r.societyShort === o[0]; });
        return [
          sub[0].society,
          String(sub.length),
          h.formatNum(h.meanOf(sub, "futureChoices"), 2),
          h.formatPct(h.meanOf(sub, "futurePct"), 1),
          h.formatNum(h.meanOf(sub, "riskyChoices"), 2),
          h.formatPct(h.meanOf(sub, "riskPct"), 1)
        ];
      })
    });

    h.renderLineGridChart({
      hostId: "chart-age",
      rows: rows,
      groupField: "societyShort",
      xField: "age",
      xMin: 4,
      xMax: 18,
      xTicks: [5, 8, 11, 14, 17],
      xLabel: "Age",
      legendTitle: "Society",
      ariaLabel: "Future-oriented and risk-seeking choices fitted across age, with one line and 95% band per society",
      series: order.map(function (o) { return { key: o[0], label: o[1], color: o[2] }; }),
      panels: [
        {
          title: "Tomorrow",
          yLabel: "Future-oriented share",
          yMin: 0,
          yMax: 100,
          yTicks: [0, 25, 50, 75, 100],
          getY: function (r) { return r.futurePct; }
        },
        {
          title: "Risky bag",
          yLabel: "Risk-seeking share",
          yMin: 0,
          yMax: 100,
          yTicks: [0, 25, 50, 75, 100],
          getY: function (r) { return r.riskPct; }
        }
      ]
    });
  }
};
