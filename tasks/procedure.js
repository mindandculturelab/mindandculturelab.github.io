import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
import { makeWoodTexture } from "./scene-kit.js";
import {
  buildTsaProcedure,
  buildEpistemicProcedure,
  buildTrustProcedure,
  buildInequityProcedure
} from "./scenes-tsa-and-dice.js";
import {
  buildCoopBatteryProcedure,
  buildForgivenessProcedure,
  buildRiskTimeProcedure,
  buildLadderProcedure
} from "./scenes-cross-cultural.js";
import { buildSearchProcedure } from "./scenes-search.js";

const stage = document.querySelector("[data-stage]");
const badge = document.querySelector("[data-badge]");
const kicker = document.querySelector("[data-kicker]");
const titleEl = document.querySelector("[data-title]");
const bodyEl = document.querySelector("[data-body]");
const whyEl = document.querySelector("[data-why]");
const prevBtn = document.querySelector("[data-prev]");
const nextBtn = document.querySelector("[data-next]");
const stepsNav = document.querySelector("[data-steps]");
const studyTabsHost = document.querySelector("[data-study-tabs]");
const condLabelEl = document.querySelector("[data-cond-label]");
const condButtonsHost = document.querySelector("[data-cond-buttons]");
const ivBlurbEl = document.querySelector("[data-iv-blurb]");
const ivNoteEl = document.querySelector("[data-iv-note]");
const ivPanelEl = document.querySelector("[data-iv-panel]");
const playAnimBtn = document.querySelector("[data-play-anim]");
const resetAnimBtn = document.querySelector("[data-reset-anim]");
const playLabelEl = document.querySelector("[data-play-label]");
const clickTipEl = document.querySelector("[data-click-tip]");
const inspectCard = document.querySelector("[data-inspect]");
const inspectTitle = document.querySelector("[data-inspect-title]");
const inspectBody = document.querySelector("[data-inspect-body]");
const inspectClose = document.querySelector("[data-inspect-close]");

const studyLink = document.querySelector("[data-study-link]");
const dataLink = document.querySelector("[data-data-link]");
const paperLink = document.querySelector("[data-paper-link]");
const repoLink = document.querySelector("[data-repo-link]");
const searchFlatHost = document.querySelector("[data-search-flat-host]");
const taskViewsHost = document.querySelector("[data-task-views]");
const taskViewButtonsHost = document.querySelector("[data-task-view-buttons]");
const simTitleEl = document.querySelector("[data-sim-title]");
const simKickerEl = document.querySelector("[data-sim-kicker]");
const walkStartBtn = document.querySelector("[data-walk-start]");
const walkNoteEl = document.querySelector("[data-walk-note]");

// WebGL Studio Setup
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.03;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
stage.insertBefore(renderer.domElement, stage.firstChild);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf5f2eb);
scene.fog = new THREE.Fog(0xf5f2eb, 9, 18);

const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 35);

const hemi = new THREE.HemisphereLight(0xfffcf5, 0xcac0ae, 1.08);
scene.add(hemi);

const keyLight = new THREE.DirectionalLight(0xfff6ea, 1.42);
keyLight.position.set(3.2, 5.8, 3.8);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.near = 0.8;
keyLight.shadow.camera.far = 15;
keyLight.shadow.camera.left = -3.2;
keyLight.shadow.camera.right = 3.2;
keyLight.shadow.camera.top = 3.2;
keyLight.shadow.camera.bottom = -3.2;
keyLight.shadow.bias = -0.0004;
scene.add(keyLight);

const fillLight = new THREE.DirectionalLight(0xe5eff6, 0.46);
fillLight.position.set(-3.4, 3.2, -2.2);
scene.add(fillLight);

// Cohesive warm room floor & sage-linen rug
const floorMat = new THREE.MeshStandardMaterial({
  map: makeWoodTexture("#ebe2d2", "#cfc0a8"),
  roughness: 0.86
});
floorMat.map.repeat.set(6, 6);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(22, 22), floorMat);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

