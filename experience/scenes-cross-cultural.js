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

function makeScratchSheet(damaged = false) {
  const c = document.createElement("canvas");
  c.width = 160;
  c.height = 200;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#22201d";
  ctx.fillRect(0, 0, 160, 200);
  const grad = ctx.createLinearGradient(0, 0, 160, 200);
  grad.addColorStop(0, "#f27a66");
  grad.addColorStop(0.35, "#f5d052");
  grad.addColorStop(0.7, "#5bc489");
  grad.addColorStop(1, "#5ca0e6");
  ctx.strokeStyle = grad;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(80, 95, 42, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(80 + Math.cos(a) * 48, 95 + Math.sin(a) * 48);
    ctx.lineTo(80 + Math.cos(a) * 66, 95 + Math.sin(a) * 66);
    ctx.stroke();
  }
  if (damaged) {
    ctx.strokeStyle = "#e04838";
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(22, 30);
    ctx.lineTo(138, 172);
    ctx.moveTo(135, 35);
    ctx.lineTo(25, 165);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 });
  const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.004, 0.14), [
    materials.creamMat, materials.creamMat, mat, materials.creamMat, materials.creamMat, materials.creamMat
  ]);
  sheet.castShadow = true;
  return sheet;
}

/* ============================================================================
 * 5. COOPERATIVE BEHAVIORS ACROSS 5 SOCIETIES (Amir et al., 2025, Science Advances)
 *    Modeled directly after Figure 1A–D: Fairness, Trust, Forgiveness & Honesty
 * ========================================================================== */
