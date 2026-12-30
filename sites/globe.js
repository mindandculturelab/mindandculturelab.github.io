import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
import { STUDY_META_BY_ID, STUDY_SLUG_BY_ID } from "../tasks/study-meta.js";

const stage = document.querySelector("[data-globe-stage]");
const kickerEl = document.querySelector("[data-site-kicker]");
const titleEl = document.querySelector("[data-site-title]");
const regionEl = document.querySelector("[data-site-region]");
const bodyEl = document.querySelector("[data-site-body]");
const studiesEl = document.querySelector("[data-site-studies]");
const pinHintEl = document.querySelector("[data-pin-hint]");
const chipsHost = document.querySelector("[data-site-chips]");

const GLOBE_R = 1.55;
const PIN_BASE = 0.062;
const EARTH_URL = "../assets/images/globe/earth-2k.jpg";

function latLngToVec3(lat, lng, radius) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

/**
 * Soft brand tint that keeps original coastline contrast.
 * Prior binary land/ocean recolor washed coasts and made pins look misplaced.
 */
function stylizeEarthTexture(image) {
  const c = document.createElement("canvas");
  c.width = image.width;
  c.height = image.height;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(image, 0, 0);
  const img = ctx.getImageData(0, 0, c.width, c.height);
  const d = img.data;

  for (let i = 0; i < d.length; i += 4) {
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    const luma = (r * 0.299 + g * 0.587 + b * 0.114) / 255;
    const blueDom = b - Math.max(r, g);
    const isOcean = blueDom > 8 || (b > 110 && b > g + 15 && b > r + 20);
    const isIce = luma > 0.86 && Math.abs(r - g) < 24 && Math.abs(g - b) < 28;

    let tr;
    let tg;
    let tb;
    if (isIce) {
      // Warm ivory ice shelves
      tr = r * 0.35 + 242 * 0.65;
      tg = g * 0.35 + 236 * 0.65;
      tb = b * 0.35 + 224 * 0.65;
    } else if (isOcean) {
      // Warm stone water (no blue) — enough contrast against cream page bg
      const shade = 0.2 + luma * 0.35;
      tr = r * 0.12 + (186 * (1 - shade) + 168 * shade);
      tg = g * 0.12 + (180 * (1 - shade) + 172 * shade);
      tb = b * 0.06 + (162 * (1 - shade) + 152 * shade);
    } else {
      // Sage land with original terrain retained
      tr = r * 0.55 + 72 * 0.45;
      tg = g * 0.55 + 118 * 0.45;
      tb = b * 0.55 + 86 * 0.45;
    }
    d[i] = Math.round(tr);
    d[i + 1] = Math.round(tg);
    d[i + 2] = Math.round(tb);
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function loadEarthTexture() {
  return new Promise(function (resolve, reject) {
    const img = new Image();
    img.decoding = "async";
    img.onload = function () {
      try {
        resolve(stylizeEarthTexture(img));
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = function () {
      reject(new Error("Could not load Earth texture"));
    };
    img.src = EARTH_URL;
  });
}

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
stage.insertBefore(renderer.domElement, stage.firstChild);

const scene = new THREE.Scene();
scene.background = null;
scene.fog = null;

const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 40);
camera.position.set(0, 0.35, 4.2);

scene.add(new THREE.AmbientLight(0xfff8ef, 0.78));
const key = new THREE.DirectionalLight(0xfff4e6, 1.2);
key.position.set(3.2, 2.4, 2.8);
scene.add(key);
const fill = new THREE.DirectionalLight(0xd6e4f0, 0.38);
fill.position.set(-2.8, 0.6, -1.8);
scene.add(fill);

const globeGroup = new THREE.Group();
scene.add(globeGroup);

const earthMat = new THREE.MeshStandardMaterial({
  color: 0xc5d4c8,
  roughness: 0.92,
  metalness: 0.04
});
const earth = new THREE.Mesh(new THREE.SphereGeometry(GLOBE_R, 128, 96), earthMat);
globeGroup.add(earth);

const atmosphere = new THREE.Mesh(
  new THREE.SphereGeometry(GLOBE_R * 1.045, 48, 32),
  new THREE.MeshBasicMaterial({
    color: 0xd4cfc4,
    transparent: true,
    opacity: 0.16,
    side: THREE.BackSide,
    depthWrite: false
  })
);
globeGroup.add(atmosphere);

const rim = new THREE.Mesh(
  new THREE.SphereGeometry(GLOBE_R * 1.02, 48, 32),
  new THREE.MeshBasicMaterial({
    color: 0xe8f2ec,
    transparent: true,
    opacity: 0.08,
    depthWrite: false
  })
);
globeGroup.add(rim);

const pinsRoot = new THREE.Group();
globeGroup.add(pinsRoot);

let sites = [];
let studiesById = {};
let pinEntries = [];
let selectedId = null;
const chipButtons = {};

let userAzimuth = 0.55;
let userPolar = 0.18;
const BASE_DIST = 4.15;
const CAM_FOV = 42;
let userZoom = 1.12;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let autoSpin = reduceMotion ? 0 : 0.08;
let dragging = false;
let downX = 0;
let downY = 0;
let lastX = 0;
let lastY = 0;
let movedDist = 0;

const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
const camOffset = new THREE.Vector3();
const lookAt = new THREE.Vector3(0, 0, 0);

function pinScaleForN() {
  // Uniform pin size across sites (sample size no longer scales markers).
  return 1;
}

// mindandculturelab.com brand: terracotta · sage · lilac
const PIN_PALETTE = [
  { head: 0xe08c3c, stem: 0xb86a28, emissive: 0x8a4a12 },
  { head: 0x68a078, stem: 0x3d7a56, emissive: 0x24543a },
  { head: 0xc8b8f0, stem: 0x8b7bc4, emissive: 0x5a4a8a },
  { head: 0xd85f27, stem: 0xa84618, emissive: 0x6a2c0c }
];

function pinStyleForIndex(index) {
  return PIN_PALETTE[index % PIN_PALETTE.length];
}

function buildPin(site, index) {
  const g = new THREE.Group();
  const scale = pinScaleForN(site.sampleN);
  const style = pinStyleForIndex(index || 0);
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014 * scale, 0.02 * scale, 0.18 * scale, 10),
    new THREE.MeshStandardMaterial({ color: style.stem, roughness: 0.55 })
  );
  stem.position.y = 0.09 * scale;
  g.add(stem);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(PIN_BASE * scale, 16, 12),
    new THREE.MeshStandardMaterial({
      color: style.head,
      emissive: style.emissive,
      emissiveIntensity: 0.35,
      roughness: 0.4
    })
  );
  head.position.y = 0.2 * scale;
  g.add(head);

  const hit = new THREE.Mesh(
    new THREE.SphereGeometry(0.13 * scale, 10, 8),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
  );
  hit.position.y = 0.16 * scale;
  g.add(hit);

  const halo = new THREE.Mesh(
    new THREE.RingGeometry(0.07 * scale, 0.115 * scale, 24),
    new THREE.MeshBasicMaterial({
      color: 0xd3e8d7,
      transparent: true,
      opacity: 0.3,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.01;
  g.add(halo);

  const pos = latLngToVec3(site.lat, site.lng, GLOBE_R);
  g.position.copy(pos);
  // Orient pin stem along outward surface normal
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), pos.clone().normalize());

  g.userData.siteId = site.id;
  g.userData.head = head;
  g.userData.halo = halo;
  g.userData.baseColor = style.head;
  g.userData.baseEmissive = style.emissive;
  return g;
}

function studyLabel(study, sid) {
  const meta = STUDY_META_BY_ID[sid];
  if (meta && meta.studyTitle) return meta.studyTitle;
  if (study && study.name) return study.name;
  return sid;
}

function formatCoord(site) {
  const latHem = site.lat >= 0 ? "N" : "S";
  const lngHem = site.lng >= 0 ? "E" : "W";
  return Math.abs(site.lat).toFixed(2) + "°" + latHem + " · " + Math.abs(site.lng).toFixed(2) + "°" + lngHem;
}

function appendSiteGroup(label, items) {
  if (!items.length) return;
  const group = document.createElement("div");
  group.className = "sites-group";
  const heading = document.createElement("p");
  heading.className = "sites-venues-label";
  heading.textContent = label;
  group.appendChild(heading);

  const list = document.createElement("ul");
  list.className = "sites-study-list";
  items.forEach(function (item) {
    const li = document.createElement("li");
    const link = document.createElement("a");
    link.href = item.href;
    link.textContent = item.label;
    li.appendChild(link);
    if (item.extra) {
      const extras = document.createElement("span");
      extras.className = "sites-study-links";
      const extra = document.createElement("a");
      extra.href = item.extra.href;
      extra.textContent = item.extra.label;
      extras.appendChild(extra);
      li.appendChild(extras);
    }
    list.appendChild(li);
  });
  group.appendChild(list);
  studiesEl.appendChild(group);
}

function selectSite(id, fromUser) {
  selectedId = id;
  const site = sites.find(function (s) {
    return s.id === id;
  });
  if (pinHintEl) pinHintEl.hidden = Boolean(site);

  Object.keys(chipButtons).forEach(function (cid) {
    chipButtons[cid].setAttribute("aria-pressed", cid === id ? "true" : "false");
  });

  pinEntries.forEach(function (entry) {
    const on = entry.site.id === id;
    entry.pin.userData.head.material.color.setHex(on ? 0xd85f27 : entry.pin.userData.baseColor);
    entry.pin.userData.head.material.emissive.setHex(on ? 0xa84618 : entry.pin.userData.baseEmissive);
    entry.pin.userData.head.material.emissiveIntensity = on ? 0.7 : 0.35;
    entry.pin.scale.setScalar(on ? 1.35 : 1);
  });

  if (!site) {
    kickerEl.textContent = "";
    kickerEl.hidden = true;
    titleEl.textContent = "Testing sites";
    regionEl.textContent = "";
    bodyEl.hidden = true;
    bodyEl.textContent = "";
    studiesEl.replaceChildren();
    return;
  }

  kickerEl.hidden = false;
  kickerEl.textContent = "Field site";
  titleEl.textContent = site.name;
  titleEl.setAttribute("data-edit", "sites:" + site.id + ".name");
  regionEl.replaceChildren();
  var regionLabel = document.createElement("span");
  regionLabel.textContent = site.region;
  regionLabel.setAttribute("data-edit", "sites:" + site.id + ".region");
  regionEl.appendChild(regionLabel);
  regionEl.appendChild(document.createTextNode(" · " + formatCoord(site)));
  bodyEl.hidden = true;

  studiesEl.replaceChildren();
  const sids = site.studyIds || [];

  appendSiteGroup(
    "Tasks",
    sids
      .map(function (sid) {
        const meta = STUDY_META_BY_ID[sid];
        const study = studiesById[sid];
        if (!meta || !meta.tabName) return null;
        return {
          label: meta.tabName,
          href: "../tasks/" + (STUDY_SLUG_BY_ID[sid] || sid) + "/#task-simulation",
          extra:
            study && study.explorer
              ? {
                  label: "Explore the data",
                  href: "../studies/" + sid + "/" + study.explorer
                }
              : null
        };
      })
      .filter(Boolean)
  );

  appendSiteGroup(
    "Studies",
    sids.map(function (sid) {
      const study = studiesById[sid];
      const meta = STUDY_META_BY_ID[sid];
      return {
        label: studyLabel(study, sid),
        href: (meta && meta.studyHref) || "../studies/" + sid + "/",
        extra:
          study && study.explorer
            ? { label: "Data", href: "../studies/" + sid + "/" + study.explorer }
            : null
      };
    })
  );

  if (fromUser) {
    autoSpin = 0;
    const target = latLngToVec3(site.lat, site.lng, 1);
    const sph = new THREE.Spherical().setFromVector3(target);
    userAzimuth = sph.theta;
    userPolar = Math.PI / 2 - sph.phi;
  }
  if (reduceMotion) {
    renderOnce();
  }
}

function pickPin(event) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointerNDC.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, camera);
  const hits = raycaster.intersectObjects(pinsRoot.children, true);
  for (let i = 0; i < hits.length; i += 1) {
    let cur = hits[i].object;
    while (cur) {
      if (cur.userData && cur.userData.siteId) return cur.userData.siteId;
      cur = cur.parent;
    }
  }
  return null;
}