const rug = new THREE.Mesh(
  new THREE.CylinderGeometry(1.85, 1.85, 0.012, 64),
  new THREE.MeshStandardMaterial({ color: 0xe4ece6, roughness: 0.95 })
);
rug.position.y = 0.006;
rug.receiveShadow = true;
scene.add(rug);

const rugBorder = new THREE.Mesh(
  new THREE.RingGeometry(1.71, 1.84, 64),
  new THREE.MeshStandardMaterial({ color: 0xc2d4c7, roughness: 0.95, side: THREE.DoubleSide })
);
rugBorder.rotation.x = -Math.PI / 2;
rugBorder.position.y = 0.013;
scene.add(rugBorder);

// Simple white back wall — used for clean apparatus thumbnails
const thumbWall = new THREE.Mesh(
  new THREE.PlaneGeometry(12, 6),
  new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.96 })
);
thumbWall.position.set(0, 2.2, -2.4);
thumbWall.visible = false;
scene.add(thumbWall);

// Instantiate all 8 diagram-faithful study scenes
const procedures = [
  buildTsaProcedure(),
  buildEpistemicProcedure(),
  buildTrustProcedure(),
  buildInequityProcedure(),
  buildCoopBatteryProcedure(),
  buildForgivenessProcedure(),
  buildRiskTimeProcedure(),
  buildLadderProcedure(),
  buildSearchProcedure()
];

const procMap = {};
procedures.forEach(function (proc) {
  proc.root.visible = false;
  scene.add(proc.root);
  procMap[proc.id] = proc;
});

let activeProc = procedures[0];
let stepIndex = 0;
let nowSeconds = 0;

// Camera orbit & smooth focus state
let userAzimuth = 0;
let userPolar = 0;
let userZoom = 1;
let dragging = false;
let downX = 0;
let downY = 0;
let lastX = 0;
let lastY = 0;
let movedDist = 0;

const basePos = new THREE.Vector3(0.18, 2.35, 2.65);
const lookTarget = new THREE.Vector3(0, 0.68, 0);
const currentPos = new THREE.Vector3().copy(basePos);
const currentLook = new THREE.Vector3().copy(lookTarget);
const offsetVec = new THREE.Vector3();

const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();

// Study picker buttons are rendered immediately by picker.js; adopt them here.
const picker = window.experiencePicker || {
  buttons: {},
  thumbs: {},
  initialId: null,
  pendingId: null,
  setSelected: function () {}
};
const tabButtons = picker.buttons;
const tabThumbs = picker.thumbs;
const simBand = document.getElementById("task-simulation");

function setThumbExtrasVisible(root, visible) {
  root.traverse(function (obj) {
    if (obj.userData && (obj.userData.thumbHide || obj.userData.isActor)) {
      if (!visible) {
        // Remember prior visibility (e.g. the participant model is hidden in first-person views)
        obj.userData.thumbPrevVisible = obj.visible;
        obj.visible = false;
      } else if (obj.userData.thumbPrevVisible !== undefined) {
        obj.visible = obj.userData.thumbPrevVisible;
        delete obj.userData.thumbPrevVisible;
      } else {
        obj.visible = true;
      }
    }
  });
}

function isFlat2d(proc) {
  return proc && proc.mode === "flat2d";
}

function syncFlatStage(proc) {
  const flat = isFlat2d(proc);
  stage.classList.toggle("is-flat-search", flat);
  if (searchFlatHost) {
    searchFlatHost.setAttribute("aria-hidden", flat ? "false" : "true");
  }
  if (!searchFlatHost) return;
  if (flat) {
    if (typeof proc.mount === "function" && !searchFlatHost.dataset.mounted) {
      proc.mount(searchFlatHost);
      searchFlatHost.dataset.mounted = "1";
    }
  } else {
    procedures.forEach(function (p) {
      if (typeof p.unmount === "function") p.unmount();
    });
    searchFlatHost.innerHTML = "";
    delete searchFlatHost.dataset.mounted;
  }
}

