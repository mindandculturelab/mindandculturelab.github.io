import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
import { STUDY_META_BY_ID } from "./study-meta.js";
import {
  materials,
  palette,
  makeCompactTable,
  makeChair,
  makeChild,
  makeSpeechSprite,
  makeNoteSprite,
  makeCandy,
  tagInspectable,
  seatChildForPov,
  enableChildPov,
  childPov
} from "./scene-kit.js";

/* ============================================================================
 * Inequity Game (Amir et al., 2023). Same tilting apparatus as the fairness
 * task in the cooperation battery: green tips the trays outward into the two
 * bowls, red tips them inward into the middle bowl.
 * ========================================================================== */
function tiltClamp(x) {
  return Math.max(0, Math.min(1, x));
}
function tiltEase(x) {
  return x * x * (3 - 2 * x);
}
const TILT_SLOTS = {
  0: [],
  1: [[0, 0]],
  2: [[-0.02, 0], [0.02, 0]],
  3: [[-0.02, -0.02], [0.02, -0.02], [0, 0.02]],
  4: [[-0.02, -0.02], [0.02, -0.02], [-0.02, 0.02], [0.02, 0.02]]
};
const TILT_BOWL_SLOTS = [
  [-0.02, -0.02], [0.02, -0.02], [-0.02, 0.02], [0.02, 0.02],
  [0, 0], [0, -0.034], [0, 0.034], [0.034, 0]
];

