(function () {
  var Core = window.MacLabEditor;
  if (!Core || !Core.isLoggedIn()) return;
  if (/\/login\/?$/i.test(location.pathname) || /\/login\/index\.html$/i.test(location.pathname)) return;

  var prefix = Core.depthPrefix();
  var publisher = Core.createPublisher();
  var state = {
    siteCopy: null,
    studies: null,
    participate: null,
    people: null,
    sites: null,
    walks: {},
    blobs: [],
    dirty: {},
    ready: false
  };
  var activeEl = null;
  var fileInput = null;
  var pendingImage = null;
  var barStatus = null;
  var publishBtn = null;

  function markDirty(key) {
    state.dirty[key] = true;
    persist();
    updateBar();
  }

  function dirtyCount() {
    return Object.keys(state.dirty).length + (state.blobs.length ? 1 : 0);
  }

  function persist() {
    Core.saveDrafts({
      siteCopy: state.siteCopy,
      studies: state.studies,
      participate: state.participate,
      people: state.people,
      sites: state.sites,
      walks: state.walks,
      blobs: state.blobs,
      dirty: state.dirty
    });
  }

  function restoreDrafts(base) {
    var drafts = Core.loadDrafts();
    if (!drafts) return base;
    if (drafts.siteCopy) base.siteCopy = drafts.siteCopy;
    if (drafts.studies) base.studies = drafts.studies;
    if (drafts.participate) base.participate = drafts.participate;
    if (drafts.people) base.people = drafts.people;
    if (drafts.sites) base.sites = drafts.sites;
    if (drafts.walks) base.walks = drafts.walks;
    if (drafts.blobs) base.blobs = drafts.blobs;
    if (drafts.dirty) base.dirty = drafts.dirty;
    return base;
  }

  function fetchJson(url) {
    return fetch(url).then(function (response) {
      if (!response.ok) throw new Error(url);
      return response.json();
    });
  }

  function studyById(id) {
    if (!state.studies || !state.studies.studies) return null;
    return state.studies.studies.filter(function (study) {
      return study.id === id;
    })[0] || null;
  }

  function taskSlugFromPath() {
    var path = String(location.pathname || "").replace(/\/index\.html$/i, "/");
    var match = path.match(/\/tasks\/([^/]+)\/?$/i);
    if (!match) return "";
    var slug = decodeURIComponent(match[1]);
    return slug === "index" ? "" : slug;
  }

  function mergeWalkFile(base, draft) {
    var next = {
      steps: ((base && base.steps) || []).map(function (row) {
        return Object.assign({}, row);
      })
    };
    ((draft && draft.steps) || []).forEach(function (row, index) {
      if (!row) return;
      next.steps[index] = Object.assign({}, next.steps[index] || {}, row);
    });
    return next;
  }

  function ensureWalk(slug) {
    if (state.walkReady && state.walkReady[slug] && state.walks[slug]) {
      return Promise.resolve(state.walks[slug]);
    }
    return fetchJson(prefix + "tasks/copy/" + slug + ".json").then(function (data) {
      var drafts = Core.loadDrafts();
      var draftWalk = (drafts && drafts.walks && drafts.walks[slug]) || state.walks[slug];
      state.walks[slug] = mergeWalkFile(data, draftWalk);
      if (!state.walkReady) state.walkReady = {};
      state.walkReady[slug] = true;
      return state.walks[slug];
    });
  }

  function saveWalkField(slug, stepPath, value) {
    function write(data) {
      if (!data) return;
      Core.setPath(data, stepPath, value);
      markDirty("walk:" + slug);
      persist();
      updateBar();
      notifyContentEdit({ source: "walk", slug: slug, path: stepPath, value: value });
    }
    if (state.walks[slug]) {
      write(state.walks[slug]);
      return;
    }
    ensureWalk(slug).then(write).catch(function () {});
  }

  function readTextFromEl(el) {
    var mode = el.getAttribute("data-copy-mode") || el.getAttribute("data-edit-mode") || "text";
    if (mode === "html") {
      return el.innerHTML.replace(/<br\s*\/?>/gi, "\n").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"');
    }
    if (mode === "strong-rest") {
      var strong = el.querySelector("strong");
      return strong ? strong.textContent : el.textContent;
    }
    return el.textContent;
  }

  function writeTextToEl(el, value) {
    var mode = el.getAttribute("data-copy-mode") || el.getAttribute("data-edit-mode") || "text";
    if (mode === "html") {
      el.innerHTML = String(value == null ? "" : value).replace(/\n/g, "<br />");
      return;
    }
    if (mode === "strong-rest") {
      var strong = el.querySelector("strong");
      if (strong) strong.textContent = value == null ? "" : String(value);
      else el.textContent = value == null ? "" : String(value);
      return;
    }
    el.textContent = value == null ? "" : String(value);
  }

  function bindingFor(el) {
    if (el.hasAttribute("data-edit-image")) {
      return { kind: "image", key: el.getAttribute("data-edit-image") };
    }
    if (el.hasAttribute("data-edit")) {
      var raw = el.getAttribute("data-edit") || "";
      var parts = raw.split(":");
      return { kind: "edit", source: parts[0], path: parts.slice(1).join(":") };
    }
    if (el.hasAttribute("data-copy")) {
      return { kind: "site", path: el.getAttribute("data-copy") };
    }
    if (el.hasAttribute("data-copy-field")) {
      var item = el.closest("[data-copy-item]");
      var list = el.closest("[data-copy-list]");
      if (!item || !list) return null;
      var listPath = list.getAttribute("data-copy-list");
      var index = item.getAttribute("data-copy-item");
      var field = el.getAttribute("data-copy-field");
      return { kind: "site", path: listPath + "." + index + "." + field };
    }
    if (el.hasAttribute("data-page-field")) {
      var studyId = document.body.getAttribute("data-study-id");
      if (!studyId) return null;
      return { kind: "page", studyId: studyId, field: el.getAttribute("data-page-field") };
    }
    return null;
  }

  function notifyContentEdit(detail) {
    window.dispatchEvent(new CustomEvent("maclab-content-edit", { detail: detail }));
  }

  function applyBindingValue(binding, value) {
    if (!binding) return;
    if (binding.kind === "site") {
      Core.setPath(state.siteCopy, binding.path, value);
      markDirty("siteCopy");
      return;
    }
    if (binding.kind === "page") {
      var study = studyById(binding.studyId);
      if (!study) return;
      if (!study.page) study.page = {};
      study.page[binding.field] = value ? value : null;
      if (binding.field === "title" && value) {
        study.name = value;
      }
      markDirty("studies");
      return;
    }
    if (binding.kind === "edit") {
      if (binding.source === "participate") {
        Core.setPath(state.participate, binding.path, value);
        markDirty("participate");
        return;
      }
      if (binding.source === "person") {
        var bits = binding.path.split(".");
        var name = bits[0];
        var field = bits.slice(1).join(".");
        if (!state.people.details[name]) state.people.details[name] = {};
        state.people.details[name][field] = value;
        markDirty("people");
        return;
      }
      if (binding.source === "sites") {
        var siteId = binding.path.split(".")[0];
        var siteField = binding.path.split(".").slice(1).join(".");
        var site = (state.sites.sites || []).filter(function (row) {
          return row.id === siteId;
        })[0];
        if (!site) return;
        Core.setPath(site, siteField, value);
        markDirty("sites");
        notifyContentEdit({ source: "sites", id: siteId, field: siteField, value: value });
        return;
      }
      if (binding.source === "walk") {
        var walkParts = binding.path.split(":");
        var slug = walkParts[0];
        var stepPath = walkParts.slice(1).join(":");
        saveWalkField(slug, stepPath, value);
      }
    }
  }

  function valueForBinding(binding) {
    if (!binding) return null;
    if (binding.kind === "site") return Core.getPath(state.siteCopy, binding.path);
    if (binding.kind === "page") {
      var study = studyById(binding.studyId);
      return study && study.page ? study.page[binding.field] : null;
    }
    if (binding.kind !== "edit") return null;
    if (binding.source === "participate") return Core.getPath(state.participate, binding.path);
    if (binding.source === "person") {
      var personBits = binding.path.split(".");
      var personName = personBits[0];
      var personField = personBits.slice(1).join(".");
      return state.people && state.people.details && state.people.details[personName]
        ? state.people.details[personName][personField]
        : null;
    }
    if (binding.source === "sites") {
      var siteBits = binding.path.split(".");
      var row = (state.sites.sites || []).filter(function (item) {
        return item.id === siteBits[0];
      })[0];
      return row ? Core.getPath(row, siteBits.slice(1).join(".")) : null;
    }
    if (binding.source === "walk") {
      var walkBits = binding.path.split(":");
      var walk = state.walks[walkBits[0]];
      return walk ? Core.getPath(walk, walkBits.slice(1).join(":")) : null;
    }
    return null;
  }

  function applyDraftsToDom() {
    document.querySelectorAll("[data-copy], [data-copy-field], [data-page-field], [data-edit]").forEach(function (el) {
      if (el.closest(".maclab-edit-bar, .maclab-edit-dialog, .maclab-step-editor")) return;
      if (el.classList.contains("experience-step-label")) return;
      var binding = bindingFor(el);
      if (!binding || binding.kind === "image") return;
      if (el === activeEl) return;
      if (binding.kind === "edit" && binding.source === "walk" && valueForBinding(binding) == null) {
        var walkSlug = binding.path.split(":")[0];
        ensureWalk(walkSlug).then(function () {
          var next = valueForBinding(binding);
          if (next != null) writeTextToEl(el, next);
        });
        return;
      }
      var value = valueForBinding(binding);
      if (value != null) writeTextToEl(el, value);
    });
    if (state.people && state.people.photos) {
      Object.keys(state.people.photos).forEach(function (name) {
        document.querySelectorAll('[data-edit-image="person:' + name + '"]').forEach(function (img) {
          var local = state.blobs.filter(function (blob) {
            return blob.path.indexOf(slugifyFile(name)) !== -1;
          })[0];
          if (!local) img.src = state.people.photos[name];
        });
      });
    }
  }

  function markTargets() {
    var selectors = [
      "[data-copy]",
      "[data-copy-field]",
      "[data-page-field]",
      "[data-edit]",
      "[data-edit-image]"
    ];
    document.querySelectorAll(selectors.join(",")).forEach(function (el) {
      if (el.closest(".maclab-edit-bar, .maclab-edit-dialog, .maclab-step-editor, .site-nav, .nav-toggle")) return;
      if (el.tagName === "A" && !el.hasAttribute("data-copy") && !el.hasAttribute("data-copy-field") && !el.hasAttribute("data-edit")) {
        /* still allow copy on anchors */
      }
      if (el.hasAttribute("data-edit-image")) {
        el.classList.add("maclab-editable", "maclab-editable-image");
        if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "0");
        return;
      }
      el.classList.add("maclab-editable");
      if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "0");
    });
  }

  function stopEditing() {
    if (!activeEl) return;
    var el = activeEl;
    var binding = bindingFor(el);
    var value = readTextFromEl(el);
    el.contentEditable = "false";
    el.classList.remove("is-editing");
    activeEl = null;
    if (binding && binding.kind !== "image") {
      applyBindingValue(binding, value);
    }
  }

  function editHtmlField(el, binding) {
    var current = Core.getPath(state.siteCopy, binding.path);
    if (current == null) current = el.innerHTML;
    var next = window.prompt("Edit HTML text (use <em> for italics):", String(current));
    if (next == null) return;
    writeTextToEl(el, next);
    applyBindingValue(binding, next);
  }

  function startEditing(el) {
    if (!el || el === activeEl) return;
    stopEditing();
    var binding = bindingFor(el);
    if (!binding || binding.kind === "image") return;
    var mode = el.getAttribute("data-copy-mode") || el.getAttribute("data-edit-mode") || "text";
    if (mode === "html" && binding.kind === "site") {
      editHtmlField(el, binding);
      return;
    }
    activeEl = el;
    el.classList.add("is-editing");
    el.contentEditable = "true";
    el.focus();
    try {
      var range = document.createRange();
      range.selectNodeContents(el);
      range.collapse(false);
      var sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
    } catch (err) {}
  }

  function onEditableClick(event) {
    var el = event.target.closest(".maclab-editable");
    if (!el || el.closest(".maclab-edit-bar, .maclab-edit-dialog")) return;
    var binding = bindingFor(el);
    if (!binding) return;
    if (binding.kind === "image") {
      event.preventDefault();
      event.stopPropagation();
      pendingImage = { el: el, key: binding.key };
      if (!fileInput) return;
      fileInput.value = "";
      fileInput.click();
      return;
    }
    if (el.tagName === "A") {
      event.preventDefault();
    }
    event.stopPropagation();
    startEditing(el);
  }

  function slugifyFile(name) {
    return String(name || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "photo";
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

  function handleImageFile(file) {
    if (!pendingImage || !file) return;
    if (!/^image\/(png|jpe?g|webp|gif)$/i.test(file.type)) {
      barStatus.textContent = "Use a PNG, JPG, WEBP, or GIF image.";
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      barStatus.textContent = "That image is larger than 8 MB.";
      return;
    }
    var key = pendingImage.key || "";
    if (key.indexOf("person:") !== 0) {
      barStatus.textContent = "That image target is not supported.";
      return;
    }
    var personName = key.slice(7);
    var ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    if (ext === "jpeg") ext = "jpg";
    var fileStem = slugifyFile(personName);
    var repoPath = "assets/images/researchers/" + fileStem + "." + ext;
    var pagePath = "../../assets/images/researchers/" + fileStem + "." + ext;
    readFileBase64(file).then(function (base64) {
      state.blobs = state.blobs.filter(function (blob) {
        return blob.path !== repoPath;
      });
      state.blobs.push({ path: repoPath, base64: base64 });
      if (!state.people.photos) state.people.photos = {};
      state.people.photos[personName] = pagePath;
      markDirty("people");
      pendingImage.el.src = URL.createObjectURL(file);
      document.querySelectorAll('[data-edit-image="person:' + personName + '"]').forEach(function (img) {
        if (img !== pendingImage.el) img.src = pendingImage.el.src;
      });
      barStatus.textContent = "Photo ready. Publish to save it.";
      pendingImage = null;
    }).catch(function (err) {
      barStatus.textContent = err && err.message ? err.message : "Could not read that image.";
    });
  }

  function promptToken() {
    return new Promise(function (resolve) {
      var dialog = document.createElement("div");
      dialog.className = "maclab-edit-dialog";
      dialog.innerHTML =
        '<section class="maclab-edit-dialog-card" aria-label="GitHub token">' +
        "<h2>GitHub token</h2>" +
        "<p>Paste a fine-grained personal access token that can read and write contents of mindandculturelab/mindandculturelab.github.io. It stays in this browser.</p>" +
        '<label><span>Token</span><input type="password" autocomplete="off" /></label>' +
        '<div class="maclab-edit-dialog-actions">' +
        '<button type="button" class="maclab-edit-primary" data-save>Save token and publish</button>' +
        '<button type="button" class="maclab-edit-ghost" data-cancel>Cancel</button>' +
        "</div></section>";
      document.body.appendChild(dialog);
      var input = dialog.querySelector("input");
      input.focus();
      function finish(token) {
        dialog.remove();
        resolve(token || "");
      }
      dialog.querySelector("[data-save]").onclick = function () {
        finish(input.value.trim());
      };
      dialog.querySelector("[data-cancel]").onclick = function () {
        finish("");
      };
    });
  }

  function buildPublishFiles() {
    var files = [];
    if (state.dirty.siteCopy) {
      files.push({ path: "data/site-copy.json", text: Core.jsonText(state.siteCopy) });
    }
    if (state.dirty.studies) {
      files.push({ path: "data/studies.json", text: Core.jsonText(state.studies) });
    }
    if (state.dirty.participate) {
      files.push({ path: "data/participate.json", text: Core.jsonText(state.participate) });
    }
    if (state.dirty.people) {
      files.push({ path: "data/researchers/people.json", text: Core.jsonText(state.people) });
    }
    if (state.dirty.sites) {
      files.push({ path: "data/sites.json", text: Core.jsonText(state.sites) });
    }
    Object.keys(state.dirty).forEach(function (key) {
      if (key.indexOf("walk:") === 0) {
        var slug = key.slice(5);
        if (state.walks[slug]) {
          files.push({ path: "tasks/copy/" + slug + ".json", text: Core.jsonText(state.walks[slug]) });
        }
      }
    });
    state.blobs.forEach(function (blob) {
      files.push({ path: blob.path, base64: blob.base64 });
    });
    return files;
  }

  function publish() {
    stopEditing();
    var files = buildPublishFiles();
    if (!files.length) {
      barStatus.textContent = "No changes to publish.";
      return;
    }
    publisher.runPublish(barStatus, "Update site content from the visual editor.", files, promptToken).then(function (ok) {
      if (!ok) return;
      state.dirty = {};
      state.blobs = [];
      persist();
      updateBar();
    });
  }

  function discard() {
    if (!dirtyCount()) return;
    if (!window.confirm("Discard unpublished edits on this browser?")) return;
    Core.clearDrafts();
    location.reload();
  }

  function exitEdit() {
    stopEditing();
    if (dirtyCount() && !window.confirm("Exit edit mode? Unpublished edits stay in this browser until you publish or discard them.")) {
      return;
    }
    Core.setLoggedIn(false);
    location.reload();
  }

  function updateBar() {
    var n = dirtyCount();
    if (barStatus && !publisher.isPublishing()) {
      if (!state.ready) barStatus.textContent = "Loading editor…";
      else if (n) barStatus.textContent = n === 1 ? "1 unpublished change" : n + " unpublished changes";
      else barStatus.textContent = Core.getToken() ? "Editing · token saved" : "Editing · token needed to publish";
    }
    if (publishBtn) publishBtn.disabled = !n || publisher.isPublishing();
  }

  function syncBarOffset(bar) {
    var height = Math.ceil(bar.getBoundingClientRect().height) || 54;
    document.documentElement.style.setProperty("--maclab-edit-bar-height", height + "px");
  }

  function mountBar() {
    var bar = document.createElement("div");
    bar.className = "maclab-edit-bar";
    bar.innerHTML =
      '<div class="maclab-edit-bar-lead">' +
      '<p class="maclab-edit-bar-title">Editing site</p>' +
      '<p class="maclab-edit-bar-status" data-status>Loading editor…</p>' +
      "</div>" +
      '<div class="maclab-edit-bar-actions">' +
      '<a class="maclab-edit-btn maclab-edit-ghost" href="' + prefix + 'login/">Admin</a>' +
      '<button type="button" class="maclab-edit-ghost" data-discard>Discard</button>' +
      '<button type="button" class="maclab-edit-ghost" data-exit>Exit</button>' +
      '<button type="button" class="maclab-edit-primary" data-publish>Publish</button>' +
      "</div>";
    document.body.appendChild(bar);
    barStatus = bar.querySelector("[data-status]");
    publishBtn = bar.querySelector("[data-publish]");
    bar.querySelector("[data-publish]").addEventListener("click", publish);
    bar.querySelector("[data-discard]").addEventListener("click", discard);
    bar.querySelector("[data-exit]").addEventListener("click", exitEdit);
    syncBarOffset(bar);
    window.addEventListener("resize", function () {
      syncBarOffset(bar);
    });
    if (typeof ResizeObserver !== "undefined") {
      new ResizeObserver(function () {
        syncBarOffset(bar);
      }).observe(bar);
    }
  }

  function observeDynamic() {
    var observer = new MutationObserver(function () {
      markTargets();
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["data-edit", "data-copy", "data-copy-field", "data-page-field", "data-edit-image"]
    });
  }

  function refreshWalkTargets() {
    if (!state.ready) return;
    markTargets();
    applyDraftsToDom();
  }

  function boot() {
    document.body.classList.add("maclab-editing");
    mountBar();
    fileInput = document.createElement("input");
    fileInput.type = "file";
    fileInput.accept = "image/png,image/jpeg,image/webp,image/gif";
    fileInput.hidden = true;
    document.body.appendChild(fileInput);
    fileInput.addEventListener("change", function () {
      handleImageFile(fileInput.files && fileInput.files[0]);
    });

    document.addEventListener("click", onEditableClick, true);
    document.addEventListener("focusout", function (event) {
      if (activeEl && event.target === activeEl) {
        stopEditing();
      }
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && activeEl) {
        event.preventDefault();
        stopEditing();
      }
    });

    window.addEventListener("maclab-walk-ready", refreshWalkTargets);
    window.MacLabVisualEditor = {
      saveWalkField: saveWalkField,
      ensureWalk: ensureWalk,
      refreshWalkTargets: refreshWalkTargets
    };

    Promise.all([
      fetchJson(prefix + "data/site-copy.json"),
      fetchJson(prefix + "data/studies.json"),
      fetchJson(prefix + "data/participate.json"),
      fetchJson(prefix + "data/researchers/people.json"),
      fetchJson(prefix + "data/sites.json")
    ])
      .then(function (parts) {
        state.siteCopy = parts[0];
        state.studies = parts[1];
        state.participate = parts[2];
        state.people = parts[3];
        state.sites = parts[4];
        state.blobs = [];
        state.dirty = {};
        restoreDrafts(state);
        if (!state.walks) state.walks = {};
        var walkSlug = taskSlugFromPath();
        var walkLoad = walkSlug ? ensureWalk(walkSlug).catch(function () { return null; }) : Promise.resolve();
        return walkLoad.then(function () {
          state.ready = true;
          markTargets();
          applyDraftsToDom();
          observeDynamic();
          publisher.rememberBase();
          updateBar();
          window.MacLabVisualEditor = {
            saveWalkField: saveWalkField,
            ensureWalk: ensureWalk,
            refreshWalkTargets: refreshWalkTargets
          };
          window.dispatchEvent(new CustomEvent("maclab-editor-ready", { detail: { state: state } }));
        });
      })
      .catch(function () {
        barStatus.textContent = "Could not load editable content. Reload and try again.";
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
