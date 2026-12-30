import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
import { makeWoodTexture } from "./scene-kit.js";
import { STUDY_SLUG_BY_ID, STUDY_ID_BY_SLUG } from "./study-meta.js";

const PROCEDURE_LOADERS = {
  tsa: function () {
    return import("./scenes-tsa.js").then(function (m) { return m.buildTsaProcedure; });
  },
  "epistemic-uncertainty": function () {
    return import("./scenes-epistemic.js").then(function (m) { return m.buildEpistemicProcedure; });
  },
  "trustworthiness-generosity": function () {
    return import("./scenes-trust.js").then(function (m) { return m.buildTrustProcedure; });
  },
  "inequity-aversion": function () {
    return import("./scenes-inequity.js").then(function (m) { return m.buildInequityProcedure; });
  },
  "cooperative-behaviors": function () {
    return import("./scenes-coop.js").then(function (m) { return m.buildCoopBatteryProcedure; });
  },
  "accidental-harms": function () {
    return import("./scenes-forgiveness.js").then(function (m) { return m.buildForgivenessProcedure; });
  },
  "risk-time-preferences": function () {
    return import("./scenes-risk-time.js").then(function (m) { return m.buildRiskTimeProcedure; });
  },
  "subjective-social-status": function () {
    return import("./scenes-ladder.js").then(function (m) { return m.buildLadderProcedure; });
  },
  "peers-double-edged-sword": function () {
    return import("./scenes-pedagogy.js").then(function (m) { return m.buildPedagogyProcedure; });
  },
  search: function () {
    return import("./scenes-search.js").then(function (m) { return m.buildSearchProcedure; });
  }
};

const stage = document.querySelector("[data-stage]");
const kicker = document.querySelector("[data-kicker]");
const titleEl = document.querySelector("[data-title]");
const bodyEl = document.querySelector("[data-body]");
const whyEl = document.querySelector("[data-why]");
const prevBtn = document.querySelector("[data-prev]");
const nextBtn = document.querySelector("[data-next]");
const stepsNav = document.querySelector("[data-steps]");
const studyTabsHost = document.querySelector("[data-study-tabs]");
const playAnimBtn = document.querySelector("[data-play-anim]");
const playLabelEl = document.querySelector("[data-play-label]");
const inspectCard = document.querySelector("[data-inspect]");
const inspectTitle = document.querySelector("[data-inspect-title]");
const inspectBody = document.querySelector("[data-inspect-body]");
const inspectClose = document.querySelector("[data-inspect-close]");

const studyLink = document.querySelector("[data-study-link]");
const exploreLink = document.querySelector("[data-explore-data]");
const searchFlatHost = document.querySelector("[data-search-flat-host]");
const taskViewsHost = document.querySelector("[data-task-views]");
const taskViewButtonsHost = document.querySelector("[data-task-view-buttons]");
const simTitleEl = document.querySelector("[data-sim-title]");
const simKickerEl = document.querySelector("[data-sim-kicker]");
const walkStartBtn = document.querySelector("[data-walk-start]");
const progressEl = document.querySelector("[data-progress]");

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

// Built procedures, filled as a visitor opens each study.
const procMap = {};
const procLoading = {};
let activeProc = null;
let selectToken = 0;

function loadedProcedures() {
  return Object.keys(procMap).map(function (key) {
    return procMap[key];
  });
}

const COPY_FIELDS = ["short", "title", "badge", "body", "why"];

function applyCopyRow(step, row) {
  if (!step || !row) return;
  COPY_FIELDS.forEach(function (key) {
    if (row[key] != null) step[key] = row[key];
  });
}

function applyRowsToSteps(steps, rows, offset) {
  if (!steps) return;
  steps.forEach(function (step, index) {
    applyCopyRow(step, rows[offset + index]);
  });
}

function applyWalkCopyToProc(proc, rows) {
  if (!proc || !rows) return;
  if (
    proc.taskViews &&
    proc.taskViews.length &&
    typeof proc.setTaskView === "function" &&
    typeof proc.getTaskView === "function"
  ) {
    const current = proc.getTaskView();
    let offset = 0;
    proc.taskViews.forEach(function (tv) {
      proc.setTaskView(tv.id);
      applyRowsToSteps(proc.steps, rows, offset);
      offset += (proc.steps && proc.steps.length) || tv.stepCount || 0;
    });
    proc.setTaskView(current);
    return;
  }
  applyRowsToSteps(proc.steps, rows, 0);
}

function draftWalkRows(slug) {
  try {
    const drafts = JSON.parse(sessionStorage.getItem("maclab-editor-drafts") || "null");
    const walk = drafts && drafts.walks && drafts.walks[slug];
    return (walk && walk.steps) || null;
  } catch (err) {
    return null;
  }
}

function mergeWalkRows(baseRows, draftRows) {
  const rows = (baseRows || []).map(function (row) {
    return Object.assign({}, row);
  });
  (draftRows || []).forEach(function (row, index) {
    if (!row) return;
    rows[index] = Object.assign({}, rows[index] || {}, row);
  });
  return rows;
}

