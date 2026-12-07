(function () {
  var USER = "alissa.rivero";
  var PASS_HASH = "9f79d46789159fde2ce018beb8417f80b6856be31d861688b59a2db120ae7e2b";
  var SESSION_KEY = "maclab-editor";
  var TOKEN_KEY = "maclab-github-token";
  var REPO = "mindandculturelab/mindandculturelab.github.io";
  var TOPICS = [
    "Exploration",
    "Morality",
    "Cooperation",
    "Generosity",
    "Decision-making",
    "Social Cognition",
    "Randomization",
    "Creativity",
    "Persistence"
  ];

  var loginPanel = document.getElementById("login-panel");
  var loginForm = document.getElementById("login-form");
  var loginError = document.getElementById("login-error");
  var editor = document.getElementById("editor");
  var tokenStatus = document.getElementById("token-status");
  var tokenPanel = document.getElementById("token-panel");
  var tokenInput = document.getElementById("token-input");
  var tokenSave = document.getElementById("token-save");
  var tokenCancel = document.getElementById("token-cancel");
  var catalogForm = document.getElementById("catalog-form");
  var catalogStudy = document.getElementById("catalog-study");
  var catalogName = document.getElementById("catalog-name");
  var catalogTopic = document.getElementById("catalog-topic");
  var catalogAge = document.getElementById("catalog-age");
  var catalogAuthors = document.getElementById("catalog-authors");
  var catalogLeads = document.getElementById("catalog-leads");
  var catalogCitation = document.getElementById("catalog-citation");
  var catalogStatus = document.getElementById("catalog-status");
  var newForm = document.getElementById("new-study-form");
  var newName = document.getElementById("new-name");
  var newSlug = document.getElementById("new-slug");
  var newTopic = document.getElementById("new-topic");
  var newAge = document.getElementById("new-age");
  var newAuthors = document.getElementById("new-authors");
  var newLeads = document.getElementById("new-leads");
  var newQuestion = document.getElementById("new-question");
  var newParticipants = document.getElementById("new-participants");
  var newMeasured = document.getElementById("new-measured");
  var newCitation = document.getElementById("new-citation");
  var newCollecting = document.getElementById("new-collecting");
  var newStatus = document.getElementById("new-status");
  var participateForm = document.getElementById("participate-form");
  var offerList = document.getElementById("offer-list");
  var participateStatus = document.getElementById("participate-status");
  var uploadForm = document.getElementById("upload-form");
  var uploadStudy = document.getElementById("upload-study");
  var uploadLabel = document.getElementById("upload-label");
  var uploadFile = document.getElementById("upload-file");
  var uploadStatus = document.getElementById("upload-status");
  var copySection = document.getElementById("copy-section");
  var copyForm = document.getElementById("copy-form");
  var copyFields = document.getElementById("copy-fields");
  var copyStatus = document.getElementById("copy-status");

  var baseSha = "";
  var catalog = null;
  var drafts = {};
  var currentId = "";
  var pageHtml = {};
  var publishing = false;
  var loaded = false;
  var siteCopy = null;
  var peopleData = null;
  var walkCopy = {};
  var WALKTHROUGHS = [
    { id: "pure-coordination", label: "Walkthrough · Pure Coordination" },
    { id: "epistemic-uncertainty", label: "Walkthrough · Epistemic Uncertainty" },
    { id: "trust-apparatus", label: "Walkthrough · Trust Apparatus" },
    { id: "inequity-game", label: "Walkthrough · Inequity Game" },
    { id: "cooperation-battery", label: "Walkthrough · Cooperation Battery" },
    { id: "forgiveness-task", label: "Walkthrough · Forgiveness Task" },
    { id: "marble-draw", label: "Walkthrough · Marble Draw" },
    { id: "macarthur-ladder", label: "Walkthrough · MacArthur Ladder" },
    { id: "novel-object-exploration", label: "Walkthrough · Novel Toy" },
    { id: "volcano-escape", label: "Walkthrough · Volcano Escape" }
  ];
  var SITE_SECTIONS = [
    { id: "chrome", label: "Navigation & footer" },
    { id: "home", label: "Home" },
    { id: "participate", label: "Participate" },
    { id: "data", label: "Data" },
    { id: "topics", label: "Topics" },
    { id: "sites", label: "Testing Sites" },
    { id: "studies", label: "Studies directory" },
    { id: "researchers", label: "Researchers" },
    { id: "tasks", label: "Tasks picker" }
  ];

  function sha256(text) {
    var data = new TextEncoder().encode(text);
    return crypto.subtle.digest("SHA-256", data).then(function (buf) {
      return Array.prototype.map.call(new Uint8Array(buf), function (byte) {
        return byte.toString(16).padStart(2, "0");
      }).join("");
    });
  }

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function splitNames(value) {
    return String(value || "").split(/,|\s&\s/).map(function (part) {
      return part.trim();
    }).filter(Boolean);
  }

  function joinNames(names) {
    return (names || []).join(", ");
  }

  function authorHtml(names) {
    var safe = names.map(esc);
    if (safe.length < 2) return safe.join("");
    if (safe.length === 2) return safe[0] + " &amp; " + safe[1];
    return safe.slice(0, -1).join(", ") + ", &amp; " + safe[safe.length - 1];
  }

  function topicId(label) {
    return String(label || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }

  function slugify(text) {
    return String(text || "").toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
  }

  function agesPhrase(label) {
    if (/^ages\b/i.test(label)) return label;
    return "Ages " + label;
  }

  function parseAges(label) {
    var parts = String(label || "").split(/\s*(?:,|&|\band\b)\s*/i).map(function (part) {
      return part.trim();
    }).filter(Boolean);
    var ranges = [];
    parts.forEach(function (part) {
      var span = part.match(/(\d+)\s*[–—-]\s*(\d+)/);
      var plus = part.match(/(\d+)\s*\+/);
      if (span) {
        ranges.push({ min: Number(span[1]), max: Number(span[2]) });
      } else if (plus) {
        ranges.push({ min: Number(plus[1]), max: null });
      }
    });
    var mins = ranges.map(function (range) { return range.min; });
    var maxes = ranges.map(function (range) { return range.max; }).filter(function (max) {
      return max !== null;
    });
    return {
      ageMin: mins.length ? Math.min.apply(null, mins) : null,
      ageMax: maxes.length ? Math.max.apply(null, maxes) : null,
      ranges: ranges
    };
  }

  function jsonText(value) {
    return JSON.stringify(value, null, 2) + "\n";
  }

  function setTokenStatus() {
    tokenStatus.textContent = localStorage.getItem(TOKEN_KEY)
      ? "A GitHub token is saved in this browser."
      : "No token yet. The first publish will ask for one.";
  }

  function gh(token, method, path, body) {
    return fetch("https://api.github.com" + path, {
      method: method,
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: "Bearer " + token,
        "X-GitHub-Api-Version": "2022-11-28",
        "Content-Type": "application/json"
      },
      body: body ? JSON.stringify(body) : undefined
    }).then(function (response) {
      return response.text().then(function (text) {
        var data = {};
        if (text) {
          try { data = JSON.parse(text); } catch (err) { data = {}; }
        }
        if (!response.ok) {
          var message = data && data.message ? data.message : "GitHub returned " + response.status;
          if (response.status === 401 || response.status === 403) {
            message = "GitHub did not accept that token. It needs contents access to this repository.";
          }
          var error = new Error(message);
          error.status = response.status;
          throw error;
        }
        return data;
      });
    });
  }

  function rememberBase() {
    var headers = { Accept: "application/vnd.github+json" };
    var token = localStorage.getItem(TOKEN_KEY);
    if (token) headers.Authorization = "Bearer " + token;
    return fetch("https://api.github.com/repos/" + REPO + "/git/ref/heads/main", { headers: headers })
      .then(function (response) {
        if (!response.ok) throw new Error("ref");
        return response.json();
      })
      .then(function (ref) {
        if (!baseSha) baseSha = ref.object.sha;
        return baseSha;
      })
      .catch(function () {
        return "";
      });
  }

  function publishFiles(token, message, files) {
    return gh(token, "GET", "/repos/" + REPO + "/git/ref/heads/main").then(function (ref) {
      var head = ref.object.sha;
      if (baseSha && head !== baseSha) {
        throw new Error("The site was updated since you opened the editor. Reload this page, then publish again.");
      }
      return gh(token, "GET", "/repos/" + REPO + "/git/commits/" + head).then(function (commit) {
        return Promise.all(files.map(function (file) {
          var payload = file.base64
            ? { content: file.base64, encoding: "base64" }
            : { content: file.text, encoding: "utf-8" };
          return gh(token, "POST", "/repos/" + REPO + "/git/blobs", payload).then(function (blob) {
            return { path: file.path, mode: "100644", type: "blob", sha: blob.sha };
          });
        })).then(function (tree) {
          return gh(token, "POST", "/repos/" + REPO + "/git/trees", {
            base_tree: commit.tree.sha,
            tree: tree
          });
        }).then(function (tree) {
          return gh(token, "POST", "/repos/" + REPO + "/git/commits", {
            message: message,
            tree: tree.sha,
            parents: [head]
          });
        }).then(function (made) {
          return gh(token, "PATCH", "/repos/" + REPO + "/git/refs/heads/main", { sha: made.sha }).then(function () {
            baseSha = made.sha;
          });
        });
      });
    });
  }

  function ensureToken() {
    var existing = localStorage.getItem(TOKEN_KEY);
    if (existing) return Promise.resolve(existing);
    return new Promise(function (resolve, reject) {
      tokenPanel.hidden = false;
      tokenInput.value = "";
      tokenInput.focus();
      function finish(token) {
        tokenSave.onclick = null;
        tokenCancel.onclick = null;
        tokenPanel.hidden = true;
        if (!token) {
          reject(new Error("Publish cancelled."));
          return;
        }
        localStorage.setItem(TOKEN_KEY, token);
        setTokenStatus();
        resolve(token);
      }
      tokenSave.onclick = function () {
        var token = tokenInput.value.trim();
        if (!token) return;
        finish(token);
      };
      tokenCancel.onclick = function () {
        finish("");
      };
    });
  }

  function runPublish(statusEl, message, files) {
    if (publishing) return Promise.resolve(false);
    publishing = true;
    statusEl.textContent = "Publishing…";
    return ensureToken().then(function (token) {
      return publishFiles(token, message, files);
    }).then(function () {
      statusEl.textContent = "Published. GitHub Pages will show it after the site refreshes.";
      return true;
    }).catch(function (err) {
      statusEl.textContent = err && err.message ? err.message : "Publish failed.";
      return false;
    }).then(function (ok) {
      publishing = false;
      return ok;
    });
  }

  function fillTopicSelect(select, current) {
    var topics = TOPICS.slice();
    if (current && topics.indexOf(current) === -1) topics.push(current);
    select.replaceChildren();
    topics.forEach(function (topic) {
      var option = document.createElement("option");
      option.value = topic;
      option.textContent = topic;
      select.appendChild(option);
    });
    select.value = current && topics.indexOf(current) !== -1 ? current : topics[0];
  }

  function fillStudySelect(select, preferred) {
    var current = preferred || select.value;
    select.replaceChildren();
    catalog.studies.forEach(function (study) {
      var option = document.createElement("option");
      option.value = study.id;
      option.textContent = study.name;
      select.appendChild(option);
    });
    if (current && catalog.studies.some(function (study) { return study.id === current; })) {
      select.value = current;
    }
  }

  function draftFrom(study) {
    return {
      name: study.name || "",
      topic: study.topic || TOPICS[0],
      ageLabel: study.ageLabel || "",
      authors: (study.authors || []).slice(),
      leads: (study.leads || []).slice(),
      citation: typeof study.citation === "string" ? study.citation : ""
    };
  }

  function readCatalogForm() {
    if (!currentId || !drafts[currentId]) return;
    var draft = drafts[currentId];
    draft.name = catalogName.value.trim();
    draft.topic = catalogTopic.value;
    draft.ageLabel = catalogAge.value.trim();
    draft.authors = splitNames(catalogAuthors.value);
    draft.leads = splitNames(catalogLeads.value);
    draft.citation = catalogCitation.value.trim();
  }

  function fillCatalogForm(id) {
    var draft = drafts[id];
    if (!draft) return;
    currentId = id;
    catalogName.value = draft.name;
    fillTopicSelect(catalogTopic, draft.topic);
    catalogAge.value = draft.ageLabel;
    catalogAuthors.value = joinNames(draft.authors);
    catalogLeads.value = joinNames(draft.leads);
    catalogCitation.value = draft.citation;
  }

  function invalidDraft() {
    var ids = Object.keys(drafts);
    for (var i = 0; i < ids.length; i += 1) {
      var draft = drafts[ids[i]];
      if (!draft.name || !draft.topic || !draft.ageLabel || !draft.authors.length) return ids[i];
    }
    return "";
  }

  function applyDrafts() {
    catalog.studies.forEach(function (study) {
      var draft = drafts[study.id];
      if (!draft) return;
      study.name = draft.name;
      study.topic = draft.topic;
      study.ageLabel = draft.ageLabel;
      study.authors = draft.authors.slice();
      study.leads = (draft.leads.length ? draft.leads : draft.authors).slice();
      study.citation = draft.citation ? draft.citation : null;
    });
  }

  function studyById(id) {
    return catalog.studies.filter(function (study) { return study.id === id; })[0] || null;
  }

  function sectionHtml(title, text, field) {
    if (!text) return "";
    var inner = field
      ? "<span data-page-field=\"" + esc(field) + "\">" + esc(text) + "</span>"
      : esc(text);
    return "      <section>\n        <h2>" + esc(title) + "</h2>\n        <p>" + inner + "</p>\n      </section>\n";
  }

  function studyPage(study, page) {
    var slug = topicId(study.topic);
    var bits = sectionHtml("Participants", page.participants, "participants") + sectionHtml("What was measured", page.measured, "measured");
    var question = page.question
      ? "    <div class=\"study-question\">\n      <h2>Research question</h2>\n      <p><span data-page-field=\"question\">" + esc(page.question) + "</span></p>\n    </div>\n"
      : "";
    var soon = page.collecting
      ? "    <p class=\"study-soon\"><span data-page-field=\"soon\">This study is still in data collection! Check back soon to see the results.</span></p>\n"
      : "";
    var bitsBlock = bits
      ? "    <div class=\"study-bits\">\n" + bits + "    </div>\n"
      : "";
    var description = study.name + ". " + study.topic + ". " + agesPhrase(study.ageLabel) + ".";
    return "<!DOCTYPE html>\n<html lang=\"en\">\n  <head>\n    <meta charset=\"utf-8\" />\n    <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\" />\n    <title>" + esc(study.name) + " — Mind &amp; Culture Lab</title>\n    <meta name=\"description\" content=\"" + esc(description) + "\" />\n    <meta name=\"robots\" content=\"index, follow\" />\n    <link rel=\"canonical\" href=\"https://mindandculturelab.github.io/studies/" + esc(study.id) + "/\" />\n    <meta property=\"og:title\" content=\"" + esc(study.name) + " — Mind &amp; Culture Lab\" />\n    <meta property=\"og:description\" content=\"" + esc(description) + "\" />\n    <meta property=\"og:url\" content=\"https://mindandculturelab.github.io/studies/" + esc(study.id) + "/\" />\n    <meta property=\"og:image\" content=\"https://mindandculturelab.github.io/assets/images/og-image.svg\" />\n    <meta name=\"theme-color\" content=\"#3d7a56\" />\n    <link rel=\"icon\" href=\"../../assets/images/favicon.svg\" type=\"image/svg+xml\" />\n    <link rel=\"icon\" href=\"../../assets/images/favicon-32.png\" type=\"image/png\" sizes=\"32x32\" />\n    <link rel=\"shortcut icon\" href=\"../../favicon.ico\" />\n    <link rel=\"apple-touch-icon\" href=\"../../assets/images/apple-touch-icon.png\" sizes=\"180x180\" />\n    <link rel=\"preconnect\" href=\"https://fonts.googleapis.com\" />\n    <link rel=\"preconnect\" href=\"https://fonts.gstatic.com\" crossorigin />\n    <link href=\"https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,560;700&family=Source+Sans+3:wght@400;500;600;700&display=swap\" rel=\"stylesheet\" />\n    <link rel=\"stylesheet\" href=\"../../assets/css/styles.css\" />\n    <script src=\"../../site-config.js\"></script>\n    <script src=\"../../assets/js/apply-site-url.js\"></script>\n  </head>\n  <body data-study-id=\"" + esc(study.id) + "\">\n    <a class=\"skip-link\" href=\"#main\">Skip to content</a>\n    <header class=\"site-header\">\n      <div class=\"wrap bar\">\n        <a class=\"logo\" href=\"../../index.html\">\n          <img src=\"../../assets/images/maclab-mark.png\" alt=\"\" width=\"280\" height=\"254\" />\n          <span class=\"logo-lockup\">\n            <span class=\"logo-name\">Mind &amp; Culture Lab</span>\n          </span>\n        </a>\n        <button class=\"nav-toggle\" type=\"button\" data-nav-toggle aria-expanded=\"false\" aria-controls=\"site-nav\">Menu</button>\n        <nav id=\"site-nav\" class=\"site-nav\" data-nav aria-label=\"Primary\">\n          <a href=\"../../data/\" data-copy=\"nav.data\">Data</a>\n          <a href=\"../../tasks/\" data-copy=\"nav.tasks\">Tasks</a>\n          <a href=\"../../sites/\" data-copy=\"nav.sites\">Testing Sites</a>\n          <a href=\"../../index.html#about\" data-copy=\"nav.about\">About</a>\n          <a href=\"../../index.html#contact\" data-copy=\"nav.contact\">Contact</a>\n          <a class=\"nav-participate\" href=\"../../participate/\" data-copy=\"nav.participate\">Participate</a>\n          <a class=\"nav-external\" href=\"https://www.mindandculturelab.com/\" target=\"_blank\" rel=\"noopener\"><span data-copy=\"nav.labSite\">Lab Site</span> <span aria-hidden=\"true\">↗</span></a>\n        </nav>\n      </div>\n      <div class=\"stripe\" aria-hidden=\"true\"></div>\n    </header>\n    <main id=\"main\" class=\"study-sheet\">\n  <article class=\"wrap study-sheet-inner\">\n    <p class=\"eyebrow\"><span data-page-field=\"eyebrow\">Study · " + esc(study.topic) + "</span></p>\n    <h1><span data-page-field=\"title\">" + esc(study.name) + "</span></h1>\n    <p class=\"study-byline\"><span data-page-field=\"byline\"><strong>" + authorHtml(study.authors) + "</strong> · " + esc(agesPhrase(study.ageLabel)) + "</span></p>\n" + soon + question + bitsBlock + "    <nav class=\"study-links\" aria-label=\"Paper, task, and files\">\n      <a href=\"../../data/topics/#" + esc(slug) + "\">Related topic</a>\n      <a href=\"../../data/researchers/\">Researchers</a>\n    </nav>\n    <p class=\"study-back\"><a class=\"crumb-link\" href=\"../\">← All studies</a></p>\n  </article>\n</main>\n    <footer class=\"site-footer\">\n      <div class=\"wrap footer-inner\">\n        <div class=\"footer-brand\">\n          <p class=\"footer-title\"><span data-copy=\"footer.titlePrefix\">© </span><span data-year>2026</span><span data-copy=\"footer.titleSuffix\"> Mind &amp; Culture Lab · Duke University</span></p>\n          <p class=\"footer-sub\"><span data-copy=\"footer.sub\">Department of Psychology &amp; Neuroscience · Durham, North Carolina</span></p>\n          <p class=\"footer-contact\">\n            <a href=\"mailto:dukemaclab@gmail.com\"><span data-copy=\"footer.email\">dukemaclab@gmail.com</span></a>\n            <span aria-hidden=\"true\"> · </span>\n            <a href=\"../../index.html#contact\">Contact</a>\n          </p>\n        </div>\n        <nav class=\"footer-nav\" aria-label=\"Footer\">\n          <a href=\"../../data/\">Data</a>\n          <a href=\"../../tasks/\">Tasks</a>\n          <a href=\"../../sites/\">Testing Sites</a>\n          <a href=\"../../data/researchers/\">Researchers</a>\n          <a href=\"https://www.mindandculturelab.com/\" target=\"_blank\" rel=\"noopener\">Lab Website ↗</a>\n        </nav>\n      </div>\n    </footer>\n    <script src=\"../../assets/js/main.js\"></script>\n    <script src=\"../../assets/js/apply-copy.js\"></script>\n  </body>\n</html>\n";
  }

  function withSitemap(xml, slug) {
    var loc = "https://mindandculturelab.github.io/studies/" + slug + "/";
    if (xml.indexOf(loc) !== -1) return xml;
    var block = "  <url>\n    <loc>" + loc + "</loc>\n    <priority>0.6</priority>\n  </url>\n";
    return xml.replace("</urlset>", block + "</urlset>");
  }

  function linkStudyPage(html, label, href) {
    if (html.indexOf('href="' + href + '"') !== -1) return html;
    var close = html.indexOf("</nav>");
    if (close === -1) return html;
    var line = "      <a href=\"" + esc(href) + "\">" + esc(label) + "</a>\n    ";
    return html.slice(0, close) + line + html.slice(close);
  }

  function safeName(name) {
    var base = String(name || "").split(/[/\\]/).pop();
    var cleaned = base.replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "");
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]*\.(csv|json|pdf)$/i.test(cleaned)) return "";
    return cleaned;
  }

  function readFileBase64(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () {
        var result = String(reader.result || "");
        var comma = result.indexOf(",");
        if (comma === -1) {
          reject(new Error("Could not read that file."));
          return;
        }
        resolve(result.slice(comma + 1));
      };
      reader.onerror = function () {
        reject(new Error("Could not read that file."));
      };
      reader.readAsDataURL(file);
    });
  }

  function labeledInput(card, label, field, value, multiline) {
    var wrap = document.createElement("label");
    wrap.className = "editor-field";
    var span = document.createElement("span");
    span.textContent = label;
    var input = document.createElement(multiline ? "textarea" : "input");
    input.setAttribute("data-field", field);
    input.value = value || "";
    wrap.appendChild(span);
    wrap.appendChild(input);
    card.appendChild(wrap);
    return input;
  }

  function labeledSelect(card, label, field, value, options) {
    var wrap = document.createElement("label");
    wrap.className = "editor-field";
    var span = document.createElement("span");
    span.textContent = label;
    var select = document.createElement("select");
    select.setAttribute("data-field", field);
    options.forEach(function (option) {
      var node = document.createElement("option");
      node.value = option[0];
      node.textContent = option[1];
      select.appendChild(node);
    });
    select.value = value;
    wrap.appendChild(span);
    wrap.appendChild(select);
    card.appendChild(wrap);
  }

  function offerCard(offer) {
    var card = document.createElement("fieldset");
    card.className = "editor-offer";
    card.setAttribute("data-offer", "");
    if (offer.subject) card.setAttribute("data-subject", offer.subject);
    labeledSelect(card, "Audience", "audience", offer.audience || "families", [
      ["families", "Children and families"],
      ["undergrads", "Duke undergraduates"]
    ]);
    labeledSelect(card, "Where", "mode", offer.mode === "online" ? "online" : "person", [
      ["online", "Online"],
      ["person", "In person"]
    ]);
    labeledInput(card, "Title", "title", offer.title);
    labeledInput(card, "Ages", "ages", offer.ages);
    labeledInput(card, "Description", "blurb", offer.blurb, true);
    labeledInput(card, "Study link", "study", offer.study || "../studies/");
    var remove = document.createElement("button");
    remove.type = "button";
    remove.className = "editor-text";
    remove.textContent = "Remove card";
    remove.addEventListener("click", function () {
      card.remove();
    });
    card.appendChild(remove);
    return card;
  }

  function renderOffers(offers) {
    offerList.replaceChildren();
    (offers || []).forEach(function (offer) {
      offerList.appendChild(offerCard(offer));
    });
  }

  function readOffers() {
    var cards = offerList.querySelectorAll("[data-offer]");
    var offers = [];
    for (var i = 0; i < cards.length; i += 1) {
      var card = cards[i];
      var offer = {
        audience: card.querySelector("[data-field=audience]").value,
        mode: card.querySelector("[data-field=mode]").value,
        title: card.querySelector("[data-field=title]").value.trim(),
        ages: card.querySelector("[data-field=ages]").value.trim(),
        blurb: card.querySelector("[data-field=blurb]").value.trim(),
        study: card.querySelector("[data-field=study]").value.trim()
      };
      var subject = card.getAttribute("data-subject");
      if (subject) offer.subject = subject;
      var any = offer.title || offer.ages || offer.blurb || (offer.study && offer.study !== "../studies/");
      if (!any) continue;
      if (!offer.title || !offer.ages || !offer.blurb || !offer.study) {
        return { error: "Each participate card needs a title, ages, description, and study link." };
      }
      offers.push(offer);
    }
    return { offers: offers };
  }

  function loadStudyPage(id) {
    if (pageHtml[id]) return Promise.resolve(pageHtml[id]);
    return fetch("../studies/" + id + "/index.html").then(function (response) {
      if (!response.ok) throw new Error("That study page could not be loaded.");
      return response.text();
    });
  }

  function fieldLabel(key) {
    return key
      .replace(/([A-Z])/g, " $1")
      .replace(/[_-]+/g, " ")
      .replace(/^\w/, function (ch) { return ch.toUpperCase(); });
  }

  function addTextField(host, key, label, value, multiline) {
    var wrap = document.createElement("label");
    wrap.className = "editor-field";
    var span = document.createElement("span");
    span.textContent = label;
    wrap.appendChild(span);
    var input = multiline || (String(value || "").length > 80)
      ? document.createElement("textarea")
      : document.createElement("input");
    input.setAttribute("data-copy-key", key);
    input.value = value == null ? "" : String(value);
    wrap.appendChild(input);
    host.appendChild(wrap);
    return input;
  }

  function fillCopySections() {
    copySection.replaceChildren();
    SITE_SECTIONS.forEach(function (section) {
      var option = document.createElement("option");
      option.value = "site:" + section.id;
      option.textContent = section.label;
      copySection.appendChild(option);
    });
    (catalog.studies || []).forEach(function (study) {
      var option = document.createElement("option");
      option.value = "study:" + study.id;
      option.textContent = "Study page · " + study.name;
      copySection.appendChild(option);
    });
    WALKTHROUGHS.forEach(function (walk) {
      var option = document.createElement("option");
      option.value = "walk:" + walk.id;
      option.textContent = walk.label;
      copySection.appendChild(option);
    });
  }

  function renderCopyForm() {
    copyFields.replaceChildren();
    copyStatus.textContent = "";
    var value = copySection.value || "";
    if (value.indexOf("site:") === 0) {
      var section = value.slice(5);
      if (section === "chrome") {
        addTextField(copyFields, "nav.data", "Nav · Data", siteCopy.nav.data);
        addTextField(copyFields, "nav.tasks", "Nav · Tasks", siteCopy.nav.tasks);
        addTextField(copyFields, "nav.sites", "Nav · Testing Sites", siteCopy.nav.sites);
        addTextField(copyFields, "nav.about", "Nav · About", siteCopy.nav.about);
        addTextField(copyFields, "nav.contact", "Nav · Contact", siteCopy.nav.contact);
        addTextField(copyFields, "nav.participate", "Nav · Participate", siteCopy.nav.participate);
        addTextField(copyFields, "nav.labSite", "Nav · Lab Site", siteCopy.nav.labSite);
        addTextField(copyFields, "footer.titlePrefix", "Footer title prefix", siteCopy.footer.titlePrefix);
        addTextField(copyFields, "footer.titleSuffix", "Footer title after year", siteCopy.footer.titleSuffix);
        addTextField(copyFields, "footer.sub", "Footer subtitle", siteCopy.footer.sub);
        addTextField(copyFields, "footer.email", "Footer email", siteCopy.footer.email);
        return;
      }
      if (section === "researchers") {
        Object.keys(siteCopy.researchers || {}).forEach(function (key) {
          addTextField(copyFields, "researchers." + key, "Page · " + fieldLabel(key), siteCopy.researchers[key], true);
        });
        (peopleData.order || []).forEach(function (name) {
          var info = (peopleData.details && peopleData.details[name]) || {};
          addTextField(copyFields, "person." + name + ".role", name + " · role", info.role || "", true);
          addTextField(copyFields, "person." + name + ".education", name + " · education", info.education || "", true);
          addTextField(copyFields, "person." + name + ".bio", name + " · bio", info.bio || "", true);
        });
        return;
      }
      if (section === "home") {
        var homeKeys = [
          "eyebrow", "title", "lede", "glimpseData", "glimpseTasks", "glimpseSites",
          "featuredEyebrow", "featuredHeading", "featuredAll",
          "aboutEyebrow", "aboutHeading", "aboutAffiliation", "aboutLead", "aboutBody",
          "contactEyebrow", "contactHeading", "contactCopy"
        ];
        homeKeys.forEach(function (key) {
          addTextField(copyFields, "home." + key, fieldLabel(key), siteCopy.home[key], true);
        });
        (siteCopy.home.featured || []).forEach(function (item, index) {
          addTextField(copyFields, "home.featured." + index + ".meta", "Featured " + (index + 1) + " · meta", item.meta, true);
          addTextField(copyFields, "home.featured." + index + ".title", "Featured " + (index + 1) + " · title", item.title, true);
          addTextField(copyFields, "home.featured." + index + ".authors", "Featured " + (index + 1) + " · authors", item.authors || "");
          addTextField(copyFields, "home.featured." + index + ".blurb", "Featured " + (index + 1) + " · blurb", item.blurb, true);
        });
        return;
      }
      var block = siteCopy[section] || {};
      Object.keys(block).forEach(function (key) {
        if (typeof block[key] === "object") return;
        addTextField(copyFields, section + "." + key, fieldLabel(key), block[key], true);
      });
      return;
    }
    if (value.indexOf("study:") === 0) {
      var studyId = value.slice(6);
      var study = studyById(studyId);
      var page = (study && study.page) || {};
      [
        ["eyebrow", "Eyebrow"],
        ["title", "Title"],
        ["byline", "Byline"],
        ["soon", "Collection notice"],
        ["question", "Research question"],
        ["participants", "Participants"],
        ["measured", "What was measured"],
        ["results", "Results"],
        ["citation", "Citation"]
      ].forEach(function (pair) {
        addTextField(copyFields, pair[0], pair[1], page[pair[0]], true);
      });
      return;
    }
    if (value.indexOf("walk:") === 0) {
      var slug = value.slice(5);
      var steps = ((walkCopy[slug] && walkCopy[slug].steps) || []);
      if (!steps.length) {
        var note = document.createElement("p");
        note.className = "editor-hint";
        note.textContent = "Loading walkthrough steps…";
        copyFields.appendChild(note);
        fetch("../tasks/copy/" + slug + ".json")
          .then(function (response) {
            if (!response.ok) throw new Error("walk");
            return response.json();
          })
          .then(function (data) {
            walkCopy[slug] = data;
            if (copySection.value === value) renderCopyForm();
          })
          .catch(function () {
            copyStatus.textContent = "That walkthrough copy file could not be loaded.";
          });
        return;
      }
      steps.forEach(function (step, index) {
        var heading = document.createElement("p");
        heading.className = "editor-hint";
        heading.textContent = "Step " + (index + 1);
        copyFields.appendChild(heading);
        addTextField(copyFields, "step." + index + ".title", "Title", step.title);
        addTextField(copyFields, "step." + index + ".badge", "Badge", step.badge || "");
        addTextField(copyFields, "step." + index + ".body", "Body", step.body, true);
        addTextField(copyFields, "step." + index + ".why", "Why this design", step.why || "", true);
      });
    }
  }

  function setPath(obj, path, value) {
    var parts = path.split(".");
    var cursor = obj;
    for (var i = 0; i < parts.length - 1; i += 1) {
      var key = parts[i];
      if (/^\d+$/.test(parts[i + 1])) {
        if (!Array.isArray(cursor[key])) cursor[key] = cursor[key] || [];
      } else if (!cursor[key] || typeof cursor[key] !== "object") {
        cursor[key] = {};
      }
      cursor = cursor[key];
    }
    var last = parts[parts.length - 1];
    cursor[last] = value;
  }

  function readCopyFieldsInto(target) {
    copyFields.querySelectorAll("[data-copy-key]").forEach(function (input) {
      var key = input.getAttribute("data-copy-key");
      var value = input.value;
      if (key.indexOf("person.") === 0) {
        var bits = key.split(".");
        var name = bits[1];
        var field = bits[2];
        if (!peopleData.details[name]) peopleData.details[name] = {};
        peopleData.details[name][field] = value;
        return;
      }
      if (key.indexOf("step.") === 0) {
        var walkSlug = copySection.value.slice(5);
        var stepBits = key.split(".");
        var index = Number(stepBits[1]);
        var fieldName = stepBits[2];
        if (!walkCopy[walkSlug]) walkCopy[walkSlug] = { steps: [] };
        if (!walkCopy[walkSlug].steps[index]) walkCopy[walkSlug].steps[index] = {};
        walkCopy[walkSlug].steps[index][fieldName] = value;
        return;
      }
      if (Object.prototype.hasOwnProperty.call(target, "page") || false) {
        /* unused */
      }
      setPath(target, key, value);
    });
  }

  function showEditor() {
    loginPanel.hidden = true;
    editor.hidden = false;
    setTokenStatus();
    if (loaded) return;
    loaded = true;
    Promise.all([
      fetch("../data/studies.json").then(function (response) {
        if (!response.ok) throw new Error("catalog");
        return response.json();
      }),
      fetch("../data/participate.json").then(function (response) {
        if (!response.ok) throw new Error("participate");
        return response.json();
      }),
      fetch("../data/site-copy.json").then(function (response) {
        if (!response.ok) throw new Error("copy");
        return response.json();
      }),
      fetch("../data/researchers/people.json").then(function (response) {
        if (!response.ok) throw new Error("people");
        return response.json();
      })
    ]).then(function (parts) {
      catalog = parts[0];
      catalog.studies.forEach(function (study) {
        drafts[study.id] = draftFrom(study);
        if (!study.page) study.page = {};
      });
      siteCopy = parts[2];
      peopleData = parts[3];
      fillTopicSelect(newTopic, TOPICS[0]);
      fillStudySelect(catalogStudy);
      fillCatalogForm(catalogStudy.value);
      fillStudySelect(uploadStudy);
      renderOffers(parts[1].offers || []);
      fillCopySections();
      renderCopyForm();
      rememberBase();
    }).catch(function () {
      loaded = false;
      catalogStatus.textContent = "The catalog could not be loaded. Reload this page.";
    });
  }

  loginForm.addEventListener("submit", function (event) {
    event.preventDefault();
    var data = new FormData(loginForm);
    var username = String(data.get("username") || "").trim().toLowerCase();
    var password = String(data.get("password") || "");
    sha256(password).then(function (hash) {
      if (username !== USER || hash !== PASS_HASH) {
        loginError.hidden = false;
        return;
      }
      loginForm.reset();
      loginError.hidden = true;
      sessionStorage.setItem(SESSION_KEY, "1");
      showEditor();
    });
  });

  document.getElementById("log-out").addEventListener("click", function () {
    sessionStorage.removeItem(SESSION_KEY);
    editor.hidden = true;
    loginPanel.hidden = false;
  });

  document.getElementById("forget-token").addEventListener("click", function () {
    localStorage.removeItem(TOKEN_KEY);
    setTokenStatus();
  });

  catalogStudy.addEventListener("change", function () {
    readCatalogForm();
    fillCatalogForm(catalogStudy.value);
  });

  catalogForm.addEventListener("submit", function (event) {
    event.preventDefault();
    if (!catalog || publishing) return;
    readCatalogForm();
    var bad = invalidDraft();
    if (bad) {
      fillStudySelect(catalogStudy, bad);
      fillCatalogForm(bad);
      catalogStatus.textContent = "Each study needs a title, topic, age label, and at least one author.";
      return;
    }
    var snapshot = jsonText(catalog);
    applyDrafts();
    runPublish(catalogStatus, "Update study catalog from the site editor.", [
      { path: "data/studies.json", text: jsonText(catalog) }
    ]).then(function (ok) {
      if (!ok) {
        catalog = JSON.parse(snapshot);
        return;
      }
      fillStudySelect(catalogStudy, currentId);
      fillStudySelect(uploadStudy, uploadStudy.value);
    });
  });

  newName.addEventListener("input", function () {
    if (newSlug.getAttribute("data-touched") === "1") return;
    newSlug.value = slugify(newName.value);
  });

  newSlug.addEventListener("input", function () {
    newSlug.setAttribute("data-touched", "1");
  });

  newForm.addEventListener("submit", function (event) {
    event.preventDefault();
    if (!catalog || publishing) return;
    var title = newName.value.trim();
    var slug = (newSlug.value.trim() || slugify(title)).toLowerCase();
    var authors = splitNames(newAuthors.value);
    var leads = splitNames(newLeads.value);
    var ageLabel = newAge.value.trim();
    if (!title || !slug || !authors.length || !ageLabel) {
      newStatus.textContent = "A new study needs a title, address, age label, and at least one author.";
      return;
    }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      newStatus.textContent = "The page address can use lowercase letters, numbers, and hyphens.";
      return;
    }
    if (studyById(slug)) {
      newStatus.textContent = "A study with that address already exists.";
      return;
    }
    var ages = parseAges(ageLabel);
    var pageFields = {
      eyebrow: "Study · " + newTopic.value,
      title: title,
      byline: joinNames(authors) + " · " + ageLabel,
      soon: newCollecting.checked ? "This study is still in data collection! Check back soon to see the results." : null,
      question: newQuestion.value.trim() || null,
      participants: newParticipants.value.trim() || null,
      measured: newMeasured.value.trim() || null,
      results: null,
      citation: newCitation.value.trim() || null
    };
    var study = {
      id: slug,
      name: title,
      leads: leads.length ? leads : authors.slice(),
      authors: authors,
      topic: newTopic.value,
      keywords: [topicId(newTopic.value)],
      ageLabel: ageLabel,
      ageMin: ages.ageMin,
      ageMax: ages.ageMax,
      ranges: ages.ranges,
      stats: null,
      figures: [],
      downloads: [],
      citation: newCitation.value.trim() || null,
      page: pageFields
    };
    var html = studyPage(study, {
      question: pageFields.question || "",
      participants: pageFields.participants || "",
      measured: pageFields.measured || "",
      collecting: newCollecting.checked
    });
    catalog.studies.push(study);
    var files = [
      { path: "data/studies.json", text: jsonText(catalog) },
      { path: "studies/" + slug + "/index.html", text: html }
    ];
    fetch("../sitemap.xml").then(function (response) {
      if (!response.ok) return "";
      return response.text();
    }).catch(function () {
      return "";
    }).then(function (xml) {
      if (xml && xml.indexOf("</urlset>") !== -1) {
        files.push({ path: "sitemap.xml", text: withSitemap(xml, slug) });
      }
      return runPublish(newStatus, "Add " + title + " from the site editor.", files);
    }).then(function (ok) {
      if (!ok) {
        catalog.studies = catalog.studies.filter(function (item) { return item.id !== slug; });
        return;
      }
      drafts[study.id] = draftFrom(study);
      pageHtml[slug] = html;
      fillStudySelect(catalogStudy, currentId);
      fillStudySelect(uploadStudy, slug);
      newForm.reset();
      newCollecting.checked = true;
      newSlug.removeAttribute("data-touched");
      fillTopicSelect(newTopic, TOPICS[0]);
    });
  });

  document.getElementById("add-offer").addEventListener("click", function () {
    var card = offerCard({
      audience: "families",
      mode: "online",
      title: "",
      ages: "",
      blurb: "",
      study: "../studies/"
    });
    offerList.appendChild(card);
    var title = card.querySelector("[data-field=title]");
    if (title) title.focus();
  });

  participateForm.addEventListener("submit", function (event) {
    event.preventDefault();
    if (publishing) return;
    var read = readOffers();
    if (read.error) {
      participateStatus.textContent = read.error;
      return;
    }
    if (!read.offers.length && !window.confirm("Publish with no open studies?")) return;
    runPublish(participateStatus, "Update participate listings from the site editor.", [
      { path: "data/participate.json", text: jsonText({ offers: read.offers }) }
    ]);
  });

  copySection.addEventListener("change", function () {
    renderCopyForm();
  });

  copyForm.addEventListener("submit", function (event) {
    event.preventDefault();
    if (!siteCopy || !catalog || publishing) return;
    var value = copySection.value || "";
    if (value.indexOf("site:") === 0) {
      var section = value.slice(5);
      if (section === "researchers") {
        readCopyFieldsInto(siteCopy);
        return runPublish(copyStatus, "Update researchers text from the site editor.", [
          { path: "data/site-copy.json", text: jsonText(siteCopy) },
          { path: "data/researchers/people.json", text: jsonText(peopleData) }
        ]);
      }
      readCopyFieldsInto(siteCopy);
      return runPublish(copyStatus, "Update site text (" + section + ") from the site editor.", [
        { path: "data/site-copy.json", text: jsonText(siteCopy) }
      ]);
    }
    if (value.indexOf("study:") === 0) {
      var studyId = value.slice(6);
      var study = studyById(studyId);
      if (!study) {
        copyStatus.textContent = "That study could not be found.";
        return;
      }
      if (!study.page) study.page = {};
      copyFields.querySelectorAll("[data-copy-key]").forEach(function (input) {
        var key = input.getAttribute("data-copy-key");
        var text = input.value.trim();
        study.page[key] = text || null;
      });
      if (study.page.title) {
        study.name = study.page.title;
        if (drafts[studyId]) drafts[studyId].name = study.page.title;
      }
      return runPublish(copyStatus, "Update study page text for " + studyId + " from the site editor.", [
        { path: "data/studies.json", text: jsonText(catalog) }
      ]).then(function (ok) {
        if (ok) {
          fillStudySelect(catalogStudy, currentId);
          fillStudySelect(uploadStudy, uploadStudy.value);
          fillCopySections();
          copySection.value = value;
        }
      });
    }
    if (value.indexOf("walk:") === 0) {
      var slug = value.slice(5);
      readCopyFieldsInto({});
      if (!walkCopy[slug]) {
        copyStatus.textContent = "Walkthrough copy is not loaded yet.";
        return;
      }
      return runPublish(copyStatus, "Update walkthrough text for " + slug + " from the site editor.", [
        { path: "tasks/copy/" + slug + ".json", text: jsonText(walkCopy[slug]) }
      ]);
    }
  });

  uploadForm.addEventListener("submit", function (event) {
    event.preventDefault();
    if (!catalog || publishing) return;
    var id = uploadStudy.value;
    var study = studyById(id);
    var label = uploadLabel.value.trim();
    var file = uploadFile.files && uploadFile.files[0];
    if (!study || !label || !file) {
      uploadStatus.textContent = "Choose a study, a label, and a file.";
      return;
    }
    var filename = safeName(file.name);
    if (!filename) {
      uploadStatus.textContent = "Use a .csv, .json, or .pdf file.";
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      uploadStatus.textContent = "That file is larger than 25 MB.";
      return;
    }
    var href = "files/" + filename;
    study.downloads = study.downloads || [];
    if (study.downloads.some(function (item) { return item.href === href; })) {
      uploadStatus.textContent = "That file name is already linked on this study.";
      return;
    }
    study.downloads.push({ label: label, href: href });
    Promise.all([loadStudyPage(id), readFileBase64(file)]).then(function (parts) {
      var html = linkStudyPage(parts[0], label, href);
      return runPublish(uploadStatus, "Add " + filename + " to " + study.name + " from the site editor.", [
        { path: "data/studies.json", text: jsonText(catalog) },
        { path: "studies/" + id + "/index.html", text: html },
        { path: "studies/" + id + "/files/" + filename, base64: parts[1] }
      ]).then(function (ok) {
        if (!ok) {
          study.downloads.pop();
          return;
        }
        pageHtml[id] = html;
        uploadLabel.value = "";
        uploadFile.value = "";
      });
    }).catch(function (err) {
      study.downloads.pop();
      uploadStatus.textContent = err && err.message ? err.message : "That file could not be published.";
    });
  });

  if (sessionStorage.getItem(SESSION_KEY) === "1") showEditor();
})();