function captureProcedureThumb(proc) {
  if (proc.thumbSrc && tabThumbs[proc.id]) {
    tabThumbs[proc.id].src = proc.thumbSrc;
    return proc.thumbSrc;
  }
  if (isFlat2d(proc)) {
    return proc.thumbSrc || "";
  }
  procedures.forEach(function (p) {
    p.root.visible = false;
  });
  proc.root.visible = true;
  // Tab thumbnails always show a procedure's default (all-tasks) view
  const prevTaskView =
    proc.taskViews && typeof proc.getTaskView === "function" ? proc.getTaskView() : null;
  if (prevTaskView && prevTaskView !== proc.defaultTaskView) {
    proc.setTaskView(proc.defaultTaskView, 0);
  }
  if (typeof proc.setCondition === "function") {
    proc.setCondition(proc.defaultCondition, 0);
  }
  if (typeof proc.setStep === "function") {
    proc.setStep(0, 0);
  }
  // Frame the primary apparatus for a clean task-only preview.
  const focus = proc.inspectables && proc.inspectables[0];
  if (focus && focus.focusPos && focus.focusLook) {
    camera.position.set(focus.focusPos[0], focus.focusPos[1], focus.focusPos[2]);
    camera.lookAt(focus.focusLook[0], focus.focusLook[1], focus.focusLook[2]);
  } else {
    const st = proc.steps[0];
    camera.position.set(st.camera.pos[0], st.camera.pos[1], st.camera.pos[2]);
    camera.lookAt(st.camera.look[0], st.camera.look[1], st.camera.look[2]);
  }
  camera.aspect = 16 / 10;
  camera.updateProjectionMatrix();
  // Width can be raised (window.__thumbWidth) by scripts/generate-procedure-thumbs.py.
  const thumbW = Number(window.__thumbWidth) || 360;
  renderer.setSize(thumbW, Math.round((thumbW * 10) / 16), false);
  if (typeof proc.update === "function") {
    proc.update(0);
  }
  setThumbExtrasVisible(proc.root, false);
  // Quiet studio for thumbs: wood floor + white wall, no rug/busy backdrop
  const prevBg = scene.background ? scene.background.getHex() : 0xf5f2eb;
  const prevFogNear = scene.fog ? scene.fog.near : 9;
  const prevFogFar = scene.fog ? scene.fog.far : 18;
  const rugWas = rug.visible;
  const borderWas = rugBorder.visible;
  rug.visible = false;
  rugBorder.visible = false;
  thumbWall.visible = true;
  scene.background = new THREE.Color(0xffffff);
  if (scene.fog) {
    scene.fog.color.set(0xffffff);
    scene.fog.near = 14;
    scene.fog.far = 28;
  }
  renderer.render(scene, camera);
  const dataUrl = renderer.domElement.toDataURL("image/jpeg", 0.84);
  setThumbExtrasVisible(proc.root, true);
  rug.visible = rugWas;
  rugBorder.visible = borderWas;
  thumbWall.visible = false;
  scene.background = new THREE.Color(prevBg);
  if (scene.fog) {
    scene.fog.color.set(prevBg);
    scene.fog.near = prevFogNear;
    scene.fog.far = prevFogFar;
  }
  if (typeof proc.setStep === "function") {
    proc.setStep(0, 0);
  }
  if (prevTaskView && prevTaskView !== proc.defaultTaskView) {
    proc.setTaskView(prevTaskView, 0);
  }
  return dataUrl;
}

function populateTabThumbs() {
  const previouslyActive = activeProc;
  procedures.forEach(function (proc) {
    try {
      const dataUrl = captureProcedureThumb(proc);
      if (dataUrl && tabThumbs[proc.id] && !proc.thumbSrc) {
        tabThumbs[proc.id].src = dataUrl;
      }
    } catch (err) {
      // leave placeholder if a scene fails to snapshot
    }
  });
  procedures.forEach(function (p) {
    p.root.visible = false;
  });
  previouslyActive.root.visible = !isFlat2d(previouslyActive);
  syncFlatStage(previouslyActive);
  resize();
  renderFrame(true);
}

