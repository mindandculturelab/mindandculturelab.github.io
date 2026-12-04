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
  const orangeMat = tape(0xf15a12, 0xf15a12);
  const whiteMat = tape(0xf5f5f2);
  const blackMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.62 });
  const boardMat = new THREE.MeshStandardMaterial({
    map: makeWoodTexture("#e7d3ae", "#c9ae84"),
    roughness: 0.78
  });

  const toy = new THREE.Group();
  toy.position.set(0, 0.62, 0.02);
  toy.rotation.y = -0.2;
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
  const blueR = 0.032;
  const yLow = boardTop + blueR;
  const zLow = 0.11;
  const bend = 0.08;
  const xTurn = -0.08;
  const yHigh = yLow + bend * 2;
  const zHigh = 0.02;
  const xMouth = -0.4;
  const xBlueEnd = 0.18;

  const bluePoints = [];
  const xLowEnd = xTurn - bend;
  for (let i = 0; i <= 8; i += 1) {
    bluePoints.push(new THREE.Vector3(xMouth + (xLowEnd - xMouth) * (i / 8), yLow, zLow));
  }
  for (let i = 1; i <= 8; i += 1) {
    const a = Math.PI + (-Math.PI / 2) * (i / 8);
    const u = i / 16;
    bluePoints.push(new THREE.Vector3(
      xTurn + bend * Math.cos(a),
      yLow + bend * Math.sin(a),
      zLow + (zHigh - zLow) * u
    ));
  }
  for (let i = 1; i <= 8; i += 1) {
    const a = Math.PI + (-Math.PI / 2) * (i / 8);
    const u = 0.5 + i / 16;
    bluePoints.push(new THREE.Vector3(
      xTurn + bend + bend * Math.cos(a),
      yLow + bend + bend * Math.sin(a),
      zLow + (zHigh - zLow) * u
    ));
  }
  for (let i = 1; i <= 8; i += 1) {
    bluePoints.push(new THREE.Vector3(xTurn + bend + (xBlueEnd - (xTurn + bend)) * (i / 8), yHigh, zHigh));
  }

  const squeaker = new THREE.Group();
  squeaker.add(along(bluePoints, blueR, blueMat));
  const mouth = lay(tube(0.09, blueR + 0.008, greenMat));
  mouth.position.set(0, yLow, zLow);
  const slide = new THREE.Group();
  slide.add(mouth);
  const SLIDE_IN = xMouth - 0.01;
  const SLIDE_TRAVEL = 0.1;
  slide.position.x = SLIDE_IN;
  squeaker.add(slide);
  toy.add(squeaker);

  const squeakNote = makeNoteSprite("!", "#c45b2a");
  squeakNote.position.set(SLIDE_IN, 0.22, zLow);
  toy.add(squeakNote);

  function capped(length, radius, mat, x, y, z) {
    const group = new THREE.Group();
    const body = lay(tube(length, radius, mat));
    const capL = new THREE.Mesh(new THREE.SphereGeometry(radius, 18, 14), mat);
    const capR = new THREE.Mesh(new THREE.SphereGeometry(radius, 18, 14), mat);
    capL.position.x = -length / 2;
    capR.position.x = length / 2;
    group.add(body, capL, capR);
    group.position.set(x, y, z);
    return group;
  }

  const redR = 0.034;
  const redY = boardTop + redR;
  const redZ = -0.02;
  const redPipe = capped(0.46, redR, redMat, 0.02, redY, redZ);
  toy.add(redPipe);

  const lightR = 0.048;
  const lightZ = zHigh;
  const lightY = yHigh - blueR - lightR;
  const mirrorMat = new THREE.MeshStandardMaterial({
    color: 0xd7dde3,
    roughness: 0.08,
    metalness: 0.92,
    emissive: 0xc5ced6,
    emissiveIntensity: 0.2
  });
  // The yellow tube runs on a diagonal. The mirror is the open end, not a patch on the side.
  const yellowStart = new THREE.Vector3(-0.18, lightY, lightZ + 0.02);
  const yellowEnd = new THREE.Vector3(0.24, lightY + 0.28, lightZ + 0.16);
  const yellowPoints = [];
  for (let i = 0; i <= 10; i += 1) {
    yellowPoints.push(yellowStart.clone().lerp(yellowEnd, i / 10));
  }
  const yellowDir = yellowEnd.clone().sub(yellowStart).normalize();
  const yellowTube = new THREE.Group();
  yellowTube.add(along(yellowPoints, lightR, yellowMat));
  const yellowCap = new THREE.Mesh(new THREE.SphereGeometry(lightR, 18, 14), yellowMat);
  yellowCap.position.copy(yellowStart);
  const mirrorFace = new THREE.Mesh(new THREE.CircleGeometry(lightR * 0.86, 24), mirrorMat);
  mirrorFace.position.copy(yellowEnd).add(yellowDir.clone().multiplyScalar(0.004));
  mirrorFace.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), yellowDir);
  const mirrorRim = new THREE.Mesh(new THREE.TorusGeometry(lightR * 0.9, 0.008, 8, 24), yellowMat);
  mirrorRim.position.copy(mirrorFace.position);
  mirrorRim.quaternion.copy(mirrorFace.quaternion);
  yellowTube.add(yellowCap, mirrorFace, mirrorRim);
  toy.add(yellowTube);

  const strapMid = yellowStart.clone().lerp(yellowEnd, 0.28);
  const strap = new THREE.Mesh(new THREE.TorusGeometry(lightR + blueR + 0.01, 0.006, 8, 24), blackMat);
  strap.position.copy(strapMid);
  strap.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), yellowDir);
  strap.castShadow = true;
  toy.add(strap);

  const mirrorPipe = new THREE.Group();
  const xMirror = 0.34;
  const zMirror = 0.0;
  const yElbow = 0.36;
  const elbowR = 0.058;
  const collar = tube(0.09, 0.062, whiteMat);
  collar.position.set(xMirror, boardTop + 0.045, zMirror);
  const orangePoints = [];
  for (let i = 0; i <= 6; i += 1) {
    orangePoints.push(new THREE.Vector3(xMirror, 0.12 + (yElbow - 0.12) * (i / 6), zMirror));
  }
  arcPoints(xMirror - elbowR, yElbow, zMirror, elbowR, 0, Math.PI / 2, 8).slice(1).forEach(function (p) {
    orangePoints.push(p);
  });
  const exit = new THREE.Vector3(xMirror - elbowR, yElbow + elbowR, zMirror);
  orangePoints.push(new THREE.Vector3(exit.x - 0.035, exit.y, exit.z));
  mirrorPipe.add(collar, along(orangePoints, 0.044, orangeMat));
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.05, 22, 16), redMat);
  ball.position.set(exit.x - 0.07, exit.y, exit.z);
  ball.castShadow = true;
  mirrorPipe.add(ball);
  toy.add(mirrorPipe);

  const musicMat = tape(0x1f9a45);
  const music = new THREE.Group();
  const tab = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.012, 0.042), musicMat);
  tab.castShadow = true;
  const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.016, 12), blackMat);
  hole.position.set(0.028, 0.008, 0);
  music.add(tab, hole);
  music.position.set(-0.02, 0.034, 0.18);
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
  const MUSIC_REST_Y = 0.034;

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
    if (lightPlay < 0) yellowMat.emissiveIntensity = 0;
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
      yellowTube,
      "light",
      "Light",
      "The yellow tube lights up. The mirror is the end of that tube. This function is not demonstrated.",
      [0.2, 1.7, -0.2],
      [0.04, 1.54, -0.8],
      function (now) { beginLight(now); }
    ),
    tagInspectable(
      mirrorFace,
      "mirror",
      "Mirror",
      "The mirror is the end of the yellow tube. The tube runs on a diagonal. This function is not demonstrated.",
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

  const shelfCam = { pos: [1.05, 1.55, 1.55], look: [0, 1.05, -0.25] };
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
      camera: { pos: [0.85, 1.68, 0.55], look: [-0.05, 1.55, -0.72] }
    },
    {
      short: "3. Mirror",
      title: "The mirror is the end of the yellow tube",
      badge: "Not demonstrated",
      body: "The mirror is the end of the yellow tube, and the tube runs on a diagonal. The orange pipe stays as it is. Nobody shows this function.",
      why: "The mirror is on the toy the whole time.",
      camera: { pos: [0.62, 1.72, -0.05], look: [0.08, 1.58, -0.72] }
    },
    {
      short: "4. Light",
      title: "The tube under the blue pipe is a light",
      badge: "Not demonstrated",
      body: "The yellow tube under the blue pipe lights up. Nobody shows this function.",
      why: "Showing the squeaker does not turn the light on.",
      camera: { pos: [0.55, 1.82, 0.05], look: [0.08, 1.66, -0.64] }
    },
    {
      short: "5. Music",
      title: "Tapping the green piece plays piano",
      badge: "Not demonstrated",
      body: "A green piece lies on the front of the board. Tapping it plays piano. Nobody shows this function.",
      why: "The piano is a tap on the board, separate from sliding the squeaker.",
      camera: { pos: [0.2, 1.58, -0.15], look: [-0.02, 1.46, -0.72] }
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
      yellowMat.emissiveIntensity = lightT >= 0 && lightT < 1.4 ? 0.25 + Math.sin((lightT / 1.4) * Math.PI) * 0.9 : 0;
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