export function buildCoopBatteryProcedure() {
  const root = new THREE.Group();
  const inspectables = [];

  const table = makeCompactTable(1.48, 1.04, 0.62);
  root.add(table);

  // Single-child battery: frame from the participant's eyes looking onto all four stations
  const childSeat = new THREE.Group();
  seatChildForPov(childSeat, 0.72);
  const coopChild = makeChild({
    gender: "girl",
    shirt: 0xc45b7a,
    pants: 0x6b4a8a,
    skin: 0x6b3f2a,
    hair: 0x1a1210,
    hairStyle: "puffs",
    blush: 0xa85a45
  }, 0.86);
  enableChildPov(coopChild);
  childSeat.add(makeChair(0.95), coopChild);
  root.add(childSeat);

  // Station A (front-left): Fairness Inequity Game mini-apparatus (4-1 candies + Green/Red handles)
  const stationA = new THREE.Group();
  stationA.position.set(-0.42, 0.624, 0.16);
  const baseA = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.014, 0.28), materials.birch);
  const trayActor = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.016, 20), materials.trimWood);
  trayActor.position.set(-0.08, 0.02, 0);
  for (let i = 0; i < 4; i += 1) {
    const c = makeCandy(0xe05a6d, 0.013);
    c.position.set(((i % 2) - 0.5) * 0.025, 0.015, (Math.floor(i / 2) - 0.5) * 0.025);
    trayActor.add(c);
  }
  const trayRecip = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.016, 20), materials.trimWood);
  trayRecip.position.set(0.09, 0.02, 0);
  const singleC = makeCandy(0xe05a6d, 0.013);
  singleC.position.y = 0.015;
  trayRecip.add(singleC);
  const hGreen = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.11, 14), new THREE.MeshStandardMaterial({ color: 0x3b8c58 }));
  hGreen.position.set(-0.17, 0.06, 0.06);
  const hRed = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.11, 14), new THREE.MeshStandardMaterial({ color: 0xc94a3d }));
  hRed.position.set(-0.17, 0.06, -0.06);
  stationA.add(baseA, trayActor, trayRecip, hGreen, hRed);
  root.add(stationA);

  // Station B (back-left): Trust Apparatus (yellow 2-candy dish, far blue 6-candy dish, joined white+red rod)
  const stationB = new THREE.Group();
  stationB.position.set(-0.42, 0.624, -0.22);
  const baseB = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.016, 0.24), materials.birch);
  const divB = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.05, 0.012), materials.walnut);
  divB.position.y = 0.028;
  const plexB = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.006, 0.22), materials.glass);
  plexB.position.y = 0.055;
  const yDish = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.018, 0.065), new THREE.MeshStandardMaterial({ color: 0xd8c948 }));
  yDish.position.set(-0.08, 0.018, 0.055);
  const bDish = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.018, 0.075), new THREE.MeshStandardMaterial({ color: 0x3f74b8 }));
  bDish.position.set(0.14, 0.018, -0.055);
  const longRod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.34, 12), materials.creamMat);
  longRod.rotation.z = Math.PI / 2;
  longRod.position.set(-0.12, 0.032, -0.055);
  const redMid = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.05, 14), new THREE.MeshStandardMaterial({ color: 0xd63b2f }));
  redMid.rotation.z = Math.PI / 2;
  redMid.position.set(-0.12, 0.032, -0.055);
  stationB.add(baseB, divB, plexB, yDish, bDish, longRod, redMid);
  root.add(stationB);

  // Station C (back-right): Forgiveness 5 Scratch-Art Sheets + Return Envelope
  const stationC = new THREE.Group();
  stationC.position.set(0.42, 0.624, -0.22);
  const sheetsC = [];
  for (let i = 0; i < 5; i += 1) {
    const sh = makeScratchSheet(false);
    sh.scale.setScalar(0.8);
    sh.position.set(-0.12 + i * 0.04, 0.006 + i * 0.003, 0);
    sh.rotation.y = (i - 2) * 0.08;
    stationC.add(sh);
    sheetsC.push(sh);
  }
  const envC = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.012, 0.17), new THREE.MeshStandardMaterial({ color: 0xdfc496, roughness: 0.8 }));
  envC.position.set(0.14, 0.01, 0);
  stationC.add(envC);
  // Discard bin (shown only in the single-task Forgiveness view)
  const binC = new THREE.Group();
  binC.position.set(0.28, 0, 0.0);
  const binShell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.052, 0.042, 0.1, 22, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x8d9399, roughness: 0.45, metalness: 0.45, side: THREE.DoubleSide })
  );
  binShell.position.y = 0.05;
  binShell.castShadow = true;
  const binFloorC = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.006, 22), materials.charcoal);
  binFloorC.position.y = 0.004;
  const binRimC = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.004, 8, 22), materials.silver);
  binRimC.rotation.x = Math.PI / 2;
  binRimC.position.y = 0.1;
  binC.add(binShell, binFloorC, binRimC);
  binC.visible = false;
  stationC.add(binC);
  root.add(stationC);

  // Station D (front-right): Honesty 4-Candy Surplus Box (lid hinges open to reveal 4 candies instead of 1!)
  const stationD = new THREE.Group();
  stationD.position.set(0.42, 0.624, 0.16);
  const hBoxBase = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.18), materials.walnut);
  hBoxBase.position.y = 0.04;
  hBoxBase.castShadow = true;
  const hLidPivot = new THREE.Group();
  hLidPivot.position.set(0, 0.082, -0.09);
  const hLid = new THREE.Mesh(new THREE.BoxGeometry(0.226, 0.016, 0.186), materials.sagePaint);
  hLid.position.set(0, 0, 0.09);
  hLidPivot.add(hLid);
  const surplusCandies = new THREE.Group();
  for (let i = 0; i < 4; i += 1) {
    const c = makeCandy(i === 0 ? 0x5aa276 : 0xf0a83a, 0.016);
    c.position.set(((i % 2) - 0.5) * 0.055, 0.086, (Math.floor(i / 2) - 0.5) * 0.05);
    surplusCandies.add(c);
  }
  const returnBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.048, 0.032, 22), materials.birch);
  returnBowl.position.set(-0.18, 0.02, 0);
  stationD.add(hBoxBase, hLidPivot, surplusCandies, returnBowl);
  root.add(stationD);

  // Highlight ring moving across the 4 stations
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.25, 0.28, 44),
    new THREE.MeshBasicMaterial({ color: 0x285c3f, side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(-0.42, 0.625, 0.16);
  ring.userData.thumbHide = true;
  root.add(ring);

  let cond = "partner";
  let stepIndex = 0;
  let animStart = -1;

  inspectables.push(
    tagInspectable(
      stationA,
      "battery-fairness",
      "Task A: Fairness (Inequity Game, 4–1 & 4–0)",
      "Measures advantageous inequity aversion across 5 unequal trials (four 4–1 AI and one 4–0 XAI) plus 2 equal trials via green (accept) and red (reject) handles.",
      [-0.45, 1.38, 1.02],
      [-0.42, 0.65, 0.16]
    ),
    tagInspectable(
      stationB,
      "battery-trust",
      "Task B: Trustworthiness (Two-Channel Apparatus)",
      "Measures how many of 6 candies (0–6) children return after a partner forfeits their short tool so the actor can assemble the long hooked rod.",
      [-0.45, 1.38, 0.68],
      [-0.42, 0.65, -0.22]
    ),
    tagInspectable(
      stationC,
      "battery-forgiveness",
      "Task C: Forgiveness (5 Scratch-Art Sheets)",
      "After an accidental drawing mishap, children decide privately how many of 5 peer scratch-art sheets to return in the envelope versus discard.",
      [0.45, 1.38, 0.68],
      [0.42, 0.65, -0.22]
    ),
    tagInspectable(
      stationD,
      "battery-honesty",
      "Task D: Unobserved Honesty (4-Candy Surplus Box)",
      "Children are told their prize box holds 1 candy, but opening it privately reveals 4 candies—testing whether they spontaneously return the 3 surplus candies.",
      [0.45, 1.38, 1.02],
      [0.42, 0.65, 0.16],
      function (nowSec) { animStart = nowSec; }
    )
  );

  const stationTargets = [
    [-0.42, 0.16],
    [-0.42, -0.22],
    [0.42, -0.22],
    [0.42, 0.16]
  ];

  const allSteps = [
    {
      short: "1. Battery Overview",
      title: "Four-task cross-cultural cooperation battery (Figure 1)",
      badge: "N = 413 children · Ecuador, Peru, Uganda, Canada & USA",
      body: "The finding: fairness, trustworthiness, forgiveness, and honesty vary across five societies yet converge toward local norms in middle childhood—with three strategy profiles. Each child completed all four tasks (counterbalanced) plus peer and adult norm surveys so those patterns can be measured within the same individuals.",
      why: "Leading with norm convergence and strategy profiles frames why a multi-domain battery beats treating prosociality as one trait.",
      camera: { pos: [0.0, 1.74, 1.34], look: [0, 0.6, 0.0] },
      station: 0
    },
    {
      short: "2. Fairness & Trust",
      title: "Resource allocation & reciprocal trust (Tasks A & B)",
      badge: "Diverges across societies in middle childhood",
      body: "In Tasks A & B, children weigh payoff maximization against costly fairness (rejecting 4–1 windfalls) and reciprocal trustworthiness (returning candies when entrusted with a partner's tool).",
      why: "Cross-cultural variation emerged most strongly on costly fairness and honesty, tracking local community norms.",
      camera: childPov.left,
      station: 1
    },
    {
      short: "3. Forgive & Honesty",
      title: "Interpersonal repair & unobserved honesty (Tasks C & D)",
      badge: "Click 'Animate 4-task battery' to see all 4 apparatuses operate",
      body: "In Task C, children return 0–5 scratch sheets after an accidental harm; in Task D, children open a box supposed to contain 1 candy, discover 4 inside, and decide privately whether to return the 3 extras.",
      why: "Latent profile analysis revealed three overarching strategies: payoff maximization, generic cooperation, and partner-contingent cooperation.",
      camera: childPov.right,
      station: 3,
      autoPlay: true
    }
  ];

  /* ---- Single-task views: one apparatus at a time, centered on the table ---- */
  const soloCam = {
    overview: { pos: [0.0, 1.32, 0.92], look: [0, 0.62, 0.0] },
    close: { pos: [0.05, 1.1, 0.68], look: [0, 0.62, 0.0] },
    angle: { pos: [-0.3, 1.12, 0.66], look: [0, 0.62, 0.0] }
  };

  function soloStep(station, short, title, badge, body, why, camera, extra) {
    return Object.assign(
      { short: short, title: title, badge: badge, body: body, why: why, camera: camera, station: station },
      extra || {}
    );
  }

  const views = {
    all: {
      id: "all",
      station: null,
      label: "Four-task battery",
      tag: "All four tasks",
      steps: allSteps,
      animOffset: 0,
      animEnd: 5.2,
      playLabel: "Animate 4-task battery",
      clickTip: "Click any of the 4 apparatuses on the table to inspect"
    },
    fairness: {
      id: "fairness",
      station: 0,
      label: "Fairness",
      tag: "Task A",
      animOffset: 0,
      animEnd: 1.8,
      playLabel: "Animate fairness task",
      clickTip: "Click the Inequity Game board to inspect it",
      steps: [
        soloStep(
          0,
          "1. The board",
          "Task A: Fairness (Inequity Game)",
          "Accept or reject the split",
          "A wooden board holds two trays, one for the actor and one for the recipient. Candies are divided unequally between them, and a green handle (accept) and a red handle (reject) stand at the side.",
          "Rejecting an advantageous split costs the child their own windfall, so it measures a willingness to pay for fairness.",
          soloCam.overview
        ),
        soloStep(
          0,
          "2. The trials",
          "Five unequal trials and two equal trials",
          "4–1 and 4–0 splits",
          "Children see four 4–1 splits (advantageous inequity) and one 4–0 split, plus two equal trials. The actor's tray holds four candies; the recipient's holds one or none.",
          "A mix of unequal and equal trials shows when children give up their own candies for fairness.",
          soloCam.close
        ),
        soloStep(
          0,
          "3. Reject",
          "Pulling the red handle rejects the split",
          "Press play to watch a rejection",
          "Press play and the red handle tips to reject the 4–1 split. Fairness is one of four cooperative behaviors—alongside trust, forgiveness, and honesty—compared across five societies.",
          "Every child does the same board, so differences in how often they reject can be compared across communities.",
          soloCam.angle,
          { autoPlay: true }
        )
      ]
    },
    trust: {
      id: "trust",
      station: 1,
      label: "Trust",
      tag: "Task B",
      animOffset: 1.2,
      animEnd: 3.0,
      playLabel: "Animate trust task",
      clickTip: "Click the Trust Apparatus to inspect it",
      steps: [
        soloStep(
          1,
          "1. Two channels",
          "Task B: Trustworthiness (Two-Channel Apparatus)",
          "A shared tool, two dishes",
          "A wooden tray has two channels. A yellow dish with 2 candies sits close by, and a blue dish with 6 candies sits at the far end, out of reach without a long hooked rod.",
          "The far dish can only be reached if two partners combine their tool pieces.",
          soloCam.overview
        ),
        soloStep(
          1,
          "2. The long tool",
          "A partner gives up their short tool",
          "Assemble the long hooked rod",
          "A partner forfeits their short tool piece so the actor can join it to their own and assemble the long hooked rod (white with a red joint), then use it to retrieve the 6-candy dish.",
          "The partner pays a cost to help, which sets up the child's choice about how much to give back.",
          soloCam.close
        ),
        soloStep(
          1,
          "3. Return candies",
          "How many of the 6 candies come back?",
          "Press play to see the dish pulled in",
          "After the actor retrieves the blue dish, the child decides how many of the 6 candies (0–6) to return to the partner who gave up their tool.",
          "Giving back after being helped is a behavioral measure of trustworthiness.",
          soloCam.angle,
          { autoPlay: true }
        )
      ]
    },
    forgiveness: {
      id: "forgiveness",
      station: 2,
      label: "Forgiveness",
      tag: "Task C",
      animOffset: 2.5,
      animEnd: 4.7,
      playLabel: "Animate forgiveness task",
      clickTip: "Click the scratch-art sheets, envelope, or bin to inspect",
      steps: [
        soloStep(
          2,
          "1. The sheets",
          "Task C: Forgiveness (5 Scratch-Art Sheets)",
          "Return or discard each drawing",
          "Five scratch-art sheets from a peer sit beside a return envelope and a discard bin. Earlier, that peer accidentally ruined the child's own drawing.",
          "Because the harm was an accident, how many sheets the child returns shows how forgiving they are.",
          soloCam.overview
        ),
        soloStep(
          2,
          "2. A private choice",
          "Return in the envelope or discard",
          "0–5 sheets returned",
          "The child decides privately how many of the five sheets to return in the envelope and how many to discard in the bin.",
          "Deciding in private removes pressure to look forgiving for an audience.",
          soloCam.close
        ),
        soloStep(
          2,
          "3. Return",
          "Sheets slide into the return envelope",
          "Press play to watch sheets returned",
          "Press play to see sheets slide toward the envelope (four in this example). Returning more sheets means being more forgiving.",
          "Returning sheets repairs the relationship after an accident instead of punishing it.",
          soloCam.angle,
          { autoPlay: true }
        )
      ]
    },
    honesty: {
      id: "honesty",
      station: 3,
      label: "Honesty",
      tag: "Task D",
      animOffset: 3.6,
      animEnd: 5.2,
      playLabel: "Animate honesty task",
      clickTip: "Click the surplus box to inspect it",
      steps: [
        soloStep(
          3,
          "1. The box",
          "Task D: Unobserved Honesty (4-Candy Surplus Box)",
          "The child expects one candy",
          "The child is told the closed box holds one candy as their prize. A bowl beside it is where extra candies could be returned.",
          "The child's expectation (1 candy) is compared with what is actually inside (4).",
          soloCam.overview,
          { lidOpen: false }
        ),
        soloStep(
          3,
          "2. The surprise",
          "Opening the box reveals four candies",
          "Reality: 4 candies",
          "Opened privately, the box holds four candies instead of one—three more than the child was told to expect.",
          "Nobody is watching, so any return is spontaneous honesty rather than a response to an observer.",
          soloCam.close,
          { lidOpen: true }
        ),
        soloStep(
          3,
          "3. Return the extras",
          "Return the 3 extra candies?",
          "Press play to open the lid",
          "The child decides privately whether to return the three surplus candies—an unobserved test of honesty.",
          "Whether children return a windfall they were never meant to have shows honesty when no one is checking.",
          soloCam.angle,
          { lidOpen: true, autoPlay: true }
        )
      ]
    }
  };
  const viewOrder = ["all", "fairness", "trust", "forgiveness", "honesty"];
  let view = views.all;

  const stationList = [stationA, stationB, stationC, stationD];
  const baseLayout = stationList.map(function (g) {
    return { pos: g.position.clone(), scale: g.scale.x };
  });
  // Where each apparatus sits (and how large it is) when shown alone
  const soloLayout = [
    { pos: [0.0, 0.624, 0.0], scale: 1.35 },
    { pos: [0.0, 0.624, 0.0], scale: 1.3 },
    { pos: [-0.11, 0.624, 0.0], scale: 1.4 },
    { pos: [0.09, 0.624, 0.0], scale: 1.4 }
  ];
  const inspBase = inspectables.map(function (entry) {
    return { p: entry.focusPos, l: entry.focusLook };
  });

  function layoutView() {
    const solo = view.id !== "all";
    stationList.forEach(function (g, i) {
      if (!solo) {
        g.visible = true;
        g.position.copy(baseLayout[i].pos);
        g.scale.setScalar(baseLayout[i].scale);
      } else if (i === view.station) {
        g.visible = true;
        g.position.set(soloLayout[i].pos[0], soloLayout[i].pos[1], soloLayout[i].pos[2]);
        g.scale.setScalar(soloLayout[i].scale);
      } else {
        g.visible = false;
      }
    });
    binC.visible = view.id === "forgiveness";
    ring.visible = !solo;
    inspectables.forEach(function (entry, i) {
      if (!solo) {
        entry.focusPos = inspBase[i].p;
        entry.focusLook = inspBase[i].l;
      } else if (i === view.station) {
        entry.focusPos = [0.05, 1.1, 0.68];
        entry.focusLook = [0, 0.62, 0.0];
      }
    });
  }

  function resetPieces() {
    hRed.rotation.z = 0;
    hGreen.rotation.z = 0;
    bDish.position.x = 0.14;
    sheetsC.forEach(function (sh, idx) {
      sh.position.x = -0.12 + idx * 0.04;
    });
  }

  function applyPose() {
    const st = api.steps[stepIndex] || api.steps[0];
    const tgt = stationTargets[st.station || 0];
    ring.position.set(tgt[0], 0.625, tgt[1]);
    if (view.id === "all") {
      hLidPivot.rotation.x = stepIndex === 2 ? -0.95 : -0.35;
      surplusCandies.visible = true;
    } else if (view.id === "honesty") {
      const open = Boolean(st.lidOpen);
      hLidPivot.rotation.x = open ? -0.95 : 0;
      surplusCandies.visible = open;
    } else {
      hLidPivot.rotation.x = -0.35;
      surplusCandies.visible = true;
    }
  }

  const api = {
    ...STUDY_META_BY_ID["cooperative-behaviors"],
    tabTag: "Amir et al. (2025 · Sci Adv)",
    eyebrow: "Tasks · Amir, Ahl, Jordan, … & McAuliffe (2025)",
    dataHref: "../studies/cooperative-behaviors/data/",
    paperHref: "../studies/cooperative-behaviors/files/Amir-et-al-cooperative-behaviors.pdf",
    condLabel: "Societies & age",
    conditions: [
      { value: "partner", label: "Partner-Contingent / Norm-Aligned" },
      { value: "maximizer", label: "Payoff-Maximizing Strategy" }
    ],
    defaultCondition: "partner",
    iv: {
      name: "Society and age (between participants)",
      blurb: "The four apparatuses—shown together on one table or one task at a time—are held constant. The paper’s design compares children and adults across five diverse societies; latent strategy profiles (e.g., partner-contingent vs. payoff-maximizing) are measured outcomes, not toggled task conditions.",
      mode: "note",
      note: "<strong>Independent variables:</strong> society (India, Uganda, U.S., and two Shuar communities) and age. <strong>Held constant:</strong> the inequity, trust, dictator, and resource-sharing apparatuses shown here. Strategy labels in the paper describe emergent choice patterns—not alternate versions of this battery."
    },
    playLabel: views.all.playLabel,
    clickTip: views.all.clickTip,
    steps: allSteps,
    taskViews: viewOrder.map(function (id) {
      return { id: id, label: views[id].label, tag: views[id].tag };
    }),
    defaultTaskView: "all",
    root: root,
    inspectables: inspectables,
    getTaskView: function () {
      return view.id;
    },
    setTaskView: function (id) {
      view = views[id] || views.all;
      api.steps = view.steps;
      api.playLabel = view.playLabel;
      api.clickTip = view.clickTip;
      stepIndex = 0;
      animStart = -1;
      layoutView();
      resetPieces();
      applyPose();
    },
    setCondition: function (val, nowSec) {
      cond = val;
      animStart = nowSec;
    },
    setStep: function (idx, nowSec) {
      stepIndex = idx;
      animStart = -1;
      resetPieces();
      applyPose();
      if (api.steps[idx] && api.steps[idx].autoPlay) animStart = nowSec;
    },
    playAction: function (nowSec) {
      animStart = nowSec;
    },
    resetAction: function () {
      animStart = -1;
      resetPieces();
      applyPose();
    },
    update: function (t) {
      const pulse = 1 + Math.sin(t * 3.2) * 0.04;
      ring.scale.set(pulse, pulse, 1);
      ring.visible = view.id === "all";

      if (animStart >= 0) {
        // Single-task views start partway into the shared timeline so each task animates on its own
        const e = t - animStart + view.animOffset;
        if (e <= view.animEnd) {
          if (view.id === "all") {
            const stIdx = Math.min(3, Math.floor((e / 5.2) * 4));
            ring.position.set(stationTargets[stIdx][0], 0.625, stationTargets[stIdx][1]);
          }
          hRed.rotation.z = cond === "partner" ? Math.sin(Math.min(1, e / 1.2) * Math.PI) * 0.35 : 0;
          hGreen.rotation.z = cond === "maximizer" ? Math.sin(Math.min(1, e / 1.2) * Math.PI) * 0.35 : 0;
          bDish.position.x = 0.14 - Math.sin(Math.min(1, Math.max(0, (e - 1.2) / 1.3)) * Math.PI) * 0.2;
          sheetsC.forEach(function (sh, idx) {
            if (e > 2.5 && idx < (cond === "partner" ? 4 : 2)) {
              const p = Math.min(1, (e - 2.5) / 1.1);
              sh.position.x = (-0.12 + idx * 0.04) * (1 - p) + 0.14 * p;
            }
          });
          if (e > 3.6) {
            const p = Math.min(1, (e - 3.6) / 0.9);
            hLidPivot.rotation.x = -1.05 * p;
            if (view.id === "honesty") surplusCandies.visible = p > 0.15;
          }
        } else {
          animStart = -1;
          bDish.position.x = 0.14;
          sheetsC.forEach(function (sh, idx) {
            sh.position.x = -0.12 + idx * 0.04;
          });
        }
      }
    }
  };
  return api;
}

/* ============================================================================
 * 6. ACCIDENTAL HARMS & FORGIVENESS (Amir, Ahl, Parsons, & McAuliffe, 2021)
 *    5 Scratch-Art Sheets, Manila Return Envelope, Trash Can, & Privacy Bell
 * ========================================================================== */
export function buildForgivenessProcedure() {
  const root = new THREE.Group();
  const inspectables = [];

  const table = makeCompactTable(1.26, 0.92, 0.62);
  root.add(table);

  // Single-child forgiveness task: child's-eye view onto sheets, envelope, trash & bell
  const childSeat = new THREE.Group();
  seatChildForPov(childSeat, 0.7);
  const child = makeChild({
    gender: "girl",
    shirt: 0xe08c3c,
    pants: 0x568265,
    skin: 0xf0c8a8,
    hair: 0xc4a05a,
    hairStyle: "ponytail",
    hairTie: 0xc45b7a
  }, 0.86);
  enableChildPov(child);
  childSeat.add(makeChair(0.95), child);
  root.add(childSeat);

  const expGroup = new THREE.Group();
  expGroup.position.set(0, 0, -0.75);
  const expPerson = makeChild({
    shirt: 0x5c738a,
    pants: 0x333c47,
    skin: 0xd4a074,
    hair: 0x2c1f17,
    hairStyle: "parted"
  }, 0.98);
  expGroup.add(expPerson);
  root.add(expGroup);

  // Child's ruined scratch-art sheet (top-left reference)
  const ruinedSheet = makeScratchSheet(true);
  ruinedSheet.position.set(-0.42, 0.625, -0.22);
  ruinedSheet.rotation.y = 0.15;
  root.add(ruinedSheet);

  // 5 Peer Scratch-Art Sheets fanned in center
  const peerSheetsGroup = new THREE.Group();
  const peerSheets = [];
  for (let i = 0; i < 5; i += 1) {
    const sh = makeScratchSheet(false);
    sh.position.set((i - 2) * 0.075, 0.625 + i * 0.002, 0.12);
    sh.rotation.y = (i - 2) * -0.06;
    peerSheetsGroup.add(sh);
    peerSheets.push(sh);
  }
  root.add(peerSheetsGroup);

  // Manila Return Envelope (left side of table)
  const envelopeGroup = new THREE.Group();
  envelopeGroup.position.set(-0.36, 0.624, 0.08);
  const envBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.012, 0.23),
    new THREE.MeshStandardMaterial({ color: 0xe2c48e, roughness: 0.82 })
  );
  envBody.castShadow = true;
  const envSeal = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.015, 16), materials.sagePaint);
  envSeal.position.set(0, 0.008, 0.04);
  envelopeGroup.add(envBody, envSeal);
  root.add(envelopeGroup);

  // Trash Can right beside the right side of the table!
  const trashGroup = new THREE.Group();
  trashGroup.position.set(0.52, 0, 0.14);
  const binOuter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.12, 0.38, 24, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x5c646d, roughness: 0.6, metalness: 0.25, side: THREE.DoubleSide })
  );
  binOuter.position.y = 0.19;
  binOuter.castShadow = true;
  const binBottom = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.015, 24), materials.charcoal);
  binBottom.position.y = 0.01;
  const binRim = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.01, 10, 24), materials.silver);
  binRim.rotation.x = Math.PI / 2;
  binRim.position.y = 0.38;
  trashGroup.add(binOuter, binBottom, binRim);
  root.add(trashGroup);

  // Shiny Brass Desk Bell (child rings when finished!)
  const bellGroup = new THREE.Group();
  bellGroup.position.set(0.32, 0.624, -0.14);
  const bellBase = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.056, 0.012, 24), materials.charcoal);
  const bellDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.046, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52),
    materials.brass
  );
  bellDome.position.y = 0.01;
  bellDome.castShadow = true;
  const bellPin = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.02, 12), materials.silver);
  bellPin.position.y = 0.058;
  const dingNote = makeNoteSprite("🔔", "#285c3f");
  dingNote.position.set(0, 0.16, 0);
  bellGroup.add(bellBase, bellDome, bellPin, dingNote);
  root.add(bellGroup);

  let cond = "accidental";
  let stepIndex = 0;
  let animStart = -1;
  let bellUntil = 0;

  inspectables.push(
    tagInspectable(
      peerSheetsGroup,
      "scratch-sheets",
      "Five Rainbow Scratch-Art Sheets (0–5 Measure)",
      "Participants cannot keep any of the 5 peer drawings for themselves—every sheet must go either into the peer's return envelope (forgiveness) or into the trash can (non-selfish punishment).",
      [0, 1.38, 1.05],
      [0, 0.64, 0.1]
    ),
    tagInspectable(
      envelopeGroup,
      "return-envelope",
      "Manila Return Envelope (Forgiveness)",
      "Across all conditions, children returned M = 3.47 of 5 sheets (well above 2.50 chance, p < .0001), with 9–10-year-olds returning near-ceiling sheets when the harm was accidental.",
      [-0.45, 1.32, 0.92],
      [-0.36, 0.64, 0.08]
    ),
    tagInspectable(
      trashGroup,
      "trash-can",
      "Discard Trash Can",
      "Throwing sheets away imposes a pure cost on the transgressor without benefiting the participant, isolating forgiveness vs. retributive withholding.",
      [0.72, 1.18, 0.92],
      [0.52, 0.3, 0.14]
    ),
    tagInspectable(
      bellGroup,
      "privacy-bell",
      "Brass Privacy Bell",
      "The experimenter turns their back completely so the child sorts all 5 sheets unobserved, then rings the brass bell to signal completion before answering the 1–6 badness judgment.",
      [0.48, 1.25, 0.68],
      [0.32, 0.66, -0.14],
      function (nowSec) { bellUntil = nowSec + 2.0; }
    )
  );

  const steps = [
    {
      short: "1. Transgression",
      title: "Ruined drawing: accidental vs. intentional harm",
      badge: "N = 257 children (ages 5–10) · 5 conditions",
      body: "The finding: forgiveness rises with age more for accidental than intentional harms—intent outweighs remorse. The vignette starts when a peer ruins the child’s scratch-art drawing, varying accident vs. intent and remorse (plus a no-harm baseline).",
      why: "Stating the intent-over-remorse developmental pattern first motivates the 2×2 design before privacy and sorting steps.",
      camera: childPov.overview,
      expTurned: false
    },
    {
      short: "2. Privacy & Bell",
      title: "Unobserved envelope vs. trash sorting",
      badge: "Experimenter turns around · Ring bell when done",
      body: "Given 5 of the peer's drawings, the child cannot keep any: each goes into the return envelope (left) or trash can (right) while the experimenter turns away. Click 'Watch private decision' to see the difference!",
      why: "Complete privacy removes adult-pleasing demand characteristics, revealing genuine forgiveness.",
      camera: childPov.close,
      expTurned: true,
      autoPlay: true
    },
    {
      short: "3. Moral Judgment",
      title: "Recall check & 1–6 badness evaluation",
      badge: "Older children increasingly forgive accidental harms",
      body: "After ringing the bell, children recall intent and remorse and judge the action from 'very, very good' (1) to 'very, very bad' (6). Between ages 5 and 10, forgiveness rises sharply for accidental harms.",
      why: "Pairing behavioral sheet returns with verbal evaluations links moral judgment development directly to real social repair.",
      camera: childPov.overview,
      expTurned: false
    }
  ];

  function resetSheets() {
    peerSheets.forEach(function (sh, i) {
      sh.position.set((i - 2) * 0.075, 0.625 + i * 0.002, 0.12);
      sh.rotation.set(0, (i - 2) * -0.06, 0);
    });
  }

  return {
    ...STUDY_META_BY_ID["accidental-harms"],
    tabTag: "Amir et al. (2021 · JECP)",
    eyebrow: "Tasks · Amir, Ahl, Parsons, & McAuliffe (2021)",
    dataHref: "../studies/accidental-harms/data/",
    paperHref: "../studies/accidental-harms/files/Amir-et-al-2021-accidental-harms-preprint.pdf",
    condLabel: "Transgression type",
    conditions: [
      { value: "accidental", label: "Accidental + Remorse (4/5 returned)" },
      { value: "intentional", label: "Intentional + No Remorse (2/5 returned)" }
    ],
    defaultCondition: "accidental",
    iv: {
      name: "Transgression type",
      blurb: "Same scratch sheets, envelope, and private decision. The paper varies whether the partner’s harm is framed as accidental with remorse or intentional without remorse—then measures how many tickets children return.",
      mode: "levels",
      levels: [
        {
          value: "accidental",
          title: "Accidental + remorse",
          detail: "Partner knocks tickets by accident and apologizes. Children typically return more (illustrative 4/5)."
        },
        {
          value: "intentional",
          title: "Intentional + no remorse",
          detail: "Partner takes tickets on purpose without apology. Children typically return fewer (illustrative 2/5)."
        }
      ]
    },
    playLabel: "Watch private decision",
    clickTip: "Click the 5 scratch sheets, envelope, trash can, or bell to inspect",
    steps: steps,
    root: root,
    inspectables: inspectables,
    setCondition: function (val, nowSec) {
      cond = val;
      resetSheets();
      animStart = nowSec;
    },
    setStep: function (idx, nowSec) {
      stepIndex = idx;
      animStart = -1;
      resetSheets();
      if (steps[idx].autoPlay) animStart = nowSec;
    },
    playAction: function (nowSec) {
      animStart = nowSec;
    },
    resetAction: function () {
      animStart = -1;
      bellUntil = 0;
      dingNote.material.opacity = 0;
      resetSheets();
    },
    update: function (t) {
      const targetRot = (steps[stepIndex].expTurned || animStart >= 0) ? Math.PI : 0;
      expGroup.rotation.y += (targetRot - expGroup.rotation.y) * 0.12;

      if (animStart >= 0) {
        const e = t - animStart;
        if (e <= 4.8) {
          const returnCount = cond === "accidental" ? 4 : 2;
          peerSheets.forEach(function (sh, i) {
            const delay = i * 0.55;
            const p = Math.min(1, Math.max(0, (e - delay) / 0.75));
            const ep = p * p * (3 - 2 * p);
            const sx = (i - 2) * 0.075;
            if (i < returnCount) {
              sh.position.set(sx * (1 - ep) - 0.36 * ep, 0.626 + Math.sin(ep * Math.PI) * 0.12 + i * 0.003, 0.12 * (1 - ep) + 0.08 * ep);
            } else {
              sh.position.set(sx * (1 - ep) + 0.52 * ep, 0.626 * (1 - ep) + 0.22 * ep + Math.sin(ep * Math.PI) * 0.18, 0.12 * (1 - ep) + 0.14 * ep);
            }
          });
          if (e >= 3.4) {
            bellUntil = Math.max(bellUntil, animStart + 4.8);
          }
        } else {
          animStart = -1;
          resetSheets();
        }
      }

      if (t < bellUntil) {
        const cyc = (t * 2.2) % 1;
        dingNote.position.y = 0.12 + cyc * 0.2;
        dingNote.material.opacity = Math.sin(cyc * Math.PI);
      } else {
        dingNote.material.opacity *= 0.85;
      }
    }
  };
}

