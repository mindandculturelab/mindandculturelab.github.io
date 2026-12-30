window.STUDY_EXPLORER_CONFIG = {
  csvName: "cooperation-battery-summary.csv",
  downloads: [
    { label: "Behavioral dataset (CSV)", href: "../files/tbxc_finaldata_oct15.csv" },
    { label: "Child norms dataset (CSV)", href: "../files/childnorms_mar12.csv" },
    { label: "Adult norms dataset (CSV)", href: "../files/adultnorms_mar12.csv" }
  ],
  defaultSortKey: "country",
  filters: [
    { id: "country", field: "country" },
    { id: "gender", field: "gender" }
  ],
  columns: [
    ["pid", "Participant"],
    ["country", "Society"],
    ["ageGroup", "Age band"],
    ["age", "Age (yrs)"],
    ["gender", "Gender"],
    ["aiRejectPct", "AI rejected (%)", "pct"],
    ["trustShared", "Trust shared (/6)"],
    ["forgGiven", "Forgiveness (/5)"],
    ["honestyReturned", "Honesty returned (/3)"]
  ],
  summaryText: function (rows) {
    var societies = {};
    rows.forEach(function (r) { societies[r.country] = true; });
    var sc = Object.keys(societies).length;
    return rows.length + " children matching filters · " + sc + (sc === 1 ? " society" : " societies");
  },
  computeStats: function (rows, h) {
    var fair = h.meanOf(rows, "aiRejectPct");
    var trust = h.meanOf(rows, "trustShared");
    var forg = h.meanOf(rows, "forgGiven");
    return [
      [h.formatPct(fair, 1), "mean advantageous-inequity rejection rate"],
      [h.formatNum(trust, 2) + " / 6", "mean candies returned in the Trust Game (" + h.formatPct(h.meanOf(rows, "trustPct"), 1) + ")"],
      [h.formatNum(forg, 2) + " / 5", "mean scratch sheets returned in Forgiveness (" + h.formatPct(h.meanOf(rows, "honestyFullPct"), 1) + " returned all extra candies)"]
    ];
  },
  renderCharts: function (rows, h) {
    h.renderLineGridChart({
      hostId: "chart-lines",
      rows: rows,
      groupField: "country",
      xField: "age",
      xMin: 4.5,
      xMax: 13.5,
      xTicks: [6, 8, 10, 12],
      xLabel: "Age",
      legendTitle: "Society",
      ariaLabel: "Four small-multiple plots of fairness, trustworthiness, forgiveness, and honesty by age, with one fitted line and 95% band per society",
      series: [
        { key: "Ecuador (Shuar)", label: "Ecuador (Shuar)", color: "#3436a8" },
        { key: "Peru", label: "Peru", color: "#4fb84f" },
        { key: "Uganda", label: "Uganda", color: "#c8402f" },
        { key: "Canada", label: "Canada", color: "#e6a07d" },
        { key: "USA", label: "USA", color: "#6aa7ae" }
      ],
      panels: [
        {
          title: "Fairness",
          yLabel: "Proportion AI rejected",
          yMin: -0.1,
          yMax: 1.1,
          yTicks: [0, 0.25, 0.5, 0.75, 1],
          digits: 2,
          getY: function (r) { return r.aiRejectPct == null ? null : r.aiRejectPct / 100; }
        },
        {
          title: "Trustworthiness",
          yLabel: "Candies shared (of 6)",
          yMin: 0,
          yMax: 6,
          yTicks: [0, 1, 2, 3, 4, 5, 6],
          getY: function (r) { return r.trustShared; }
        },
        {
          title: "Forgiveness",
          yLabel: "Sheets returned (of 5)",
          yMin: 0,
          yMax: 5,
          yTicks: [0, 1, 2, 3, 4, 5],
          getY: function (r) { return r.forgGiven; }
        },
        {
          title: "Honesty",
          yLabel: "Candies returned (of 3)",
          yMin: -0.2,
          yMax: 3.2,
          yTicks: [0, 1, 2, 3],
          getY: function (r) { return r.honestyReturned; }
        }
      ]
    });
  }
};
