window.STUDY_EXPLORER_CONFIG = {
  csvName: "inequity-participant-summary.csv",
  downloads: [
    { label: "Seven-society reaction time dataset (CSV)", href: "../files/all.countries.rxn.time.FINAL.KMC.with.new.ids.csv" }
  ],
  defaultSortKey: "country",
  maxSheetRows: 450,
  filters: [
    { id: "country", field: "country" },
    { id: "condShort", field: "condShort" },
    { id: "ageGroup", field: "ageGroup" },
    { id: "gender", field: "gender" }
  ],
  columns: [
    ["pid", "Participant"],
    ["country", "Society"],
    ["condition", "Condition"],
    ["ageGroup", "Age group"],
    ["age", "Age (yrs)"],
    ["trials", "Valid trials"],
    ["unequalRejectPct", "Unequal rejected (%)", "pct"],
    ["equalRejectPct", "Equal rejected (%)", "pct"],
    ["unequalRt", "Unequal RT (s)", "num2"],
    ["equalRt", "Equal RT (s)", "num2"]
  ],
  summaryText: function (rows) {
    var totalT = rows.reduce(function (s, r) { return s + (r.trials || 0); }, 0);
    return rows.length + " participant records · " + totalT.toLocaleString() + " Inequity Game trials";
  },
  computeStats: function (rows, h) {
    var di = rows.filter(function (r) { return r.condShort === "DI"; });
    var ai = rows.filter(function (r) { return r.condShort === "AI"; });
    var urt = h.meanOf(rows, "unequalRt");
    var ert = h.meanOf(rows, "equalRt");
    return [
      [di.length ? h.formatPct(h.meanOf(di, "unequalRejectPct"), 1) : "—", "mean rejection of disadvantageous unequal offers (1–4 DI)"],
      [ai.length ? h.formatPct(h.meanOf(ai, "unequalRejectPct"), 1) : "—", "mean rejection of advantageous unequal offers (4–1 AI)"],
      [h.formatNum(urt, 2) + "s vs. " + h.formatNum(ert, 2) + "s", "mean reaction time on unequal vs. equal trials"]
    ];
  },
  renderCharts: function (rows, h) {
    var countries = ["USA", "Canada", "Senegal", "Uganda", "Peru", "India", "Mexico (Maya)"].filter(function (c) {
      return rows.some(function (r) { return r.country === c; });
    });
    var kinds = [
      { key: "di", label: "Disadvantageous (1–4)", cond: "DI", color: "#d9842b" },
      { key: "ai", label: "Advantageous (4–1)", cond: "AI", color: "#285c3f" }
    ];
    function countryStat(country, cond) {
      return h.statsOf(rows.filter(function (r) { return r.country === country && r.condShort === cond; }), "unequalRejectPct");
    }
    h.renderMarkedLines({
      hostId: "chart-reject",
      tableHostId: "chart-reject-table",
      connect: false,
      yMin: 0,
      yMax: 100,
      yTicks: [0, 25, 50, 75, 100],
      yUnit: "%",
      ariaLabel: "Mean rejection of unequal offers by society. Whiskers are 95% confidence intervals. Orange is disadvantageous inequity and green is advantageous inequity.",
      xLabels: countries.map(function (c) { return c === "Mexico (Maya)" ? "Mexico" : c; }),
      series: kinds.map(function (kind) {
        var stats = countries.map(function (c) { return countryStat(c, kind.cond); });
        return {
          key: kind.key,
          label: kind.label,
          color: kind.color,
          values: stats.map(function (s) { return s && s.mean; }),
          lo: stats.map(function (s) { return s && s.lo; }),
          hi: stats.map(function (s) { return s && s.hi; })
        };
      }),
      tableHeaders: ["Society", "n", "DI unequal rejected", "AI unequal rejected", "Equal offers rejected"],
      tableRows: countries.map(function (c) {
        var sub = rows.filter(function (r) { return r.country === c; });
        return [
          c,
          String(sub.length),
          h.formatPct(h.meanOf(sub.filter(function (r) { return r.condShort === "DI"; }), "unequalRejectPct"), 1),
          h.formatPct(h.meanOf(sub.filter(function (r) { return r.condShort === "AI"; }), "unequalRejectPct"), 1),
          h.formatPct(h.meanOf(sub, "equalRejectPct"), 1)
        ];
      })
    });

    var ages = ["4–6 yrs", "7–9 yrs", "10–12 yrs", "13–15 yrs"].filter(function (a) {
      return rows.some(function (r) { return r.ageGroup === a; });
    });
    h.renderMarkedLines({
      hostId: "chart-rt",
      tableHostId: "chart-rt-table",
      yMin: 0,
      yMax: 4.5,
      yTicks: [0, 1, 2, 3, 4],
      yUnit: "s",
      ariaLabel: "Mean decision time by age for unequal and equal offers, with 95% confidence intervals",
      xLabels: ages,
      series: [
        { key: "un", label: "Unequal offers", color: "#5d748a", cond: null },
        { key: "eq", label: "Equal offers", color: "#8fb99f", cond: null }
      ].map(function (series) {
        var field = series.key === "un" ? "unequalRt" : "equalRt";
        var stats = ages.map(function (age) {
          return h.statsOf(rows.filter(function (r) { return r.ageGroup === age; }), field);
        });
        return {
          key: series.key,
          label: series.label,
          color: series.color,
          values: stats.map(function (s) { return s && s.mean; }),
          lo: stats.map(function (s) { return s && s.lo; }),
          hi: stats.map(function (s) { return s && s.hi; })
        };
      }),
      tableHeaders: ["Age group", "n", "Unequal mean RT (s)", "Equal mean RT (s)"],
      tableRows: ages.map(function (age) {
        var sub = rows.filter(function (r) { return r.ageGroup === age; });
        return [age, String(sub.length), h.formatNum(h.meanOf(sub, "unequalRt"), 2) + "s", h.formatNum(h.meanOf(sub, "equalRt"), 2) + "s"        ];
      })
    });
  }
};