/* ============================================================================
 * 7. RISK & TIME PREFERENCES (Amir et al., 2020, JEP: General)
 *    50/50 Green-vs-Red Marble Jar & Today Plate vs. Sealed Tomorrow Bag
 * ========================================================================== */
export function buildRiskTimeProcedure() {
  const root = new THREE.Group();
  const inspectables = [];

  const table = makeCompactTable(1.36, 0.94, 0.62);
  root.add(table);

  // Single-child risk/time task: child's-eye view onto jar, plates & tomorrow bag
  const childSeat = new THREE.Group();
  seatChildForPov(childSeat, 0.7);
  const riskChild = makeChild({
    shirt: 0xcf7a40,
    pants: 0x3e4c59,
    skin: 0xa86b42,
    hair: 0x1a1210,
    hairStyle: "curls",
    blush: 0xb56b55
  }, 0.86);
  enableChildPov(riskChild);
  childSeat.add(makeChair(0.95), riskChild);
  root.add(childSeat);

  // LEFT SIDE: Risk Preference Station — Clear 50/50 Marble Jar (1 Green + 1 Red marble) + Safe vs. Risky plates
  const riskStation = new THREE.Group();
  riskStation.position.set(-0.32, 0.622, 0);

  const jar = new THREE.Group();
  jar.position.set(0, 0, -0.08);
  const jarBody = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.19, 28), materials.clearJar);
  jarBody.position.y = 0.095;
  const jarBase = new THREE.Mesh(new THREE.CylinderGeometry(0.086, 0.086, 0.012, 28), materials.silver);
  jarBase.position.y = 0.006;
  const jarRim = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.008, 10, 28), materials.brass);
  jarRim.rotation.x = Math.PI / 2;
  jarRim.position.y = 0.19;
  const greenMarble = new THREE.Mesh(
    new THREE.SphereGeometry(0.028, 22, 18),
    new THREE.MeshStandardMaterial({ color: 0x2ea45c, roughness: 0.18, metalness: 0.1 })
  );
  greenMarble.position.set(-0.028, 0.04, 0.01);
  const redMarble = new THREE.Mesh(
    new THREE.SphereGeometry(0.028, 22, 18),
    new THREE.MeshStandardMaterial({ color: 0xd43f33, roughness: 0.18, metalness: 0.1 })
  );
  redMarble.position.set(0.028, 0.04, -0.01);
  jar.add(jarBody, jarBase, jarRim, greenMarble, redMarble);
  riskStation.add(jar);

  // Safe plate (1 candy) vs. Risky plate (4 candies)
  const safePlate = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.068, 0.012, 24), materials.creamMat);
  safePlate.position.set(-0.14, 0.006, 0.14);
  const safeC = makeCandy(0xe85d75, 0.018);
  safeC.position.y = 0.016;
  safePlate.add(safeC);

  const riskyPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.078, 0.012, 24), materials.sagePaint);
  riskyPlate.position.set(0.12, 0.006, 0.14);
  for (let i = 0; i < 4; i += 1) {
    const c = makeCandy(0xf2a93b, 0.017);
    c.position.set(((i % 2) - 0.5) * 0.036, 0.016, (Math.floor(i / 2) - 0.5) * 0.036);
    riskyPlate.add(c);
  }
  riskStation.add(safePlate, riskyPlate);
  root.add(riskStation);

  // RIGHT SIDE: Time Preference Station — Today Plate (1 candy now) vs. Sealed Tomorrow Bag (4 candies tomorrow)
  const timeStation = new THREE.Group();
  timeStation.position.set(0.34, 0.622, 0);

  const todayPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.068, 0.012, 24), materials.creamMat);
  todayPlate.position.set(-0.11, 0.006, 0.12);
  const todayC = makeCandy(0x5aa276, 0.018);
  todayC.position.y = 0.016;
  todayPlate.add(todayC);

  const tomorrowBag = new THREE.Group();
  tomorrowBag.position.set(0.12, 0, -0.02);
  const bagMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.13, 0.17, 0.085),
    new THREE.MeshStandardMaterial({ color: 0xdec292, roughness: 0.84 })
  );
  bagMesh.position.y = 0.085;
  bagMesh.castShadow = true;
  const sealBar = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.018, 0.025), materials.sagePaint);
  sealBar.position.set(0, 0.172, 0);
  tomorrowBag.add(bagMesh, sealBar);
  for (let i = 0; i < 4; i += 1) {
    const c = makeCandy(0x5aa276, 0.016);
    c.position.set((i - 1.5) * 0.028, 0.014, 0.075);
    tomorrowBag.add(c);
  }
  timeStation.add(todayPlate, tomorrowBag);
  root.add(timeStation);

  let cond = "market";
  let stepIndex = 0;
  let animStart = -1;

  inspectables.push(
    tagInspectable(
      jar,
      "marble-jar",
      "50/50 Green & Red Marble Jar (Risk Task)",
      "Contains exactly one green winning marble and one red losing marble. Children complete 3 practice draws (coded e.g. R-G-G) to experience randomness firsthand before making 5 titrating safe-vs-risky choices.",
      [-0.42, 1.32, 0.92],
      [-0.32, 0.72, -0.08],
      function (nowSec) { animStart = nowSec; }
    ),
    tagInspectable(
      tomorrowBag,
      "tomorrow-bag",
      "Sealed 'Tomorrow' Bag vs. 'Today' Plate (Time Task)",
      "Across 5 titrating trials, children choose between 1 candy immediately today versus 2–6 candies sealed in a bag delivered tomorrow (paired with a researcher-trust check).",
      [0.48, 1.32, 0.92],
      [0.38, 0.7, 0.02]
    ),
    tagInspectable(
      riskStation,
      "safe-vs-risky",
      "Socioecological Calibration (Upano vs. Cross-Cutucú Shuar)",
      "Children in high-market settings (USA, India, Argentina, and market-integrated Upano Valley Shuar) favored risk-seeking and delayed rewards significantly more than remote Cross-Cutucú Shuar peers.",
      [0, 1.48, 1.25],
      [0, 0.68, 0.05]
    )
  );

  const steps = [
    {
      short: "1. Practice Draws",
      title: "50/50 marble jar & three practice draws",
      badge: "USA, India, Argentina & 2 Shuar regions (N = 400)",
      body: "The finding: market-integrated children are more future-oriented and risk-seeking than forager-horticulturalist peers—and the within-Shuar market gradient shows the same pattern. Risk trials begin with a 1-green/1-red marble jar, three practice draws, then choices between 1 safe candy and 2–6 risky candies.",
      why: "Opening with the market-integration claim ties the marble jar to socioecology, not just probability pedagogy.",
      camera: childPov.left
    },
    {
      short: "2. Today vs. Tomorrow",
      title: "Intertemporal choice: 1 today vs. 2–6 tomorrow",
      badge: "5 titrating delayed-reward trials + trust check",
      body: "On the Time task (right, order counterbalanced), children make 5 choices between 1 candy right now versus 2–6 candies sealed for delivery the next day.",
      why: "Checking researcher trust ensures present-oriented choices reflect ecological time preference rather than doubt about delivery.",
      camera: childPov.right
    },
    {
      short: "3. Market Ecology",
      title: "Study 2: Upano Valley vs. Cross-Cutucú Shuar",
      badge: "Toggle Market-Integrated vs. Forager-Horticulturalist",
      body: "Click 'Draw marble & compare' to watch how market-buffered environments promote drawing from the 50/50 marble jar and waiting for tomorrow's larger bag, whereas uncertain foraging ecologies favor guaranteed immediate rewards.",
      why: "Comparing two Shuar regions within the same Indigenous culture isolates market integration from language and heritage.",
      camera: childPov.overview,
      autoPlay: true
    }
  ];

  return {
    ...STUDY_META_BY_ID["risk-time-preferences"],
    tabTag: "Amir et al. (2020 · JEP:G)",
    eyebrow: "Tasks · Amir, Jordan, McAuliffe, … & Dunham (2020)",
    dataHref: "../studies/risk-time-preferences/data/",
    paperHref: null,
    condLabel: "Market integration",
    conditions: [
      { value: "market", label: "Higher Market (USA / India / Upano Shuar)" },
      { value: "forager", label: "Lower Market (Cross-Cutucú Shuar)" }
    ],
    defaultCondition: "market",
    iv: {
      name: "Market integration (between societies)",
      blurb: "The marble-draw risk task and delay-of-gratification plates are identical across sites. The paper compares children living in higher- versus lower-market communities—not alternate apparatuses.",
      mode: "note",
      note: "<strong>Independent variable:</strong> socioecological market integration. <strong>Higher-market:</strong> USA, India, Argentina, and market-integrated Upano Valley Shuar. <strong>Lower-market:</strong> remote Cross-Cutucú Shuar. Comparing two Shuar regions within one Indigenous culture helps isolate market exposure from language and heritage. The jar and candy plates you see do not change."
    },
    playLabel: "Draw marble & compare",
    clickTip: "Click the 50/50 marble jar, candy plates, or tomorrow bag to inspect",
    steps: steps,
    root: root,
    inspectables: inspectables,
    setCondition: function (val, nowSec) {
      cond = val;
      animStart = nowSec;
    },
    setStep: function (idx, nowSec) {
      stepIndex = idx;
      animStart = -1;
      if (steps[idx].autoPlay) animStart = nowSec;
    },
    playAction: function (nowSec) {
      animStart = nowSec;
    },
    resetAction: function () {
      animStart = -1;
      greenMarble.position.set(-0.028, 0.04, 0.01);
      redMarble.position.set(0.028, 0.04, -0.01);
      safePlate.position.z = 0.14;
      todayPlate.position.z = 0.12;
      tomorrowBag.position.z = -0.02;
    },
    update: function (t) {
      if (animStart >= 0) {
        const e = t - animStart;
        if (e <= 4.2) {
          // Swirl marbles in jar, then draw green marble up if market, or highlight safe/today plates if forager!
          if (e < 1.6) {
            const a = e * 9;
            greenMarble.position.set(Math.cos(a) * 0.035, 0.05 + Math.abs(Math.sin(a)) * 0.05, Math.sin(a) * 0.035);
            redMarble.position.set(-Math.cos(a) * 0.035, 0.05 + Math.abs(Math.cos(a)) * 0.05, -Math.sin(a) * 0.035);
          } else {
            const p = Math.min(1, (e - 1.6) / 1.0);
            if (cond === "market") {
              greenMarble.position.set(0, 0.05 + p * 0.2, 0);
              tomorrowBag.position.z = -0.02 + p * 0.14;
              safePlate.position.z = 0.14;
              todayPlate.position.z = 0.12;
            } else {
              greenMarble.position.set(-0.028, 0.04, 0.01);
              safePlate.position.z = 0.14 + p * 0.1;
              todayPlate.position.z = 0.12 + p * 0.1;
              tomorrowBag.position.z = -0.02;
            }
          }
        } else {
          animStart = -1;
          greenMarble.position.set(-0.028, 0.04, 0.01);
          redMarble.position.set(0.028, 0.04, -0.01);
          safePlate.position.z = 0.14;
          todayPlate.position.z = 0.12;
          tomorrowBag.position.z = -0.02;
        }
      }
    }
  };
}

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
  ctx.fillText("Compared to most families, my family has:", 26, 42);

  const rows = [
    ["Nicer house", "Same house", "Less nice house"],
    ["More food", "Same food", "Less food"],
    ["More money", "Same money", "Less money"],
    ["More things", "Same things", "Less things"]
  ];
  const selCol = activeTier === "young" ? 0 : 1;

  rows.forEach(function (r, rIdx) {
    const y = 68 + rIdx * 74;
    r.forEach(function (label, cIdx) {
      const x = 24 + cIdx * 158;
      const selected = cIdx === selCol || (activeTier === "adol" && rIdx === 2 && cIdx === 2 && selCol === 99);
      const isPick = (activeTier === "young" && (cIdx === 0 || (rIdx === 1 && cIdx === 1)) && (rIdx !== 1 ? cIdx === 0 : cIdx === 1))
        || (activeTier === "adol" && cIdx === 1);
      ctx.fillStyle = isPick ? "#e3efe7" : "#f5f1e8";
      ctx.strokeStyle = isPick ? "#285c3f" : "#d3c9b7";
      ctx.lineWidth = isPick ? 3.5 : 2;
      ctx.beginPath();
      ctx.roundRect(x, y, 146, 54, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isPick ? "#1f4a32" : "#3f3b35";
      ctx.font = (isPick ? "700 " : "500 ") + "15px 'Source Sans 3', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, x + 73, y + 27);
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

  let cond = "young";
  let stepIndex = 0;
  let animStart = -1;
  let targetRungIdx = 8; // 0=bottom(10), 9=top(1)

  inspectables.push(
    tagInspectable(
      ladderGroup,
      "macarthur-ladder",
      "10-Rung MacArthur Ladder (Figure 1)",
      "Top rung (1) represents families with the most money, schooling, jobs, and respect; bottom rung (10) represents the least. Click the ladder to step the family marker across rungs!",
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
      "Four concrete comparisons ('Nicer / Same / Less') sum into the SCI (4–12). Ladder placements aligned significantly with SCI across USA, India, Argentina, and Upano Valley Ecuador—except remote Cross-Cutucú.",
      [0.34, 1.32, 0.98],
      [0.26, 0.82, -0.02]
    )
  );

  const steps = [
    {
      short: "1. 10-Rung Ladder",
      title: "Picturing society as a 10-rung ladder (Figure 1)",
      badge: "N = 1,028 assessments · USA, India, Argentina & Ecuador",
      body: "The finding: children’s ladder placements track material social comparisons in most communities, decline with age, and retest reliably in India (with remote Cross-Cutucú as the notable exception). Experimenters introduce the 10-rung ladder—top and bottom—and ask where the child’s family stands.",
      why: "Leading with convergent validity and age calibration explains why the ladder must work for both urban schools and Amazonian villages.",
      camera: { pos: [-0.06, 1.14, 0.55], look: [-0.22, 0.86, -0.02] }
    },
    {
      short: "2. 4-Item SCI",
      title: "Concrete comparisons: house, food, money & things",
      badge: "Test–retest ρ = 0.47 (1 wk) · ρ = 0.32 (1 yr)",
      body: "Beside the ladder, children rate whether their family has a nicer/same/less nice house and more/same/less food, money, and possessions than most families.",
      why: "Pairing abstract ladder rungs with concrete material domains tests convergent validity across diverse economies.",
      camera: { pos: [0.14, 1.12, 0.55], look: [0.22, 0.82, 0.02] }
    },
    {
      short: "3. Age Shift",
      title: "Developmental calibration from childhood to adolescence",
      badge: "Toggle Early Childhood vs. Adolescence above",
      body: "Click 'Place family on ladder' to watch younger children place their families near the top rungs while adolescents calibrate downward toward middle rungs aligned with their SCI scores.",
      why: "Across diverse societies, early childhood optimism gives way to calibrated status awareness across middle childhood and adolescence.",
      camera: { pos: [0.02, 1.14, 0.52], look: [-0.08, 0.9, -0.02] },
      autoPlay: true
    }
  ];

  function syncCondition() {
    targetRungIdx = cond === "young" ? 8 : 4;
    sciMat.map = makeSciBoardTexture(cond);
    sciMat.needsUpdate = true;
  }

  return {
    ...STUDY_META_BY_ID["subjective-social-status"],
    tabTag: "Amir et al. (2019 · PLOS ONE)",
    eyebrow: "Tasks · Amir, Valeggia, Srinivasan, Sugiyama, & Dunham (2019)",
    dataHref: "../studies/subjective-social-status/data/",
    paperHref: "../studies/subjective-social-status/files/Amir-et-al-2019-subjective-social-status.pdf",
    condLabel: "Age group",
    conditions: [
      { value: "young", label: "Early Childhood (Ages 4–8 · High Rung)" },
      { value: "adol", label: "Adolescence (Ages 12–18 · Calibrated)" }
    ],
    defaultCondition: "young",
    iv: {
      name: "Age group",
      blurb: "Same 10-rung MacArthur ladder and comparison board. Age is the developmental factor—younger children tend to place their family higher; adolescents calibrate downward. Switch to see an illustrative placement pattern.",
      mode: "levels",
      levels: [
        {
          value: "young",
          title: "Early childhood (4–8)",
          detail: "Illustrative high-rung placement—younger children often rate their family near the top."
        },
        {
          value: "adol",
          title: "Adolescence (12–18)",
          detail: "Illustrative mid-ladder placement—older youth calibrate status closer to middle rungs."
        }
      ]
    },
    playLabel: "Place family on ladder",
    clickTip: "Click the 10-rung ladder or 4-item comparison board to inspect",
    steps: steps,
    root: root,
    inspectables: inspectables,
    setCondition: function (val, nowSec) {
      cond = val;
      syncCondition();
      animStart = nowSec;
    },
    setStep: function (idx, nowSec) {
      stepIndex = idx;
      animStart = -1;
      if (steps[idx].autoPlay) animStart = nowSec;
    },
    playAction: function (nowSec) {
      animStart = nowSec;
    },
    resetAction: function () {
      animStart = -1;
      syncCondition();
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
