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
 * 2. EPISTEMIC vs. PHYSICAL UNCERTAINTY (Julia M. Smith et al., 2025, DevSci)
 *    Modeled directly after Figure 1 & Coded Dice Task Worksheet
 * ========================================================================== */
function makeDieMesh(size = 0.078) {
  // Standard opposite faces summing to 7: +x=3, -x=4, +y=6, -y=1, +z=2, -z=5
  const facePips = [3, 4, 6, 1, 2, 5];
  const pipCoords = {
    1: [[0.5, 0.5]],
    2: [[0.28, 0.28], [0.72, 0.72]],
    3: [[0.26, 0.26], [0.5, 0.5], [0.74, 0.74]],
    4: [[0.28, 0.28], [0.72, 0.28], [0.28, 0.72], [0.72, 0.72]],
    5: [[0.26, 0.26], [0.74, 0.26], [0.5, 0.5], [0.26, 0.74], [0.74, 0.74]],
    6: [[0.28, 0.24], [0.72, 0.24], [0.28, 0.5], [0.72, 0.5], [0.28, 0.76], [0.72, 0.76]]
  };
  const mats = facePips.map(function (count) {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#fcfaf5";
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = "#ded6c6";
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, 122, 122);
    ctx.fillStyle = "#181614";
    pipCoords[count].forEach(function (pt) {
      ctx.beginPath();
      ctx.arc(pt[0] * 128, pt[1] * 128, 11.5, 0, Math.PI * 2);
      ctx.fill();
    });
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35 });
  });
  const die = new THREE.Mesh(new THREE.BoxGeometry(size, size, size), mats);
  die.castShadow = true;
  return die;
}

