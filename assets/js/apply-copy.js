(function () {
  function depthPrefix() {
    var path = window.location.pathname || "/";
    if (/\/index\.html$/i.test(path)) {
      path = path.replace(/\/index\.html$/i, "/");
    }
    var parts = path.split("/").filter(Boolean);
    if (parts.length && /\.html$/i.test(parts[parts.length - 1])) {
      parts.pop();
    }
    return parts.length ? "../".repeat(parts.length) : "";
  }

  function getPath(obj, path) {
    return String(path || "").split(".").reduce(function (acc, key) {
      if (acc == null) return null;
      return acc[key];
    }, obj);
  }

  function applyValue(el, value) {
    if (value == null) return;
    var mode = el.getAttribute("data-copy-mode") || "text";
    if (mode === "html") {
      el.innerHTML = String(value).replace(/\n/g, "<br />");
      return;
    }
    if (mode === "strong-rest") {
      var strong = el.querySelector("strong");
      if (strong) {
        strong.textContent = String(value);
      } else {
        el.textContent = String(value);
      }
      return;
    }
    el.textContent = String(value);
  }

  function applySiteCopy(copy) {
    document.querySelectorAll("[data-copy]").forEach(function (el) {
      var path = el.getAttribute("data-copy");
      applyValue(el, getPath(copy, path));
    });

    document.querySelectorAll("[data-copy-list]").forEach(function (host) {
      var path = host.getAttribute("data-copy-list");
      var list = getPath(copy, path);
      if (!Array.isArray(list)) return;
      list.forEach(function (item, index) {
        var card = host.querySelector('[data-copy-item="' + index + '"]');
        if (!card || !item) return;
        Object.keys(item).forEach(function (key) {
          var node = card.querySelector('[data-copy-field="' + key + '"]');
          if (node && item[key] != null && item[key] !== "") {
            applyValue(node, item[key]);
          }
        });
      });
    });
  }

  function fillStudyPage(study) {
    var page = study && study.page;
    if (!page) return;
    function set(sel, value, html) {
      var el = document.querySelector(sel);
      if (!el || value == null || value === "") return;
      if (html) el.innerHTML = value;
      else el.textContent = value;
    }
    set("[data-page-field=eyebrow]", page.eyebrow);
    set("[data-page-field=title]", page.title);
    set("[data-page-field=byline]", page.byline, true);
    set("[data-page-field=soon]", page.soon);
    set("[data-page-field=question]", page.question);
    set("[data-page-field=participants]", page.participants);
    set("[data-page-field=measured]", page.measured);
    set("[data-page-field=results]", page.results);
    if (page.citation) {
      var cite = document.querySelector("[data-page-field=citation]");
      if (cite) {
        cite.innerHTML = "Citation: " + page.citation;
      }
    }
  }

  var prefix = depthPrefix();
  var jobs = [
    fetch(prefix + "data/site-copy.json")
      .then(function (response) {
        if (!response.ok) throw new Error("copy");
        return response.json();
      })
      .then(applySiteCopy)
      .catch(function () {})
  ];

  var studyId = document.body.getAttribute("data-study-id");
  if (studyId) {
    jobs.push(
      fetch(prefix + "data/studies.json")
        .then(function (response) {
          if (!response.ok) throw new Error("studies");
          return response.json();
        })
        .then(function (data) {
          var study = (data.studies || []).filter(function (item) {
            return item.id === studyId;
          })[0];
          fillStudyPage(study);
        })
        .catch(function () {})
    );
  }

  Promise.all(jobs);
})();