function hideInspectCard(restoreStepCamera) {
  inspectCard.hidden = true;
  if (restoreStepCamera) {
    const st = activeProc.steps[stepIndex];
    userAzimuth = 0;
    userPolar = 0;
    userZoom = 1;
    basePos.set(st.camera.pos[0], st.camera.pos[1], st.camera.pos[2]);
    lookTarget.set(st.camera.look[0], st.camera.look[1], st.camera.look[2]);
  }
}

inspectClose.addEventListener("click", function () {
  hideInspectCard(true);
});

let stepButtons = [];

function applyGuideCopy(st) {
  if (!st) return;
  kicker.textContent = "Step " + (st.index + 1) + " of " + st.total;
  titleEl.textContent = st.title;
  bodyEl.textContent = st.body;
  whyEl.textContent = st.why;
  badge.textContent = st.badge;
  if (st.tip) clickTipEl.textContent = st.tip;
  prevBtn.disabled = st.index === 0;
  nextBtn.disabled = st.index >= st.total - 1;
  stepButtons.forEach(function (b, i) {
    if (i === st.index) b.setAttribute("aria-current", "step");
    else b.removeAttribute("aria-current");
  });
  stepIndex = st.index;
}

function bindActiveGuide() {
  if (typeof activeProc.bindGuide !== "function") return;
  activeProc.bindGuide({
    setCopy: applyGuideCopy,
    setTip: function (tip) {
      clickTipEl.textContent = tip;
    }
  });
}

// Guided walkthrough across the tasks of a multi-task procedure (e.g. the cooperation battery)
let walkMode = false;

function walkNeighbors() {
  if (!walkMode || !activeProc.taskViews || typeof activeProc.getTaskView !== "function") return null;
  const ids = activeProc.taskViews.map(function (tv) {
    return tv.id;
  });
  const at = ids.indexOf(activeProc.getTaskView());
  if (at < 0) return null;
  return {
    index: at,
    total: ids.length,
    prev: at > 0 ? ids[at - 1] : null,
    next: at < ids.length - 1 ? ids[at + 1] : null
  };
}

function updateNavForWalk() {
  const last = stepIndex === activeProc.steps.length - 1;
  const walk = walkNeighbors();
  prevBtn.disabled = stepIndex === 0 && !(walk && walk.prev);
  nextBtn.disabled = last && !(walk && walk.next);
  prevBtn.textContent = stepIndex === 0 && walk && walk.prev ? "← Previous task" : "Previous";
  nextBtn.textContent = last && walk && walk.next ? "Next task →" : "Next";
  if (walkNoteEl) {
    if (walk) {
      const tv = activeProc.taskViews[walk.index];
      walkNoteEl.hidden = false;
      walkNoteEl.textContent =
        "Walkthrough · " + tv.label + " (" + (walk.index + 1) + " of " + walk.total +
        "). Keep pressing Next, or click a card to see just one task.";
    } else {
      walkNoteEl.hidden = true;
    }
  }
  if (walkStartBtn) walkStartBtn.setAttribute("aria-pressed", walk ? "true" : "false");
}

function updateSimTitle() {
  if (!simTitleEl) return;
  const tvId =
    activeProc.taskViews && typeof activeProc.getTaskView === "function" ? activeProc.getTaskView() : null;
  const tv = tvId
    ? activeProc.taskViews.find(function (t) {
        return t.id === tvId;
      })
    : null;
  const base = activeProc.tabName || activeProc.studyTitle || "";
  if (tv && tv.heading && tvId !== activeProc.defaultTaskView) {
    simTitleEl.textContent = tv.heading;
    simKickerEl.textContent = base;
    simKickerEl.hidden = false;
  } else {
    simTitleEl.textContent = tv && tv.heading ? tv.heading : base;
    simKickerEl.hidden = true;
  }
}

