window.STUDY_EXPLORER_CONFIG = {
  csvName: "forgiveness-summary.csv",
  downloads: [
    { label: "Forgiveness dataset (CSV)", href: "../files/forgiveness_final_mar30.csv" }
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
    ["givenBack", "Returned (/5)"],
    ["thrownAway", "Trashed (/5)"],
    ["judgment", "Verbal evaluation"],
    ["badnessScore", "Badness (1–6)"]
  ],
  summaryText: function (rows, h) {
    return rows.length + " children · mean returned = " + h.formatNum(h.meanOf(rows, "givenBack"), 2) + " of 5 sheets";
  },
  computeStats: function (rows, h) {
    var mg = h.meanOf(rows, "givenBack");
    var allFive = rows.filter(function (r) { return r.givenBack === 5; }).length;
    var mb = h.meanOf(rows, "badnessScore");
    return [
      [h.formatNum(mg, 2) + " / 5", "mean scratch sheets returned to peer (chance = 2.50)"],
      [h.formatPct((allFive / rows.length) * 100, 1), "returned all 5 of 5 sheets (" + allFive + " children)"],
      [h.formatNum(mb, 2) + " / 6", "mean transgressor badness rating (4 = 'a little bad', 6 = 'very, very bad')"]
    ];
  },
  renderCharts: function (rows, h) {
    var ages = ["5-6 year olds", "7-8 year olds", "9-10 year olds"].filter(function (a) {
      return rows.some(function (r) { return r.ageGroup === a; });
    });
    var intents = [
      { key: "base", label: "Baseline", intent: "Baseline", color: "#5d748a" },
      { key: "acc", label: "Accidental harm", intent: "Accidental", color: "#285c3f" },
      { key: "int", label: "Intentional harm", intent: "Intentional", color: "#d9842b" }
    ];
    function intentStats(intent, age) {
      return h.statsOf(rows.filter(function (r) { return r.ageGroup === age && r.intent === intent; }), "givenBack");
    }
    h.renderMarkedLines({
      hostId: "chart-intent-age",
      tableHostId: "chart-intent-age-table",
      yMin: 0,
      yMax: 5,
      yTicks: [0, 1, 2, 3, 4, 5],
      yUnit: "",
      referenceLine: 2.5,
      ariaLabel: "Mean scratch sheets returned by age, with separate lines for baseline, accidental, and intentional harm",
      xLabels: ages,
      series: intents.map(function (series) {
        var stats = ages.map(function (age) { return intentStats(series.intent, age); });
        return {
          key: series.key,
          label: series.label,
          color: series.color,
          values: stats.map(function (s) { return s && s.mean; }),
          lo: stats.map(function (s) { return s && s.lo; }),
          hi: stats.map(function (s) { return s && s.hi; })
        };
      }),
      tableHeaders: ["Age group", "Baseline (/5)", "Accidental harm (/5)", "Intentional harm (/5)"],
      tableRows: ages.map(function (ag) {
        return [ag].concat(intents.map(function (series) {
          var st = intentStats(series.intent, ag);
          return st ? h.formatNum(st.mean, 2) + " (n=" + st.n + ")" : "—";
        }));
      })
    });

    var condOrder = [
      ["Baseline (No Harm)", "Baseline"],
      ["Accidental + Remorse", "Accidental\n+ remorse"],
      ["Accidental + No Remorse", "Accidental\nno remorse"],
      ["Intentional + Remorse", "Intentional\n+ remorse"],
      ["Intentional + No Remorse", "Intentional\nno remorse"]
    ].filter(function (c) {
      return rows.some(function (r) { return r.condition === c[0]; });
    });
    var condStats = condOrder.map(function (c) {
      var sub = rows.filter(function (r) { return r.condition === c[0]; });
      return {
        label: c[1],
        n: sub.length,
        returned: h.statsOf(sub, "givenBack"),
        badness: h.statsOf(sub, "badnessScore")
      };
    });
    h.renderScatter({
      hostId: "chart-badness",
      tableHostId: "chart-badness-table",
      xMin: 0,
      xMax: 5,
      yMin: 1,
      yMax: 6,
      xTicks: [0, 1, 2, 3, 4, 5],
      yTicks: [1, 2, 3, 4, 5, 6],
      xLabel: "Mean sheets returned (of 5)",
      yLabel: "Mean badness (1–6)",
      ariaLabel: "Each point is one condition: how many sheets children returned, against how bad they said the act was",
      series: [{ key: "cond", label: "Condition mean", color: "#c9643b" }],
      points: condStats.map(function (c) {
        return {
          x: c.returned && c.returned.mean,
          y: c.badness && c.badness.mean,
          series: "cond",
          r: 7,
          label: c.label.replace("\n", " ")
        };
      }),
      tableHeaders: ["Condition", "n", "Mean sheets returned (/5)", "Mean badness score (1–6)"],
      tableRows: condOrder.map(function (c, i) {
        var st = condStats[i];
        return [c[0], String(st.n), h.formatNum(st.returned && st.returned.mean, 2), h.formatNum(st.badness && st.badness.mean, 2)];
      })
    });
  }
};
