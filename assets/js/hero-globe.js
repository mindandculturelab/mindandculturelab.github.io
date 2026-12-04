import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

const stage = document.querySelector("[data-hero-globe]");
if (!stage) {
  // no hero stage on this page
} else {
  const GLOBE_R = 1.55;
  const PIN_BASE = 0.045;
  const EARTH_URL = "assets/images/globe/earth-hero.jpg";

  function latLngToVec3(lat, lng, radius) {
    const phi = (90 - lat) * (Math.PI / 180);
    const theta = (lng + 180) * (Math.PI / 180);
    return new THREE.Vector3(
      -radius * Math.sin(phi) * Math.cos(theta),
      radius * Math.cos(phi),
      radius * Math.sin(phi) * Math.sin(theta)
    );
  }

  const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.75);
  const renderer = new THREE.WebGLRenderer({
    antialias: pixelRatio <= 1,
    alpha: true,
    powerPreference: "high-performance"
  });
  renderer.setPixelRatio(pixelRatio);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  stage.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  // Transparent so the homepage hero backdrop shows through
  scene.background = null;
  scene.fog = null;

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 40);
  camera.position.set(0, 0.2, 5.1);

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
  const earth = new THREE.Mesh(new THREE.SphereGeometry(GLOBE_R, 64, 48), earthMat);
  globeGroup.add(earth);

  // Keep atmosphere/rim inside the earth silhouette so the orb ring stays exact.
  const atmosphere = new THREE.Mesh(
    new THREE.SphereGeometry(GLOBE_R * 1.012, 32, 24),
    new THREE.MeshBasicMaterial({
      color: 0xd4cfc4,
      transparent: true,
      opacity: 0.12,
      side: THREE.BackSide,
      depthWrite: false
    })
  );
  globeGroup.add(atmosphere);

  const rim = new THREE.Mesh(
    new THREE.SphereGeometry(GLOBE_R * 1.006, 32, 24),
    new THREE.MeshBasicMaterial({
      color: 0xe8f2ec,
      transparent: true,
      opacity: 0.06,
      depthWrite: false
    })
  );
  globeGroup.add(rim);

  const pinsRoot = new THREE.Group();
  globeGroup.add(pinsRoot);

  let pinEntries = [];
  let userAzimuth = 0.55;
  let userPolar = 0.06;
  // Stage is expanded (inset -18% → 136% of orb) so pins can stick out past
  // the black ring. Earth itself is sized to sit just inside that ring.
  const STAGE_SCALE = 1.36; // must match CSS inset -18%
  const ORB_FRACTION = 1 / STAGE_SCALE;
  const cameraDistance =
    (GLOBE_R * 1.03) / (ORB_FRACTION * Math.tan((38 * Math.PI) / 360));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let autoSpin = reduceMotion ? 0 : 0.12;
  let dragging = false;
  let downX = 0;
  let downY = 0;
  let lastX = 0;
  let lastY = 0;
  let movedDist = 0;
  let visible = true;

  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2();
  const camOffset = new THREE.Vector3();
  const lookAt = new THREE.Vector3(0, 0, 0);

  function pinScaleForN() {
    return 1;
  }

  // mindandculturelab.com brand: terracotta · sage · lilac
  const PIN_PALETTE = [
    { head: 0xe08c3c, stem: 0xb86a28, emissive: 0x8a4a12 },
    { head: 0x68a078, stem: 0x3d7a56, emissive: 0x24543a },
    { head: 0xc8b8f0, stem: 0x8b7bc4, emissive: 0x5a4a8a },
    { head: 0xd85f27, stem: 0xa84618, emissive: 0x6a2c0c }
  ];

  function buildPin(site, index) {
    const g = new THREE.Group();
    const scale = pinScaleForN(site.sampleN);
    const style = PIN_PALETTE[(index || 0) % PIN_PALETTE.length];
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012 * scale, 0.018 * scale, 0.14 * scale, 10),
      new THREE.MeshStandardMaterial({ color: style.stem, roughness: 0.55 })
    );
    stem.position.y = 0.07 * scale;
    g.add(stem);

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(PIN_BASE * scale, 16, 12),
      new THREE.MeshStandardMaterial({
        color: style.head,
        emissive: style.emissive,
        emissiveIntensity: 0.28,
        roughness: 0.4
      })
    );
    head.position.y = 0.15 * scale;
    g.add(head);

    const pos = latLngToVec3(site.lat, site.lng, GLOBE_R);
    g.position.copy(pos);
    g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), pos.clone().normalize());
    g.userData.siteId = site.id;
    return g;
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
    if (event.target.closest("a")) return;
    dragging = true;
    autoSpin = reduceMotion ? 0 : 0.02;
    downX = event.clientX;
    downY = event.clientY;
    lastX = event.clientX;
    lastY = event.clientY;
    movedDist = 0;
    stage.setPointerCapture(event.pointerId);
  });

  stage.addEventListener("pointermove", function (event) {
    if (!dragging) {
      const id = pickPin(event);
      stage.classList.toggle("is-hovering-object", !!id);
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
      if (id) {
        window.location.href = "sites/?site=" + encodeURIComponent(id);
      } else {
        window.location.href = "sites/";
      }
    }
    // Resume gentle spin after a drag
    autoSpin = reduceMotion ? 0 : 0.08;
  });

  stage.addEventListener("pointercancel", function () {
    dragging = false;
    autoSpin = reduceMotion ? 0 : 0.08;
  });

  function resize() {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(h, 1);
    camera.updateProjectionMatrix();
  }

  window.addEventListener("resize", resize);
  if (typeof ResizeObserver === "function") {
    new ResizeObserver(resize).observe(stage);
  }

  if (typeof IntersectionObserver !== "undefined") {
    new IntersectionObserver(
      function (entries) {
        visible = entries.some(function (en) {
          return en.isIntersecting;
        });
      },
      { threshold: 0.05 }
    ).observe(stage);
  }

  function frame(ms) {
    if (!reduceMotion) {
      requestAnimationFrame(frame);
    }
    if (!visible && !reduceMotion) return;
    const t = ms * 0.001;
    if (!dragging && autoSpin) {
      userAzimuth += autoSpin * 0.012;
    }

    camOffset.setFromSphericalCoords(cameraDistance, Math.PI / 2 - userPolar, userAzimuth);
    camera.position.copy(camOffset);
    camera.lookAt(lookAt);

    if (!reduceMotion) {
      atmosphere.rotation.y = t * 0.02;
    }
    renderer.render(scene, camera);
  }

  function renderOnce() {
    frame(performance.now());
  }

  if (reduceMotion) {
    stage.addEventListener("pointerup", renderOnce);
  }

  resize();
  requestAnimationFrame(frame);

  const earthLoader = new THREE.TextureLoader();
  earthLoader.load(EARTH_URL, function (tex) {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    earthMat.map = tex;
    earthMat.color.set(0xffffff);
    earthMat.needsUpdate = true;
  });

  fetch("data/sites.json")
    .then(function (r) {
      return r.json();
    })
    .then(function (data) {
      (data.sites || []).forEach(function (site, index) {
        const pin = buildPin(site, index);
        pinsRoot.add(pin);
        pinEntries.push({ site: site, pin: pin });
      });
    })
    .catch(function () {});
}
