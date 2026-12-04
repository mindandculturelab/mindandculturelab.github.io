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
 * Play with Tools! — the pipe toy from the double-edged sword of pedagogy study.
 * A peer demonstrates the squeaker: the green end slides in and out of the blue
 * tube and squeaks. The mirror, the light, and the piano (a tap on the green
 * piece on the board) are on the toy and are not demonstrated.
 * Then the toy is set aside, Sam's video plays on an iPad, and the toy
 * comes back for up to five minutes of free play.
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

  const peerSeat = new THREE.Group();
  peerSeat.position.set(0, 0, -0.98);
  peerSeat.add(
    makeChair(0.95),
    makeChild({
      shirt: 0xc45b7a,
      pants: 0x3e4c59,
      skin: 0xc9926a,
      hair: 0x2a1e17,
      hairStyle: "parted",
      blush: 0xc47860
    }, 0.86)
  );
  root.add(peerSeat);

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

  const squeaker = new THREE.Group();
  const bendR = 0.09;
  const pipeR = 0.048;
  const mouth = lay(tube(0.1, 0.046, greenMat));
  mouth.position.set(0, 0.078, 0.1);
  const lowBlue = lay(tube(0.2, pipeR, blueMat));
  lowBlue.position.set(-0.26, 0.078, 0.1);
  const blueElbow = new THREE.Mesh(new THREE.TorusGeometry(bendR, pipeR - 0.002, 14, 20, Math.PI / 2), blueMat);
  blueElbow.rotation.z = Math.PI / 2;
  blueElbow.position.set(-0.16 + bendR, 0.078, 0.1);
  blueElbow.castShadow = true;
  const upperBlue = lay(tube(0.34, pipeR, blueMat));
  upperBlue.position.set(0.1, 0.078 + bendR, 0.1);
  squeaker.add(lowBlue, blueElbow, upperBlue);
  const slide = new THREE.Group();
  slide.add(mouth);
  const SLIDE_IN = -0.4;
  const SLIDE_TRAVEL = 0.09;
  slide.position.x = SLIDE_IN;
  squeaker.add(slide);
  toy.add(squeaker);

  const squeakNote = makeNoteSprite("!", "#c45b2a");
  squeakNote.position.set(SLIDE_IN, 0.2, 0.1);
  toy.add(squeakNote);

  const lightTube = new THREE.Group();
  const yellow = lay(tube(0.36, 0.04, yellowMat));
  yellow.position.set(0.08, 0.078, 0.02);
  lightTube.add(yellow);
  toy.add(lightTube);

  const redPipe = lay(tube(0.46, 0.036, redMat));
  redPipe.position.set(0.02, 0.07, -0.05);
  toy.add(redPipe);

  function bandAroundX(x, y, z) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.012, 8, 18), blackMat);
    band.rotation.y = Math.PI / 2;
    band.position.set(x, y, z);
    band.castShadow = true;
    return band;
  }
  const elbowBand = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.013, 8, 18), blackMat);
  elbowBand.rotation.x = Math.PI / 2;
  elbowBand.position.set(-0.07, 0.13, 0.1);
  elbowBand.castShadow = true;
  toy.add(elbowBand);
  toy.add(bandAroundX(0.12, 0.12, 0.06));

  const mirrorPipe = new THREE.Group();
  const collar = tube(0.07, 0.058, whiteMat);
  collar.position.set(0.32, 0.06, 0.02);
  const shaft = tube(0.16, 0.05, orangeMat);
  shaft.position.set(0.32, 0.175, 0.02);
  const orangeBend = 0.07;
  const orangeElbow = new THREE.Mesh(new THREE.TorusGeometry(orangeBend, 0.048, 14, 20, Math.PI / 2), orangeMat);
  orangeElbow.rotation.z = Math.PI;
  orangeElbow.position.set(0.32, 0.255 + orangeBend, 0.02);
  orangeElbow.castShadow = true;
  const neck = lay(tube(0.05, 0.048, orangeMat));
  neck.position.set(0.32 - orangeBend - 0.025, 0.255 + orangeBend, 0.02);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.052, 20, 16), redMat);
  ball.position.set(0.32 - orangeBend - 0.05, 0.255 + orangeBend, 0.02);
  ball.castShadow = true;
  mirrorPipe.add(collar, shaft, orangeElbow, neck, ball);
  toy.add(mirrorPipe);

  const musicMat = tape(0x1f9a45);
  const music = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.01, 0.11), musicMat);
  stem.castShadow = true;
  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.01, 0.03), musicMat);
  foot.position.set(0.025, 0, 0.04);
  foot.castShadow = true;
  music.add(stem, foot);
  music.position.set(0.02, 0.034, 0.16);
  toy.add(music);

  const musicNote = makeNoteSprite("♪", "#3d7a56");
  musicNote.position.set(0.02, 0.16, 0.16);
  toy.add(musicNote);

  const toyHome = new THREE.Vector3(0, 0.62, 0.02);
  const toyAside = new THREE.Vector3(0.34, 1.02, -0.55);
  const toyGoal = toyHome.clone();

  const ipad = new THREE.Group();
  const bezelMat = new THREE.MeshStandardMaterial({ color: 0x1c1c1e, roughness: 0.42, metalness: 0.25 });
  const screenMat = new THREE.MeshStandardMaterial({ color: 0x14181c, roughness: 0.25, metalness: 0.08 });
  const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.32, 0.02), bezelMat);
  bezel.castShadow = true;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.26), screenMat);
  screen.position.z = 0.011;
  const lens = new THREE.Mesh(
    new THREE.SphereGeometry(0.006, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xd7dde2, roughness: 0.3 })
  );
  lens.position.set(0, 0.145, 0.012);
  ipad.add(bezel, screen, lens);
  ipad.position.set(0, 0.8, 0.06);
  ipad.rotation.x = -0.62;
  ipad.visible = false;
  root.add(ipad);

  const stage = document.querySelector("[data-stage]");
  const videoLayer = document.createElement("div");
  videoLayer.className = "pedagogy-video";
  videoLayer.hidden = true;
  const video = document.createElement("video");
  video.className = "pedagogy-video-player";
  video.src = "../studies/peers-double-edged-sword/files/explore-adult.mp4";
  video.preload = "none";
  video.playsInline = true;
  video.setAttribute("playsinline", "");
  videoLayer.appendChild(video);
  if (stage) stage.appendChild(videoLayer);

  function ensureVideo() {
    const host = document.querySelector("[data-stage]");
    if (host && videoLayer.parentNode !== host) host.appendChild(videoLayer);
  }

  function showClip(play) {
    ensureVideo();
    videoLayer.hidden = false;
    if (!play) return;
    const pending = video.play();
    if (pending && pending.catch) pending.catch(function () {});
  }

  function placeLesson() {
    const aside = stepIndex >= 5 && stepIndex <= 7;
    toyGoal.copy(aside ? toyAside : toyHome);
    ipad.visible = aside;
    if (stepIndex === 6) {
      ensureVideo();
      if (video.preload === "none") {
        video.preload = "auto";
        video.load();
      }
      videoLayer.hidden = false;
    } else {
      videoLayer.hidden = true;
      if (!video.paused) video.pause();
    }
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
    if (mirrorPlay < 0) {
      redMat.emissiveIntensity = 0;
      orangeMat.emissiveIntensity = 0;
    }
    if (musicPlay < 0) music.position.y = MUSIC_REST_Y;
    if (squeakPlay < 0) slide.position.x = SLIDE_IN;
  }

  inspectables.push(
    tagInspectable(
      toy,
      "pipe-toy",
      "The pipe toy",
      "The squeaker is demonstrated. The mirror, the light, and the piano are on the toy and are not shown.",
      [0.22, 1.18, 0.82],
      [0, 0.74, 0]
    ),
    tagInspectable(
      squeaker,
      "squeaker",
      "Squeaker",
      "The green end slides in and out of the blue tube and squeaks. This is the function demonstrated to children.",
      [-0.15, 1.05, 0.55],
      [-0.22, 0.72, 0.02],
      function (now) { beginSqueak(now, true); }
    ),
    tagInspectable(
      lightTube,
      "light",
      "Light",
      "The yellow pipe, under the blue one, lights up. This function is not demonstrated.",
      [0.1, 1.12, 0.62],
      [0.06, 0.82, 0],
      function (now) { beginLight(now); }
    ),
    tagInspectable(
      mirrorPipe,
      "mirror",
      "Mirror",
      "The tall orange pipe, with the white base and the red ball, is a mirror. This function is not demonstrated.",
      [0.42, 1.1, 0.6],
      [0.24, 0.82, 0.02],
      function (now) { beginMirror(now); }
    ),
    tagInspectable(
      music,
      "music",
      "Music",
      "Tapping the green piece on the front of the board plays piano. This function is not demonstrated.",
      [0.05, 1.02, 0.58],
      [-0.02, 0.68, 0.12],
      function (now) { beginMusic(now, true); }
    )
  );

  const steps = [
    {
      short: "1. The board",
      title: "The squeaker is what children are shown",
      badge: "One function is demonstrated",
      body: "A peer demonstrates the squeaker. The toy also has several functions that are not obvious: a mirror, a light, and piano music.",
      why: "Children see the squeaker. The other functions stay on the board and are not shown.",
      camera: { pos: [0.48, 1.12, 0.98], look: [0.02, 0.74, 0] }
    },
    {
      short: "2. Squeaker",
      title: "The green end slides and squeaks",
      badge: "Demonstrated",
      body: "The green end slides out of the blue tube and back in. Each slide makes a squeak. This is the function demonstrated to children.",
      why: "After the demonstration, the child has the toy.",
      camera: { pos: [0.02, 1.08, 0.88], look: [-0.18, 0.72, 0.02] }
    },
    {
      short: "3. Mirror",
      title: "The orange pipe is a mirror",
      badge: "Not demonstrated",
      body: "The tall orange pipe, with the white base and the red ball, is a mirror. Nobody shows this function.",
      why: "The mirror is on the toy the whole time.",
      camera: { pos: [0.48, 1.1, 0.62], look: [0.22, 0.84, 0.02] }
    },
    {
      short: "4. Light",
      title: "The yellow pipe is a light",
      badge: "Not demonstrated",
      body: "The yellow pipe under the blue one lights up. Nobody shows this function.",
      why: "Showing the squeaker does not turn the light on.",
      camera: { pos: [0.12, 1.14, 0.64], look: [0.06, 0.82, 0] }
    },
    {
      short: "5. Music",
      title: "Tapping the green piece plays piano",
      badge: "Not demonstrated",
      body: "A green piece lies on the front of the board. Tapping it plays piano. Nobody shows this function.",
      why: "The piano is a tap on the board, separate from sliding the squeaker.",
      camera: { pos: [0.06, 1.0, 0.62], look: [-0.02, 0.66, 0.1] }
    },
    {
      short: "6. Sam's video",
      title: "Sam made a video about the toy",
      badge: "On an iPad",
      body: "The toy is set aside, out of reach. An iPad on the table plays a video from Sam. The experimenter says the toy looks fun, but they are not sure how it works, and that Sam has the same toy and made a video about it.",
      why: "Children hear about the squeaker from the video before they play.",
      camera: { pos: [0.42, 1.2, 1.08], look: [0.02, 0.78, 0] }
    },
    {
      short: "7. Watch Sam",
      title: "Sam shows the squeaker",
      badge: "Watch this",
      body: "Sam says he has the same toy and shows how it works. He slides the squeaker and says it makes a cool noise. Then he says it is the child's turn.",
      why: "The video demonstrates only the squeaker.",
      camera: { pos: [0.2, 1.12, 0.92], look: [0, 0.78, 0.04] }
    },
    {
      short: "8. Who taught",
      title: "Who taught the squeaker",
      badge: "Adult · peer · peer expert",
      body: "What we manipulated was who taught children about the squeaker: an adult, a peer, or a peer expert. The peer expert said, \"I play with this toy a lot, so I know all about it.\"",
      why: "Each child saw one teacher. The squeaker demonstration was the same.",
      camera: { pos: [0.42, 1.2, 1.08], look: [0.02, 0.78, 0] }
    },
    {
      short: "9. Free play",
      title: "Up to five minutes with the toy",
      badge: "The toy comes back",
      body: "The toy comes back to the table, and the iPad is put away. After the video, children had up to 5 minutes to freely explore the toy. The experimenter steps away.",
      why: "Free play is the time they have the toy after the video.",
      camera: { pos: [0.48, 1.12, 0.98], look: [0.02, 0.74, 0] }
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
        "Set the toy aside",
        "Play the video",
        "Try this part",
        "Bring the toy back"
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
      if (stepIndex === 6) showClip(true);
    },
    resetAction: function () {
      squeakPlay = -1;
      lightPlay = -1;
      mirrorPlay = -1;
      musicPlay = -1;
      video.pause();
      syncStep();
      placeLesson();
    },
    unmount: function () {
      video.pause();
      if (videoLayer.parentNode) videoLayer.parentNode.removeChild(videoLayer);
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
      const mirrorPulse = mirrorT >= 0 && mirrorT < 1.4 ? Math.sin((mirrorT / 1.4) * Math.PI) : 0;
      orangeMat.emissiveIntensity = mirrorPulse * 0.55;
      redMat.emissiveIntensity = mirrorPulse * 0.75;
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
