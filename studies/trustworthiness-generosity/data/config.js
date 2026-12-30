window.STUDY_EXPLORER_CONFIG = {
  csvName: "trust-apparatus-summary.csv",
  downloads: [
    { label: "Trust Apparatus dataset (CSV)", href: "../files/stag_final_aug21.csv" }
  ],
  defaultSortKey: "condition",
  filters: [
    { id: "condition", field: "condition" },
    { id: "ageGroup", field: "ageGroup" },
    { id: "gender", field: "gender" }
  ],
  columns: [
    ["pid", "Participant"],
    ["condition", "Condition"],
    ["ageGroup", "Age group"],
    ["exactAge", "Exact age", "num2"],
    ["gender", "Gender"],
    ["shared", "Candies shared (/6)"],
    ["kept", "Candies kept (/6)"],
    ["expectation", "Partner expectation (/6)"],
    ["expectationNote", "Expectation coding"]
  ],
  summaryText: function (rows, h) {
    return rows.length + " children · mean shared = " + h.formatNum(h.meanOf(rows, "shared"), 2) + " of 6 candies";
  },
  computeStats: function (rows, h) {
    var tr = rows.filter(function (r) { return r.condition === "Trustworthiness"; });
    var ge = rows.filter(function (r) { return r.condition === "Generosity"; });
    var equalOrMore = rows.filter(function (r) { return r.shared >= 3; }).length;
    return [
      [tr.length ? h.formatNum(h.meanOf(tr, "shared"), 2) + " / 6" : "—", "mean candies shared in Trustworthiness (n = " + tr.length + ")"],
      [ge.length ? h.formatNum(h.meanOf(ge, "shared"), 2) + " / 6" : "—", "mean candies shared in Generosity (n = " + ge.length + ")"],
      [h.formatPct((equalOrMore / rows.length) * 100, 1), "shared at least half (≥ 3 of 6 candies) with their partner"]
    ];
  },
  renderCharts: function (rows, h) {
    var ages = ["5-6 years old", "7-8 years old"].filter(function (a) {
      return rows.some(function (r) { return r.ageGroup === a; });
    });
    var series = [
      { key: "trust", label: "Trustworthiness", color: "#285c3f", condition: "Trustworthiness" },
      { key: "gen", label: "Generosity", color: "#d9842b", condition: "Generosity" }
    ];
    h.renderStrip({
      hostId: "chart-sharing",
      tableHostId: "chart-sharing-table",
      yMin: -0.3,
      yMax: 6.4,
      yTicks: [0, 1, 2, 3, 4, 5, 6],
      ariaLabel: "Each dot is one child. Horizontal marks are the mean candies shared in that age and condition.",
      series: series,
      groups: ages.map(function (ag) {
        var points = {};
        var means = {};
        series.forEach(function (s) {
          var sub = rows.filter(function (r) { return r.ageGroup === ag && r.condition === s.condition; });
          points[s.key] = sub.map(function (r) { return r.shared; });
          means[s.key] = h.meanOf(sub, "shared");
        });
        return { label: ag.replace(" years old", ""), points: points, means: means };
      }),
      tableHeaders: ["Age group", "Trustworthiness mean (n)", "Generosity mean (n)", "Difference"],
      tableRows: ages.map(function (ag) {
        var subT = rows.filter(function (r) { return r.ageGroup === ag && r.condition === "Trustworthiness"; });
        var subG = rows.filter(function (r) { return r.ageGroup === ag && r.condition === "Generosity"; });
        var mt = h.meanOf(subT, "shared");
        var mg = h.meanOf(subG, "shared");
        var diff = mt != null && mg != null ? mt - mg : null;
        return [
          ag,
          mt != null ? h.formatNum(mt, 2) + " (" + subT.length + ")" : "—",
          mg != null ? h.formatNum(mg, 2) + " (" + subG.length + ")" : "—",
          diff != null ? (diff >= 0 ? "+" : "") + h.formatNum(diff, 2) : "—"
        ];
      })
    });

    var condColors = { Trustworthiness: "#285c3f", Generosity: "#d9842b" };
    h.renderScatter({
      hostId: "chart-expect",
      tableHostId: "chart-expect-table",
      xMin: -0.3,
      xMax: 6.4,
      yMin: -0.3,
      yMax: 6.4,
      xTicks: [0, 1, 2, 3, 4, 5, 6],
      yTicks: [0, 1, 2, 3, 4, 5, 6],
      xLabel: "Candies the child thought the partner expected",
      yLabel: "Candies the child shared",
      identity: true,
      ariaLabel: "Each dot is one child. The dashed line is sharing exactly what they thought the partner expected.",
      series: [
        { key: "Trustworthiness", label: "Trustworthiness", color: "#285c3f" },
        { key: "Generosity", label: "Generosity", color: "#d9842b" }
      ],
      points: rows.filter(function (r) { return r.expectation != null && r.expectation !== ""; }).map(function (r) {
        return { x: Number(r.expectation), y: Number(r.shared), series: r.condition, opacity: "0.55" };
      }),
      tableHeaders: ["Condition", "n", "Mean candies shared", "Mean predicted expectation (numeric n)"],
      tableRows: ["Trustworthiness", "Generosity"].filter(function (c) {
        return rows.some(function (r) { return r.condition === c; });
      }).map(function (c) {
        var sub = rows.filter(function (r) { return r.condition === c; });
        return [c, String(sub.length), h.formatNum(h.meanOf(sub, "shared"), 2), h.formatNum(h.meanOf(sub, "expectation"), 2) + " (n = " + h.countValid(sub, "expectation") + ")"];
      })
    });
  }
};
