(function () {
  var order = [];
  var photos = {};
  var details = {};
  var gallery = document.querySelector("[data-people-gallery]");
  var detail = document.querySelector("[data-people]");
  var count = document.querySelector("[data-count]");
  var search = document.querySelector("[data-researcher-search]");
  var studies = [];
  var selected = "";

  if (!gallery || !detail || !count || !search) {
    return;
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

  function studiesFor(name) {
    return studies.filter(function (study) {
      return study.leads.indexOf(name) !== -1;
    });
  }

  function filteredNames() {
    var query = search.value.trim().toLowerCase();
    return order.filter(function (name) {
      if (!query) return true;
      var info = details[name];
      var haystack = [name, info && info.role, info && info.education, info && info.bio]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.indexOf(query) !== -1;
    });
  }

  function slugify(name) {
    return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  }

  function nameFromHash() {
    var hash = decodeURIComponent(location.hash.replace(/^#/, "")).trim();
    if (!hash) return "";
    var match = order.filter(function (name) {
      return slugify(name) === hash || name.toLowerCase() === hash.toLowerCase();
    })[0];
    return match || "";
  }

  function setHash(name) {
    if (name) {
      history.replaceState(null, "", "#" + slugify(name));
    } else if (location.hash) {
      history.replaceState(null, "", location.pathname + location.search);
    }
  }

  function renderGallery(names) {
    gallery.replaceChildren();
    names.forEach(function (name) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "people-tile";
      btn.setAttribute("role", "listitem");
      btn.setAttribute("aria-pressed", name === selected ? "true" : "false");
      btn.setAttribute("data-person", name);

      if (photos[name]) {
        var image = document.createElement("img");
        image.className = "people-tile-photo";
        image.src = photos[name];
        image.alt = "";
        image.width = 160;
        image.height = 160;
        image.setAttribute("data-edit-image", "person:" + name);
        btn.appendChild(image);
      } else {
        var initial = document.createElement("span");
        initial.className = "people-tile-initial";
        initial.setAttribute("aria-hidden", "true");
        initial.textContent = name.charAt(0);
        btn.appendChild(initial);
      }

      addText(btn, "span", "people-tile-name", name);
      btn.addEventListener("click", function () {
        selected = selected === name ? "" : name;
        setHash(selected);
        render();
        if (selected) {
          detail.scrollIntoView({ block: "nearest", behavior: "smooth" });
        }
      });
      gallery.appendChild(btn);
    });
  }

  function renderDetail(name) {
    detail.replaceChildren();
    if (!name) {
      detail.hidden = true;
      return;
    }

    var info = details[name];
    var card = document.createElement("article");
    card.className = "person-card person-card-featured";
    card.id = "researcher-detail";

    if (photos[name]) {
      var image = document.createElement("img");
      image.className = "portrait";
      image.src = photos[name];
      image.alt = "";
      image.width = 280;
      image.height = 280;
      image.setAttribute("data-edit-image", "person:" + name);
      card.appendChild(image);
    } else {
      var initial = document.createElement("p");
      initial.className = "initial";
      initial.setAttribute("aria-hidden", "true");
      initial.textContent = name.charAt(0);
      card.appendChild(initial);
    }

    var body = document.createElement("div");
    addText(body, "h2", "", name);
    if (info && info.role) {
      var role = addText(body, "p", "person-role", info.role);
      role.setAttribute("data-edit", "person:" + name + ".role");
    }
    if (info && info.education) {
      var education = addText(body, "p", "person-education", info.education);
      education.setAttribute("data-edit", "person:" + name + ".education");
    }
    if (info && info.bio) {
      var bio = addText(body, "p", "person-bio", info.bio);
      bio.setAttribute("data-edit", "person:" + name + ".bio");
    }
    if (info && info.links && info.links.length) {
      var linkRow = document.createElement("p");
      linkRow.className = "person-links";
      info.links.forEach(function (entry) {
        var ext = document.createElement("a");
        ext.href = entry.href;
        ext.textContent = entry.label;
        if (entry.href.indexOf("mailto:") !== 0) {
          ext.target = "_blank";
          ext.rel = "noopener";
        }
        linkRow.appendChild(ext);
      });
      body.appendChild(linkRow);
    }

    var list = document.createElement("ul");
    list.className = "person-study-list";
    var led = studiesFor(name);
    if (!led.length) {
      addText(body, "p", "person-education", "No open studies listed yet.");
    } else {
      led.forEach(function (study) {
        var item = document.createElement("li");
        var link = document.createElement("a");
        link.href = "../../studies/" + study.id + "/";
        link.textContent = study.name;
        item.appendChild(link);
        list.appendChild(item);
      });
      body.appendChild(list);
    }

    var close = document.createElement("button");
    close.type = "button";
    close.className = "person-close";
    close.textContent = "Close";
    close.addEventListener("click", function () {
      selected = "";
      setHash("");
      render();
    });
    body.appendChild(close);

    card.appendChild(body);
    detail.appendChild(card);
    detail.hidden = false;
  }

  function render() {
    var names = filteredNames();
    if (selected && names.indexOf(selected) === -1) {
      selected = "";
      setHash("");
    }
    if (!names.length) {
      count.textContent = "Nothing matches.";
      gallery.replaceChildren();
      detail.hidden = true;
      detail.replaceChildren();
      return;
    }
    count.textContent = names.length === 1 ? "1 researcher" : names.length + " researchers";
    renderGallery(names);
    renderDetail(selected);
  }

  search.addEventListener("input", function () {
    render();
  });

  window.addEventListener("hashchange", function () {
    selected = nameFromHash();
    render();
  });

  Promise.all([
    fetch("./people.json").then(function (response) {
      if (!response.ok) throw new Error("people");
      return response.json();
    }),
    fetch("../studies.json").then(function (response) {
      if (!response.ok) throw new Error("studies");
      return response.json();
    })
  ])
    .then(function (results) {
      var people = results[0] || {};
      order = people.order || [];
      photos = people.photos || {};
      details = people.details || {};
      studies = (results[1] && results[1].studies) || [];
      selected = nameFromHash();
      render();
    })
    .catch(function () {
      count.textContent = "The researcher list could not be loaded.";
      gallery.replaceChildren();
      detail.replaceChildren();
    });

  window.addEventListener("maclab-editor-ready", function (event) {
    var people = event.detail && event.detail.state && event.detail.state.people;
    if (!people) return;
    order = people.order || order;
    photos = people.photos || photos;
    details = people.details || details;
    render();
  });
})();