function applyStep(idx) {
  stepIndex = idx;
  hideInspectCard(false);
  const st = activeProc.steps[stepIndex];

  kicker.textContent = "Step " + (stepIndex + 1) + " of " + activeProc.steps.length;
  titleEl.textContent = st.title;
  bodyEl.textContent = st.body;
  whyEl.textContent = st.why;
  badge.textContent = st.badge;
  if (st.tip) clickTipEl.textContent = st.tip;
  updateNavForWalk();

  stepButtons.forEach(function (b, i) {
    if (i === stepIndex) b.setAttribute("aria-current", "step");
    else b.removeAttribute("aria-current");
  });

  userAzimuth = 0;
  userPolar = 0;
  userZoom = 1;
  basePos.set(st.camera.pos[0], st.camera.pos[1], st.camera.pos[2]);
  lookTarget.set(st.camera.look[0], st.camera.look[1], st.camera.look[2]);

  activeProc.setStep(stepIndex, nowSeconds);
  renderFrame(true);
}

function getIvConfig(proc) {
  if (proc.iv) return proc.iv;
  // Backward-compatible fallback for any procedure still using flat conditions
  if (proc.conditions && proc.conditions.length) {
    return {
      name: proc.condLabel || "Independent variable",
      blurb: "",
      mode: "levels",
      levels: proc.conditions.map(function (c) {
        return {
          value: c.value,
          title: c.label,
          detail: ""
        };
      })
    };
  }
  return {
    name: "Independent variable",
    blurb: "",
    mode: "note",
    note: "This walkthrough holds the published apparatus fixed."
  };
}

function renderIndependentVariable(proc) {
  // Procedures with no manipulated variable (e.g. the battery) hide the whole panel.
  // Clear it too, so a previous study's levels (such as dyad/triad) do not linger.
  if (proc.hideIv) {
    if (ivPanelEl) {
      ivPanelEl.hidden = true;
      ivPanelEl.style.display = "none";
    }
    if (condLabelEl) condLabelEl.textContent = "";
    if (ivBlurbEl) {
      ivBlurbEl.textContent = "";
      ivBlurbEl.hidden = true;
    }
    if (condButtonsHost) condButtonsHost.replaceChildren();
    if (ivNoteEl) {
      ivNoteEl.hidden = true;
      ivNoteEl.textContent = "";
    }
    return;
  }
  if (ivPanelEl) {
    ivPanelEl.hidden = false;
    ivPanelEl.style.display = "";
  }
  const iv = getIvConfig(proc);
  if (condLabelEl) condLabelEl.textContent = iv.name || "Independent variable";
  if (ivBlurbEl) {
    ivBlurbEl.textContent = iv.blurb || "";
    ivBlurbEl.hidden = !iv.blurb;
  }
  if (condButtonsHost) condButtonsHost.replaceChildren();
  if (ivNoteEl) {
    ivNoteEl.hidden = true;
    ivNoteEl.textContent = "";
  }
  if (ivPanelEl) {
    ivPanelEl.dataset.mode = iv.mode || "levels";
  }

  if (iv.mode === "note") {
    if (ivNoteEl) {
      ivNoteEl.hidden = false;
      ivNoteEl.innerHTML = iv.note || "";
    }
    return;
  }

  const levels = iv.levels || [];
  const current = proc.defaultCondition || (levels[0] && levels[0].value);
  levels.forEach(function (level) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "experience-iv-level";
    b.setAttribute("aria-pressed", level.value === current ? "true" : "false");

    const title = document.createElement("span");
    title.className = "experience-iv-level-title";
    title.textContent = level.title;

    b.appendChild(title);
    if (level.detail) {
      const detail = document.createElement("span");
      detail.className = "experience-iv-level-detail";
      detail.textContent = level.detail;
      b.appendChild(detail);
    }

    b.addEventListener("click", function () {
      Array.from(condButtonsHost.children).forEach(function (other) {
        other.setAttribute("aria-pressed", other === b ? "true" : "false");
      });
      if (typeof proc.setCondition === "function") {
        proc.setCondition(level.value, nowSeconds);
      }
    });
    condButtonsHost.appendChild(b);
  });
}

function buildStepPills() {
  stepsNav.replaceChildren();
  stepButtons = activeProc.steps.map(function (st, idx) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "experience-step";
    b.textContent = st.short;
    b.addEventListener("click", function () {
      applyStep(idx);
    });
    stepsNav.appendChild(b);
    return b;
  });
}

