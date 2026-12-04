(function () {
  var bands = [
    { id: "early", label: "Early childhood (3–6)", min: 3, max: 6 },
    { id: "middle", label: "Middle childhood (7–12)", min: 7, max: 12 },
    { id: "adults", label: "Adults (18+)", min: 18, max: null }
  ];

  var results = document.querySelector("[data-results]");
  var count = document.querySelector("[data-count]");
  var searchInput = document.querySelector("[data-search]");
  var ageSelect = document.querySelector("[data-age]");
  var leadSelect = document.querySelector("[data-lead]");
  var viewButtons = document.querySelectorAll("[data-view]");
  var keywordLinks = document.querySelectorAll("[data-keyword]");
  var keywordList = document.querySelector("[data-keywords]") || document.querySelector(".keywords");

  if (!results || !searchInput || !ageSelect || !leadSelect) {
    return;
  }

  var view = "studies";
  var studies = [];
  var photoMap = {
    "Dorsa Amir": "../../assets/images/researchers/dorsa-amir.png",
    "Alissa Rivero": "../../assets/images/researchers/alissa-rivero.jpg",
    "Julia Bainbridge": "../../assets/images/researchers/julia-bainbridge.png",
    "Gita Paladugu": "../../assets/images/researchers/gita-paladugu.png",
    "Serena Spada": "../../assets/images/researchers/serena-spada.png"
  };

  function rangesOf(study) {
    if (study.ranges && study.ranges.length) {
      return study.ranges;
    }
    return [{ min: study.ageMin, max: study.ageMax }];
  }

  function overlaps(range, band) {
    if (range.max !== null && range.max < band.min) {
      return false;
    }
    if (band.max !== null && range.min > band.max) {
      return false;
    }
    return true;
  }

  function inBand(study, bandId) {
    if (!bandId) {
      return true;
    }
    var band = bands.filter(function (item) {
      return item.id === bandId;
    })[0];
    if (!band) {
      return true;
    }
    return rangesOf(study).some(function (range) {
      return overlaps(range, band);
    });
  }

  function keywordId() {
    return decodeURIComponent(location.hash.replace(/^#/, ""));
  }

  function activeKeyword() {
    var id = keywordId();
    var known = false;
    keywordLinks.forEach(function (link) {
      if (link.getAttribute("data-keyword") === id) {
        known = true;
      }
    });
    return known ? id : "";
  }

  function markKeywords(id) {
    keywordLinks.forEach(function (link) {
      if (id && link.getAttribute("data-keyword") === id) {
        link.setAttribute("aria-current", "true");
      } else {
        link.removeAttribute("aria-current");
      }
    });
    if (keywordList) {
      keywordList.classList.toggle("is-collapsed", Boolean(id));
    }
  }

  function filters() {
    return {
      q: searchInput.value.trim().toLowerCase(),
      age: ageSelect.value,
      lead: leadSelect.value,
      keyword: activeKeyword()
    };
  }

  function emptyMessage(state) {
    if (state.keyword && !state.q && !state.age && !state.lead) {
      return "Nothing in the directory is tagged with this word yet.";
    }
    return "Nothing matches.";
  }

  function matches(study, state) {
    if (state.keyword && (study.keywords || []).indexOf(state.keyword) === -1) {
      return false;
    }
    if (state.lead && study.leads.indexOf(state.lead) === -1) {
      return false;
    }
    if (!inBand(study, state.age)) {
      return false;
    }
    if (!state.q) {
      return true;
    }
    var haystack = [study.name, study.topic, study.ageLabel]
      .concat(study.authors || [])
      .concat(study.leads)
      .concat(study.keywords || [])
      .join(" ")
      .toLowerCase();
    return haystack.indexOf(state.q) !== -1;
  }

  function unique(values) {
    return values.filter(function (value, index) {
      return values.indexOf(value) === index;
    }).sort();
  }

  function fillSelect(select, values, placeholder) {
    var current = select.value;
    select.replaceChildren();
    var all = document.createElement("option");
    all.value = "";
    all.textContent = placeholder;
    select.appendChild(all);
    values.forEach(function (value) {
      var option = document.createElement("option");
      option.value = value;
      option.textContent = value;
      select.appendChild(option);
    });
    if (values.indexOf(current) !== -1) {
      select.value = current;
    }
  }

  function authorLine(study) {
    var names = study.authors && study.authors.length ? study.authors : study.leads || [];
    if (names.length < 2) return names.join("");
    if (names.length === 2) return names[0] + " & " + names[1];
    return names.slice(0, -1).join(", ") + ", & " + names[names.length - 1];
  }

  function addText(parent, tag, className, text) {
    var node = document.createElement(tag);
    if (className) {
      node.className = className;
    }
    node.textContent = text;
    parent.appendChild(node);
    return node;
  }

  function renderStudies(list) {
    if (!list.length) {
      count.textContent = emptyMessage(filters());
      return;
    }
    count.textContent = list.length === 1 ? "1 study" : list.length + " studies";
    var ol = document.createElement("ol");
    ol.className = "studies";
    list.forEach(function (study) {
      var item = document.createElement("li");
      item.className = "study";
      item.id = study.id;
      var heading = document.createElement("h3");
      var link = document.createElement("a");
      link.href = "../../studies/" + study.id + "/";
      link.textContent = study.name;
      heading.appendChild(link);
      item.appendChild(heading);
      addText(item, "p", "meta", study.topic + " · " + study.ageLabel);
      addText(item, "p", "card-authors", authorLine(study));
      if (study.explorer || study.procedure) {
        var graphs = document.createElement("p");
        graphs.className = "graphs links";
        if (study.explorer) {
          var graphsLink = document.createElement("a");
          graphsLink.href = "../../studies/" + study.id + "/" + study.explorer;
          graphsLink.textContent = "Look at the data";
          graphs.appendChild(graphsLink);
        }
        if (study.procedure) {
          var procLink = document.createElement("a");
          procLink.href = "../../tasks/?study=" + study.id;
          procLink.textContent = "Experience the procedure in 3D";
          graphs.appendChild(procLink);
        }
        item.appendChild(graphs);
      }
      ol.appendChild(item);
    });
    results.appendChild(ol);
  }

  function renderResearchers(list) {
    var names = unique(
      list.reduce(function (all, study) {
        return all.concat(study.leads);
      }, [])
    );
    var state = filters();
    if (state.lead) {
      names = names.filter(function (name) {
        return name === state.lead;
      });
    }
    if (!names.length) {
      count.textContent = emptyMessage(filters());
      return;
    }
    count.textContent = names.length === 1 ? "1 researcher" : names.length + " researchers";
    var wrap = document.createElement("div");
    wrap.className = "researchers";
    names.forEach(function (name) {
      var block = document.createElement("article");
      block.className = "person";
      var heading = document.createElement("h3");
      var button = document.createElement("button");
      button.type = "button";
      button.className = "person-chip";
      button.setAttribute("data-person", name);
      if (photoMap[name]) {
        var img = document.createElement("img");
        img.className = "portrait-sm";
        img.src = photoMap[name];
        img.alt = "";
        img.width = 40;
        img.height = 40;
        button.appendChild(img);
      } else {
        var initial = document.createElement("span");
        initial.className = "person-chip-initial";
        initial.setAttribute("aria-hidden", "true");
        initial.textContent = name.charAt(0);
        button.appendChild(initial);
      }
      var label = document.createElement("span");
      label.textContent = name;
      button.appendChild(label);
      heading.appendChild(button);
      block.appendChild(heading);
      var ul = document.createElement("ul");
      list.forEach(function (study) {
        if (study.leads.indexOf(name) === -1) {
          return;
        }
        var li = document.createElement("li");
        var studyLink = document.createElement("a");
        studyLink.href = "../../studies/" + study.id + "/";
        studyLink.textContent = study.name + " · " + study.ageLabel;
        li.appendChild(studyLink);
        ul.appendChild(li);
      });
      block.appendChild(ul);
      wrap.appendChild(block);
    });
    results.appendChild(wrap);
  }

  function scrollToResults() {
    results.scrollIntoView({ block: "nearest" });
  }

  function render() {
    var state = filters();
    markKeywords(state.keyword);
    var list = studies.filter(function (study) {
      return matches(study, state);
    });
    results.replaceChildren();
    if (view === "researchers") {
      renderResearchers(list);
    } else {
      renderStudies(list);
    }
    viewButtons.forEach(function (button) {
      button.setAttribute("aria-pressed", String(button.getAttribute("data-view") === view));
    });
  }

  function showPerson(name) {
    leadSelect.value = name;
    view = "studies";
    render();
    var node = results.querySelector(".study");
    if (node) {
      node.scrollIntoView({ block: "nearest" });
    }
  }

  bands.forEach(function (band) {
    var option = document.createElement("option");
    option.value = band.id;
    option.textContent = band.label;
    ageSelect.appendChild(option);
  });

  viewButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      view = button.getAttribute("data-view");
      render();
    });
  });

  [searchInput, ageSelect, leadSelect].forEach(function (field) {
    field.addEventListener("input", render);
    field.addEventListener("change", render);
  });

  if (keywordList) {
    keywordList.addEventListener("click", function (event) {
      var link = event.target.closest("[data-keyword]");
      if (!link) {
        return;
      }
      if (keywordId() === link.getAttribute("data-keyword")) {
        event.preventDefault();
        history.replaceState(null, "", location.pathname + location.search);
        render();
      }
    });
  }

  window.addEventListener("hashchange", function () {
    render();
    if (activeKeyword()) {
      scrollToResults();
    }
  });

  results.addEventListener("click", function (event) {
    var button = event.target.closest("[data-person]");
    if (!button) {
      return;
    }
    showPerson(button.getAttribute("data-person"));
  });

  fetch("../studies.json")
    .then(function (response) {
      if (!response.ok) {
        throw new Error("Could not load studies");
      }
      return response.json();
    })
    .then(function (data) {
      studies = data.studies || [];
      fillSelect(
        leadSelect,
        unique(studies.reduce(function (all, study) { return all.concat(study.leads); }, [])),
        "All researchers"
      );
      render();
      if (activeKeyword()) {
        scrollToResults();
      }
    })
    .catch(function () {
      count.textContent = "Nothing matches.";
      results.replaceChildren();
      addText(results, "p", "empty", "The study list could not be loaded.");
    });
})();
