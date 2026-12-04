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
 * 4. INEQUITY AVERSION & DDM (Amir et al., 2023, JEP: General)
 *    Modeled directly after Figure 1 (DDM) & Figure 2 (Inequity Game Apparatus)
 * ========================================================================== */
function drawDdmCanvas(ctx, cond, progress) {
  ctx.fillStyle = "rgba(253, 251, 246, 0.96)";
  ctx.fillRect(0, 0, 512, 300);
  ctx.strokeStyle = "#bfb4a0";
  ctx.lineWidth = 4;
  ctx.strokeRect(3, 3, 506, 294);

  // Upper boundary (Accept - green) & Lower boundary (Reject - red)
  ctx.strokeStyle = "#285c3f";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(64, 54);
  ctx.lineTo(476, 54);
  ctx.stroke();

  ctx.strokeStyle = "#c94a3d";
  ctx.beginPath();
  ctx.moveTo(64, 246);
  ctx.lineTo(476, 246);
  ctx.stroke();

  ctx.fillStyle = "#285c3f";
  ctx.font = "700 17px 'Source Sans 3', sans-serif";
  ctx.fillText("Upper boundary: ACCEPT (Green Handle)", 70, 38);
  ctx.fillStyle = "#c94a3d";
  ctx.fillText("Lower boundary: REJECT (Red Handle)", 70, 274);

  // Non-decision time t & starting bias z (Figure 1)
  ctx.strokeStyle = "rgba(28,26,23,0.28)";
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(128, 54);
  ctx.lineTo(128, 246);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = "#59534a";
  ctx.font = "600 14px 'Source Sans 3', sans-serif";
  ctx.fillText("t (non-decision)", 68, 168);
  ctx.fillText("z (bias)", 134, 144);
  ctx.fillText("a (threshold)", 400, 154);

  // Drift trajectory toward Reject boundary (steeper in DI 1-4 than AI 4-1)
  const pts = [
    [68, 148], [128, 148], [156, 162], [186, 152], [218, 178],
    [248, 170], [282, 198], [312, 190], [346, 222], [382, 246]
  ];
  const maxIdx = Math.max(1, Math.floor(progress * (pts.length - 1)));
  ctx.strokeStyle = cond === "DI" ? "#c94a3d" : "#285c3f";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i <= maxIdx; i += 1) {
    ctx.lineTo(pts[i][0], pts[i][1]);
  }
  ctx.stroke();

  const tip = pts[maxIdx];
  ctx.fillStyle = "#cf7a40";
  ctx.beginPath();
  ctx.arc(tip[0], tip[1], 7, 0, Math.PI * 2);
  ctx.fill();
}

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

  // Figure 2: Wooden Inequity Game Platform + 3 Colored Bowls + 2 Pivoting Seesaw Trays + Green & Red Handles
  const gameBoard = new THREE.Group();
  gameBoard.position.set(0, 0.622, 0.08);

  const baseBoard = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.02, 0.44), materials.birch);
  baseBoard.position.y = 0.01;
  baseBoard.receiveShadow = true;
  gameBoard.add(baseBoard);

  // Three bowls in a row across the front: Yellow (Actor left), Red (Discard center), Blue (Recipient right)
  function makeBowl(x, colorHex) {
    const bowl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.072, 0.052, 0.042, 24),
      new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.42 })
    );
    bowl.position.set(x, 0.04, 0.09);
    bowl.castShadow = true;
    return bowl;
  }
  const yellowBowl = makeBowl(-0.24, 0xe3be42);
  const redBowl = makeBowl(0, 0xc94a3d);
  const blueBowl = makeBowl(0.24, 0x3f74b8);
  gameBoard.add(yellowBowl, redBowl, blueBowl);

  // Two pivoting seesaw arms behind the bowls
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.15, 0.11, -0.05);
  const leftBeam = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.016, 0.04), materials.walnut);
  const leftTray = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.064, 0.016, 22), materials.trimWood);
  leftTray.position.set(-0.07, 0.014, 0.06);
  const leftCandies = new THREE.Group();
  leftTray.add(leftCandies);
  leftArmPivot.add(leftBeam, leftTray);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.15, 0.11, -0.05);
  const rightBeam = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.016, 0.04), materials.walnut);
  const rightTray = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.064, 0.016, 22), materials.trimWood);
  rightTray.position.set(0.07, 0.014, 0.06);
  const rightCandies = new THREE.Group();
  rightTray.add(rightCandies);
  rightArmPivot.add(rightBeam, rightTray);

  [-0.15, 0.15].forEach(function (px) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.11, 0.028), materials.walnut);
    post.position.set(px, 0.065, -0.05);
    gameBoard.add(post);
  });
  gameBoard.add(leftArmPivot, rightArmPivot);

  // Upright Green (Accept) & Red (Reject) Handles on the Actor's left side (Figure 2!)
  const handlesGroup = new THREE.Group();
  const greenHandle = new THREE.Group();
  greenHandle.position.set(-0.37, 0.02, -0.08);
  const ghStick = new THREE.Mesh(
    new THREE.CylinderGeometry(0.016, 0.016, 0.18, 16),
    new THREE.MeshStandardMaterial({ color: 0x3b8c58, roughness: 0.38 })
  );
  ghStick.position.y = 0.09;
  ghStick.castShadow = true;
  greenHandle.add(ghStick);

  const redHandle = new THREE.Group();
  redHandle.position.set(-0.37, 0.02, 0.08);
  const rhStick = new THREE.Mesh(
    new THREE.CylinderGeometry(0.016, 0.016, 0.18, 16),
    new THREE.MeshStandardMaterial({ color: 0xc94a3d, roughness: 0.38 })
  );
  rhStick.position.y = 0.09;
  rhStick.castShadow = true;
  redHandle.add(rhStick);

  handlesGroup.add(greenHandle, redHandle);
  gameBoard.add(handlesGroup);
  root.add(gameBoard);

  // Figure 1: Upright Drift-Diffusion Model (DDM) Visual Board behind the table
  const ddmCanvas = document.createElement("canvas");
  ddmCanvas.width = 512;
  ddmCanvas.height = 300;
  const ddmCtx = ddmCanvas.getContext("2d");
  drawDdmCanvas(ddmCtx, "AI", 1);
  const ddmTex = new THREE.CanvasTexture(ddmCanvas);
  ddmTex.colorSpace = THREE.SRGBColorSpace;

  const ddmBoard = new THREE.Group();
  ddmBoard.position.set(0, 1.06, -0.34);
  const ddmFrame = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.5, 0.022), materials.walnut);
  const ddmScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.8, 0.46),
    new THREE.MeshBasicMaterial({ map: ddmTex })
  );
  ddmScreen.position.z = 0.013;
  ddmBoard.add(ddmFrame, ddmScreen);
  ddmBoard.userData.thumbHide = true;
  root.add(ddmBoard);

  let cond = "AI";
  let stepIndex = 0;
  let animStart = -1;

  function populateTrays() {
    leftCandies.clear();
    rightCandies.clear();
    const actorCount = cond === "EQ" ? 1 : cond === "AI" ? 4 : 1;
    const recipCount = cond === "EQ" ? 1 : cond === "AI" ? 1 : 4;
    for (let i = 0; i < actorCount; i += 1) {
      const c = makeCandy(0x7c4f2b, 0.015);
      c.position.set(((i % 2) - 0.5) * 0.032, 0.016, (Math.floor(i / 2) - 0.5) * 0.032);
      leftCandies.add(c);
    }
    for (let i = 0; i < recipCount; i += 1) {
      const c = makeCandy(0x7c4f2b, 0.015);
      c.position.set(((i % 2) - 0.5) * 0.032, 0.016, (Math.floor(i / 2) - 0.5) * 0.032);
      rightCandies.add(c);
    }
  }
  populateTrays();

  inspectables.push(
    tagInspectable(
      handlesGroup,
      "accept-reject-handles",
      "Green (Accept) & Red (Reject) Upright Levers (Figure 2)",
      "Pulling the Green handle tilts the trays outward into the Actor's yellow bowl and Recipient's blue bowl. Pulling the Red handle dumps all candies into the center red discard bowl so neither child gets any.",
      [-0.52, 1.38, 1.15],
      [-0.32, 0.72, 0.08],
      function (nowSec) { animStart = nowSec; }
    ),
    tagInspectable(
      ddmBoard,
      "ddm-board",
      "Drift-Diffusion Model (DDM) Parameters (Figure 1)",
      "The board traces the pull: a short wait, then the decision moving toward reject or accept.",
      [0, 1.32, 1.08],
      [0, 1.04, -0.34]
    ),
    tagInspectable(
      gameBoard,
      "seesaw-bowls",
      "Pivoting Seesaw Trays & Three Outcome Bowls",
      "Two children sit face to face. A stick rests on the trays until the experimenter lifts it. Green accepts the food into the two bowls. Red sends it to the center bowl, and neither child keeps it. Accepted food is moved to side bowls.",
      [0.12, 1.48, 1.25],
      [0, 0.68, 0.08]
    )
  );

  const steps = [
    {
      short: "1. Apparatus",
      title: "Two trays and three bowls",
      badge: "Green accepts · Red rejects",
      body: "Two children sit face to face. They do not touch the trays while the food is placed, they do not talk, and they wait until the end to eat. A stick rests across the trays. The child may pull a handle only after the experimenter lifts the stick. Green tips the food into the two bowls. Red drops it into the center, and nobody keeps it. Food that is kept is moved to side bowls.",
      why: "The experimenter shows both handles before any choice: green, the treats fall into the bowls; red, they drop into the middle.",
      camera: { pos: [1.25, 2.7, 1.65], look: [0, 0.78, 0] },
      condition: "EQ"
    },
    {
      short: "2. Practice",
      title: "One each, then one and none",
      badge: "1–1, then 1–0 and 0–1",
      body: "Practice starts with one treat for each child. Then, in either order, one for the actor and none for the other child, and none for the actor and one for the other child. The experimenter always places the other child's treats first. If the actor uses only one handle, they get one more one-each trial and are asked to show the handle they have not used.",
      why: "These three trials are real treats, and they teach both handles.",
      camera: { pos: [1.35, 2.6, 1.45], look: [0, 0.72, 0.04] },
      condition: "EQ"
    },
    {
      short: "3. Four and one",
      title: "Some pairs: the actor would get 4",
      badge: "Assigned to one pair",
      body: "Each pair is assigned one kind of unequal trial. In this one, the actor's tray has 4 treats and the other child's tray has 1. Equal trials of 1 and 1 are mixed in with those.",
      why: "Rejecting 4 and 1 costs the actor their own larger share, and the other child gets nothing either.",
      camera: { pos: [1.35, 2.6, 1.45], look: [0, 0.72, 0.04] },
      condition: "AI"
    },
    {
      short: "4. One and four",
      title: "Other pairs: the actor would get 1",
      badge: "The other assigned split",
      body: "Other pairs see the opposite split: 1 treat for the actor and 4 for the other child, again mixed with trials of 1 and 1. A child sees only one of these two unequal splits.",
      why: "The handles, the stick, and the bowls stay the same. Only the numbers on the trays change.",
      camera: { pos: [1.35, 2.6, 1.45], look: [0, 0.72, 0.04] },
      condition: "DI"
    },
    {
      short: "5. The blocks",
      title: "Equal trials are mixed in",
      badge: "12 trials, or 16",
      body: "In India and Peru, children do a block of 6 equal trials and a block of 6 unequal trials, in either order. At the other sites, children do 16 trials: eight with a higher-value food and eight with a lower-value food, and within each of those, four equal and four unequal.",
      why: "Pull the red handle to see a rejection: both trays empty into the center bowl.",
      camera: { pos: [1.15, 2.7, 1.55], look: [0, 0.86, -0.06] },
      autoPlay: true,
      condition: "DI"
    }
  ];

  function resetPose() {
    leftArmPivot.rotation.z = 0;
    rightArmPivot.rotation.z = 0;
    redHandle.rotation.z = 0;
    greenHandle.rotation.z = 0;
    populateTrays();
    drawDdmCanvas(ddmCtx, cond, 1);
    ddmTex.needsUpdate = true;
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
    playLabel: "Pull lever & trace DDM",
    clickTip: "Click the Green/Red handles, seesaw bowls, or DDM board to inspect",
    steps: steps,
    root: root,
    inspectables: inspectables,
    setCondition: function (val, nowSec) {
      cond = val;
      resetPose();
      animStart = nowSec;
    },
    setStep: function (idx, nowSec) {
      stepIndex = idx;
      animStart = -1;
      resetPose();
      if (steps[idx].autoPlay) animStart = nowSec;
    },
    playAction: function (nowSec) {
      animStart = nowSec;
    },
    resetAction: function () {
      animStart = -1;
      resetPose();
    },
    update: function (t) {
      if (animStart >= 0) {
        const e = t - animStart;
        if (e <= 4.4) {
          const ddmP = Math.min(1, e / 2.2);
          drawDdmCanvas(ddmCtx, cond, ddmP);
          ddmTex.needsUpdate = true;
          if (e >= 2.1) {
            const pullP = Math.min(1, (e - 2.1) / 0.8);
            redHandle.rotation.z = pullP * 0.42;
            actorChild.userData.rightArm.rotation.x = -Math.sin(pullP * Math.PI) * 0.42;
            // Tilt seesaw arms inward so candies dump into center Red discard bowl!
            leftArmPivot.rotation.z = -pullP * 0.34;
            rightArmPivot.rotation.z = pullP * 0.34;
          }
        } else {
          animStart = -1;
          resetPose();
        }
      }
    }
  };
}
