window.STUDY_EXPLORER_CONFIG = {
  csvName: "epistemic-uncertainty-summary.csv",
  downloads: [
    { label: "Main cross-cultural dataset (CSV)", href: "../files/EpistemicPhysicalDeid.csv" },
    { label: "Nicaragua Mayangna dataset (CSV)", href: "../files/EpistemicPhysNicaraguaDeid.csv" }
  ],
  defaultSortKey: "site",
  filters: [
    { id: "site", field: "site" },
    { id: "ageBand", field: "ageBand" },
    { id: "sex", field: "sex" },
    { id: "seenDice", field: "seenDice" }
  ],
  columns: [
    ["pid", "Participant"],
    ["site", "Site"],
    ["age", "Age (yrs)"],
    ["sex", "Gender"],
    ["seenDice", "Seen dice before"],
    ["compCheck", "Comprehension"],
    ["choice", "Chosen test game"],
    ["wonGame", "Test outcome"]
  ],
  summaryText: function (rows, h) {
    var epCount = rows.filter(function (r) { return r.epistemicPct === 100; }).length;
    return epCount + " of " + rows.length + " participants (" + h.formatPct((epCount / rows.length) * 100, 1) + ") chose Roll-Then-Guess (epistemic)";
  },
  computeStats: function (rows, h) {
    var ep = h.meanOf(rows, "epistemicPct");
    var noDice = rows.filter(function (r) { return r.seenDice === "No"; });
    var firstTry = rows.filter(function (r) { return r.compCheck === "first try"; });
    return [
      [h.formatPct(ep, 1), "chose Roll-Then-Guess (epistemic uncertainty)"],
      [noDice.length ? h.formatPct(h.meanOf(noDice, "epistemicPct"), 1) : "—", "epistemic choice among participants with zero prior dice exposure (n = " + noDice.length + ")"],
      [h.formatPct((firstTry.length / rows.length) * 100, 1), "passed task comprehension on the very first try"]
    ];
  },
  renderCharts: function (rows, h) {
    var sites = ["USA", "Bolivia (Tsimané)", "Iran"].filter(function (s) {
      return rows.some(function (r) { return r.site === s; });
    });
    var siteStats = sites.map(function (s) {
      return h.statsOf(rows.filter(function (r) { return r.site === s; }), "epistemicPct");
    });
    h.renderMarkedLines({
      hostId: "chart-site",
      tableHostId: "chart-site-table",
      connect: false,
      yMin: 0,
      yMax: 100,
      yTicks: [0, 25, 50, 75, 100],
      yUnit: "%",
      referenceLine: 50,
      ariaLabel: "Share choosing Roll-Then-Guess by culture, with 95% confidence intervals and a 50% chance line",
      xLabels: sites.map(function (s, i) { return s + "\nn = " + (siteStats[i] ? siteStats[i].n : 0); }),
      series: [{
        key: "ep",
        label: "Roll-Then-Guess (epistemic)",
        color: "#285c3f",
        values: siteStats.map(function (s) { return s && s.mean; }),
        lo: siteStats.map(function (s) { return s && s.lo; }),
        hi: siteStats.map(function (s) { return s && s.hi; })
      }],
      tableHeaders: ["Site", "n", "Roll-Then-Guess (Epistemic)", "Guess-Then-Roll (Physical)", "Had seen dice"],
      tableRows: sites.map(function (s, i) {
        var sub = rows.filter(function (r) { return r.site === s; });
        var st = siteStats[i];
        var seen = sub.filter(function (r) { return r.seenDice === "Yes"; }).length;
        return [s, String(sub.length), h.formatPct(st && st.mean, 1), h.formatPct(st ? 100 - st.mean : null, 1), seen + " / " + sub.length];
      })
    });

    var bands = [
      ["4–7 yrs", "6–7 years"],
      ["8–10 yrs", "8–10 years"],
      ["11–17 yrs", "11–19 years"]
    ].filter(function (b) {
      return rows.some(function (r) { return r.ageBand === b[0]; });
    });
    var ageStats = bands.map(function (b) {
      return h.statsOf(rows.filter(function (r) { return r.ageBand === b[0]; }), "epistemicPct");
    });
    h.renderMarkedLines({
      hostId: "chart-age",
      tableHostId: "chart-age-table",
      yMin: 0,
      yMax: 100,
      yTicks: [0, 25, 50, 75, 100],
      yUnit: "%",
      referenceLine: 50,
      ariaLabel: "Share choosing Roll-Then-Guess across age, with 95% confidence intervals. The dashed line is 50%.",
      xLabels: bands.map(function (b, i) { return b[1] + "\nn = " + (ageStats[i] ? ageStats[i].n : 0); }),
      series: [{
        key: "ep",
        label: "Roll-Then-Guess (epistemic)",
        color: "#4e8f69",
        values: ageStats.map(function (s) { return s && s.mean; }),
        lo: ageStats.map(function (s) { return s && s.lo; }),
        hi: ageStats.map(function (s) { return s && s.hi; })
      }],
      tableHeaders: ["Age band", "n", "Mean age (yrs)", "Epistemic (Roll-Then-Guess)", "Physical (Guess-Then-Roll)"],
      tableRows: bands.map(function (b, i) {
        var sub = rows.filter(function (r) { return r.ageBand === b[0]; });
        var st = ageStats[i];
        return [b[1], String(sub.length), h.formatNum(h.meanOf(sub, "age"), 1), h.formatPct(st && st.mean, 1), h.formatPct(st ? 100 - st.mean : null, 1)];
      })
    });
  }
};
