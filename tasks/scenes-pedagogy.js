import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
import {
  makeWoodTexture,
  makeCompactTable,
  makeChair,
  makeChild,
  makeNoteSprite,
  seatChildForPov,
  enableChildPov,
  tagInspectable
} from "./scene-kit.js";
import { STUDY_META_BY_ID } from "./study-meta.js";

/**
 * Novel Toy Exploration — the pipe toy from the double-edged sword of pedagogy study.
 * A peer demonstrates the squeaker: the green end slides in and out of the blue
 * tube and squeaks. The mirror, the light, and the piano (a tap on the green
 * piece on the board) are on the toy and are not demonstrated.
 * The toy starts off the table, on a high shelf. The mirror is the end of the
 * yellow tube. An iPad on the table shows a still of the peer, then the toy comes
 * down for up to five minutes of free play.
 */
export function buildPedagogyProcedure() {
  const root = new THREE.Group();
  const inspectables = [];

  const table = makeCompactTable(1.16, 0.86, 0.62);
  root.add(table);

  const childSeat = new THREE.Group();
  const participant = makeChild({
    shirt: 0x568265,
    pants: 0x3e4c59,
    skin: 0xeac09e,
    hair: 0x3a2a22,
    hairStyle: "long",
    blush: 0xc47860
  }, 0.86);
  enableChildPov(participant);
  childSeat.add(makeChair(0.95), participant);
  seatChildForPov(childSeat, 0.72);
  root.add(childSeat);

  function tape(hex, emissiveHex) {
    return new THREE.MeshStandardMaterial({
      color: hex,
      roughness: 0.4,
      metalness: 0.03,
      emissive: emissiveHex || 0x000000,
      emissiveIntensity: 0
    });
  }
  const blueMat = tape(0x1d6fe3);
  const greenMat = tape(0x128033);
  const yellowMat = tape(0xf0cc00, 0xf0cc00);
  const redMat = tape(0xe10600, 0xe10600);
  const orangeMat = tape(0xff7a14);
  const whiteMat = tape(0xf5f5f2);
  const blackMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.62 });
  const boardMat = new THREE.MeshStandardMaterial({
    map: makeWoodTexture("#e7d3ae", "#c9ae84"),
    roughness: 0.78
  });

  const toy = new THREE.Group();
  toy.position.set(0, 0.62, 0.02);
  toy.rotation.y = 0.15;
  toy.scale.setScalar(0.9);
  root.add(toy);

  const board = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.028, 0.52), boardMat);
  board.position.y = 0.014;
  board.castShadow = true;
  board.receiveShadow = true;
  toy.add(board);
  [
    [0, 0.03, -0.248, 0.92, 0.012, 0.016],
    [0, 0.03, 0.248, 0.92, 0.012, 0.016],
    [-0.452, 0.03, 0, 0.016, 0.012, 0.5],
    [0.452, 0.03, 0, 0.016, 0.012, 0.5]
  ].forEach(function (edge) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(edge[3], edge[4], edge[5]), blackMat);
    bar.position.set(edge[0], edge[1], edge[2]);
    bar.castShadow = true;
    toy.add(bar);
  });

  function tube(length, radius, mat) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 24), mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  function lay(mesh) {
    mesh.rotation.z = Math.PI / 2;
    return mesh;
  }

  class PointCurve extends THREE.Curve {
    constructor(points) {
      super();
      this.points = points;
    }
    getPoint(t, target) {
      const pts = this.points;
      const last = pts.length - 1;
      const x = Math.max(0, Math.min(last, t * last));
      const i = Math.min(last - 1, Math.floor(x));
      const p = target || new THREE.Vector3();
      return p.copy(pts[i]).lerp(pts[i + 1], x - i);
    }
  }

  function arcPoints(cx, cy, cz, radius, a0, a1, steps) {
    const pts = [];
    for (let i = 0; i <= steps; i += 1) {
      const a = a0 + (a1 - a0) * (i / steps);
      pts.push(new THREE.Vector3(cx + radius * Math.cos(a), cy + radius * Math.sin(a), cz));
    }
    return pts;
  }

  function along(points, radius, mat) {
    const mesh = new THREE.Mesh(
      new THREE.TubeGeometry(new PointCurve(points), Math.max(24, points.length * 2), radius, 20, false),
      mat
    );
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  const boardTop = 0.028;
  const blueR = 0.04;
  const mouthY = 0.078;
  const mouthZ = 0.1;

  // Blue pipe from the diagram: green mouth on the left, a low run, one elbow up, then a long run to the right that passes behind the orange stand.
  const bluePoints = [
    [-0.44, mouthY, mouthZ],
    [-0.32, mouthY, 0.092],
    [-0.22, mouthY, 0.08],
    [-0.16, 0.098, 0.064],
    [-0.12, 0.15, 0.042],
    [-0.06, 0.188, 0.016],
    [0.08, 0.2, -0.004],
    [0.22, 0.204, -0.016],
    [0.36, 0.206, -0.024],
    [0.48, 0.206, -0.028]
  ].map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); });

  const squeaker = new THREE.Group();
  squeaker.add(along(bluePoints, blueR, blueMat));
  const blueEnd = new THREE.Mesh(new THREE.SphereGeometry(blueR, 18, 14), blueMat);
  blueEnd.position.copy(bluePoints[bluePoints.length - 1]);
  squeaker.add(blueEnd);
  const mouth = lay(tube(0.1, blueR + 0.006, greenMat));
  mouth.position.set(0, mouthY, mouthZ);
  const slide = new THREE.Group();
  slide.add(mouth);
  const SLIDE_IN = -0.48;
  const SLIDE_TRAVEL = 0.1;
  slide.position.x = SLIDE_IN;
  squeaker.add(slide);
  toy.add(squeaker);

  const squeakNote = makeNoteSprite("!", "#c45b2a");
  squeakNote.position.set(SLIDE_IN, 0.2, mouthZ);
  toy.add(squeakNote);

  // Red tube on the back, parallel to the board, with a short turn up at the end and a light on that tip.
  const redTubeMat = tape(0xe10600);
  const redR = 0.028;
  const yRed = 0.082;
  const zRed = -0.18;
  const xRed0 = -0.38;
  const xJoin = -0.12;
  const redElbowR = 0.042;
  const redRise = 0.07;
  const runLen = xJoin - xRed0;
  const run = lay(tube(runLen, redR, redTubeMat));
  run.position.set((xRed0 + xJoin) / 2, yRed, zRed);
  const runCap = new THREE.Mesh(new THREE.SphereGeometry(redR, 16, 12), redTubeMat);
  runCap.position.set(xRed0, yRed, zRed);
  const redElbow = new THREE.Mesh(new THREE.TorusGeometry(redElbowR, redR, 14, 18, Math.PI / 2), redTubeMat);
  redElbow.rotation.z = -Math.PI / 2;
  redElbow.position.set(xJoin, yRed + redElbowR, zRed);
  redElbow.castShadow = true;
  const upX = xJoin + redElbowR;
  const upBase = yRed + redElbowR;
  const up = tube(redRise, redR, redTubeMat);
  up.position.set(upX, upBase + redRise / 2, zRed);
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff3cf,
    emissive: 0xffc14d,
    emissiveIntensity: 0.25,
    roughness: 0.32
  });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(redR * 1.2, 18, 14), bulbMat);
  bulb.position.set(upX, upBase + redRise, zRed);
  const glow = new THREE.PointLight(0xffc14d, 0, 0.6);
  glow.position.copy(bulb.position);
  const redPipe = new THREE.Group();
  redPipe.add(run, runCap, redElbow, up, bulb, glow);
  toy.add(redPipe);

  // Yellow tube under the upper blue run. It rises gently to the right. The mirror is the far end.
  const lightR = 0.036;
  const mirrorMat = new THREE.MeshStandardMaterial({
    color: 0x8d98a2,
    roughness: 0.18,
    metalness: 0.72,
    emissive: 0xb7c2cb,
    emissiveIntensity: 0.2
  });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xd5dde3, roughness: 0.28, metalness: 0.8 });
  const yellowCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-0.05, 0.1, 0.2),
    new THREE.Vector3(0.04, 0.128, 0.02),
    new THREE.Vector3(0.52, 0.172, -0.03)
  );
  const yellowPoints = yellowCurve.getPoints(18);
  const yellowLast = yellowPoints.length - 1;
  const mirrorNormal = yellowPoints[yellowLast].clone().sub(yellowPoints[yellowLast - 1]).normalize();
  const yellowTube = new THREE.Group();
  yellowTube.add(along(yellowPoints, lightR, yellowMat));
  const yellowCap = new THREE.Mesh(new THREE.SphereGeometry(lightR, 18, 14), yellowMat);
  yellowCap.position.copy(yellowPoints[0]);
  const mirrorFace = new THREE.Mesh(new THREE.CircleGeometry(lightR * 0.78, 24), mirrorMat);
  mirrorFace.position.copy(yellowPoints[yellowLast]).add(mirrorNormal.clone().multiplyScalar(0.004));
  mirrorFace.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), mirrorNormal);
  const mirrorRim = new THREE.Mesh(new THREE.TorusGeometry(lightR * 0.9, 0.008, 8, 24), rimMat);
  mirrorRim.position.copy(mirrorFace.position);
  mirrorRim.quaternion.copy(mirrorFace.quaternion);
  yellowTube.add(yellowCap, mirrorFace, mirrorRim);
  toy.add(yellowTube);

  // Black bands on the upper blue run, where it crosses the yellow tube.
  [-0.02, 0.12].forEach(function (x) {
    let point = bluePoints[bluePoints.length - 1];
    for (let i = 0; i < bluePoints.length - 1; i += 1) {
      if (bluePoints[i].x <= x && bluePoints[i + 1].x >= x) {
        const span = bluePoints[i + 1].x - bluePoints[i].x || 1;
        point = bluePoints[i].clone().lerp(bluePoints[i + 1], (x - bluePoints[i].x) / span);
        break;
      }
    }
    const band = new THREE.Mesh(new THREE.TorusGeometry(blueR + 0.01, 0.011, 8, 20), blackMat);
    band.rotation.y = Math.PI / 2;
    band.position.copy(point);
    band.castShadow = true;
    toy.add(band);
  });

  // Orange stand on the right: white base, vertical orange pipe, elbow turning left, red ball on that end.
  const ox = 0.26;
  const oz = 0.09;
  const orangeR = 0.048;
  const whiteH = 0.095;
  const whiteBase = tube(whiteH, orangeR + 0.004, whiteMat);
  whiteBase.position.set(ox, boardTop + whiteH / 2, oz);
  const shaftH = 0.2;
  const shaft = tube(shaftH, orangeR, orangeMat);
  const shaftBase = boardTop + whiteH;
  shaft.position.set(ox, shaftBase + shaftH / 2, oz);
  const topY = shaftBase + shaftH;
  const elbowR = 0.055;
  const elbow = new THREE.Mesh(new THREE.TorusGeometry(elbowR, orangeR, 16, 24, Math.PI / 2), orangeMat);
  elbow.position.set(ox - elbowR, topY, oz);
  elbow.castShadow = true;
  const redCap = new THREE.Mesh(new THREE.SphereGeometry(orangeR * 1.02, 22, 16), redMat);
  redCap.position.set(ox - elbowR - orangeR * 0.25, topY + elbowR, oz);
  redCap.castShadow = true;
  const orangePipe = new THREE.Group();
  orangePipe.add(whiteBase, shaft, elbow, redCap);
  toy.add(orangePipe);

  const musicMat = tape(0x1f9a45);
  const music = new THREE.Group();
  const tab = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.02, 0.07), musicMat);
  tab.castShadow = true;
  music.add(tab);
  music.position.set(0, 0.038, 0.2);
  toy.add(music);

  const musicNote = makeNoteSprite("♪", "#3d7a56");
  musicNote.position.set(0.02, 0.16, 0.16);
  toy.add(musicNote);

  const shelfTop = 1.42;
  const shelf = new THREE.Group();
  const shelfBoard = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.028, 0.46), boardMat);
  shelfBoard.position.y = shelfTop - 0.014;
  shelfBoard.castShadow = true;
  shelfBoard.receiveShadow = true;
  shelf.add(shelfBoard);
  [-0.42, 0.42].forEach(function (x) {
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.28), blackMat);
    bracket.position.set(x, shelfTop - 0.1, 0);
    bracket.castShadow = true;
    shelf.add(bracket);
  });
  shelf.position.set(0, 0, -0.82);
  shelf.userData.thumbHide = true;
  root.add(shelf);

  const toyShelf = new THREE.Vector3(0, shelfTop, -0.82);
  const toyTable = new THREE.Vector3(0, 0.62, 0.02);
  const toyGoal = toyShelf.clone();
  toy.position.copy(toyShelf);

  const video = document.createElement("video");
  video.src = "../studies/peers-double-edged-sword/files/explore-adult.mp4";
  video.preload = "auto";
  video.playsInline = true;
  video.setAttribute("playsinline", "");
  video.crossOrigin = "anonymous";
  video.hidden = true;
  document.body.appendChild(video);
  const videoTex = new THREE.VideoTexture(video);
  videoTex.colorSpace = THREE.SRGBColorSpace;
  videoTex.minFilter = THREE.LinearFilter;
  videoTex.magFilter = THREE.LinearFilter;

  const peerTex = new THREE.TextureLoader().load(
    "../studies/peers-double-edged-sword/files/peer-still.png"
  );
  peerTex.colorSpace = THREE.SRGBColorSpace;

  const ipad = new THREE.Group();
  const bezelMat = new THREE.MeshStandardMaterial({ color: 0x1c1c1e, roughness: 0.42, metalness: 0.25 });
  const screenMat = new THREE.MeshBasicMaterial({ map: videoTex, toneMapped: false });
  const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.34, 0.02), bezelMat);
  bezel.castShadow = true;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.28), screenMat);
  screen.position.z = 0.011;
  const lens = new THREE.Mesh(
    new THREE.SphereGeometry(0.006, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xd7dde2, roughness: 0.3 })
  );
  lens.position.set(0, 0.155, 0.012);
  ipad.add(bezel, screen, lens);
  ipad.position.set(0, 0.82, 0.02);
  ipad.rotation.x = -0.72;
  ipad.visible = false;
  root.add(ipad);

  function showAdult() {
    screenMat.map = videoTex;
    screenMat.needsUpdate = true;
    try { video.currentTime = 0; } catch (err) { /* not ready yet */ }
    const pending = video.play();
    if (pending && pending.catch) pending.catch(function () {});
  }

  function showPeer() {
    if (!video.paused) video.pause();
    screenMat.map = peerTex;
    screenMat.needsUpdate = true;
  }

  function placeLesson() {
    const onTable = stepIndex === steps.length - 1;
    toyGoal.copy(onTable ? toyTable : toyShelf);
    ipad.visible = stepIndex === 5 || stepIndex === 6;
    if (stepIndex === 5) showAdult();
    else if (stepIndex === 6) showPeer();
    else if (!video.paused) video.pause();
  }

  let stepIndex = 0;
  let squeakPlay = -1;
  let lightPlay = -1;
  let mirrorPlay = -1;
  let musicPlay = -1;
  const MUSIC_REST_Y = 0.038;

  let audioCtx = null;
  function audio() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === "suspended") audioCtx.resume();
    return audioCtx;
  }

  function tone(ctx, start, freq, dur, peak, type) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(peak, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + dur + 0.02);
    return osc;
  }

  function playSqueak() {
    const ctx = audio();
    if (!ctx) return;
    const run = function () {
    const t0 = ctx.currentTime;
    [0.48, 2.68].forEach(function (delay) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(480, t0 + delay);
      osc.frequency.exponentialRampToValueAtTime(1760, t0 + delay + 0.07);
      osc.frequency.exponentialRampToValueAtTime(820, t0 + delay + 0.16);
      gain.gain.setValueAtTime(0.0001, t0 + delay);
      gain.gain.exponentialRampToValueAtTime(0.16, t0 + delay + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + delay + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0 + delay);
      osc.stop(t0 + delay + 0.22);
    });
    };
    if (ctx.state === "running") run();
    else ctx.resume().then(run);
  }

  function playPiano() {
    const ctx = audio();
    if (!ctx) return;
    const run = function () {
    const t0 = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach(function (freq, i) {
      const start = t0 + i * 0.18;
      tone(ctx, start, freq, 0.55, 0.14, "sine");
      tone(ctx, start, freq * 2, 0.4, 0.04, "triangle");
    });
    };
    if (ctx.state === "running") run();
    else ctx.resume().then(run);
  }

  function beginSqueak(now, withSound) {
    squeakPlay = now;
    if (withSound) playSqueak();
  }
  function beginLight(now) {
    lightPlay = now;
  }
  function beginMirror(now) {
    mirrorPlay = now;
  }
  function beginMusic(now, withSound) {
    musicPlay = now;
    if (withSound) playPiano();
  }

  function syncStep() {
    if (lightPlay < 0) {
      bulbMat.emissiveIntensity = 0.25;
      glow.intensity = 0;
    }
    if (mirrorPlay < 0) mirrorMat.emissiveIntensity = 0.2;
    if (musicPlay < 0) music.position.y = MUSIC_REST_Y;
    if (squeakPlay < 0) slide.position.x = SLIDE_IN;
  }

  inspectables.push(
    tagInspectable(
      toy,
      "pipe-toy",
      "The pipe toy",
      "The toy starts off the table, on a high shelf. The squeaker is demonstrated. The mirror is the end of the yellow tube. The light and the piano are not shown.",
      [1.05, 1.55, 1.55],
      [0, 1.05, -0.25]
    ),
    tagInspectable(
      squeaker,
      "squeaker",
      "Squeaker",
      "The green end slides in and out of the blue tube and squeaks. This is the function demonstrated to children.",
      [-0.15, 1.72, -0.15],
      [-0.28, 1.5, -0.78],
      function (now) { beginSqueak(now, true); }
    ),
    tagInspectable(
      redPipe,
      "light",
      "Light",
      "The red tube on the back lies along the board and turns up at the end. A light on that tip turns on. This function is not demonstrated.",
      [0.15, 1.72, -0.35],
      [-0.08, 1.58, -0.95],
      function (now) { beginLight(now); }
    ),
    tagInspectable(
      mirrorFace,
      "mirror",
      "Mirror",
      "The mirror is the open end of the yellow tube. The yellow tube lies under the blue tube. This function is not demonstrated.",
      [0.35, 1.7, -0.1],
      [0.12, 1.55, -0.78],
      function (now) { beginMirror(now); }
    ),
    tagInspectable(
      music,
      "music",
      "Music",
      "Tapping the green piece on the front of the board plays piano. This function is not demonstrated.",
      [0.15, 1.58, -0.2],
      [-0.02, 1.46, -0.7],
      function (now) { beginMusic(now, true); }
    )
  );

  const shelfCam = { pos: [0.85, 1.95, -0.1], look: [0.02, 1.55, -0.78] };
  const steps = [
    {
      short: "1. Off the table",
      title: "The toy starts off the table",
      badge: "On a high shelf",
      body: "The toy starts off the table, on a high shelf. A peer demonstrates the squeaker. The toy also has several functions that are not obvious: a mirror, a light, and piano music.",
      why: "Children see the squeaker. The other functions stay on the board and are not shown.",
      camera: shelfCam
    },
    {
      short: "2. Squeaker",
      title: "The green end slides and squeaks",
      badge: "Demonstrated",
      body: "The green end slides out of the blue tube and back in. Each slide makes a squeak. This is the function demonstrated to children.",
      why: "After the demonstration, the child has the toy.",
      camera: shelfCam
    },
    {
      short: "3. Mirror",
      title: "The mirror is the end of the yellow tube",
      badge: "Not demonstrated",
      body: "The mirror is the open end of the yellow tube. The yellow tube lies under the blue tube. Nobody shows this function.",
      why: "The mirror is on the toy the whole time.",
      camera: shelfCam
    },
    {
      short: "4. Light",
      title: "A light sits on the raised end of the red tube",
      badge: "Not demonstrated",
      body: "The red tube on the back lies along the board and turns up at the end. A light on that tip turns on. Nobody shows this function.",
      why: "Showing the squeaker does not turn the light on.",
      camera: shelfCam
    },
    {
      short: "5. Music",
      title: "Tapping the green piece plays piano",
      badge: "Not demonstrated",
      body: "A green piece lies on the front of the board. Tapping it plays piano. Nobody shows this function.",
      why: "The piano is a tap on the board, separate from sliding the squeaker.",
      camera: shelfCam
    },
    {
      short: "6. Sam's video",
      title: "Sam shows the squeaker",
      badge: "On an iPad",
      body: "The toy stays on the shelf. An iPad on the table plays a video of Sam, an adult, showing the squeaker.",
      why: "One condition hears about the squeaker from an adult.",
      camera: { pos: [0.72, 1.58, 1.38], look: [0.0, 0.84, 0.08] }
    },
    {
      short: "7. The peer",
      title: "Who taught the squeaker",
      badge: "Adult · peer · peer expert",
      body: "After the adult, the iPad shows a picture of the child teacher. What we manipulated was who taught children about the squeaker: an adult, a peer, or a peer expert. The peer expert said, \"I play with this toy a lot, so I know all about it.\"",
      why: "Each child saw one teacher. The squeaker demonstration was the same.",
      camera: { pos: [0.72, 1.58, 1.38], look: [0.0, 0.84, 0.08] }
    },
    {
      short: "8. Free play",
      title: "Up to five minutes with the toy",
      badge: "The toy comes to the table",
      body: "The toy comes down from the shelf onto the table, and the iPad is put away. Children had up to 5 minutes to freely explore the toy. The experimenter steps away.",
      why: "Free play is the time they have the toy after the demonstration.",
      camera: { pos: [0.95, 1.68, 1.22], look: [0.0, 0.74, 0.0] }
    }
  ];

  return {
    ...STUDY_META_BY_ID["peers-double-edged-sword"],
    tabTag: "Rivero & Tomasello",
    eyebrow: "Tasks · Rivero & Tomasello",
    dataHref: "../studies/peers-double-edged-sword/",
    paperHref: null,
    playLabel: "Try this part",
    clickTip: "Click the squeaker, the mirror, the light, or the green piece",
    steps: steps,
    root: root,
    inspectables: inspectables,
    setCondition: function () {},
    setStep: function (idx, now) {
      stepIndex = idx;
      squeakPlay = -1;
      lightPlay = -1;
      mirrorPlay = -1;
      musicPlay = -1;
      syncStep();
      placeLesson();
      const labels = [
        "Try this part",
        "Play the squeak",
        "Show the mirror",
        "Turn on the light",
        "Play the piano",
        "Play the video",
        "Try this part",
        "Bring the toy down"
      ];
      const label = labels[idx] || "Try this part";
      this.playLabel = label;
      const el = document.querySelector("[data-play-label]");
      if (el) el.textContent = label;
      if (idx === 1) beginSqueak(now || 0, false);
      if (idx === 2) beginMirror(now || 0);
      if (idx === 3) beginLight(now || 0);
      if (idx === 4) beginMusic(now || 0, false);
    },
    playAction: function (nowSec) {
      if (stepIndex === 1) beginSqueak(nowSec, true);
      if (stepIndex === 2) beginMirror(nowSec);
      if (stepIndex === 3) beginLight(nowSec);
      if (stepIndex === 4) beginMusic(nowSec, true);
      if (stepIndex === 5) showAdult();
    },
    resetAction: function () {
      squeakPlay = -1;
      lightPlay = -1;
      mirrorPlay = -1;
      musicPlay = -1;
      if (!video.paused) video.pause();
      syncStep();
      placeLesson();
    },
    unmount: function () {
      video.pause();
      if (video.parentNode) video.parentNode.removeChild(video);
    },
    update: function (t) {
      const squeakT = squeakPlay < 0 ? -1 : t - squeakPlay;
      if (squeakT >= 0 && squeakT < 4.4) {
        const cycle = 2.2;
        const u = (squeakT % cycle) / cycle;
        const out = u < 0.22 ? u / 0.22 : u < 0.72 ? 1 : u < 0.94 ? 1 - (u - 0.72) / 0.22 : 0;
        slide.position.x = SLIDE_IN - out * SLIDE_TRAVEL;
        squeakNote.material.opacity = out > 0.2 ? 0.9 : 0;
        squeakNote.position.set(slide.position.x, 0.2 + out * 0.05, 0.1);
      } else {
        slide.position.x = SLIDE_IN;
        squeakNote.material.opacity = 0;
        if (squeakT >= 4.4) squeakPlay = -1;
      }

      const lightT = lightPlay < 0 ? -1 : t - lightPlay;
      const glowAmt = lightT >= 0 && lightT < 1.4 ? Math.sin((lightT / 1.4) * Math.PI) : 0;
      bulbMat.emissiveIntensity = 0.25 + glowAmt * 1.8;
      glow.intensity = glowAmt * 2.4;
      if (lightT >= 1.4) lightPlay = -1;

      const mirrorT = mirrorPlay < 0 ? -1 : t - mirrorPlay;
      mirrorMat.emissiveIntensity = mirrorT >= 0 && mirrorT < 1.4 ? 0.2 + Math.sin((mirrorT / 1.4) * Math.PI) * 0.8 : 0.2;
      if (mirrorT >= 1.4) mirrorPlay = -1;

      const musicT = musicPlay < 0 ? -1 : t - musicPlay;
      if (musicT >= 0 && musicT < 1.1) {
        music.position.y = MUSIC_REST_Y - Math.abs(Math.sin((musicT / 1.1) * Math.PI * 2)) * 0.01;
        musicNote.material.opacity = 0.95;
        musicNote.position.y = 0.16 + Math.sin((musicT / 1.1) * Math.PI) * 0.05;
      } else {
        music.position.y = MUSIC_REST_Y;
        musicNote.material.opacity = 0;
        if (musicT >= 1.1) musicPlay = -1;
      }
      toy.position.lerp(toyGoal, 0.1);
    }
  };
}