export function buildInequityProcedure() {
  const root = new THREE.Group();
  const inspectables = [];

  const table = makeCompactTable(1.32, 0.96, 0.62);
  root.add(table);

  // Actor (left, controls Green & Red handles) and Recipient (right, face-to-face)
  const actorGroup = new THREE.Group();
  actorGroup.position.set(-0.82, 0, 0.06);
  actorGroup.rotation.y = Math.PI / 2;
  const actorChild = makeChild({
    shirt: 0x568265,
    pants: 0x3e4c59,
    skin: 0xc9926a,
    hair: 0x2a1e17,
    hairStyle: "parted",
    blush: 0xc47860
  }, 0.86);
  actorGroup.add(makeChair(0.95), actorChild);
  root.add(actorGroup);

  const recipGroup = new THREE.Group();
  recipGroup.position.set(0.82, 0, 0.06);
  recipGroup.rotation.y = -Math.PI / 2;
  recipGroup.add(
    makeChair(0.95),
    makeChild({
      gender: "girl",
      shirt: 0x5c738a,
      pants: 0xc45b7a,
      skin: 0x8d5524,
      hair: 0x1a1210,
      hairStyle: "puffs",
      blush: 0xb56b55
    }, 0.86)
  );
  root.add(recipGroup);

  // Same see-saw as the fairness task: two trays on posts, three bowls, green and red handles.
  const gameBoard = new THREE.Group();
  gameBoard.position.set(0, 0.62, 0);
  const baseBoard = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.02, 0.42), materials.birch);
  baseBoard.position.y = 0.01;
  baseBoard.receiveShadow = true;
  baseBoard.castShadow = true;
  gameBoard.add(baseBoard);

  function makeBowl(x, colorHex) {
    const bowl = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 28, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.42, side: THREE.DoubleSide })
    );
    bowl.scale.y = 0.6;
    bowl.position.set(x, 0.065, 0);
    bowl.castShadow = true;
    bowl.receiveShadow = true;
    return bowl;
  }
  const BOWL_X = { actor: -0.27, trash: 0, recip: 0.27 };
  const yellowBowl = makeBowl(BOWL_X.actor, 0xe3be42);
  const redBowl = makeBowl(BOWL_X.trash, 0xc94a3d);
  const blueBowl = makeBowl(BOWL_X.recip, 0x3f74b8);
  gameBoard.add(yellowBowl, redBowl, blueBowl);

  const PIVOT_L = { x: -0.135, y: 0.18 };
  const PIVOT_R = { x: 0.135, y: 0.18 };
  const TILT = 0.4;
  const COIN_Y = 0.011;

  function makeTray(pivot) {
    const tray = new THREE.Group();
    tray.position.set(pivot.x, pivot.y, 0);
    const plate = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, 0.008, 0.12),
      new THREE.MeshStandardMaterial({ color: 0xe9e4d6, roughness: 0.45 })
    );
    plate.castShadow = true;
    [0.06, -0.06].forEach(function (z) {
      const lip = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.012, 0.004), materials.silver);
      lip.position.set(0, 0.006, z);
      tray.add(lip);
    });
    tray.add(plate);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, pivot.y - 0.02, 12), materials.silver);
    post.position.set(pivot.x, 0.02 + (pivot.y - 0.02) / 2, -0.1);
    post.castShadow = true;
    const axle = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.11), materials.silver);
    axle.position.set(pivot.x, pivot.y, -0.05);
    gameBoard.add(post, axle, tray);
    return tray;
  }
  const trayL = makeTray(PIVOT_L);
  const trayR = makeTray(PIVOT_R);

  function makeHandle(z, colorHex) {
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.04, 0.03, 20), materials.walnut);
    foot.position.set(-0.45, 0.035, z);
    foot.castShadow = true;
    gameBoard.add(foot);
    const h = new THREE.Group();
    h.position.set(-0.45, 0.05, z);
    const stick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.013, 0.013, 0.22, 16),
      new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.38 })
    );
    stick.position.y = 0.11;
    stick.castShadow = true;
    const knob = new THREE.Mesh(
      new THREE.SphereGeometry(0.02, 14, 12),
      new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.38 })
    );
    knob.position.y = 0.225;
    h.add(stick, knob);
    gameBoard.add(h);
    return h;
  }
  const greenHandle = makeHandle(-0.075, 0x3b8c58);
  const redHandle = makeHandle(0.075, 0xc94a3d);
  root.add(gameBoard);

  const CANDY_COLORS = [0xe85d75, 0xf2a93b, 0xf4d348, 0x7c4f2b];
  const coins = [[], []];
  for (let i = 0; i < 4; i += 1) {
    [i, i + 1].forEach(function (colorIndex, side) {
      const c = makeCandy(CANDY_COLORS[colorIndex % CANDY_COLORS.length], 0.017);
      gameBoard.add(c);
      coins[side].push(c);
    });
  }

  let cond = "AI";
  let stepIndex = 0;
  let animStart = -1;
  let animKind = null;

  function trayCounts() {
    if (cond === "EQ") return [1, 1];
    if (cond === "DI") return [1, 4];
    return [4, 1];
  }

  function renderPose(kind, e) {
    const counts = trayCounts();
    let dir = 0;
    let pull = 0;
    let tiltP = 0;
    if (kind === "accept" || kind === "reject") {
      dir = kind === "accept" ? 1 : -1;
      pull = tiltEase(tiltClamp(e / 0.5));
      tiltP = tiltEase(tiltClamp((e - 0.45) / 0.7));
    }
    greenHandle.rotation.z = kind === "accept" ? pull * 0.55 : 0;
    redHandle.rotation.z = kind === "reject" ? pull * 0.55 : 0;
    actorChild.userData.leftArm.rotation.x = kind === "accept" ? -0.5 * pull : 0;
    actorChild.userData.rightArm.rotation.x = kind === "reject" ? -0.5 * pull : 0;

    const angL = dir * TILT * tiltP;
    const angR = -dir * TILT * tiltP;
    trayL.rotation.z = angL;
    trayR.rotation.z = angR;

    let idx = 0;
    [0, 1].forEach(function (side) {
      const pivot = side === 0 ? PIVOT_L : PIVOT_R;
      const ang = side === 0 ? angL : angR;
      const slots = TILT_SLOTS[counts[side]];
      coins[side].forEach(function (coin, i) {
        if (i >= counts[side]) {
          coin.visible = false;
          return;
        }
        const sx = slots[i][0];
        const sz = slots[i][1];
        let px = pivot.x + sx * Math.cos(ang) - COIN_Y * Math.sin(ang);
        let py = pivot.y + sx * Math.sin(ang) + COIN_Y * Math.cos(ang);
        let pz = sz;
        if (kind === "accept" || kind === "reject") {
          const s = tiltEase(tiltClamp((e - (1.1 + idx * 0.12)) / 0.6));
          if (s > 0) {
            let bowlX = BOWL_X.trash;
            let slot = TILT_BOWL_SLOTS[side * 4 + i];
            if (kind === "accept") {
              bowlX = side === 0 ? BOWL_X.actor : BOWL_X.recip;
              slot = TILT_BOWL_SLOTS[i];
            }
            px += (bowlX + slot[0] - px) * s;
            pz += (slot[1] - pz) * s;
            py = py + (0.03 - py) * s * s;
          }
        }
        coin.position.set(px, py, pz);
        coin.rotation.z = kind === "accept" || kind === "reject" ? ang * (1 - tiltClamp((e - 1.1) / 0.6)) : ang;
        coin.visible = true;
        idx += 1;
      });
    });
  }
  renderPose(null, 0);

  function playTilt(kind, nowSec) {
    animKind = kind;
    animStart = nowSec;
    renderPose(kind, 0);
  }

  inspectables.push(
    tagInspectable(
      greenHandle,
      "accept-handle",
      "Green handle (accept)",
      "Pulling the green handle tilts the trays outward into the actor's yellow bowl and the other child's blue bowl.",
      [-0.7, 1.15, 0.35],
      [-0.45, 0.78, -0.02],
      function (nowSec) { playTilt("accept", nowSec); }
    ),
    tagInspectable(
      redHandle,
      "reject-handle",
      "Red handle (reject)",
      "Pulling the red handle tilts the trays inward, and every treat slides into the center red bowl so neither child keeps any.",
      [-0.7, 1.15, 0.55],
      [-0.45, 0.78, 0.08],
      function (nowSec) { playTilt("reject", nowSec); }
    ),
    tagInspectable(
      gameBoard,
      "seesaw-bowls",
      "Pivoting trays and three bowls",
      "Two children sit face to face. Green accepts the treats into the two bowls. Red sends them to the center bowl, and neither child keeps them.",
      [0.2, 1.35, 1.15],
      [0, 0.78, 0]
    )
  );

  const steps = [
    {
      short: "1. Apparatus",
      title: "Two trays and three bowls",
      badge: "Green accepts · Red rejects",
      body: "Two children sit face to face. They learn how the handles work: if the child pulls the green handle, the treats go into both of their bowls. If the red handle is pulled, the platforms tilt in, and the treats go in the middle bowl and get discarded.",
      why: "Participants can either accept or reject different reward allocations.",
      camera: { pos: [1.05, 1.62, 1.35], look: [0, 0.72, 0] },
      condition: "EQ"
    },
    {
      short: "2. Practice",
      title: "One each, then one and none",
      badge: "1–1, then 1–0 and 0–1",
      body: "Practice starts with one treat for each child. Then, in either order, one for the actor and none for the other child, and none for the actor and one for the other child. The experimenter always places the other child's treats first. If the actor uses only one handle, they get one more one-each trial and are asked to show the handle they have not used.",
      why: "",
      camera: { pos: [0.95, 1.48, 1.15], look: [0, 0.7, 0] },
      condition: "EQ"
    },
    {
      short: "3. Four and one",
      title: "Some pairs: the actor would get 4",
      badge: "Assigned to one pair",
      body: "Each pair is assigned one kind of unequal trial. In one, the actor's tray has 4 treats and the other child's tray has 1. Equal trials of 1 and 1 are mixed in with those.",
      why: "This is known as advantageous inequity (AI), because the actor benefits from the unequal distribution.",
      camera: { pos: [0.95, 1.48, 1.15], look: [0, 0.7, 0] },
      condition: "AI"
    },
    {
      short: "4. One and four",
      title: "Other pairs: the actor would get 1",
      badge: "The other assigned split",
      body: "Other pairs see the opposite split: 1 treat for the actor and 4 for the other child, again mixed with trials of 1 and 1. A child sees only one of these two unequal splits.",
      why: "This is known as disadvantageous inequity (DAI), because the actor receives less than an equal split.",
      camera: { pos: [0.95, 1.48, 1.15], look: [0, 0.7, 0] },
      condition: "DI"
    }
  ];

  function resetPose() {
    animKind = null;
    animStart = -1;
    renderPose(null, 0);
  }

  function animDuration() {
    return animKind === "both" ? 7.2 : 3.4;
  }

  function poseAt(e) {
    if (animKind === "both") {
      if (e < 3.4) return renderPose("accept", e);
      if (e < 3.8) return renderPose(null, 0);
      return renderPose("reject", e - 3.8);
    }
    return renderPose(animKind, e);
  }

  return {
    ...STUDY_META_BY_ID["inequity-aversion"],
    tabTag: "Amir et al. (2023 · JEP:G)",
    eyebrow: "Tasks · Amir, Melnikoff, Warneken, … & McAuliffe (2023)",
    dataHref: "../studies/inequity-aversion/data/",
    paperHref: "../studies/inequity-aversion/files/Amir-et-al-2023-inequity-aversion.pdf",
    condLabel: "Offer type",
    conditions: [
      { value: "AI", label: "Advantageous (4–1 AI)" },
      { value: "DI", label: "Disadvantageous (1–4 DI)" }
    ],
    defaultCondition: "AI",
    iv: {
      name: "Inequity type (offer on the trays)",
      blurb: "Same Accept/Reject handles and bowls. Only the candy split between Actor and Recipient changes—watch the trays update when you switch.",
      mode: "levels",
      levels: [
        {
          value: "AI",
          title: "Advantageous (4–1)",
          detail: "Actor would get 4, Recipient 1. Rejecting costs you the larger share."
        },
        {
          value: "DI",
          title: "Disadvantageous (1–4)",
          detail: "Actor would get 1, Recipient 4. Rejecting blocks the peer’s larger share."
        }
      ]
    },
    playLabel: "Tilt the trays",
    clickTip: "Click the green or red handle",
    steps: steps,
    root: root,
    inspectables: inspectables,
    setCondition: function (val) {
      cond = val;
      resetPose();
    },
    setStep: function (idx) {
      stepIndex = idx;
      resetPose();
    },
    playAction: function (nowSec) {
      playTilt("both", nowSec);
    },
    resetAction: function () {
      resetPose();
    },
    update: function (t) {
      if (animStart < 0) return;
      const e = t - animStart;
      const dur = animDuration();
      poseAt(Math.min(e, dur));
      if (e >= dur) animStart = -1;
    }
  };
}
