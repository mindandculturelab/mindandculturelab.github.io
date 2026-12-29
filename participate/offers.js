(function () {
  var root = document.querySelector("[data-participate-offers]");
  if (!root) return;

  var audiences = [
    {
      id: "families",
      headingId: "participate-children",
      title: "For children & families",
      note: "Parent or guardian email required to schedule."
    },
    {
      id: "undergrads",
      headingId: "participate-adults",
      title: "For Duke undergraduates",
      note: "In-person on campus · Email or SONA"
    }
  ];

  function addText(parent, tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    node.textContent = text;
    parent.appendChild(node);
    return node;
  }

  function subjectFor(offer) {
    if (offer.subject) return offer.subject;
    return "Participate: " + String(offer.title || "").replace(/!+$/g, "").trim();
  }

  function modeHeading(audienceId, mode, hasOnline) {
    if (mode === "online") return "Online";
    if (audienceId === "undergrads" && !hasOnline) return "";
    return "In person · Durham, NC";
  }

  function renderOffer(offer, index) {
    var article = document.createElement("article");
    article.className = "participate-offer";
    article.setAttribute("data-offer-index", String(index));
    var top = document.createElement("div");
    top.className = "participate-offer-top";
    var tag = addText(top, "span", "participate-tag", offer.mode === "online" ? "Online" : "In person");
    if (offer.mode !== "online") tag.classList.add("participate-tag-person");
    var ages = addText(top, "span", "participate-ages", offer.ages || "");
    ages.setAttribute("data-edit", "participate:offers." + index + ".ages");
    article.appendChild(top);
    var title = addText(article, "h4", "", offer.title || "");
    title.setAttribute("data-edit", "participate:offers." + index + ".title");
    var blurb = addText(article, "p", "", offer.blurb || "");
    blurb.setAttribute("data-edit", "participate:offers." + index + ".blurb");
    var actions = document.createElement("div");
    actions.className = "participate-offer-actions";
    var mail = document.createElement("a");
    mail.className = "button participate-offer-cta";
    mail.href = "mailto:dukemaclab@gmail.com?subject=" + encodeURIComponent(subjectFor(offer));
    mail.textContent = "Request a spot";
    var details = document.createElement("a");
    details.className = "participate-offer-link";
    details.href = offer.study || "../studies/";
    details.textContent = "Study details";
    actions.appendChild(mail);
    actions.appendChild(details);
    article.appendChild(actions);
    return article;
  }

  function render(offers) {
    root.replaceChildren();
    audiences.forEach(function (audience) {
      var mine = [];
      offers.forEach(function (offer, index) {
        if (offer.audience === audience.id) mine.push({ offer: offer, index: index });
      });
      if (!mine.length) return;
      var section = document.createElement("section");
      section.className = "participate-audience";
      section.setAttribute("aria-labelledby", audience.headingId);
      var head = document.createElement("div");
      head.className = "participate-audience-head";
      var heading = addText(head, "h3", "", audience.title);
      heading.id = audience.headingId;
      addText(head, "p", "", audience.note);
      section.appendChild(head);

      var online = mine.filter(function (row) { return row.offer.mode === "online"; });
      var person = mine.filter(function (row) { return row.offer.mode !== "online"; });
      [
        ["online", online],
        ["person", person]
      ].forEach(function (pair) {
        var mode = pair[0];
        var list = pair[1];
        if (!list.length) return;
        var label = modeHeading(audience.id, mode, online.length > 0);
        var grid = document.createElement("div");
        grid.className = "participate-grid";
        list.forEach(function (row) {
          grid.appendChild(renderOffer(row.offer, row.index));
        });
        if (!label) {
          section.appendChild(grid);
          return;
        }
        var block = document.createElement("div");
        block.className = "participate-mode-block";
        addText(block, "p", "participate-mode-label", label);
        block.appendChild(grid);
        section.appendChild(block);
      });
      root.appendChild(section);
    });
  }

  fetch("../data/participate.json")
    .then(function (response) {
      if (!response.ok) throw new Error("missing");
      return response.json();
    })
    .then(function (data) {
      render(data.offers || []);
    })
    .catch(function () {
      root.replaceChildren();
      addText(root, "p", "", "Open studies could not be loaded.");
    });
})();