stage.addEventListener("pointerdown", function (event) {
  dragging = true;
  autoSpin = 0;
  downX = event.clientX;
  downY = event.clientY;
  lastX = event.clientX;
  lastY = event.clientY;
  movedDist = 0;
  stage.setPointerCapture(event.pointerId);
});

stage.addEventListener("pointermove", function (event) {
  if (!dragging) {
    stage.classList.toggle("is-hovering-object", Boolean(pickPin(event)));
    return;
  }
  const dx = event.clientX - lastX;
  const dy = event.clientY - lastY;
  movedDist += Math.hypot(dx, dy);
  lastX = event.clientX;
  lastY = event.clientY;
  userAzimuth -= dx * 0.005;
  userPolar = Math.max(-0.85, Math.min(0.85, userPolar + dy * 0.004));
  if (reduceMotion) {
    renderOnce();
  }
});

stage.addEventListener("pointerup", function (event) {
  if (!dragging) return;
  dragging = false;
  const shift = Math.hypot(event.clientX - downX, event.clientY - downY);
  if (movedDist < 7 && shift < 7) {
    const id = pickPin(event);
    if (id) selectSite(id, true);
  }
});

stage.addEventListener("pointercancel", function () {
  dragging = false;
});

function minZoomToFitEarth() {
  // Camera distance must keep the full Earth (plus a little pin margin)
  // inside both axes of the stage — never zoom in until the sphere clips.
  const aspect = Math.max(camera.aspect || 1, 0.01);
  const vHalf = Math.tan((CAM_FOV * Math.PI) / 360);
  const need = GLOBE_R * 1.06;
  const minDist = Math.max(need / vHalf, need / (aspect * vHalf));
  return minDist / BASE_DIST;
}