// ?task=<id> deep-links to one task of a procedure that has several (read once on load)
let pendingTaskParam = new URLSearchParams(window.location.search).get("task");
let taskButtons = {};

function syncUrl() {
  if (!(window.history && window.history.replaceState)) return;
  const url = new URL(window.location.href);
  url.searchParams.set("study", activeProc.id);
  const taskId =
    activeProc.taskViews && typeof activeProc.getTaskView === "function"
      ? activeProc.getTaskView()
      : null;
  if (taskId && taskId !== activeProc.defaultTaskView) {
    url.searchParams.set("task", taskId);
  } else {
    url.searchParams.delete("task");
  }
  window.history.replaceState({}, "", url.toString());
}

function markTaskView(id) {
  Object.keys(taskButtons).forEach(function (key) {
    taskButtons[key].setAttribute("aria-pressed", key === id ? "true" : "false");
  });
  updateSimTitle();
}

function renderTaskViews(proc, wantedId) {
  if (!taskViewsHost || !taskViewButtonsHost) return;
  taskButtons = {};
  taskViewButtonsHost.replaceChildren();
  if (!proc.taskViews || !proc.taskViews.length || typeof proc.setTaskView !== "function") {
    taskViewsHost.hidden = true;
    return;
  }
  taskViewsHost.hidden = false;
  proc.taskViews.forEach(function (tv) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "experience-taskview";
    b.dataset.taskId = tv.id;
    const tag = document.createElement("span");
    tag.className = "experience-taskview-tag";
    tag.textContent = tv.tag;
    const label = document.createElement("span");
    label.className = "experience-taskview-label";
    label.textContent = tv.label;
    b.append(tag, label);
    if (tv.blurb) {
      const blurb = document.createElement("span");
      blurb.className = "experience-taskview-blurb";
      blurb.textContent = tv.blurb;
      b.appendChild(blurb);
    }
    if (tv.stepCount) {
      const count = document.createElement("span");
      count.className = "experience-taskview-count";
      count.textContent = tv.stepCount + " steps";
      b.appendChild(count);
    }
    b.addEventListener("click", function () {
      walkMode = false;
      selectTaskView(tv.id);
    });
    taskViewButtonsHost.appendChild(b);
    taskButtons[tv.id] = b;
  });
  const valid = proc.taskViews.some(function (tv) {
    return tv.id === wantedId;
  })
    ? wantedId
    : proc.defaultTaskView;
  proc.setTaskView(valid, nowSeconds);
  markTaskView(valid);
}

function selectTaskView(id, atLastStep) {
  if (typeof activeProc.setTaskView !== "function") return;
  activeProc.setTaskView(id, nowSeconds);
  markTaskView(id);
  playLabelEl.textContent = activeProc.playLabel;
  clickTipEl.textContent = activeProc.clickTip;
  buildStepPills();
  applyStep(atLastStep ? activeProc.steps.length - 1 : 0);
  syncUrl();
}

if (walkStartBtn) {
  walkStartBtn.addEventListener("click", function () {
    if (!activeProc.taskViews || !activeProc.taskViews.length) return;
    walkMode = true;
    selectTaskView(activeProc.taskViews[0].id);
  });
}

