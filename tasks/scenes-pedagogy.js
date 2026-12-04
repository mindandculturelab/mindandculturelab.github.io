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
 * The board matches the apparatus drawing: a squeaker mouth, a light tube,
 * a standing pipe with a mirror, and a music piece on the board.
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
  const mouth = lay(tube(0.07, 0.054, greenMat));
  mouth.position.set(-0.4, 0.078, 0.1);
  const lowBlue = lay(tube(0.2, pipeR, blueMat));
  lowBlue.position.set(-0.26, 0.078, 0.1);
  const blueElbow = new THREE.Mesh(new THREE.TorusGeometry(bendR, pipeR - 0.002, 14, 20, Math.PI / 2), blueMat);
  blueElbow.rotation.z = Math.PI / 2;
  blueElbow.position.set(-0.16 + bendR, 0.078, 0.1);
  blueElbow.castShadow = true;
  const upperBlue = lay(tube(0.34, pipeR, blueMat));
  upperBlue.position.set(0.1, 0.078 + bendR, 0.1);
  squeaker.add(mouth, lowBlue, blueElbow, upperBlue);
  toy.add(squeaker);

  const squeakMark = new THREE.Mesh(
    new THREE.TorusGeometry(0.072, 0.007, 8, 24),
    new THREE.MeshStandardMaterial({ color: 0xe08c3c, roughness: 0.4, emissive: 0xe08c3c, emissiveIntensity: 0.35 })
  );
  squeakMark.rotation.y = Math.PI / 2;
  squeakMark.position.set(-0.44, 0.078, 0.1);
  squeakMark.visible = false;
  toy.add(squeakMark);

  const squeakNote = makeNoteSprite("!", "#c45b2a");
  squeakNote.position.set(-0.42, 0.2, 0.1);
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

  const music = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.01, 0.11), blackMat);
  stem.castShadow = true;
  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.01, 0.03), blackMat);
  foot.position.set(0.025, 0, 0.04);
  foot.castShadow = true;
  music.add(stem, foot);
  music.position.set(0.02, 0.034, 0.16);
  toy.add(music);

  const musicNote = makeNoteSprite("♪", "#3d7a56");
  musicNote.position.set(0.02, 0.16, 0.16);
  toy.add(musicNote);

  let stepIndex = 0;
  let animStart = -1;

  function syncStep() {
    squeakMark.visible = stepIndex === 1;
    if (stepIndex !== 2) yellowMat.emissiveIntensity = 0;
    if (stepIndex !== 3) {
      redMat.emissiveIntensity = 0;
      orangeMat.emissiveIntensity = 0;
    }
  }

  inspectables.push(
    tagInspectable(
      toy,
      "pipe-toy",
      "The pipe toy",
      "One wooden board holds four parts: a squeaker, a light, a mirror, and a music piece.",
      [0.22, 1.18, 0.82],
      [0, 0.74, 0]
    ),
    tagInspectable(
      squeaker,
      "squeaker",
      "Squeaker",
      "The green end of the blue pipe is the squeaker. This is the part a peer can show.",
      [-0.15, 1.05, 0.55],
      [-0.22, 0.72, 0.02]
    ),
    tagInspectable(
      lightTube,
      "light",
      "Light",
      "The yellow pipe, under the blue one, is the light.",
      [0.1, 1.12, 0.62],
      [0.06, 0.82, 0]
    ),
    tagInspectable(
      mirrorPipe,
      "mirror",
      "Mirror",
      "The tall orange pipe, with the white base and the red ball, is the mirror.",
      [0.42, 1.1, 0.6],
      [0.24, 0.82, 0.02]
    ),
    tagInspectable(
      music,
      "music",
      "Music",
      "The black piece on the front of the board plays music.",
      [0.05, 1.02, 0.58],
      [-0.02, 0.68, 0.12]
    )
  );

  const steps = [
    {
      short: "1. The board",
      title: "Four parts on one board",
      badge: "Squeaker · light · mirror · music",
      body: "The toy is a wooden board with a black edge. The green end of the blue pipe is the squeaker. The yellow pipe is the light. The tall orange pipe, with the red ball, is the mirror. The black piece on the front of the board plays music.",
      why: "All four parts are on the toy from the start.",
      camera: { pos: [0.48, 1.12, 0.98], look: [0.02, 0.74, 0] }
    },
    {
      short: "2. Squeaker",
      title: "The squeaker is the part a peer shows",
      badge: "The green end",
      body: "A peer shows the green end of the blue pipe and treats that squeak as how the toy works. Then the peer stops, and this child has the board.",
      why: "The other three parts are still on the board after the squeaker has been shown.",
      camera: { pos: [-0.18, 1.02, 0.58], look: [-0.22, 0.72, 0.02] }
    },
    {
      short: "3. Light",
      title: "The yellow pipe is the light",
      badge: "Under the blue pipe",
      body: "The yellow pipe lies under the blue one. It is the light, a different part from the squeaker.",
      why: "Showing the squeaker does not remove the light.",
      camera: { pos: [0.12, 1.14, 0.64], look: [0.06, 0.82, 0] }
    },
    {
      short: "4. Mirror",
      title: "The orange pipe is the mirror",
      badge: "White base · red ball",
      body: "The tall pipe on the right is orange, with a white base and a red ball where it turns at the top. That pipe is the mirror.",
      why: "The mirror is another part of the same toy.",
      camera: { pos: [0.48, 1.1, 0.62], look: [0.22, 0.84, 0.02] }
    },
    {
      short: "5. Music",
      title: "The black piece plays music",
      badge: "In front of the pipes",
      body: "A black piece lies on the front of the board, in front of the pipes. That piece plays music.",
      why: "The music piece is on the board with the pipes, not inside the squeaker.",
      camera: { pos: [0.06, 1.0, 0.62], look: [-0.02, 0.66, 0.1] }
    }
  ];

  return {
    ...STUDY_META_BY_ID["peers-double-edged-sword"],
    tabTag: "Rivero & Tomasello",
    eyebrow: "Tasks · Rivero & Tomasello",
    dataHref: "../studies/peers-double-edged-sword/",
    paperHref: null,
    playLabel: "Try this part",
    clickTip: "Click the squeaker, the light, the mirror, or the music piece",
    steps: steps,
    root: root,
    inspectables: inspectables,
    setCondition: function () {},
    setStep: function (idx) {
      stepIndex = idx;
      animStart = -1;
      syncStep();
    },
    playAction: function (nowSec) {
      animStart = nowSec;
    },
    resetAction: function () {
      animStart = -1;
      syncStep();
    },
    update: function (t) {
      const pulse = animStart < 0 ? 0 : Math.sin(Math.min(1, (t - animStart) / 1.2) * Math.PI);
      squeakNote.material.opacity = stepIndex === 1 ? pulse : 0;
      squeakNote.position.y = 0.2 + pulse * 0.06;
      yellowMat.emissiveIntensity = stepIndex === 2 ? 0.15 + pulse * 0.85 : 0;
      orangeMat.emissiveIntensity = stepIndex === 3 ? 0.1 + pulse * 0.55 : 0;
      redMat.emissiveIntensity = stepIndex === 3 ? 0.1 + pulse * 0.7 : 0;
      musicNote.material.opacity = stepIndex === 4 ? pulse : 0;
      musicNote.position.y = 0.16 + pulse * 0.05;
      if (animStart >= 0 && t - animStart > 1.3) animStart = -1;
    }
  };
}
