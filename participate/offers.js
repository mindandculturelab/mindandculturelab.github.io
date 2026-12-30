(function () {
  var root = document.querySelector("[data-participate-offers]");
  var filters = document.getElementById("participate-filters");
  var ageSelect = document.getElementById("participate-age");
  var countEl = document.getElementById("participate-count");
  if (!root) return;

  var offers = [];
  var sortKey = "title";
  var sortDir = 1;
  var columns = [
    ["title", "Study"],
    ["who", "Who"],
    ["ages", "Ages"],
    ["format", "Format"],
    ["where", "Where"],
    ["blurb", "What happens"],
    ["actions", ""]
  ];

  function audienceLabel(offer) {
    return offer.audience === "undergrads" ? "Duke undergraduates" : "Children and families";
  }

  function formatLabel(offer) {
    return offer.mode === "online" ? "Online" : "In person";
  }

  function whereLabel(offer) {
    if (offer.mode === "online") return "Online from home";
    if (offer.audience === "undergrads") return "Duke campus";
    return "Durham lab";
  }

  function subjectFor(offer) {
    if (offer && offer.subject) return offer.subject;
    if (offer && offer.title) return "Participate: " + String(offer.title).replace(/!+$/g, "").trim();
    return "I'd like to participate";
  }

  function interestBody(studyName) {
    var target = studyName
      ? String(studyName).replace(/!+$/g, "").trim()
      : "one of your studies";
    return [
      "Hi!",
      "",
      "My name is NAME, and I would like (MY CHILD) to participate in " + target + ".",
      "",
      "I am interested in ONLINE and/or IN-PERSON (we are located in Durham, North Carolina) studies. Let me know what studies might be available.",
      "The best email to reach me at is EMAIL",
      "",
      "Best,",
      "NAME"
    ].join("\n");
  }

  function mailtoFor(offer) {
    var subject = subjectFor(offer);
    var body = interestBody(offer && offer.title);
    return "mailto:dukemaclab@gmail.com?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
  }

  function ageKeys(offer) {
    var text = String(offer.ages || "");
    if (offer.audience === "undergrads" || /undergrad/i.test(text)) return ["undergrad"];
    var keys = {};
    var range = /(\d+)\s*[–-]\s*(\d+)/g;
    var match;
    while ((match = range.exec(text))) {
      var start = Number(match[1]);
      var end = Number(match[2]);
      var from = Math.min(start, end);
      var to = Math.max(start, end);
      for (var age = from; age <= to; age += 1) keys[String(age)] = true;
    }
    if (!Object.keys(keys).length) {
      var singles = text.match(/\d+/g) || [];
      singles.forEach(function (age) {
        keys[age] = true;
      });
    }
    return Object.keys(keys);
  }

  function ageOptionLabel(key) {
    return key === "undergrad" ? "Duke undergraduates" : "Age " + key;
  }

  function fillAgeOptions() {
    if (!ageSelect) return;
    var seen = {};
    offers.forEach(function (offer) {
      ageKeys(offer).forEach(function (key) {
        seen[key] = true;
      });
    });
    var keys = Object.keys(seen).sort(function (a, b) {
      if (a === "undergrad") return 1;
      if (b === "undergrad") return -1;
      return Number(a) - Number(b);
    });
    var current = ageSelect.value;
    ageSelect.replaceChildren();
    var all = document.createElement("option");
    all.value = "";
    all.textContent = "All ages";
    ageSelect.appendChild(all);
    keys.forEach(function (key) {
      var option = document.createElement("option");
      option.value = key;
      option.textContent = ageOptionLabel(key);
      ageSelect.appendChild(option);
    });
    if (current && seen[current]) ageSelect.value = current;
  }

  function filteredOffers() {
    var who = filters ? document.getElementById("participate-who").value : "";
    var format = filters ? document.getElementById("participate-format").value : "";
    var age = ageSelect ? ageSelect.value : "";
    return offers.filter(function (offer) {
      if (who && offer.audience !== who) return false;
      if (format === "online" && offer.mode !== "online") return false;
      if (format === "person" && offer.mode === "online") return false;
      if (age && ageKeys(offer).indexOf(age) === -1) return false;
      return true;
    });
  }

  function sortValue(offer, key) {
    if (key === "who") return audienceLabel(offer);
    if (key === "format") return formatLabel(offer);
    if (key === "where") return whereLabel(offer);
    if (key === "ages") return offer.ages || "";
    if (key === "blurb") return offer.blurb || "";
    return offer.title || "";
  }

  function sortedOffers(list) {
    return list.slice().sort(function (a, b) {
      var av = String(sortValue(a, sortKey)).toLowerCase();
      var bv = String(sortValue(b, sortKey)).toLowerCase();
      if (av < bv) return -sortDir;
      if (av > bv) return sortDir;
      return 0;
    });
  }

  function render() {
    var rows = sortedOffers(filteredOffers());
    root.replaceChildren();
    if (countEl) {
      countEl.textContent = rows.length === 1 ? "1 open study" : rows.length + " open studies";
      if (!rows.length) countEl.textContent = "No open studies match these filters.";
    }
    if (!rows.length) return;

    var table = document.createElement("table");
    table.className = "participate-table";
    var head = document.createElement("thead");
    var headRow = document.createElement("tr");
    columns.forEach(function (col) {
      var th = document.createElement("th");
      th.scope = "col";
      if (col[0] === "actions") {
        th.textContent = "Join";
      } else {
        var button = document.createElement("button");
        button.type = "button";
        button.setAttribute("data-sort", col[0]);
        button.textContent = col[1] + (sortKey === col[0] ? (sortDir === 1 ? " ↑" : " ↓") : "");
        if (sortKey === col[0]) th.setAttribute("aria-sort", sortDir === 1 ? "ascending" : "descending");
        th.appendChild(button);
      }
      headRow.appendChild(th);
    });
    head.appendChild(headRow);
    table.appendChild(head);

    var body = document.createElement("tbody");
    rows.forEach(function (offer) {
      var index = offers.indexOf(offer);
      var tr = document.createElement("tr");
      tr.setAttribute("data-offer-index", String(index));
      [
        ["title", offer.title || "", "participate-table-study"],
        ["who", audienceLabel(offer), ""],
        ["ages", offer.ages || "", ""],
        ["format", formatLabel(offer), ""],
        ["where", whereLabel(offer), ""],
        ["blurb", offer.blurb || "", "participate-table-blurb"]
      ].forEach(function (cell) {
        var td = document.createElement("td");
        if (cell[2]) td.className = cell[2];
        td.textContent = cell[1];
        if (index >= 0 && (cell[0] === "title" || cell[0] === "ages" || cell[0] === "blurb")) {
          td.setAttribute("data-edit", "participate:offers." + index + "." + cell[0]);
        }
        tr.appendChild(td);
      });
      var actions = document.createElement("td");
      actions.className = "participate-table-actions";
      var mail = document.createElement("a");
      mail.className = "button participate-offer-cta";
      mail.href = mailtoFor(offer);
      mail.textContent = "Request a spot";
      var details = document.createElement("a");
      details.className = "participate-offer-link";
      details.href = offer.study || "../studies/";
      details.textContent = "Study details";
      actions.appendChild(mail);
      actions.appendChild(details);
      tr.appendChild(actions);
      body.appendChild(tr);
    });
    table.appendChild(body);
    root.appendChild(table);
  }

  if (filters) {
    filters.addEventListener("change", render);
    filters.addEventListener("submit", function (event) {
      event.preventDefault();
    });
  }

  root.addEventListener("click", function (event) {
    var button = event.target.closest("button[data-sort]");
    if (!button) return;
    var key = button.getAttribute("data-sort");
    if (sortKey === key) sortDir = -sortDir;
    else {
      sortKey = key;
      sortDir = 1;
    }
    render();
  });

  document.querySelectorAll("[data-participate-mail]").forEach(function (link) {
    link.href = mailtoFor(null);
  });

  fetch("../data/participate.json")
    .then(function (response) {
      if (!response.ok) throw new Error("missing");
      return response.json();
    })
    .then(function (data) {
      offers = data.offers || [];
      fillAgeOptions();
      render();
    })
    .catch(function () {
      root.replaceChildren();
      if (countEl) countEl.textContent = "Open studies could not be loaded.";
    });
})();