export function buildEpistemicProcedure() {
  const root = new THREE.Group();
  const inspectables = [];

  const table = makeCompactTable(1.24, 0.92, 0.62);
  root.add(table);

  // Single-child task: seat at the near edge and frame from the child's eyes
  const childSeat = new THREE.Group();
  seatChildForPov(childSeat, 0.7);
  childSeat.add(makeChair(0.95));
  const child = makeChild({
    gender: "girl",
    shirt: 0x68a078,
    pants: 0x8b5a9e,
    skin: 0xa86b42,
    hair: 0x1a1210,
    hairStyle: "long",
    blush: 0xb56b55
  }, 0.85);
  enableChildPov(child);
  childSeat.add(child);
  root.add(childSeat);

  const guessBubble = makeSpeechSprite("“I guess 4!”", "#cf7a40", "#fff7d6");
  guessBubble.position.set(0.08, 0.92, 0.18);
  guessBubble.visible = false;
  root.add(guessBubble);

  const expSeat = new THREE.Group();
  expSeat.position.set(0, 0, -0.72);
  expSeat.add(makeChair(1.05));
  const experimenter = makeChild({ shirt: 0x5c738a, pants: 0x333c47, skin: 0xf0cab0, hair: 0x5a3e28, hairStyle: "parted" }, 0.98);
  expSeat.add(experimenter);
  root.add(expSeat);

  // Die, cup, and reward sit in the middle of the table
  const gameX = 0;
  const gameZ = 0.02;
  const cupParkZ = -0.22;

  const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.008, 32), materials.sageFelt);
  pad.position.set(gameX, 0.624, gameZ);
  root.add(pad);

  const die = makeDieMesh(0.078);
  die.position.set(gameX, 0.667, gameZ);
  root.add(die);

  // Opaque terracotta/walnut cup (inverted to hide rolled die!)
  const cupGroup = new THREE.Group();
  cupGroup.position.set(gameX, 0.628, cupParkZ);
  const cupOuter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.086, 0.165, 28),
    materials.terracottaPaint
  );
  cupOuter.position.y = 0.0825;
  cupOuter.castShadow = true;
  const cupRim = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.006, 10, 28), materials.creamMat);
  cupRim.rotation.x = Math.PI / 2;
  cupRim.position.y = 0.005;
  cupGroup.add(cupOuter, cupRim);
  root.add(cupGroup);

  // Sticker / Candy Reward Tray
  const rewardGroup = new THREE.Group();
  rewardGroup.position.set(gameX - 0.32, 0.625, -0.16);
  const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.022, 24), materials.birch);
  tray.castShadow = true;
  rewardGroup.add(tray);
  [0xe56b55, 0xf0c75e, 0x5aa276, 0x4f7cc4].forEach(function (col, idx) {
    const c = makeCandy(col, 0.022);
    c.position.set(Math.cos(idx * 1.57) * 0.036, 0.02, Math.sin(idx * 1.57) * 0.036);
    rewardGroup.add(c);
  });
  root.add(rewardGroup);

  let mode = "epistemic";
  let stepIndex = 0;
  let animStart = -1;
  let cupPeekUntil = 0;

  inspectables.push(
    tagInspectable(
      cupGroup,
      "opaque-cup",
      "Opaque Concealing Cup",
      "Shaken and kept upside-down on the table so the die's outcome is physically determined inside the world while remaining completely unknown to the participant (epistemic uncertainty).",
      [gameX - 0.04, 1.2, 0.7],
      [gameX, 0.68, -0.02],
      function (nowSec) { cupPeekUntil = nowSec + 2.2; }
    ),
    tagInspectable(
      die,
      "six-sided-die",
      "Six-Sided White Die (1–6)",
      "The experimenter counts the dots from 1 to 6 with the child before any test trial.",
      [gameX, 1.15, 0.62],
      [gameX, 0.66, gameZ],
      function () { die.rotation.x += Math.PI / 2; die.rotation.z += Math.PI / 2; }
    )
  );

  const steps = [
    {
      short: "1. Die & Dots",
      title: "Count the dots, then practice a roll",
      badge: "Dots from 1 to 6",
      body: "Because children from some cultures had not seen a die before, the researcher asks whether the child has seen a die. If not, the experimenter teaches them how the die works. Then the child rolls it twice.",
      why: "Every child, including a child who has never seen a die, starts from the same knowledge base.",
      camera: childPov.overview,
      covered: false,
      bubble: false
    },
    {
      short: "2. Opaque cup",
      title: "The cup hides the outcome",
      badge: "Shake, then flip the cup down",
      body: "The researcher shakes the die inside the opaque cup and flips it upside-down on the mat so the number stays hidden.",
      why: "",
      camera: childPov.left,
      covered: true,
      bubble: false
    },
    {
      short: "3. Guess & roll",
      title: "Two game versions & practice rounds",
      badge: "Roll-Then-Guess and Guess-Then-Roll",
      body: "Children were shown two ways of playing the game in counterbalanced order: Roll-Then-Guess and Guess-Then-Roll. Then, children pick which version to play.",
      why: "",
      camera: childPov.overview,
      covered: false,
      bubble: false
    },
    {
      short: "4. Roll, then guess",
      title: "Roll-Then-Guess",
      badge: "The die is rolled before the guess",
      body: "In Roll-Then-Guess, the die is shaken under the cup first, so the outcome is already physically decided, and then the child guesses it.",
      why: "The outcome is already determined. The child does not know what the outcome is (epistemic uncertainty).",
      camera: childPov.close,
      covered: true,
      bubble: true,
      autoPlay: true,
      condition: "epistemic"
    },
    {
      short: "5. Guess, then roll",
      title: "Guess-Then-Roll",
      badge: "The guess comes before the roll",
      body: "In Guess-Then-Roll, the child guesses first and the die is rolled afterward, so the outcome has not been decided at the time of the guess.",
      why: "This represents a preference for physical over epistemic uncertainty.",
      camera: childPov.close,
      covered: true,
      bubble: true,
      autoPlay: true,
      condition: "physical"
    }
  ];

  function resetPose() {
    const st = steps[stepIndex];
    die.position.set(gameX, 0.667, gameZ);
    if (st.covered) {
      cupGroup.position.set(gameX, 0.628, gameZ);
    } else {
      cupGroup.position.set(gameX, 0.628, cupParkZ);
    }
    cupGroup.rotation.set(0, 0, 0);
    guessBubble.visible = st.bubble;
  }

  return {
    ...STUDY_META_BY_ID["epistemic-uncertainty"],
    tabTag: "Julia Smith & Dorsa Amir (2025)",
    eyebrow: "Tasks · Smith, Mohamadpour, Engelmann, … & Amir (2025)",
    dataHref: "../studies/epistemic-uncertainty/data/",
    paperHref: "../studies/epistemic-uncertainty/files/Smith-et-al-2025-epistemic-uncertainty.pdf",
    condLabel: "Uncertainty type",
    conditions: [
      { value: "epistemic", label: "Roll-Then-Guess" },
      { value: "physical", label: "Guess-Then-Roll" }
    ],
    defaultCondition: "epistemic",
    iv: {
      name: "Uncertainty type (Figure 1)",
      blurb: "Same die and cups. Only the timing of the roll relative to the guess changes—creating epistemic versus physical uncertainty.",
      mode: "levels",
      levels: [
        {
          value: "epistemic",
          title: "Epistemic",
          detail: "Roll-then-guess: the outcome already exists; uncertainty is about what you know."
        },
        {
          value: "physical",
          title: "Physical",
          detail: "Guess-then-roll: the outcome is not yet determined when you choose."
        }
      ]
    },
    playLabel: "Play dice round",
    clickTip: "Click the cup or die to inspect",
    steps: steps,
    root: root,
    inspectables: inspectables,
    setCondition: function (val, nowSec) {
      mode = val;
      animStart = nowSec;
    },
    setStep: function (idx, nowSec) {
      stepIndex = idx;
      mode = steps[idx].condition || "";
      animStart = -1;
      resetPose();
      if (steps[idx].autoPlay && steps[idx].condition) animStart = nowSec;
    },
    playAction: function (nowSec) {
      if (!steps[stepIndex].condition) return;
      mode = steps[stepIndex].condition;
      animStart = nowSec;
    },
    resetAction: function () {
      animStart = -1;
      cupPeekUntil = 0;
      resetPose();
    },
    update: function (t) {
      child.userData.head.rotation.y = Math.sin(t * 1.2) * 0.08;
      experimenter.userData.head.rotation.y = -Math.sin(t * 1.1) * 0.07;

      if (animStart >= 0 && (mode === "epistemic" || mode === "physical")) {
        const e = t - animStart;
        if (e <= 5.4) {
          if (mode === "epistemic") {
            // ROLL FIRST (0–2.0s), THEN GUESS (2.0–3.6s), THEN REVEAL (3.6–5.4s)
            if (e < 1.8) {
              const p = e / 1.8;
              cupGroup.position.set(gameX, 0.628 + Math.sin(p * Math.PI) * 0.16, cupParkZ + 0.24 * Math.min(1, p * 1.4));
              cupGroup.rotation.z = Math.sin(e * 24) * 0.18;
              die.position.set(gameX, 0.667 + Math.sin(p * Math.PI) * 0.12, gameZ);
              die.rotation.set(e * 8, e * 6, 0);
              guessBubble.visible = false;
            } else if (e < 3.6) {
              cupGroup.position.set(gameX, 0.628, gameZ);
              cupGroup.rotation.set(0, 0, 0);
              die.rotation.set(0, 0, Math.PI / 2);
              guessBubble.visible = true;
            } else {
              const lift = Math.min(1, (e - 3.6) / 0.8);
              cupGroup.position.set(gameX, 0.628 + lift * 0.22, gameZ - lift * 0.18);
              guessBubble.visible = true;
            }
          } else {
            // GUESS FIRST (0–1.8s), THEN ROLL (1.8–3.8s), THEN REVEAL (3.8–5.4s)
            if (e < 1.8) {
              cupGroup.position.set(gameX, 0.628, cupParkZ);
              guessBubble.visible = true;
            } else if (e < 3.7) {
              const p = (e - 1.8) / 1.9;
              cupGroup.position.set(gameX, 0.628 + Math.sin(p * Math.PI) * 0.16, cupParkZ + 0.24 * Math.min(1, p * 1.4));
              cupGroup.rotation.z = Math.sin(e * 24) * 0.18;
              die.position.set(gameX, 0.667 + Math.sin(p * Math.PI) * 0.12, gameZ);
              die.rotation.set(e * 8, e * 6, 0);
              guessBubble.visible = true;
            } else {
              const lift = Math.min(1, (e - 3.7) / 0.8);
              die.rotation.set(0, 0, Math.PI / 2);
              cupGroup.rotation.set(0, 0, 0);
              cupGroup.position.set(gameX, 0.628 + lift * 0.22, gameZ - lift * 0.18);
              guessBubble.visible = true;
            }
          }
        } else {
          animStart = -1;
          resetPose();
        }
      } else if (t < cupPeekUntil) {
        cupGroup.position.y += (0.84 - cupGroup.position.y) * 0.15;
      } else if (steps[stepIndex].covered) {
        cupGroup.position.y += (0.628 - cupGroup.position.y) * 0.15;
      }
    }
  };
}
