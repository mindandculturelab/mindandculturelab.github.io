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

import { makeScratchSheet } from "./scratch-sheet.js";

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

  // 5 already-drawn scratch sheets: the previous child used the ones this child was about to draw on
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
  trashGroup.userData.thumbHide = true;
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

  const NOTE_TEXT = {
    baseline: "A kid that was here before drew on these scratch sheets.",
    "accidental-remorse": "A kid that was here before you did not know these were for you, and they drew on them, accidentally. They are really sorry that they used the scratch sheets.",
    "accidental-no-remorse": "A kid that was here before you did not know these were for you, and they drew on them, accidentally. They are not sorry that they used the scratch sheets.",
    "intentional-remorse": "A kid that was here before you knew these were for you, but they drew on them anyway, on purpose. They are really sorry that they used the scratch sheets.",
    "intentional-no-remorse": "A kid that was here before you knew these were for you, but they drew on them anyway, on purpose. They are not sorry that they used the scratch sheets."
  };

  function makeNoteCard() {
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 400;
    const ctx = canvas.getContext("2d");
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.34, 0.21),
      new THREE.MeshBasicMaterial({ map: texture })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(0.02, 0.626, -0.24);
    function setText(text) {
      ctx.fillStyle = "#f7f1e4";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = "#cbb892";
      ctx.lineWidth = 10;
      ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);
      ctx.fillStyle = "#2a241c";
      ctx.font = "600 28px 'Source Sans 3', sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      const words = String(text || "").split(/\s+/);
      const lines = [];
      let line = "";
      words.forEach(function (word) {
        const next = line ? line + " " + word : word;
        if (ctx.measureText(next).width > 560 && line) {
          lines.push(line);
          line = word;
        } else {
          line = next;
        }
      });
      if (line) lines.push(line);
      lines.slice(0, 8).forEach(function (ln, i) {
        ctx.fillText(ln, 36, 36 + i * 40);
      });
      texture.needsUpdate = true;
    }
    setText(NOTE_TEXT["accidental-remorse"]);
    return { mesh: mesh, setText: setText };
  }

  const noteCard = makeNoteCard();
  root.add(noteCard.mesh);
  let condition = "accidental-remorse";

  let stepIndex = 0;
  let animStart = -1;
  let bellUntil = 0;

  inspectables.push(
    tagInspectable(
      peerSheetsGroup,
      "scratch-sheets",
      "Five scratch sheets, already drawn on",
      "These are the five sheets the child was about to draw on. A previous child had already used them, so this child cannot complete the activity and cannot keep the sheets. Each one goes into the manila envelope or the trash.",
      [0.92, 1.92, 1.48],
      [0, 0.64, 0.1]
    ),
    tagInspectable(
      envelopeGroup,
      "return-envelope",
      "Manila Return Envelope (Forgiveness)",
      "Sheets the child returns go in this envelope, back to the child who drew on them.",
      [-0.45, 1.32, 0.92],
      [-0.36, 0.64, 0.08]
    ),
    tagInspectable(
      trashGroup,
      "trash-can",
      "Discard Trash Can",
      "Sheets the child does not return go in the trash. The child cannot keep any of the five sheets.",
      [0.72, 1.18, 0.92],
      [0.52, 0.3, 0.14]
    ),
    tagInspectable(
      bellGroup,
      "privacy-bell",
      "Brass Privacy Bell",
      "The experimenter turns their back completely so the child sorts all 5 sheets unobserved, then rings the brass bell to signal completion before answering the 1–6 badness judgment.",
      [0.88, 1.86, 1.28],
      [0.32, 0.66, -0.14],
      function (nowSec) { bellUntil = nowSec + 2.0; }
    ),
    tagInspectable(
      noteCard.mesh,
      "transgression-note",
      "The note about the scratch sheets",
      "The note says what the previous child did, whether it was an accident, and whether they are sorry. That note is the manipulation.",
      [0.78, 1.82, 1.22],
      [0.02, 0.64, -0.22]
    )
  );

  const steps = [
    {
      short: "1. Already drawn on",
      title: "The five sheets were already used",
      badge: "Practice sheet, then a box of five",
      body: "The experimenter draws a star on one magic color scratch sheet, then the child practices. They are told they will make five more drawings. The box is already drawn on: \"Oh no, it looks like someone before you already drew on them and you won't get to complete this activity. We don't have any more of these.\" The note is one of five. \"A kid that was here before drew on these scratch sheets.\" Or the previous child did not know the sheets were for this one and drew on them accidentally, and is really sorry — or is not sorry. Or they knew the sheets were for this one and drew on them on purpose, and are really sorry — or are not sorry.",
      why: "The harm is that this child cannot do the activity. The note says whether that was an accident, and whether the other child is sorry.",
      camera: childPov.overview,
      expTurned: false
    },
    {
      short: "2. Privacy & Bell",
      title: "Envelope or trash, in private",
      badge: "Experimenter turns around · Ring bell when done",
      body: "The child cannot keep any of the five already-drawn sheets. Each one goes into the manila envelope for the child who drew on them, or into the trash, while the experimenter is turned away. Press play to see four sheets returned in this example.",
      why: "Deciding in private means the choice is not about looking forgiving for an audience.",
      camera: childPov.close,
      expTurned: true,
      autoPlay: true
    },
    {
      short: "3. Moral Judgment",
      title: "A 1–6 badness rating",
      badge: "After the bell",
      body: "After the bell, the child rates the action from \"very, very good\" (1) to \"very, very bad\" (6).",
      why: "The rating is about using the scratch sheets, which is the same event in every condition. The note is what differs.",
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
      { value: "baseline", label: "Baseline" },
      { value: "accidental-remorse", label: "Accidental, sorry" },
      { value: "accidental-no-remorse", label: "Accidental, not sorry" },
      { value: "intentional-remorse", label: "On purpose, sorry" },
      { value: "intentional-no-remorse", label: "On purpose, not sorry" }
    ],
    defaultCondition: "accidental-remorse",
    iv: {
      name: "The note",
      blurb: "The child was about to draw on five scratch sheets. A previous child had already drawn on them. The note is what changes.",
      mode: "levels",
      levels: [
        {
          value: "baseline",
          title: "Baseline",
          detail: "\"A kid that was here before drew on these scratch sheets.\""
        },
        {
          value: "accidental-remorse",
          title: "Accidental, sorry",
          detail: "\"A kid that was here before you did not know these were for you, and they drew on them, accidentally. They are really sorry that they used the scratch sheets.\""
        },
        {
          value: "accidental-no-remorse",
          title: "Accidental, not sorry",
          detail: "\"A kid that was here before you did not know these were for you, and they drew on them, accidentally. They are not sorry that they used the scratch sheets.\""
        },
        {
          value: "intentional-remorse",
          title: "On purpose, sorry",
          detail: "\"A kid that was here before you knew these were for you, but they drew on them anyway, on purpose. They are really sorry that they used the scratch sheets.\""
        },
        {
          value: "intentional-no-remorse",
          title: "On purpose, not sorry",
          detail: "\"A kid that was here before you knew these were for you, but they drew on them anyway, on purpose. They are not sorry that they used the scratch sheets.\""
        }
      ]
    },
    playLabel: "Watch private decision",
    clickTip: "Click the scratch sheets, the note, the envelope, the trash can, or the bell",
    steps: steps,
    root: root,
    inspectables: inspectables,
    setCondition: function (val, nowSec) {
      condition = val || condition;
      noteCard.setText(NOTE_TEXT[condition] || NOTE_TEXT["accidental-remorse"]);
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
          const returnCount = 4;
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
