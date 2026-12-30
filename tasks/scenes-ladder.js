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

  // The same worksheet also asks four comparisons with other families.
  const worksheet = new THREE.Group();
  worksheet.position.set(0.34, 0.626, 0.06);
  const sheetCanvas = document.createElement("canvas");
  sheetCanvas.width = 512;
  sheetCanvas.height = 640;
  const sheetCtx = sheetCanvas.getContext("2d");
  sheetCtx.fillStyle = "#f8f4ea";
  sheetCtx.fillRect(0, 0, 512, 640);
  sheetCtx.strokeStyle = "#d5c7ae";
  sheetCtx.lineWidth = 8;
  sheetCtx.strokeRect(10, 10, 492, 620);
  sheetCtx.fillStyle = "#2c261f";
  sheetCtx.font = "700 28px 'Source Sans 3', sans-serif";
  sheetCtx.fillText("Other families here", 36, 58);
  sheetCtx.font = "600 24px 'Source Sans 3', sans-serif";
  [
    "Is their house nicer, the same, or less nice?",
    "Do they have more, the same, or less food?",
    "Do they have more, the same, or less money?",
    "Do they have more, the same, or fewer things?"
  ].forEach(function (line, i) {
    const y = 120 + i * 120;
    sheetCtx.fillText(line, 36, y);
    ["Nicer / more", "The same", "Less"].forEach(function (choice, c) {
      const x = 48 + c * 150;
      sheetCtx.strokeStyle = "#8d8374";
      sheetCtx.lineWidth = 3;
      sheetCtx.strokeRect(x, y + 22, 22, 22);
      sheetCtx.fillStyle = "#2c261f";
      sheetCtx.font = "600 16px 'Source Sans 3', sans-serif";
      sheetCtx.fillText(choice, x + 30, y + 40);
      sheetCtx.font = "600 24px 'Source Sans 3', sans-serif";
    });
  });
  const sheetTex = new THREE.CanvasTexture(sheetCanvas);
  sheetTex.colorSpace = THREE.SRGBColorSpace;
  const sheetMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.34, 0.42),
    new THREE.MeshBasicMaterial({ map: sheetTex })
  );
  sheetMesh.rotation.x = -Math.PI / 2;
  worksheet.add(sheetMesh);
  root.add(worksheet);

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
      worksheet,
      "sci-worksheet",
      "Four questions about other families",
      "On the same worksheet, the child says whether other families have a nicer house, and more food, money, and things, or the same, or less.",
      [0.52, 1.28, 0.92],
      [0.34, 0.64, 0.06]
    )
  );

  const steps = [
    {
      short: "1. 10-Rung Ladder",
      title: "A ladder for the child's family",
      badge: "Top is the most · bottom is the least",
      body: "The experimenter walks through a picture of a 10-rung ladder. The top stands for families with the most money, the most schooling, and the jobs that bring the most respect. The bottom stands for the least. The child places their own family on one rung, compared with other families in the same country.",
      why: "The picture lets a child answer by pointing, without reading a numbered scale.",
      camera: { pos: [1.02, 2.16, 1.74], look: [-0.16, 0.78, -0.02] }
    },
    {
      short: "2. 4-Item SCI",
      title: "House, food, money, and things",
      badge: "Nicer, the same, or less",
      body: "On the same worksheet, the child answers four questions about other families in the same country. Is their house nicer, the same, or less nice? Do they have more, the same, or less food, money, and things?",
      why: "",
      camera: { pos: [1.12, 2.08, 1.62], look: [0.22, 0.62, 0.02] }
    }
  ];

  return {
    ...STUDY_META_BY_ID["subjective-social-status"],
    tabTag: "Amir et al. (2019 · PLOS ONE)",
    eyebrow: "Tasks · Amir, Valeggia, Srinivasan, Sugiyama, & Dunham (2019)",
    dataHref: "../studies/subjective-social-status/data/",
    paperHref: "../studies/subjective-social-status/files/Amir-et-al-2019-subjective-social-status.pdf",
    playLabel: "Place family on ladder",
    clickTip: "Click the ladder or the worksheet to inspect",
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