function selectProcedure(studyId, updateUrl) {
  const nextProc = procMap[studyId] || procedures[0];
  walkMode = false;
  activeProc.root.visible = false;
  if (typeof activeProc.unmount === "function") {
    activeProc.unmount();
  }
  if (searchFlatHost) {
    searchFlatHost.innerHTML = "";
    delete searchFlatHost.dataset.mounted;
  }
  activeProc = nextProc;
  activeProc.root.visible = !isFlat2d(activeProc);
  syncFlatStage(activeProc);

  Object.keys(tabButtons).forEach(function (id) {
    tabButtons[id].setAttribute("aria-selected", id === activeProc.id ? "true" : "false");
  });

  // Update study header inside the white simulation band
  studyLink.textContent = activeProc.studyTitle;
  studyLink.href = activeProc.studyHref;
  dataLink.href = activeProc.dataHref;
  if (activeProc.paperHref) {
    paperLink.href = activeProc.paperHref;
    paperLink.hidden = false;
  } else {
    paperLink.hidden = true;
  }
  if (repoLink) {
    if (activeProc.repoHref) {
      repoLink.href = activeProc.repoHref;
      repoLink.hidden = false;
    } else {
      repoLink.hidden = true;
    }
  }

  // Independent-variable panel (paper-faithful; no lookalike toggles)
  renderIndependentVariable(activeProc);
  if (typeof activeProc.setCondition === "function" && activeProc.defaultCondition) {
    activeProc.setCondition(activeProc.defaultCondition, nowSeconds);
  }

  // Task switcher (only for procedures that bundle several tasks)
  const wantedTask = pendingTaskParam;
  pendingTaskParam = null;
  renderTaskViews(activeProc, wantedTask);
  updateSimTitle();

  // Update Play button & click tip
  playLabelEl.textContent = activeProc.playLabel;
  clickTipEl.textContent = activeProc.clickTip;

  // Rebuild step pills
  buildStepPills();

  applyStep(0);
  bindActiveGuide();

  if (updateUrl) {
    syncUrl();
  }
}

playAnimBtn.addEventListener("click", function () {
  activeProc.playAction(nowSeconds);
});

function resetActiveAnimation() {
  if (typeof activeProc.resetAction === "function") {
    activeProc.resetAction(nowSeconds);
  } else {
    activeProc.setStep(stepIndex, nowSeconds);
  }
  userAzimuth = 0;
  userPolar = 0;
  userZoom = 1;
  const st = activeProc.steps[stepIndex];
  basePos.set(st.camera.pos[0], st.camera.pos[1], st.camera.pos[2]);
  lookTarget.set(st.camera.look[0], st.camera.look[1], st.camera.look[2]);
  hideInspectCard(false);
  renderFrame(true);
}

if (resetAnimBtn) {
  resetAnimBtn.addEventListener("click", function () {
    resetActiveAnimation();
  });
}

prevBtn.addEventListener("click", function () {
  if (stepIndex > 0) {
    applyStep(stepIndex - 1);
    return;
  }
  const walk = walkNeighbors();
  if (walk && walk.prev) selectTaskView(walk.prev, true);
});

nextBtn.addEventListener("click", function () {
  if (stepIndex < activeProc.steps.length - 1) {
    applyStep(stepIndex + 1);
    return;
  }
  const walk = walkNeighbors();
  if (walk && walk.next) selectTaskView(walk.next);
});

document.addEventListener("keydown", function (event) {
  if (event.target && /input|select|textarea/i.test(event.target.tagName)) return;
  if (event.key === "ArrowRight") nextBtn.click();
  if (event.key === "ArrowLeft") prevBtn.click();
});

// Raycasting helpers for click-to-inspect 3D objects
function updatePointerNDC(event) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointerNDC.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
}

function pickInspectable(event) {
  updatePointerNDC(event);
  raycaster.setFromCamera(pointerNDC, camera);
  const hits = raycaster.intersectObject(activeProc.root, true);
  for (let i = 0; i < hits.length; i += 1) {
    let cur = hits[i].object;
    while (cur) {
      if (cur.visible === false) break;
      if (cur.userData && cur.userData.inspectEntry) {
        return cur.userData.inspectEntry;
      }
      cur = cur.parent;
    }
  }
  return null;
}

stage.addEventListener("pointerdown", function (event) {
  if (isFlat2d(activeProc)) return;
  if (event.target.closest("button")) return;
  dragging = true;
  downX = event.clientX;
  downY = event.clientY;
  lastX = event.clientX;
  lastY = event.clientY;
  movedDist = 0;
  stage.setPointerCapture(event.pointerId);
});