function applyStepCopy(id, proc) {
  const slug = STUDY_SLUG_BY_ID[id] || id;
  const steps = proc && proc.steps;
  if (!steps || !steps.length) return Promise.resolve(proc);
  return fetch(new URL("./copy/" + slug + ".json", import.meta.url))
    .then(function (response) {
      if (!response.ok) throw new Error("copy");
      return response.json();
    })
    .then(function (data) {
      const rows = mergeWalkRows((data && data.steps) || [], draftWalkRows(slug));
      proc.copyRows = rows;
      applyWalkCopyToProc(proc, rows);
      return proc;
    })
    .catch(function () {
      const rows = draftWalkRows(slug);
      if (rows) {
        proc.copyRows = mergeWalkRows(proc.copyRows || [], rows);
        applyWalkCopyToProc(proc, proc.copyRows);
      }
      return proc;
    });
}

function ensureProcedure(id) {
  if (procMap[id]) return Promise.resolve(procMap[id]);
  if (procLoading[id]) return procLoading[id];
  const loader = PROCEDURE_LOADERS[id];
  if (!loader) return Promise.reject(new Error("Unknown study"));
  procLoading[id] = loader().then(function (build) {
    const proc = build();
    return applyStepCopy(id, proc).then(function () {
      if (proc.root) {
        proc.root.visible = false;
        scene.add(proc.root);
      }
      procMap[id] = proc;
      delete procLoading[id];
      return proc;
    });
  }, function (err) {
    delete procLoading[id];
    throw err;
  });
  return procLoading[id];
}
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
let didInitialSimScroll = false;

function setThumbExtrasVisible(root, visible) {
  root.traverse(function (obj) {
    const chrome = obj.userData && (obj.userData.thumbHide || obj.userData.isActor);
    if (!chrome) return;
    if (!visible) {
      if (obj.userData.thumbPrevVisible === undefined) obj.userData.thumbPrevVisible = obj.visible;
      obj.visible = false;
    } else if (obj.userData.thumbPrevVisible !== undefined) {
      obj.visible = obj.userData.thumbPrevVisible;
      delete obj.userData.thumbPrevVisible;
    }
  });
}

const taskBox = new THREE.Box3();
const meshBox = new THREE.Box3();
const fitCenter = new THREE.Vector3();
const fitSize = new THREE.Vector3();
const fitDir = new THREE.Vector3();
const fitCorner = new THREE.Vector3();
const fitProj = new THREE.Vector3();

function stageAspect() {
  const width = stage.clientWidth || 16;
  const height = stage.clientHeight || 10;
  return width / Math.max(height, 1);
}

function isShown(obj) {
  let cur = obj;
  while (cur) {
    if (!cur.visible) return false;
    cur = cur.parent;
  }
  return true;
}

function isThumbChrome(obj) {
  let cur = obj;
  while (cur) {
    if (cur.userData && (cur.userData.thumbHide || cur.userData.isActor)) return true;
    cur = cur.parent;
  }
  return false;
}

