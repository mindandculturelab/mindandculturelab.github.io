// Renders the study picker immediately, without waiting for three.js or the
// 3D scene modules. procedure.js adopts these buttons and registers onSelect.
import {
  STUDY_META,
  STUDY_CATEGORIES,
  DEFAULT_STUDY_ID,
  STUDY_ID_BY_SLUG,
  resolveStudyId
} from "./study-meta.js";

const host = document.querySelector("[data-study-tabs]");
const simBand = document.getElementById("task-simulation");

function studyIdFromPath() {
  const parts = window.location.pathname.replace(/\/+$/, "").split("/");
  const last = parts[parts.length - 1] || "";
  if (last === "tasks" || last === "") return null;
  return STUDY_ID_BY_SLUG[last] || null;
}

const fromSlugAttr = document.documentElement.getAttribute("data-study-slug");
const fromPath = studyIdFromPath();
const fromQuery = resolveStudyId(new URLSearchParams(window.location.search).get("study"));
const fromHash = window.location.hash === "#task-simulation";
const initialId =
  resolveStudyId(fromSlugAttr) || fromPath || fromQuery || DEFAULT_STUDY_ID;

const buttons = {};
const thumbs = {};

const picker = {
  initialId: initialId,
  selectedId: initialId,
  pendingId: null,
  // Path slug, data-study-slug, ?study=, or #task-simulation → jump to the 3D band.
  deepLinked: Boolean(fromSlugAttr || fromPath || fromQuery || fromHash),
  buttons: buttons,
  thumbs: thumbs,
  onSelect: null,
  setSelected: function (id) {
    picker.selectedId = id;
    Object.keys(buttons).forEach(function (key) {
      buttons[key].setAttribute("aria-selected", key === id ? "true" : "false");
    });
  }
};

function makeTab(meta) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "procedure-tab";
  btn.dataset.studyId = meta.id;
  btn.setAttribute("role", "tab");
  btn.setAttribute("aria-selected", meta.id === initialId ? "true" : "false");

  const thumb = document.createElement("span");
  thumb.className = "procedure-tab-thumb";
  thumb.setAttribute("aria-hidden", "true");
  const img = document.createElement("img");
  img.alt = "";
  img.decoding = "async";
  if (meta.thumbSrc) img.src = new URL(meta.thumbSrc, import.meta.url).href;
  thumb.appendChild(img);
  thumbs[meta.id] = img;

  const name = document.createElement("span");
  name.className = "procedure-tab-name";
  name.textContent = meta.tabName;

  const study = document.createElement("span");
  study.className = "procedure-tab-study";
  study.textContent = meta.studyTitle;

  btn.append(thumb, name, study);
  btn.addEventListener("click", function () {
    picker.setSelected(meta.id);
    if (typeof picker.onSelect === "function") {
      picker.onSelect(meta.id);
    } else {
      picker.pendingId = meta.id;
    }
    if (simBand) {
      simBand.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });
  buttons[meta.id] = btn;
  return btn;
}

if (host) {
  STUDY_CATEGORIES.forEach(function (category) {
    const members = STUDY_META.filter(function (m) {
      return m.category === category.id;
    });
    if (!members.length) return;

    const group = document.createElement("section");
    group.className = "procedure-group";
    group.dataset.category = category.id;

    const heading = document.createElement("h2");
    heading.className = "procedure-group-title";
    heading.id = "procedure-group-" + category.id;
    heading.textContent = category.label;

    const tabs = document.createElement("div");
    tabs.className = "procedure-tabs";
    tabs.setAttribute("role", "tablist");
    tabs.setAttribute("aria-labelledby", heading.id);

    members.forEach(function (meta) {
      tabs.appendChild(makeTab(meta));
    });

    group.append(heading, tabs);
    host.appendChild(group);
  });
}

window.experiencePicker = picker;

// Jump to the 3D band early on deep links (before Three.js finishes), so phones
// don't stay stuck at the hero if module load is slow.
if (picker.deepLinked && simBand) {
  const jump = function () {
    try {
      simBand.scrollIntoView({ behavior: "auto", block: "start" });
    } catch (err) {
      simBand.scrollIntoView(true);
    }
    const top = simBand.getBoundingClientRect().top + window.pageYOffset;
    const header = document.querySelector(".site-header");
    const offset = header ? header.getBoundingClientRect().height : 0;
    window.scrollTo(0, Math.max(0, top - offset - 8));
  };
  jump();
  [50, 200, 500].forEach(function (ms) {
    setTimeout(jump, ms);
  });
}