stage.addEventListener("pointermove", function (event) {
  if (isFlat2d(activeProc)) {
    stage.classList.remove("is-hovering-object");
    return;
  }
  if (!dragging) {
    const hovered = pickInspectable(event);
    stage.classList.toggle("is-hovering-object", Boolean(hovered));
    return;
  }
  const dx = event.clientX - lastX;
  const dy = event.clientY - lastY;
  movedDist += Math.hypot(dx, dy);
  lastX = event.clientX;
  lastY = event.clientY;
  userAzimuth -= dx * 0.006;
  userPolar = Math.max(-0.35, Math.min(0.45, userPolar + dy * 0.004));
});

stage.addEventListener("pointerup", function (event) {
  if (!dragging) return;
  dragging = false;
  const totalShift = Math.hypot(event.clientX - downX, event.clientY - downY);
  if (movedDist < 7 && totalShift < 7) {
    const picked = pickInspectable(event);
    if (picked) {
      inspectTitle.textContent = picked.title;
      inspectBody.textContent = picked.description;
      inspectCard.hidden = false;
      userAzimuth = 0;
      userPolar = 0;
      userZoom = 1;
      basePos.set(picked.focusPos[0], picked.focusPos[1], picked.focusPos[2]);
      lookTarget.set(picked.focusLook[0], picked.focusLook[1], picked.focusLook[2]);
      if (typeof picked.onTrigger === "function") {
        picked.onTrigger(nowSeconds);
      }
    }
  }
});

stage.addEventListener("pointercancel", function () {
  dragging = false;
});

stage.addEventListener(
  "wheel",
  function (event) {
    if (isFlat2d(activeProc)) return;
    event.preventDefault();
    userZoom = Math.max(0.66, Math.min(1.42, userZoom + event.deltaY * 0.0008));
  },
  { passive: false }
);

function resize() {
  const width = stage.clientWidth;
  const height = stage.clientHeight;
  renderer.setSize(width, height, false);
  camera.aspect = width / Math.max(height, 1);
  camera.updateProjectionMatrix();
}

window.addEventListener("resize", resize);
resize();

function renderFrame(snapCamera) {
  activeProc.update(nowSeconds);
  if (isFlat2d(activeProc)) {
    return;
  }

  offsetVec.copy(basePos).sub(lookTarget);
  const spherical = new THREE.Spherical().setFromVector3(offsetVec);
  spherical.theta += userAzimuth;
  spherical.phi = Math.max(0.32, Math.min(1.4, spherical.phi + userPolar));
  spherical.radius *= userZoom;
  offsetVec.setFromSpherical(spherical).add(lookTarget);

  if (snapCamera) {
    currentPos.copy(offsetVec);
    currentLook.copy(lookTarget);
  } else {
    currentPos.lerp(offsetVec, 0.12);
    currentLook.lerp(lookTarget, 0.12);
  }
  camera.position.copy(currentPos);
  camera.lookAt(currentLook);

  renderer.render(scene, camera);
}

// Initialize from a click made before this module loaded, else ?study=<id>
const initialParam = new URLSearchParams(window.location.search).get("study");
const startId = picker.pendingId || picker.initialId || initialParam || "tsa";
selectProcedure(startId, Boolean(picker.pendingId));
picker.pendingId = null;
picker.onSelect = function (id) {
  selectProcedure(id, true);
};
resize();
renderFrame(true);
if (simBand) simBand.classList.remove("is-loading");
// Thumbnails render after the first paint so the stage and picker show first.
requestAnimationFrame(function () {
  setTimeout(populateTabThumbs, 0);
});
window.__dbg = { scene, camera, renderer, procMap, getActive: () => activeProc };

if (typeof ResizeObserver === "function") {
  new ResizeObserver(function () {
    resize();
    renderFrame(false);
  }).observe(stage);
}

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function frame(ms) {
  if (!reduceMotion) {
    requestAnimationFrame(frame);
  }
  nowSeconds = ms * 0.001;
  renderFrame(reduceMotion);
}

if (reduceMotion) {
  // Still redraw after user interaction; skip continuous RAF spin/lerp.
  ["click", "pointerup", "change"].forEach(function (evt) {
    stage.addEventListener(evt, function () {
      renderFrame(true);
    });
  });
  window.addEventListener("resize", function () {
    renderFrame(true);
  });
} else {
  requestAnimationFrame(frame);
}