function clampZoom(z) {
  return Math.max(minZoomToFitEarth(), Math.min(1.65, z));
}

stage.addEventListener(
  "wheel",
  function (event) {
    event.preventDefault();
    autoSpin = 0;
    userZoom = clampZoom(userZoom + event.deltaY * 0.0009);
    if (reduceMotion) {
      renderOnce();
    }
  },
  { passive: false }
);

function resize() {
  const w = stage.clientWidth;
  const h = stage.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / Math.max(h, 1);
  camera.updateProjectionMatrix();
  userZoom = clampZoom(userZoom);
}

window.addEventListener("resize", resize);
if (typeof ResizeObserver === "function") {
  new ResizeObserver(resize).observe(stage);
}

function frame(ms) {
  if (!reduceMotion) {
    requestAnimationFrame(frame);
  }
  const t = ms * 0.001;
  if (!dragging && autoSpin) {
    userAzimuth += autoSpin * 0.012;
  }

  const radius = BASE_DIST * userZoom;
  camOffset.setFromSphericalCoords(radius, Math.PI / 2 - userPolar, userAzimuth);
  camera.position.copy(camOffset);
  camera.lookAt(lookAt);

  if (!reduceMotion) {
    atmosphere.rotation.y = t * 0.02;
  }
  const pulse = reduceMotion ? 0.3 : 0.18 + 0.14 * Math.sin(t * 2.6);
  pinEntries.forEach(function (entry) {
    const on = entry.site.id === selectedId;
    entry.pin.userData.halo.material.opacity = on ? 0.6 : pulse;
    entry.pin.userData.halo.material.color.setHex(on ? 0xbcdcc3 : 0xd3e8d7);
  });
  renderer.render(scene, camera);
}

