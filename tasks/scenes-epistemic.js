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

function makeFigure1DiagramCard(activeMode) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 360;
  const ctx = c.getContext("2d");

  ctx.fillStyle = "#fdfbf6";
  ctx.fillRect(0, 0, 512, 360);
  ctx.strokeStyle = "#c8bea9";
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 504, 352);

  function drawDieIcon(cx, cy) {
    ctx.save();
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#1d1b18";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(cx - 32, cy - 32, 64, 64, 10);
    ctx.fill();
    ctx.stroke();
    [[-14, -14], [14, -14], [0, 0], [-14, 14], [14, 14]].forEach(function (p) {
      ctx.fillStyle = "#1d1b18";
      ctx.beginPath();
      ctx.arc(cx + p[0], cy + p[1], 4.8, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  function drawChildBubbleIcon(cx, cy) {
    ctx.save();
    // Black silhouette head + shoulders (matching Figure 1)
    ctx.fillStyle = "#1e1c19";
    ctx.beginPath();
    ctx.arc(cx - 8, cy + 8, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx - 10, cy + 40, 28, 15, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    // Yellow speech bubble (matching Figure 1)
    ctx.fillStyle = "#f4d046";
    ctx.strokeStyle = "#1e1c19";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(cx + 28, cy - 16, 26, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#1e1c19";
    ctx.font = "700 18px 'Source Sans 3', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("?", cx + 28, cy - 10);
    ctx.restore();
  }

  function drawArrow(x1, x2, y) {
    ctx.strokeStyle = "#1e1c19";
    ctx.fillStyle = "#1e1c19";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.lineTo(x2 - 14, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x2, y);
    ctx.lineTo(x2 - 18, y - 10);
    ctx.lineTo(x2 - 18, y + 10);
    ctx.closePath();
    ctx.fill();
  }

  // Top panel: Roll-Then-Guess (Epistemic)
  ctx.fillStyle = activeMode === "epistemic" ? "#e5f0e9" : "#f5f1e8";
  ctx.strokeStyle = activeMode === "epistemic" ? "#285c3f" : "#d5cbb9";
  ctx.lineWidth = activeMode === "epistemic" ? 5 : 2.5;
  ctx.beginPath();
  ctx.roundRect(24, 22, 464, 146, 14);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#285c3f";
  ctx.font = "700 18px 'Source Sans 3', sans-serif";
  ctx.fillText("1. Roll-Then-Guess", 42, 48);
  drawDieIcon(122, 104);
  drawArrow(196, 304, 104);
  drawChildBubbleIcon(378, 100);

  // Bottom panel: Guess-Then-Roll (Physical)
  ctx.fillStyle = activeMode === "physical" ? "#faecd8" : "#f5f1e8";
  ctx.strokeStyle = activeMode === "physical" ? "#cf7a40" : "#d5cbb9";
  ctx.lineWidth = activeMode === "physical" ? 5 : 2.5;
  ctx.beginPath();
  ctx.roundRect(24, 190, 464, 146, 14);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#9d5420";
  ctx.font = "700 18px 'Source Sans 3', sans-serif";
  ctx.fillText("2. Guess-Then-Roll", 42, 216);
  drawChildBubbleIcon(122, 268);
  drawArrow(196, 304, 272);
  drawDieIcon(386, 272);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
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

  // Six-sided die on felt mat
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.008, 32), materials.sageFelt);
  pad.position.set(-0.18, 0.624, 0.02);
  root.add(pad);

  const die = makeDieMesh(0.078);
  die.position.set(-0.18, 0.667, 0.02);
  root.add(die);

  // Opaque terracotta/walnut cup (inverted to hide rolled die!)
  const cupGroup = new THREE.Group();
  cupGroup.position.set(-0.18, 0.628, -0.2);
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

  // Figure 1 Two-Panel Sequence Diagram Card on the right of the table
  const cardMat = new THREE.MeshStandardMaterial({
    map: makeFigure1DiagramCard("epistemic"),
    roughness: 0.65
  });
  const diagramCard = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.008, 0.3), [
    materials.creamMat,
    materials.creamMat,
    cardMat,
    materials.creamMat,
    materials.creamMat,
    materials.creamMat
  ]);
  diagramCard.position.set(0.25, 0.625, 0.03);
  diagramCard.castShadow = true;
  root.add(diagramCard);

  // Sticker / Candy Reward Tray
  const rewardGroup = new THREE.Group();
  rewardGroup.position.set(-0.44, 0.625, -0.18);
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
      [-0.22, 1.12, 0.52],
      [-0.18, 0.68, -0.05],
      function (nowSec) { cupPeekUntil = nowSec + 2.2; }
    ),
    tagInspectable(
      die,
      "six-sided-die",
      "Six-Sided White Die (1–6)",
      "The experimenter counts the dots from 1 to 6 with the child before any test trial.",
      [-0.18, 1.08, 0.48],
      [-0.18, 0.66, 0.02],
      function () { die.rotation.x += Math.PI / 2; die.rotation.z += Math.PI / 2; }
    ),
    tagInspectable(
      diagramCard,
      "figure1-card",
      "Figure 1 Counterbalanced Sequence Card",
      "Presented in counterbalanced order (Version A vs. Version B): Roll-Then-Guess shows the die rolled first followed by the yellow speech-bubble guess; Guess-Then-Roll shows the guess first followed by the die roll.",
      [0.22, 1.1, 0.5],
      [0.25, 0.63, 0.03]
    ),
    tagInspectable(
      rewardGroup,
      "reward-tray",
      "Prize Tray (Stickers & Candies)",
      "Makes the critical test trial a real, incentive-compatible game of chance: matching the hidden number wins an immediate prize, contrasting live decisions against prior hypothetical adult vignettes.",
      [-0.35, 1.1, 0.42],
      [-0.44, 0.64, -0.18]
    )
  );

  const steps = [
    {
      short: "1. Die & Dots",
      title: "Count the dots, then practice a roll",
      badge: "Dots from 1 to 6",
      body: "The researcher asks whether the child has seen a die, shows each side of a white six-sided die, and counts the dots from 1 to 6 with the child. The researcher rolls it twice and says the top number is the outcome. Then the child rolls it twice.",
      why: "Every child, including a child who has never seen a die, starts from the same practice.",
      camera: childPov.overview,
      covered: false,
      bubble: false
    },
    {
      short: "2. Cup Check",
      title: "The cup hides the roll",
      badge: "Shake, then flip the cup down",
      body: "The researcher shakes the die inside the opaque cup and flips it upside-down on the mat so the number stays hidden.",
      why: "The cup makes a finished roll, and a roll that has not happened yet, look different.",
      camera: childPov.left,
      covered: true,
      bubble: false
    },
    {
      short: "3. Figure 1 Card",
      title: "Two game versions & practice rounds",
      badge: "Counterbalanced diagram (Figure 1)",
      body: "A printed card shows Roll-Then-Guess on top and Guess-Then-Roll below, in either order. The child plays one practice round of each, in random order. Then there is one test: the child picks which version to play, and that game is played. A matching number wins a sticker or a candy.",
      why: "Both versions are practiced before the child chooses which one to play.",
      camera: childPov.right,
      covered: false,
      bubble: false
    },
    {
      short: "4. Roll, then guess",
      title: "Roll-Then-Guess",
      badge: "The die is rolled before the guess",
      body: "In Roll-Then-Guess, the die is shaken under the cup first, so a number already exists, and then the child guesses it.",
      why: "The outcome is already determined. What the child does not know is which number it is.",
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
      body: "In Guess-Then-Roll, the child guesses first and the die is rolled afterward, so the number does not exist yet.",
      why: "The die, the cup, and the prize stay the same. Only the order of the roll and the guess changes.",
      camera: childPov.close,
      covered: true,
      bubble: true,
      autoPlay: true,
      condition: "physical"
    }
  ];

  function syncCard() {
    cardMat.map = makeFigure1DiagramCard(mode);
    cardMat.needsUpdate = true;
  }

  function resetPose() {
    const st = steps[stepIndex];
    die.position.set(-0.18, 0.667, 0.02);
    if (st.covered) {
      cupGroup.position.set(-0.18, 0.628, 0.02);
    } else {
      cupGroup.position.set(-0.18, 0.628, -0.22);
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
    clickTip: "Click the cup, die, Figure 1 card, or prize tray to inspect",
    steps: steps,
    root: root,
    inspectables: inspectables,
    setCondition: function (val, nowSec) {
      mode = val;
      syncCard();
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
      cupPeekUntil = 0;
      resetPose();
    },
    update: function (t) {
      child.userData.head.rotation.y = Math.sin(t * 1.2) * 0.08;
      experimenter.userData.head.rotation.y = -Math.sin(t * 1.1) * 0.07;

      if (animStart >= 0) {
        const e = t - animStart;
        if (e <= 5.4) {
          if (mode === "epistemic") {
            // ROLL FIRST (0–2.0s), THEN GUESS (2.0–3.6s), THEN REVEAL (3.6–5.4s)
            if (e < 1.8) {
              const p = e / 1.8;
              cupGroup.position.set(-0.18, 0.628 + Math.sin(p * Math.PI) * 0.16, -0.22 + 0.24 * Math.min(1, p * 1.4));
              cupGroup.rotation.z = Math.sin(e * 24) * 0.18;
              die.position.set(-0.18, 0.667 + Math.sin(p * Math.PI) * 0.12, 0.02);
              die.rotation.set(e * 8, e * 6, 0);
              guessBubble.visible = false;
            } else if (e < 3.6) {
              cupGroup.position.set(-0.18, 0.628, 0.02);
              cupGroup.rotation.set(0, 0, 0);
              die.rotation.set(0, 0, Math.PI / 2);
              guessBubble.visible = true;
            } else {
              const lift = Math.min(1, (e - 3.6) / 0.8);
              cupGroup.position.set(-0.18, 0.628 + lift * 0.22, 0.02 - lift * 0.18);
              guessBubble.visible = true;
            }
          } else {
            // GUESS FIRST (0–1.8s), THEN ROLL (1.8–3.8s), THEN REVEAL (3.8–5.4s)
            if (e < 1.8) {
              cupGroup.position.set(-0.18, 0.628, -0.22);
              guessBubble.visible = true;
            } else if (e < 3.7) {
              const p = (e - 1.8) / 1.9;
              cupGroup.position.set(-0.18, 0.628 + Math.sin(p * Math.PI) * 0.16, -0.22 + 0.24 * Math.min(1, p * 1.4));
              cupGroup.rotation.z = Math.sin(e * 24) * 0.18;
              die.position.set(-0.18, 0.667 + Math.sin(p * Math.PI) * 0.12, 0.02);
              die.rotation.set(e * 8, e * 6, 0);
              guessBubble.visible = true;
            } else {
              const lift = Math.min(1, (e - 3.7) / 0.8);
              die.rotation.set(0, 0, Math.PI / 2);
              cupGroup.rotation.set(0, 0, 0);
              cupGroup.position.set(-0.18, 0.628 + lift * 0.22, 0.02 - lift * 0.18);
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
