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
 * 8. SUBJECTIVE SOCIAL STATUS (Amir et al., 2019, PLOS ONE)
 *    Modeled directly after Figure 1: 10-Rung MacArthur Ladder & 4-Item SCI
 * ========================================================================== */
function makeSciBoardTexture(activeTier) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 380;
  const ctx = c.getContext("2d");

  ctx.fillStyle = "#fdfbf6";
  ctx.fillRect(0, 0, 512, 380);
  ctx.strokeStyle = "#bfb4a0";
  ctx.lineWidth = 5;
  ctx.strokeRect(4, 4, 504, 372);

  ctx.fillStyle = "#1d1b18";
  ctx.font = "700 20px 'Source Sans 3', sans-serif";
  ctx.fillText("Compared with other families in my country:", 22, 36);
  ctx.font = "600 16px 'Source Sans 3', sans-serif";
  ctx.fillText("my family has…", 26, 58);

  const rows = [
    ["Nicer house", "Same house", "Less nice house"],
    ["More food", "Same food", "Less food"],
    ["More money", "Same money", "Less money"],
    ["More things", "Same things", "Less things"]
  ];
  rows.forEach(function (r, rIdx) {
    const y = 78 + rIdx * 72;
    r.forEach(function (label, cIdx) {
      const x = 24 + cIdx * 158;
      ctx.fillStyle = "#f5f1e8";
      ctx.strokeStyle = "#d3c9b7";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x, y, 146, 52, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#3f3b35";
      ctx.font = "500 15px 'Source Sans 3', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, x + 73, y + 26);
      ctx.textAlign = "left";
    });
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildLadderProcedure() {
  const root = new THREE.Group();
  const inspectables = [];

  const table = makeCompactTable(1.34, 0.94, 0.62);
  root.add(table);

  // Single-child ladder task: child's-eye view onto the MacArthur ladder & comparison board
  const childSeat = new THREE.Group();
  seatChildForPov(childSeat, 0.7);
  const ladderChild = makeChild({
    gender: "girl",
    shirt: 0x68a078,
    pants: 0x8b5a9e,
    skin: 0xc9926a,
    hair: 0x4a2f1c,
    hairStyle: "long",
    blush: 0xc47860
  }, 0.86);
  enableChildPov(ladderChild);
  childSeat.add(makeChair(0.95), ladderChild);
  root.add(childSeat);

  // LEFT: Sculptural 3D 10-Rung MacArthur Ladder standing on a wooden base (Figure 1: Rung 1 = Top, Rung 10 = Bottom!)
  const ladderGroup = new THREE.Group();
  ladderGroup.position.set(-0.28, 0.622, -0.02);
  ladderGroup.rotation.x = -0.14;

  const ped = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.024, 0.2), materials.walnut);
  ped.position.y = 0.012;
  ladderGroup.add(ped);

  [-0.105, 0.105].forEach(function (rx) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.66, 0.026), materials.birch);
    rail.position.set(rx, 0.34, 0);
    rail.castShadow = true;
    ladderGroup.add(rail);
  });

  const rungYs = [];
  for (let i = 0; i < 10; i += 1) {
    // i = 0 is bottom (worksheet 10), i = 9 is top (worksheet 1)!
    const ry = 0.07 + i * 0.058;
    rungYs.push(ry);
    const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.21, 14), materials.chairWood);
    rung.rotation.z = Math.PI / 2;
    rung.position.set(0, ry, 0);
    rung.castShadow = true;
    ladderGroup.add(rung);
  }

  // Glowing Family Status Token on the ladder!
  const marker = new THREE.Group();
  const markerDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.036, 0.02, 24),
    materials.terracottaPaint
  );
  markerDisc.rotation.x = Math.PI / 2;
  const markerRing = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.006, 10, 24), materials.coinGold);
  marker.add(markerDisc, markerRing);
  marker.position.set(0, rungYs[8], 0.024);
  ladderGroup.add(marker);
  root.add(ladderGroup);

  // RIGHT: Figure 1 Four-Item Social Comparison Index (SCI) Board (House, Food, Money, Things)
  const sciMat = new THREE.MeshStandardMaterial({
    map: makeSciBoardTexture("young"),
    roughness: 0.62
  });
  const sciStand = new THREE.Group();
  sciStand.position.set(0.26, 0.622, -0.02);
  const sciBoard = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.36, 0.018), [
    materials.walnut, materials.walnut, materials.walnut, materials.walnut, sciMat, materials.walnut
  ]);
  sciBoard.position.y = 0.2;
  sciBoard.rotation.x = -0.22;
  sciBoard.castShadow = true;
  sciStand.add(sciBoard);
  root.add(sciStand);

  let stepIndex = 0;
  let animStart = -1;
  let targetRungIdx = 5;

  inspectables.push(
    tagInspectable(
      ladderGroup,
      "macarthur-ladder",
      "10-Rung MacArthur Ladder (Figure 1)",
      "The top of the ladder stands for families with the most money, the most schooling, and the jobs that bring the most respect. The bottom stands for the least. The child places their own family compared with other families in the same country.",
      [-0.36, 1.38, 1.05],
      [-0.28, 0.92, -0.02],
      function () {
        targetRungIdx = (targetRungIdx + 3) % 10;
      }
    ),
    tagInspectable(
      sciStand,
      "sci-board",
      "Social Comparison Index (House · Food · Money · Things)",
      "Four questions: house, food, money, and things. For each one the child says their family has more, the same, or less than other families.",
      [0.34, 1.32, 0.98],
      [0.26, 0.82, -0.02]
    )
  );

  const steps = [
    {
      short: "1. 10-Rung Ladder",
      title: "A ladder for the child's family",
      badge: "Top is the most · bottom is the least",
      body: "The experimenter walks through a picture of a 10-rung ladder. The top stands for families with the most money, the most schooling, and the jobs that bring the most respect. The bottom stands for the least. The child places their own family on one rung, compared with other families in the same country.",
      why: "The picture lets a child answer by pointing, without reading a numbered scale.",
      camera: { pos: [-0.06, 1.14, 0.55], look: [-0.22, 0.86, -0.02] }
    },
    {
      short: "2. 4-Item SCI",
      title: "House, food, money, and things",
      badge: "Nicer, the same, or less",
      body: "On the same worksheet, the child answers four questions about other families in the same country. Is their house nicer, the same, or less nice? Do they have more, the same, or less food, money, and things?",
      why: "The experimenter reads each question out loud.",
      camera: { pos: [0.14, 1.12, 0.55], look: [0.22, 0.82, 0.02] }
    },
    {
      short: "3. Same worksheet",
      title: "The same ladder and the same four questions",
      badge: "Other families in the same country",
      body: "Every child, from age 4 to 18, gets this same worksheet. The ladder and the four questions do not change.",
      why: "The comparison is always with other families in the same country.",
      camera: { pos: [0.02, 1.14, 0.52], look: [-0.08, 0.9, -0.02] }
    }
  ];

  return {
    ...STUDY_META_BY_ID["subjective-social-status"],
    tabTag: "Amir et al. (2019 · PLOS ONE)",
    eyebrow: "Tasks · Amir, Valeggia, Srinivasan, Sugiyama, & Dunham (2019)",
    dataHref: "../studies/subjective-social-status/data/",
    paperHref: "../studies/subjective-social-status/files/Amir-et-al-2019-subjective-social-status.pdf",
    playLabel: "Place family on ladder",
    clickTip: "Click the 10-rung ladder or 4-item comparison board to inspect",
    steps: steps,
    root: root,
    inspectables: inspectables,
    setCondition: function () {},
    setStep: function (idx, nowSec) {
      stepIndex = idx;
      animStart = -1;
    },
    playAction: function (nowSec) {
      animStart = nowSec;
    },
    resetAction: function () {
      animStart = -1;
      targetRungIdx = 5;
    },
    update: function (t) {
      if (animStart >= 0) {
        const e = t - animStart;
        if (e <= 3.0) {
          const climbP = Math.min(1, e / 2.0);
          const ep = climbP * climbP * (3 - 2 * climbP);
          const curY = rungYs[0] + (rungYs[targetRungIdx] - rungYs[0]) * ep;
          marker.position.y = curY;
          marker.position.z = 0.024 + Math.sin(ep * Math.PI * 4) * 0.015;
        } else {
          animStart = -1;
        }
      } else {
        marker.position.y += (rungYs[targetRungIdx] - marker.position.y) * 0.14;
        marker.position.z = 0.024;
      }
      const s = 1 + Math.sin(t * 3.2) * 0.06;
      markerRing.scale.set(s, s, 1);
    }
  };
}