function renderOnce() {
  frame(performance.now());
}

if (reduceMotion) {
  stage.addEventListener("pointerup", renderOnce);
  stage.addEventListener("wheel", renderOnce, { passive: true });
}

Promise.all([
  loadEarthTexture(),
  fetch("../data/sites.json").then(function (r) {
    return r.json();
  }),
  fetch("../data/studies.json").then(function (r) {
    return r.json();
  })
])
  .then(function (triple) {
    const tex = triple[0];
    earthMat.map = tex;
    earthMat.color.set(0xffffff);
    earthMat.needsUpdate = true;

    sites = triple[1].sites || [];
    (triple[2].studies || []).forEach(function (s) {
      studiesById[s.id] = s;
    });

    sites.forEach(function (site, index) {
      const pin = buildPin(site, index);
      pinsRoot.add(pin);
      pinEntries.push({ site: site, pin: pin });

      const item = document.createElement("div");
      item.className = "site-chip-item";
      item.setAttribute("role", "listitem");

      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "site-chip";
      chip.setAttribute("aria-pressed", "false");
      chip.textContent = site.name;
      chip.title = site.region;
      chip.addEventListener("click", function () {
        selectSite(site.id, true);
      });
      item.appendChild(chip);

      chipsHost.appendChild(item);
      chipButtons[site.id] = chip;
    });

    const siteAliases = {
      "greater-boston": "usa",
      "new-haven": "usa",
      durham: "usa",
      "usa-urban-epistemic": "usa"
    };
    const rawId = new URLSearchParams(window.location.search).get("site");
    const startId = siteAliases[rawId] || rawId;
    if (
      startId &&
      sites.some(function (s) {
        return s.id === startId;
      })
    ) {
      selectSite(startId, true);
    } else {
      selectSite(null, false);
    }

    resize();
    requestAnimationFrame(frame);
  })
  .catch(function (err) {
    bodyEl.hidden = false;
    bodyEl.textContent = "Could not load field sites. " + String(err);
    resize();
    requestAnimationFrame(frame);
  });

window.addEventListener("maclab-editor-ready", function (event) {
  const draft = event.detail && event.detail.state && event.detail.state.sites;
  if (!draft || !Array.isArray(draft.sites)) return;
  sites = draft.sites;
  sites.forEach(function (site) {
    if (chipButtons[site.id]) {
      chipButtons[site.id].textContent = site.name;
      chipButtons[site.id].title = site.region;
    }
  });
  if (selectedId) selectSite(selectedId, false);
});

window.addEventListener("maclab-content-edit", function (event) {
  const detail = event.detail || {};
  if (detail.source !== "sites") return;
  if (detail.field === "name" && chipButtons[detail.id]) {
    chipButtons[detail.id].textContent = detail.value;
  }
  if (detail.field === "region" && chipButtons[detail.id]) {
    chipButtons[detail.id].title = detail.value;
  }
  if (selectedId === detail.id) selectSite(detail.id, false);
});
