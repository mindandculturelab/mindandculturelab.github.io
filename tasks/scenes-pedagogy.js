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

  const pvc = new THREE.MeshStandardMaterial({ color: 0xf6f3ec, roughness: 0.38, metalness: 0.02 });
  const pvcShade = new THREE.MeshStandardMaterial({ color: 0xe4e0d6, roughness: 0.45, metalness: 0.02 });
  const mouthMat = new THREE.MeshStandardMaterial({ color: 0x2c2c2c, roughness: 0.55 });
  const strapMat = new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 0.7 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0xb9b6b0, roughness: 0.4, metalness: 0.08 });
  const lightMat = new THREE.MeshStandardMaterial({
    color: 0xfff4d2,
    emissive: 0xffd36a,
    emissiveIntensity: 0.05,
    roughness: 0.35
  });
  const mirrorMat = new THREE.MeshStandardMaterial({
    color: 0xe7eef2,
    metalness: 0.82,
    roughness: 0.08,
    emissive: 0x9eb4c4,
    emissiveIntensity: 0.12
  });
  const musicMat = new THREE.MeshStandardMaterial({ color: 0xb8bcc2, roughness: 0.32, metalness: 0.55 });
  const boardMat = new THREE.MeshStandardMaterial({
    map: makeWoodTexture("#f3e6cf", "#d7c4a4"),
    roughness: 0.72
  });

  const toy = new THREE.Group();
  toy.position.set(0, 0.62, 0.02);
  toy.rotation.y = -0.2;
  toy.scale.setScalar(0.9);
  root.add(toy);

  const board = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.03, 0.44), boardMat);
  board.position.y = 0.015;
  board.castShadow = true;
  board.receiveShadow = true;
  toy.add(board);

  function tube(length, radius, mat) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 22), mat || pvc);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  function lay(mesh) {
    mesh.rotation.z = Math.PI / 2;
    return mesh;
  }

  const squeaker = new THREE.Group();
  const squeakPipe = lay(tube(0.36, 0.042));
  squeakPipe.position.set(-0.1, 0.086, 0.06);
  const mouth = lay(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.046, 0.03, 22), mouthMat));
  mouth.position.set(-0.29, 0.086, 0.06);
  mouth.castShadow = true;
  const riser = tube(0.09, 0.04);
  riser.position.set(0.08, 0.13, 0.04);
  squeaker.add(squeakPipe, mouth, riser);
  toy.add(squeaker);

  const squeakMark = new THREE.Mesh(
    new THREE.TorusGeometry(0.07, 0.007, 8, 24),
    new THREE.MeshStandardMaterial({ color: 0xe08c3c, roughness: 0.4, emissive: 0xe08c3c, emissiveIntensity: 0.35 })
  );
  squeakMark.rotation.y = Math.PI / 2;
  squeakMark.position.set(-0.31, 0.086, 0.06);
  squeakMark.visible = false;
  toy.add(squeakMark);

  const squeakNote = makeNoteSprite("!", "#c45b2a");
  squeakNote.position.set(-0.3, 0.2, 0.06);
  toy.add(squeakNote);

  const lightTube = new THREE.Group();
  const upper = lay(tube(0.34, 0.038));
  upper.position.set(0.0, 0.175, -0.02);
  const lightBand = lay(tube(0.08, 0.042, lightMat));
  lightBand.position.set(-0.02, 0.175, -0.02);
  const upperCap = new THREE.Mesh(new THREE.SphereGeometry(0.038, 16, 12), capMat);
  upperCap.position.set(0.18, 0.175, -0.02);
  upperCap.castShadow = true;
  lightTube.add(upper, lightBand, upperCap);
  toy.add(lightTube);

  const rear = lay(tube(0.3, 0.034, pvcShade));
  rear.position.set(-0.04, 0.13, -0.09);
  const rearCap = new THREE.Mesh(new THREE.SphereGeometry(0.034, 16, 12), capMat);
  rearCap.position.set(0.12, 0.13, -0.09);
  rearCap.castShadow = true;
  toy.add(rear, rearCap);

  const strap = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.15, 0.18), strapMat);
  strap.position.set(-0.04, 0.14, 0.0);
  strap.castShadow = true;
  toy.add(strap);

  const mirrorPipe = new THREE.Group();
  const collar = tube(0.04, 0.06, pvcShade);
  collar.position.set(0.28, 0.05, 0.0);
  const shaft = tube(0.18, 0.044);
  shaft.position.set(0.28, 0.14, 0.0);
  const arm = lay(tube(0.12, 0.042));
  arm.position.set(0.2, 0.23, 0.02);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.044, 18, 14), capMat);
  dome.position.set(0.13, 0.23, 0.02);
  dome.castShadow = true;
  const mirror = new THREE.Mesh(new THREE.CircleGeometry(0.036, 20), mirrorMat);
  mirror.position.set(0.28, 0.08, 0.046);
  mirrorPipe.add(collar, shaft, arm, dome, mirror);
  toy.add(mirrorPipe);

  const music = new THREE.Group();
  const tab = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.012, 0.038), musicMat);
  tab.position.y = 0.036;
  tab.castShadow = true;
  const slot = new THREE.Mesh(
    new THREE.BoxGeometry(0.028, 0.008, 0.012),
    new THREE.MeshStandardMaterial({ color: 0x3a3a3a, roughness: 0.6 })
  );
  slot.position.set(0.01, 0.044, 0);
  music.add(tab, slot);
  music.position.set(-0.02, 0, 0.15);
  toy.add(music);

  const musicNote = makeNoteSprite("♪", "#3d7a56");
  musicNote.position.set(-0.02, 0.16, 0.15);
  toy.add(musicNote);

  let stepIndex = 0;
  let animStart = -1;

  function syncStep() {
    squeakMark.visible = stepIndex === 1;
    if (stepIndex !== 2) lightMat.emissiveIntensity = 0.05;
    if (stepIndex !== 3) mirrorMat.emissiveIntensity = 0.12;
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
      "The dark open end on the left is the squeaker. This is the part a peer can show.",
      [-0.15, 1.05, 0.55],
      [-0.22, 0.72, 0.02]
    ),
    tagInspectable(
      lightTube,
      "light",
      "Light",
      "The upper tube is the light.",
      [0.1, 1.12, 0.62],
      [0.06, 0.82, 0]
    ),
    tagInspectable(
      mirrorPipe,
      "mirror",
      "Mirror",
      "The tall pipe on the right has a small mirror on its front.",
      [0.42, 1.1, 0.6],
      [0.24, 0.82, 0.02]
    ),
    tagInspectable(
      music,
      "music",
      "Music",
      "A small piece on the front of the board plays music.",
      [0.05, 1.02, 0.58],
      [-0.02, 0.68, 0.12]
    )
  );

  const steps = [
    {
      short: "1. The board",
      title: "Four parts on one board",
      badge: "Squeaker · light · mirror · music",
      body: "The toy is a wooden board with white pipes. The dark open end is a squeaker. The upper tube is a light. The tall pipe on the right has a mirror. A small piece on the front of the board plays music.",
      why: "All four parts are on the toy from the start.",
      camera: { pos: [0.48, 1.12, 0.98], look: [0.02, 0.74, 0] }
    },
    {
      short: "2. Squeaker",
      title: "The squeaker is the part a peer shows",
      badge: "The dark open end",
      body: "A peer shows the dark open end and treats that squeak as how the toy works. Then the peer stops, and this child has the board.",
      why: "The other three parts are still on the board after the squeaker has been shown.",
      camera: { pos: [-0.18, 1.02, 0.58], look: [-0.22, 0.72, 0.02] }
    },
    {
      short: "3. Light",
      title: "The upper tube lights",
      badge: "On the same board",
      body: "The tube lying across the top is the light. It is a different part from the squeaker.",
      why: "Showing the squeaker does not remove the light.",
      camera: { pos: [0.12, 1.14, 0.64], look: [0.06, 0.82, 0] }
    },
    {
      short: "4. Mirror",
      title: "A mirror on the tall pipe",
      badge: "The pipe that stands up",
      body: "The tall pipe on the right stands on the board and turns at the top. A small mirror sits on the front of that pipe.",
      why: "The mirror is another part of the same toy.",
      camera: { pos: [0.48, 1.1, 0.62], look: [0.22, 0.84, 0.02] }
    },
    {
      short: "5. Music",
      title: "The piece on the board plays music",
      badge: "In front of the pipes",
      body: "A small piece lies on the front of the board, in front of the pipes. That piece plays music.",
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
      lightMat.emissiveIntensity = stepIndex === 2 ? 0.15 + pulse * 1.5 : 0.05;
      mirrorMat.emissiveIntensity = stepIndex === 3 ? 0.15 + pulse * 0.9 : 0.12;
      musicNote.material.opacity = stepIndex === 4 ? pulse : 0;
      musicNote.position.y = 0.16 + pulse * 0.05;
      if (animStart >= 0 && t - animStart > 1.3) animStart = -1;
    }
  };
}