function collectBounds(root, skipChrome) {
  taskBox.makeEmpty();
  root.updateWorldMatrix(true, true);
  root.traverse(function (obj) {
    if (!obj.isMesh || !obj.geometry || !isShown(obj)) return;
    if (skipChrome && isThumbChrome(obj)) return;
    if (!obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
    meshBox.copy(obj.geometry.boundingBox).applyMatrix4(obj.matrixWorld);
    taskBox.union(meshBox);
  });
  return taskBox;
}

function visibleTaskBounds(root) {
  return collectBounds(root, false);
}

function apparatusBounds(root) {
  return collectBounds(root, true);
}

// Step 0 is usually the apparatus. A few openings (the bag intro) have not
// brought it out yet, so use the step where the most of it is on the table.
function chooseThumbStep(proc) {
  if (typeof proc.setStep !== "function") return;
  proc.setStep(0, 0);
  if (!apparatusBounds(proc.root).isEmpty()) return;
  const steps = proc.steps || [];
  let best = 0;
  let bestVol = 0;
  for (let i = 0; i < steps.length; i += 1) {
    proc.setStep(i, 0);
    const candidate = apparatusBounds(proc.root);
    if (candidate.isEmpty()) continue;
    candidate.getSize(fitSize);
    const vol = fitSize.x * fitSize.y * fitSize.z;
    if (vol > bestVol) {
      bestVol = vol;
      best = i;
    }
  }
  proc.setStep(best, 0);
}

function viewFitsTask(box, pos, look, aspect, pad) {
  camera.position.copy(pos);
  camera.up.set(0, 1, 0);
  camera.lookAt(look);
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  const min = box.min;
  const max = box.max;
  for (let x = 0; x < 2; x += 1) {
    for (let y = 0; y < 2; y += 1) {
      for (let z = 0; z < 2; z += 1) {
        fitCorner.set(x ? max.x : min.x, y ? max.y : min.y, z ? max.z : min.z);
        fitProj.copy(fitCorner).project(camera);
        if (fitProj.z < -1 || fitProj.z > 1) return false;
        if (Math.abs(fitProj.x) > 1 - pad || Math.abs(fitProj.y) > 1 - pad) return false;
      }
    }
  }
  return true;
}

function placeCameraAroundTask(box, pos, look, aspect, direction, pad) {
  box.getCenter(fitCenter);
  fitDir.copy(direction);
  if (fitDir.lengthSq() < 1e-6) fitDir.set(0.5, 0.75, 1);
  if (fitDir.y < 0.28) fitDir.y = 0.28;
  fitDir.normalize();
  let near = 0.35;
  let far = 24;
  for (let i = 0; i < 16; i += 1) {
    const mid = (near + far) / 2;
    fitProj.copy(fitCenter).addScaledVector(fitDir, mid);
    if (viewFitsTask(box, fitProj, fitCenter, aspect, pad)) far = mid;
    else near = mid;
  }
  pos.copy(fitCenter).addScaledVector(fitDir, far);
  look.copy(fitCenter);
}

function pullCameraBackToFit(box, pos, look, aspect, pad) {
  fitDir.copy(pos).sub(look);
  if (fitDir.lengthSq() < 1e-6) fitDir.set(0.45, 0.7, 1);
  fitDir.normalize();
  const current = Math.max(pos.distanceTo(look), 0.35);
  let near = current;
  let far = 24;
  fitProj.copy(look).addScaledVector(fitDir, far);
  if (!viewFitsTask(box, fitProj, look, aspect, pad)) {
    pos.copy(fitProj);
    return;
  }
  for (let i = 0; i < 16; i += 1) {
    const mid = (near + far) / 2;
    fitProj.copy(look).addScaledVector(fitDir, mid);
    if (viewFitsTask(box, fitProj, look, aspect, pad)) far = mid;
    else near = mid;
  }
  pos.copy(look).addScaledVector(fitDir, Math.max(far, current));
}

function widenCameraToTask(root, pos, look, aspect) {
  // Fit the apparatus and keep the authored look. Over-shoulder shots can crop a
  // shoulder; pulling back until every person fits made the task itself unreadably small.
  let box = apparatusBounds(root);
  if (box.isEmpty()) box = visibleTaskBounds(root);
  if (box.isEmpty()) return;
  if (viewFitsTask(box, pos, look, aspect, 0.06)) return;
  pullCameraBackToFit(box, pos, look, aspect, 0.1);
}

const headClearance = new THREE.Vector3();

function nearestHeadDistance(root, pos) {
  let nearest = Infinity;
  root.updateWorldMatrix(true, true);
  root.traverse(function (obj) {
    if (!obj.userData || !obj.userData.isActor || !obj.userData.head) return;
    if (!isShown(obj)) return;
    obj.userData.head.getWorldPosition(headClearance);
    const dist = Math.hypot(pos.x - headClearance.x, pos.y - headClearance.y, pos.z - headClearance.z);
    if (dist < nearest) nearest = dist;
  });
  return nearest;
}

function keepCameraOutsideHeads(root, pos) {
  if (!root) return;
  const minDist = 0.48;
  root.updateWorldMatrix(true, true);
  root.traverse(function (obj) {
    if (!obj.userData || !obj.userData.isActor || !obj.userData.head) return;
    if (!isShown(obj)) return;
    obj.userData.head.getWorldPosition(headClearance);
    const dx = pos.x - headClearance.x;
    const dy = pos.y - headClearance.y;
    const dz = pos.z - headClearance.z;
    const dist = Math.hypot(dx, dy, dz);
    if (dist >= minDist) return;
    if (dist < 1e-4) {
      pos.y += minDist;
      return;
    }
    const scale = minDist / dist;
    pos.set(headClearance.x + dx * scale, headClearance.y + dy * scale, headClearance.z + dz * scale);
  });
}

function keepHeadsFromFillingFrame(root, pos, look) {
  if (!root) return;
  // Outside the skull is not enough: a head just in front of the lens hides the task.
  const minView = 1.72;
  if (nearestHeadDistance(root, pos) >= minView) return;
  fitDir.copy(pos).sub(look);
  if (fitDir.lengthSq() < 1e-6) fitDir.set(0.35, 0.55, 1);
  fitDir.normalize();
  let dist = Math.max(pos.distanceTo(look), 0.35);
  for (let i = 0; i < 28; i += 1) {
    dist += 0.08;
    pos.copy(look).addScaledVector(fitDir, dist);
    if (nearestHeadDistance(root, pos) >= minView) return;
  }
}

const headWorld = new THREE.Vector3();
const headSide = new THREE.Vector3();
const viewAxis = new THREE.Vector3();
const worstHead = new THREE.Vector3();

function sightHitsHead(pos, look, head, clear) {
  viewAxis.copy(look).sub(pos);
  const lenSq = viewAxis.lengthSq();
  if (lenSq < 1e-8) return pos.distanceTo(head) < clear ? 0 : -1;
  headSide.copy(head).sub(pos);
  const t = headSide.dot(viewAxis) / lenSq;
  if (t <= 0.04 || t >= 0.98) return -1;
  fitProj.copy(pos).addScaledVector(viewAxis, t);
  const dist = fitProj.distanceTo(head);
  return dist < clear ? dist : -1;
}

function steerCameraClearOfHeads(root, pos, look) {
  if (!root) return;
  // Pulling straight back keeps the same sight line. If that line runs through a
  // head, the head still covers the table. Step the camera sideways until it misses.
  const clear = 0.4;
  root.updateWorldMatrix(true, true);
  for (let iter = 0; iter < 40; iter += 1) {
    let worstDist = clear;
    let hit = false;
    root.traverse(function (obj) {
      if (!obj.userData || !obj.userData.isActor || !obj.userData.head || !isShown(obj)) return;
      obj.userData.head.getWorldPosition(headWorld);
      const dist = sightHitsHead(pos, look, headWorld, clear);
      if (dist >= 0 && dist < worstDist) {
        worstDist = dist;
        worstHead.copy(headWorld);
        hit = true;
      }
    });
    if (!hit) return;
    viewAxis.copy(look).sub(pos);
    if (viewAxis.lengthSq() < 1e-8) viewAxis.set(0, -0.4, -1);
    viewAxis.normalize();
    headSide.copy(pos).sub(worstHead);
    headSide.addScaledVector(viewAxis, -headSide.dot(viewAxis));
    if (headSide.lengthSq() < 1e-4) headSide.set(-viewAxis.z, 0.5, viewAxis.x);
    headSide.normalize();
    pos.addScaledVector(headSide, Math.min(0.14, clear - worstDist + 0.05));
    pos.y += 0.035;
  }
}

function settleStepCamera(root, pos, look, aspect, holdCamera) {
  if (!root) return;
  if (!holdCamera) widenCameraToTask(root, pos, look, aspect);
  keepCameraOutsideHeads(root, pos);
  if (!holdCamera) {
    steerCameraClearOfHeads(root, pos, look);
    keepCameraOutsideHeads(root, pos);
    keepHeadsFromFillingFrame(root, pos, look);
  }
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
    loadedProcedures().forEach(function (p) {
      if (p === proc) return;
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
  loadedProcedures().forEach(function (p) {
    if (p.root) p.root.visible = false;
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
  chooseThumbStep(proc);
  setThumbExtrasVisible(proc.root, false);
  const room = [floor, rug, rugBorder];
  room.forEach(function (mesh) {
    mesh.userData.thumbPrevVisible = mesh.visible;
    mesh.visible = false;
  });
  const box = apparatusBounds(proc.root);
  if (!box.isEmpty()) {
    placeCameraAroundTask(box, camera.position, fitCenter, 16 / 10, new THREE.Vector3(0.62, 0.72, 1), 0.07);
    if (proc.thumbZoom > 1) {
      camera.position.lerp(fitCenter, 1 - 1 / proc.thumbZoom);
    }
    camera.lookAt(fitCenter);
  }
  camera.aspect = 16 / 10;
  camera.updateProjectionMatrix();
  const thumbW = Number(window.__thumbWidth) || 720;
  renderer.setSize(thumbW, Math.round((thumbW * 10) / 16), false);
  const prevFogNear = scene.fog ? scene.fog.near : 9;
  const prevFogFar = scene.fog ? scene.fog.far : 18;
  if (scene.fog) {
    scene.fog.near = 16;
    scene.fog.far = 36;
  }
  renderer.render(scene, camera);
  const dataUrl = renderer.domElement.toDataURL("image/jpeg", 0.84);
  setThumbExtrasVisible(proc.root, true);
  room.forEach(function (mesh) {
    mesh.visible = mesh.userData.thumbPrevVisible;
    delete mesh.userData.thumbPrevVisible;
  });
  if (scene.fog) {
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

function snapshotActiveThumb() {
  const proc = activeProc;
  if (!proc || !tabThumbs[proc.id]) return;
  const img = tabThumbs[proc.id];
  if (img.dataset.snapped === "1") return;
  if (proc.thumbSrc) {
    img.src = proc.thumbSrc;
    img.dataset.snapped = "1";
    return;
  }
  if (isFlat2d(proc) || !proc.root) return;
  try {
    const dataUrl = captureProcedureThumb(proc);
    if (dataUrl) {
      img.src = dataUrl;
      img.dataset.snapped = "1";
    }
  } catch (err) {
    // leave placeholder if a scene fails to snapshot
  }
  if (activeProc !== proc) return;
  loadedProcedures().forEach(function (p) {
    if (p.root) p.root.visible = false;
  });
  proc.root.visible = true;
  resize();
  // captureProcedureThumb resets condition and step 0, so restore the live walkthrough.
  applyStep(stepIndex);
}

let thumbWarmStarted = false;

function warmRemainingThumbs() {
  if (thumbWarmStarted) return;
  thumbWarmStarted = true;
  const ids = Object.keys(PROCEDURE_LOADERS);
  let index = 0;

  function nextId() {
    while (index < ids.length) {
      const id = ids[index];
      index += 1;
      const img = tabThumbs[id];
      if (img && img.dataset.snapped !== "1" && !img.getAttribute("src")) return id;
    }
    return "";
  }

  function step() {
    const id = nextId();
    if (!id) return;
    ensureProcedure(id).then(function (proc) {
      const img = tabThumbs[id];
      try {
        const dataUrl = captureProcedureThumb(proc);
        if (dataUrl && img) {
          img.src = dataUrl;
          img.dataset.snapped = "1";
        }
      } catch (err) {
        // this card stays blank
      }
      loadedProcedures().forEach(function (p) {
        if (p.root) p.root.visible = !!(activeProc && p === activeProc && !isFlat2d(activeProc));
      });
      resize();
      // Thumbnail capture borrows the live scene, so put the walkthrough back.
      if (activeProc && proc === activeProc && !isFlat2d(activeProc)) {
        applyStep(stepIndex);
      } else {
        renderFrame(true);
      }
      setTimeout(step, 120);
    }, function () {
      setTimeout(step, 120);
    });
  }

  setTimeout(step, 900);
}

function hideInspectCard(restoreStepCamera) {
  inspectCard.hidden = true;
  if (restoreStepCamera && activeProc && activeProc.steps[stepIndex]) {
    const st = activeProc.steps[stepIndex];
    userAzimuth = 0;
    userPolar = 0;
    userZoom = 1;
    basePos.set(st.camera.pos[0], st.camera.pos[1], st.camera.pos[2]);
    lookTarget.set(st.camera.look[0], st.camera.look[1], st.camera.look[2]);
    if (!isFlat2d(activeProc) && activeProc.root) {
      settleStepCamera(activeProc.root, basePos, lookTarget, stageAspect(), st.holdCamera);
    }
    renderFrame(true);
  }
}

inspectClose.addEventListener("click", function () {
  hideInspectCard(true);
});

let stepButtons = [];

function stepPlaceLabel(index, total) {
  const place = "step " + (index + 1) + " of " + total;
  const walk = walkNeighbors();
  if (walk) {
    const tv = activeProc.taskViews[walk.index];
    return tv.label + " · " + place;
  }
  return "Step " + (index + 1) + " of " + total;
}

function updateProgress(index, total) {
  if (!progressEl || !total) return;
  progressEl.style.width = ((index + 1) / total) * 100 + "%";
}

function markCurrentStep(index) {
  stepButtons.forEach(function (b, i) {
    if (i === index) {
      b.setAttribute("aria-current", "step");
      const strip = b.parentElement;
      if (strip) {
        const left = b.offsetLeft - (strip.clientWidth - b.offsetWidth) / 2;
        strip.scrollTo({ left: Math.max(0, left) });
      }
    } else {
      b.removeAttribute("aria-current");
    }
  });
}

function isEditorLoggedIn() {
  try {
    return sessionStorage.getItem("maclab-editor") === "1";
  } catch (err) {
    return false;
  }
}

function activeWalkSlug() {
  if (!activeProc) return "";
  return STUDY_SLUG_BY_ID[activeProc.id] || activeProc.id;
}

function copyIndexForStep(localIndex) {
  if (!activeProc) return localIndex;
  if (!activeProc.taskViews || typeof activeProc.getTaskView !== "function") return localIndex;
  const viewId = activeProc.getTaskView();
  let offset = 0;
  for (let i = 0; i < activeProc.taskViews.length; i += 1) {
    const tv = activeProc.taskViews[i];
    if (tv.id === viewId) return offset + localIndex;
    offset += tv.stepCount || 0;
  }
  return localIndex;
}

function whyBlock() {
  return whyEl && whyEl.parentElement;
}

function syncWhyVisibility(whyText) {
  const block = whyBlock();
  if (!block) return;
  block.hidden = !whyText && !isEditorLoggedIn();
}

function bindStepEditAttrs(localIndex) {
  if (!activeProc) return;
  const slug = activeWalkSlug();
  const copyIndex = copyIndexForStep(localIndex);
  const prefix = "walk:" + slug + ":steps." + copyIndex + ".";
  if (titleEl) titleEl.setAttribute("data-edit", prefix + "title");
  if (bodyEl) bodyEl.setAttribute("data-edit", prefix + "body");
  if (whyEl) whyEl.setAttribute("data-edit", prefix + "why");
  const pill = stepButtons[localIndex];
  const label = pill && pill.querySelector(".experience-step-label");
  if (label) label.setAttribute("data-edit", prefix + "short");
}

function currentStepRecord() {
  return activeProc && activeProc.steps ? activeProc.steps[stepIndex] : null;
}

function ensureCopyRow(copyIndex) {
  if (!activeProc) return null;
  if (!activeProc.copyRows) activeProc.copyRows = [];
  if (!activeProc.copyRows[copyIndex]) {
    const st = currentStepRecord() || {};
    activeProc.copyRows[copyIndex] = {
      short: st.short || "",
      title: st.title || "",
      badge: st.badge || "",
      body: st.body || "",
      why: st.why || ""
    };
  }
  return activeProc.copyRows[copyIndex];
}

function persistWalkField(slug, path, value) {
  if (window.MacLabVisualEditor && typeof window.MacLabVisualEditor.saveWalkField === "function") {
    window.MacLabVisualEditor.saveWalkField(slug, path, value);
    return;
  }
  try {
    const drafts = JSON.parse(sessionStorage.getItem("maclab-editor-drafts") || "null") || {};
    if (!drafts.walks) drafts.walks = {};
    if (!drafts.walks[slug]) drafts.walks[slug] = { steps: (activeProc && activeProc.copyRows) || [] };
    const parts = String(path || "").split(".");
    let cursor = drafts.walks[slug];
    for (let i = 0; i < parts.length - 1; i += 1) {
      const key = parts[i];
      const next = parts[i + 1];
      if (/^\d+$/.test(next)) {
        if (!Array.isArray(cursor[key])) cursor[key] = [];
      } else if (!cursor[key] || typeof cursor[key] !== "object") {
        cursor[key] = {};
      }
      cursor = cursor[key];
    }
    cursor[parts[parts.length - 1]] = value;
    drafts.dirty = drafts.dirty || {};
    drafts.dirty["walk:" + slug] = true;
    sessionStorage.setItem("maclab-editor-drafts", JSON.stringify(drafts));
  } catch (err) {}
}

function applyStepField(field, value) {
  const st = currentStepRecord();
  if (!st) return;
  const copyIndex = copyIndexForStep(stepIndex);
  const slug = activeWalkSlug();
  st[field] = value;
  const row = ensureCopyRow(copyIndex);
  if (row) row[field] = value;
  persistWalkField(slug, "steps." + copyIndex + "." + field, value);
  if (field === "title" && titleEl) titleEl.textContent = value;
  if (field === "body" && bodyEl) bodyEl.textContent = value;
  if (field === "why" && whyEl) {
    whyEl.textContent = value;
    syncWhyVisibility(value);
  }
  if (field === "short") {
    const pill = stepButtons[stepIndex];
    const label = pill && pill.querySelector(".experience-step-label");
    if (label) label.textContent = stepRailLabel(value);
  }
  fillStepEditor(st, false);
}

function fillStepEditor(st, force) {
  const editor = document.querySelector("[data-step-editor]");
  if (!editor || !st) return;
  ["short", "badge", "title", "body", "why"].forEach(function (field) {
    const input = editor.querySelector("[data-step-field=\"" + field + "\"]");
    if (!input) return;
    if (!force && document.activeElement === input) return;
    input.value = st[field] == null ? "" : String(st[field]);
  });
}

function ensureStepEditor() {
  if (!isEditorLoggedIn()) return;
  const host = document.querySelector(".experience-panel-scroll");
  if (!host || host.querySelector("[data-step-editor]")) return;
  const editor = document.createElement("div");
  editor.className = "maclab-step-editor";
  editor.setAttribute("data-step-editor", "");
  editor.innerHTML =
    '<p class="maclab-step-editor-title">Edit this step</p>' +
    '<label>Short label<input type="text" data-step-field="short" /></label>' +
    '<label>Badge<input type="text" data-step-field="badge" /></label>' +
    '<label>Title<input type="text" data-step-field="title" /></label>' +
    '<label>Body<textarea data-step-field="body" rows="5"></textarea></label>' +
    '<label>Why this design<textarea data-step-field="why" rows="3"></textarea></label>';
  host.appendChild(editor);
  editor.addEventListener("input", function (event) {
    const input = event.target.closest("[data-step-field]");
    if (!input) return;
    applyStepField(input.getAttribute("data-step-field"), input.value);
  });
}

function notifyWalkReady() {
  window.dispatchEvent(
    new CustomEvent("maclab-walk-ready", {
      detail: {
        slug: activeWalkSlug(),
        localIndex: stepIndex,
        copyIndex: copyIndexForStep(stepIndex)
      }
    })
  );
}

function storedStepRecord(localIndex, fallback) {
  return (activeProc && activeProc.steps && activeProc.steps[localIndex]) || fallback || null;
}

function showStepCopy(st, localIndex) {
  const stored = storedStepRecord(localIndex, st);
  const editing = isEditorLoggedIn();
  const title = editing && stored ? stored.title : st.title;
  const body = editing && stored ? stored.body : st.body;
  const why = editing && stored ? stored.why : st.why;
  titleEl.textContent = title || "";
  bodyEl.textContent = body || "";
  whyEl.textContent = why || "";
  syncWhyVisibility(why);
  ensureStepEditor();
  bindStepEditAttrs(localIndex);
  fillStepEditor(stored || st, true);
  notifyWalkReady();
}

window.addEventListener("maclab-content-edit", function (event) {
  const detail = event.detail || {};
  if (detail.source !== "walk" || !activeProc) return;
  const slug = activeWalkSlug();
  if (detail.slug !== slug) return;
  const match = String(detail.path || "").match(/^steps\.(\d+)\.(\w+)$/);
  if (!match) return;
  const copyIndex = Number(match[1]);
  const field = match[2];
  const currentCopyIndex = copyIndexForStep(stepIndex);
  const st = currentStepRecord();
  if (st && copyIndex === currentCopyIndex) {
    st[field] = detail.value;
    if (field === "title" && titleEl) titleEl.textContent = detail.value;
    if (field === "body" && bodyEl) bodyEl.textContent = detail.value;
    if (field === "why" && whyEl) {
      whyEl.textContent = detail.value;
      syncWhyVisibility(detail.value);
    }
    if (field === "short") {
      const pill = stepButtons[stepIndex];
      const label = pill && pill.querySelector(".experience-step-label");
      if (label) label.textContent = stepRailLabel(detail.value);
    }
    fillStepEditor(st, false);
  }
  const row = ensureCopyRow(copyIndex);
  if (row) row[field] = detail.value;
});

window.addEventListener("maclab-editor-ready", function () {
  if (!activeProc) return;
  const drafts = draftWalkRows(activeWalkSlug());
  if (drafts) {
    activeProc.copyRows = mergeWalkRows(activeProc.copyRows || [], drafts);
    applyWalkCopyToProc(activeProc, activeProc.copyRows);
  }
  if (activeProc.steps && activeProc.steps[stepIndex] && activeProc.steps[stepIndex].camera) {
    applyStep(stepIndex);
  } else if (activeProc.steps && activeProc.steps[stepIndex]) {
    showStepCopy(activeProc.steps[stepIndex], stepIndex);
  }
});

function applyGuideCopy(st) {
  if (!st) return;
  kicker.textContent = stepPlaceLabel(st.index, st.total);
  updateProgress(st.index, st.total);
  prevBtn.disabled = st.index === 0;
  nextBtn.disabled = st.index >= st.total - 1;
  markCurrentStep(st.index);
  stepIndex = st.index;
  updateExploreLink();
  const stored = storedStepRecord(st.index, st) || {};
  showStepCopy({
    short: st.short != null ? st.short : stored.short,
    title: st.title != null ? st.title : stored.title,
    badge: stored.badge != null ? stored.badge : st.badge,
    body: st.body != null ? st.body : stored.body,
    why: st.why != null ? st.why : stored.why
  }, st.index);
}

function bindActiveGuide() {
  if (typeof activeProc.bindGuide !== "function") return;
  activeProc.bindGuide({
    setCopy: applyGuideCopy,
    setTip: function () {}
  });
}

// Guided walkthrough across the tasks of a multi-task procedure (e.g. the cooperation battery)
let walkMode = false;

function walkNeighbors() {
  if (!activeProc || !activeProc.taskViews || typeof activeProc.getTaskView !== "function") return null;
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
  prevBtn.textContent = stepIndex === 0 && walk && walk.prev ? "Previous task" : "Previous";
  nextBtn.textContent = last && walk && walk.next ? "Next task" : "Next";
  if (walkStartBtn) walkStartBtn.setAttribute("aria-pressed", walkMode ? "true" : "false");
}

function hrefFromTasks(rel) {
  if (!rel) return "";
  if (/^(https?:|mailto:|\/|#)/i.test(rel)) return rel;
  // study-meta paths are relative to /tasks/, not the current slug folder.
  return new URL(rel, import.meta.url).href;
}

function exploreHrefFor(proc) {
  if (!proc) return "";
  if (proc.dataHref) return hrefFromTasks(proc.dataHref);
  return "";
}

function updateExploreLink() {
  if (!exploreLink || !activeProc) return;
  const walk = walkNeighbors();
  const lastStep = activeProc.steps && stepIndex === activeProc.steps.length - 1;
  const done = Boolean(lastStep && !(walk && walk.next));
  const href = exploreHrefFor(activeProc);
  if (href) exploreLink.href = href;
  exploreLink.hidden = !(done && href);
  nextBtn.hidden = done;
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

function syncPlayButton() {
  if (!playAnimBtn || !playLabelEl) return;
  const label = activeProc && activeProc.playLabel;
  if (!label) {
    playAnimBtn.hidden = true;
    return;
  }
  playAnimBtn.hidden = false;
  playLabelEl.textContent = label;
}

function applyStep(idx, fromGesture) {
  stepIndex = idx;
  hideInspectCard(false);
  const st = activeProc.steps[stepIndex];

  kicker.textContent = stepPlaceLabel(stepIndex, activeProc.steps.length);
  updateProgress(stepIndex, activeProc.steps.length);
  showStepCopy(st, stepIndex);
  updateNavForWalk();
  updateExploreLink();

  markCurrentStep(stepIndex);

  userAzimuth = 0;
  userPolar = 0;
  userZoom = 1;
  basePos.set(st.camera.pos[0], st.camera.pos[1], st.camera.pos[2]);
  lookTarget.set(st.camera.look[0], st.camera.look[1], st.camera.look[2]);

  if (st.condition && typeof activeProc.setCondition === "function") {
    activeProc.setCondition(st.condition, nowSeconds);
  }
  // Pass the click through so media (e.g. unmuted video) can start under a user gesture.
  activeProc.setStep(stepIndex, nowSeconds, Boolean(fromGesture));
  syncPlayButton();
  if (!isFlat2d(activeProc) && activeProc.root) {
    settleStepCamera(activeProc.root, basePos, lookTarget, stageAspect(), st.holdCamera);
  }
  renderFrame(true);
}

function stepRailLabel(short) {
  return String(short || "").replace(/^\d+\.\s*/, "");
}

function buildStepPills() {
  stepsNav.replaceChildren();
  stepButtons = activeProc.steps.map(function (st, idx) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "experience-step";
    const num = document.createElement("span");
    num.className = "experience-step-index";
    num.textContent = String(idx + 1);
    const label = document.createElement("span");
    label.className = "experience-step-label";
    label.textContent = stepRailLabel(st.short);
    b.append(num, label);
    b.addEventListener("click", function () {
      applyStep(idx, true);
    });
    stepsNav.appendChild(b);
    return b;
  });
}

// ?task=<id> deep-links to one task of a procedure that has several (read once on load)
let pendingTaskParam = new URLSearchParams(window.location.search).get("task");
let taskButtons = {};

function tasksDirectoryPath() {
  const trimmed = window.location.pathname
    .replace(/\/index\.html$/i, "/")
    .replace(/\/+$/, "");
  const parts = trimmed.split("/");
  const last = parts[parts.length - 1] || "";
  if (STUDY_ID_BY_SLUG[last]) parts.pop();
  if (!parts.length || parts[parts.length - 1] === "") parts.push("tasks");
  return parts.join("/") + "/";
}

function simulationScrollTargetY() {
  if (!simBand) return 0;
  const top = simBand.getBoundingClientRect().top + window.pageYOffset;
  const header = document.querySelector(".site-header");
  const offset = header ? header.getBoundingClientRect().height : 0;
  return Math.max(0, top - offset - 8);
}

function scrollToSimulation() {
  if (!simBand) return;
  window.scrollTo(0, simulationScrollTargetY());
}

function simulationNeedsScroll() {
  if (!simBand) return false;
  return Math.abs(window.pageYOffset - simulationScrollTargetY()) > 40;
}

/** One settled deep-link scroll after the sim is ready (no multi-retry bounce). */
function scheduleScrollToSimulation() {
  requestAnimationFrame(function () {
    scrollToSimulation();
    setTimeout(function () {
      if (simulationNeedsScroll()) scrollToSimulation();
    }, 100);
  });
}

function syncUrl() {
  if (!(window.history && window.history.replaceState)) return;
  const slug = STUDY_SLUG_BY_ID[activeProc.id];
  if (!slug) return;
  const url = new URL(window.location.href);
  url.pathname = tasksDirectoryPath() + slug + "/";
  url.searchParams.delete("study");
  const taskId =
    activeProc.taskViews && typeof activeProc.getTaskView === "function"
      ? activeProc.getTaskView()
      : null;
  if (taskId && taskId !== activeProc.defaultTaskView) {
    url.searchParams.set("task", taskId);
  } else {
    url.searchParams.delete("task");
  }
  url.hash = "task-simulation";
  window.history.replaceState({}, "", url.pathname + url.search + url.hash);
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
  syncPlayButton();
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

function presentProcedure(nextProc, updateUrl) {
  walkMode = false;
  if (activeProc && activeProc !== nextProc) {
    if (activeProc.root) activeProc.root.visible = false;
    if (typeof activeProc.unmount === "function") {
      activeProc.unmount();
    }
  }
  if (searchFlatHost) {
    searchFlatHost.innerHTML = "";
    delete searchFlatHost.dataset.mounted;
  }
  activeProc = nextProc;
  if (activeProc.root) activeProc.root.visible = !isFlat2d(activeProc);
  syncFlatStage(activeProc);

  Object.keys(tabButtons).forEach(function (id) {
    tabButtons[id].setAttribute("aria-selected", id === activeProc.id ? "true" : "false");
  });

  // Update study header inside the white simulation band
  studyLink.textContent = activeProc.studyTitle;
  studyLink.href = hrefFromTasks(activeProc.studyHref);
  if (exploreLink) {
    const href = exploreHrefFor(activeProc);
    if (href) exploreLink.href = href;
  }

  if (typeof activeProc.setCondition === "function" && activeProc.defaultCondition) {
    activeProc.setCondition(activeProc.defaultCondition, nowSeconds);
  }

  // Task switcher (only for procedures that bundle several tasks)
  const wantedTask = pendingTaskParam;
  pendingTaskParam = null;
  renderTaskViews(activeProc, wantedTask);
  updateSimTitle();

  // Update Play button & click tip
  syncPlayButton();

  // Rebuild step pills
  buildStepPills();

  applyStep(0);
  bindActiveGuide();

  if (updateUrl) {
    syncUrl();
  }
  if (simBand) simBand.classList.remove("is-loading");
  resize();
  renderFrame(true);
  requestAnimationFrame(function () {
    if (activeProc === nextProc && stepIndex === 0) snapshotActiveThumb();
    warmRemainingThumbs();
  });
  // Deep links (/tasks/<slug>/, legacy ?study=, or #task-simulation) jump to the 3D band
  // once after the sim is ready — avoids stacked retry scrolls while layout settles.
  if (!didInitialSimScroll && picker.deepLinked) {
    didInitialSimScroll = true;
    scheduleScrollToSimulation();
  }
}

function selectProcedure(studyId, updateUrl) {
  const id = PROCEDURE_LOADERS[studyId] ? studyId : "tsa";
  const token = ++selectToken;
  if (!procMap[id] && simBand) simBand.classList.add("is-loading");
  ensureProcedure(id).then(function (nextProc) {
    if (token !== selectToken) return;
    try {
      presentProcedure(nextProc, updateUrl);
    } catch (err) {
      if (simBand) simBand.classList.remove("is-loading");
      const note = document.querySelector(".experience-loading");
      if (note) {
        note.style.display = "grid";
        note.textContent = "The 3D task could not start. Refresh the page to try again.";
      }
      console.error(err);
    }
  }, function () {
    if (token !== selectToken) return;
    if (simBand) simBand.classList.remove("is-loading");
    const note = document.querySelector(".experience-loading");
    if (note) {
      note.style.display = "grid";
      note.textContent = "The 3D task could not start. Refresh the page to try again.";
    }
  });
}

playAnimBtn.addEventListener("click", function () {
  if (!activeProc) return;
  activeProc.playAction(nowSeconds);
});

prevBtn.addEventListener("click", function () {
  if (stepIndex > 0) {
    applyStep(stepIndex - 1, true);
    return;
  }
  const walk = walkNeighbors();
  if (walk && walk.prev) selectTaskView(walk.prev, true);
});

nextBtn.addEventListener("click", function () {
  if (!activeProc) return;
  if (stepIndex < activeProc.steps.length - 1) {
    applyStep(stepIndex + 1, true);
    return;
  }
  const walk = walkNeighbors();
  if (walk && walk.next) selectTaskView(walk.next);
});

document.addEventListener("keydown", function (event) {
  if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
  const tag = event.target && event.target.tagName;
  if (tag && /input|select|textarea/i.test(tag)) return;
  if (event.target && event.target.isContentEditable) return;
  if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
  event.preventDefault();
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
  if (!activeProc || !activeProc.root) return null;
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
      if (activeProc && activeProc.root) {
        keepCameraOutsideHeads(activeProc.root, basePos);
        steerCameraClearOfHeads(activeProc.root, basePos, lookTarget);
        keepCameraOutsideHeads(activeProc.root, basePos);
      }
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
  if (!activeProc) return;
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

// Initialize from a click made before this module loaded, else path slug / ?study=
const startId = picker.pendingId || picker.initialId || "tsa";
picker.onSelect = function (id) {
  selectProcedure(id, true);
};
// Always write the shareable /tasks/<slug>/ URL (covers legacy ?study= links too).
selectProcedure(startId, true);
picker.pendingId = null;
window.__dbg = { scene, camera, renderer, procMap, getActive: () => activeProc };

if (typeof ResizeObserver === "function") {
  new ResizeObserver(function () {
    resize();
    renderFrame(false);
  }).observe(stage);
}

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function frame(ms) {
  requestAnimationFrame(frame);
  nowSeconds = ms * 0.001;
  // Reduced motion still advances play actions. The camera snaps instead of gliding.
  renderFrame(reduceMotion);
}

requestAnimationFrame(frame);
