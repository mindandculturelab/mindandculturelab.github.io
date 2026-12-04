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

function makeAnimalDisc(kind, radius = 0.046) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#f9f5ec";
  ctx.beginPath();
  ctx.arc(128, 128, 122, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#cfc3ae";
  ctx.lineWidth = 8;
  ctx.stroke();

  if (kind === "pig") {
    ctx.fillStyle = "#eca1b3";
    ctx.beginPath();
    ctx.ellipse(78, 76, 22, 28, -0.45, 0, Math.PI * 2);
    ctx.ellipse(178, 76, 22, 28, 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(128, 134, 66, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#dc7c94";
    ctx.beginPath();
    ctx.ellipse(128, 150, 29, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#482a32";
    ctx.beginPath();
    ctx.arc(117, 150, 4.5, 0, Math.PI * 2);
    ctx.arc(139, 150, 4.5, 0, Math.PI * 2);
    ctx.arc(103, 118, 6, 0, Math.PI * 2);
    ctx.arc(153, 118, 6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = "#3c3029";
    ctx.beginPath();
    ctx.ellipse(68, 92, 23, 13, -0.35, 0, Math.PI * 2);
    ctx.ellipse(188, 92, 23, 13, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(128, 132, 62, 56, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#3c3029";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = "#3c3029";
    ctx.beginPath();
    ctx.ellipse(98, 112, 19, 15, -0.3, 0, Math.PI * 2);
    ctx.ellipse(160, 126, 14, 12, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f0cab6";
    ctx.beginPath();
    ctx.ellipse(128, 158, 38, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#2b211c";
    ctx.beginPath();
    ctx.arc(104, 124, 5, 0, Math.PI * 2);
    ctx.arc(152, 124, 5, 0, Math.PI * 2);
    ctx.arc(114, 158, 4, 0, Math.PI * 2);
    ctx.arc(142, 158, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const side = new THREE.MeshStandardMaterial({ color: 0xf4efe4, roughness: 0.42 });
  const top = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4 });
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.02, 26), [side, top, side]);
  disc.castShadow = true;
  return disc;
}

/* ============================================================================
 * 1. DYAD & TRIAD COORDINATION (Rivero, Vasil, & Tomasello, 2026)
 * ========================================================================== */
export function buildTsaProcedure() {
  const root = new THREE.Group();
  const inspectables = [];

  // Compact preschool square table (1.06 x 1.06, height 0.62)
  const table = makeCompactTable(1.06, 1.06, 0.62);
  root.add(table);

  // Velcro strips on tabletop
  [-0.12, 0.12].forEach(function (vx) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.004, 0.28), materials.charcoal);
    strip.position.set(vx, 0.622, 0);
    root.add(strip);
  });

  // True SQUARE wooden coordination box (0.40 x 0.40 x 0.18)
  const boxGroup = new THREE.Group();
  const boxFloor = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.02, 0.4), materials.walnut);
  boxFloor.position.y = 0.632;
  boxFloor.receiveShadow = true;
  boxGroup.add(boxFloor);

  const felt = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), materials.sageFelt);
  felt.rotation.x = -Math.PI / 2;
  felt.position.y = 0.643;
  boxGroup.add(felt);

  [
    [0, 0.72, -0.186, 0.4, 0.16, 0.028],
    [0, 0.72, 0.186, 0.4, 0.16, 0.028],
    [-0.186, 0.72, 0, 0.028, 0.16, 0.344],
    [0.186, 0.72, 0, 0.028, 0.16, 0.344]
  ].forEach(function (w) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w[3], w[4], w[5]), materials.walnut);
    wall.position.set(w[0], w[1], w[2]);
    wall.castShadow = true;
    wall.receiveShadow = true;
    boxGroup.add(wall);
  });

  // Hinged clear glass lid (pivots at back edge z = -0.19)
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.802, -0.19);
  const lidFrame = new THREE.Mesh(new THREE.BoxGeometry(0.396, 0.014, 0.396), materials.glass);
  lidFrame.position.set(0, 0, 0.19);
  const latch = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.03, 0.016), materials.brass);
  latch.position.set(0, -0.008, 0.392);
  lidPivot.add(lidFrame, latch);
  boxGroup.add(lidPivot);

  const coinsGroup = new THREE.Group();
  boxGroup.add(coinsGroup);

  function layoutCoins(count) {
    coinsGroup.clear();
    const cols = count === 4 ? 2 : 3;
    for (let i = 0; i < count; i += 1) {
      const coin = new THREE.Group();
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.013, 24), materials.coinGold);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.031, 0.004, 8, 22), materials.brass);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.006;
      disc.castShadow = true;
      coin.add(disc, rim);
      const col = i % cols;
      const row = Math.floor(i / cols);
      coin.position.set((col - (cols - 1) / 2) * 0.092, 0.651, (row - 0.5) * 0.095);
      coinsGroup.add(coin);
    }
  }

  // Cohesive toddler seat specs right up at the compact table (±0.68)
  const redKeyMat = new THREE.MeshStandardMaterial({ color: palette.coralRed, roughness: 0.35 });
  const blueKeyMat = new THREE.MeshStandardMaterial({ color: palette.cobaltBlue, roughness: 0.35 });

  const seatSpecs = {
    west: {
      pos: [-0.68, 0, 0],
      rot: Math.PI / 2,
      shirt: 0x568265,
      pants: 0x3e4c59,
      skin: 0x8d5524,
      hair: 0x1a1210,
      hairStyle: "curls",
      blush: 0xb56b55,
      attachWorld: [-0.21, 0.72, 0],
      attachRot: [0, 0, Math.PI / 2],
      bubble: "“Blue!”",
      animalBubble: "“Pig!”"
    },
    north: {
      pos: [0, 0, -0.68],
      rot: 0,
      gender: "girl",
      shirt: 0xc45b7a,
      pants: 0x6b4a8a,
      skin: 0xf0c8a8,
      hair: 0x4a2f1c,
      hairStyle: "ponytail",
      hairTie: 0xe08c3c,
      attachWorld: [0, 0.72, -0.21],
      attachRot: [Math.PI / 2, 0, 0],
      bubble: "“Let’s do blue!”",
      animalBubble: "“Same pig!”"
    },
    east: {
      pos: [0.68, 0, 0],
      rot: -Math.PI / 2,
      gender: "girl",
      shirt: 0x5c738a,
      pants: 0x355f7a,
      skin: 0xc9926a,
      hair: 0x1a1210,
      hairStyle: "puffs",
      blush: 0xc47860,
      attachWorld: [0.21, 0.72, 0],
      attachRot: [0, 0, -Math.PI / 2],
      bubble: "“Okay, blue!”",
      animalBubble: "“Pig too!”"
    }
  };

  const sockets = {};
  Object.keys(seatSpecs).forEach(function (id) {
    const s = seatSpecs[id];
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.006, 20), materials.silver);
    plate.position.set(s.attachWorld[0] * 0.96, s.attachWorld[1], s.attachWorld[2] * 0.96);
    plate.rotation.set(s.attachRot[0], s.attachRot[1], s.attachRot[2]);
    boxGroup.add(plate);

    const attachedColor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.046, 0.046, 0.02, 26),
      blueKeyMat.clone()
    );
    attachedColor.position.set(s.attachWorld[0], s.attachWorld[1], s.attachWorld[2]);
    attachedColor.rotation.set(s.attachRot[0], s.attachRot[1], s.attachRot[2]);
    attachedColor.castShadow = true;
    attachedColor.visible = false;
    boxGroup.add(attachedColor);

    const attachedAnimal = makeAnimalDisc("pig", 0.046);
    attachedAnimal.position.set(s.attachWorld[0], s.attachWorld[1], s.attachWorld[2]);
    attachedAnimal.rotation.set(s.attachRot[0], s.attachRot[1], s.attachRot[2]);
    attachedAnimal.visible = false;
    boxGroup.add(attachedAnimal);

    sockets[id] = { colorMesh: attachedColor, animalMesh: attachedAnimal };
  });

  root.add(boxGroup);

  // Cohesive birch-and-sage Music Box Station nearby
  const musicStation = new THREE.Group();
  musicStation.position.set(1.18, 0, -0.92);
  musicStation.rotation.y = -0.52;

  const standTop = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.034, 28), materials.birch);
  standTop.position.y = 0.46;
  standTop.castShadow = true;
  const standLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.062, 0.46, 16), materials.chairWood);
  standLeg.position.y = 0.23;
  standLeg.castShadow = true;
  const mBody = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.23, 0.24), materials.walnut);
  mBody.position.y = 0.59;
  mBody.castShadow = true;
  const mFront = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.19, 0.012), materials.birch);
  mFront.position.set(0, 0.59, 0.121);
  const mRoof = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.032, 0.27), materials.sagePaint);
  mRoof.position.y = 0.72;
  mRoof.castShadow = true;
  const slot = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.012, 0.024), materials.charcoal);
  slot.position.set(0, 0.739, 0.03);
  const speaker = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.014, 24), materials.brass);
  speaker.rotation.x = Math.PI / 2;
  speaker.position.set(0, 0.59, 0.128);
  const speakerRing = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.006, 8, 24), materials.sagePaint);
  speakerRing.position.set(0, 0.59, 0.134);
  musicStation.add(standTop, standLeg, mBody, mFront, mRoof, slot, speaker, speakerRing);

  const notes = [
    makeNoteSprite("♪", "#285c3f"),
    makeNoteSprite("♫", "#cf7a40"),
    makeNoteSprite("♪", "#3b6e52")
  ];
  notes.forEach(function (n, idx) {
    n.position.set((idx - 1) * 0.09, 0.85, 0.02);
    musicStation.add(n);
  });
  musicStation.userData.thumbHide = true;
  root.add(musicStation);

  // Flying reward coin (for box -> music box animation & music-box click)
  const flyingCoin = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.013, 24), materials.coinGold);
  flyingCoin.visible = false;
  flyingCoin.castShadow = true;
  root.add(flyingCoin);

  // Seated toddlers & magnetic table keys
  const people = {};
  const keysInspectGroup = new THREE.Group();
  root.add(keysInspectGroup);

  Object.keys(seatSpecs).forEach(function (id) {
    const spec = seatSpecs[id];
    const seatGroup = new THREE.Group();
    seatGroup.position.set(spec.pos[0], 0, spec.pos[2]);
    seatGroup.rotation.y = spec.rot;

    const chair = makeChair(0.95);
    chair.position.z = -0.06;
    const child = makeChild(spec, 0.82);
    child.position.z = -0.03;

    // Keys sit right on the compact tabletop in front of the child (world radius ~0.37 from center)
    const redKey = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.02, 26), redKeyMat);
    const blueKey = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.02, 26), blueKeyMat);
    redKey.position.set(-0.085, 0.632, 0.31);
    blueKey.position.set(0.085, 0.632, 0.31);
    redKey.castShadow = true;
    blueKey.castShadow = true;

    const pigKey = makeAnimalDisc("pig", 0.046);
    const cowKey = makeAnimalDisc("cow", 0.046);
    pigKey.position.set(-0.085, 0.632, 0.31);
    cowKey.position.set(0.085, 0.632, 0.31);

    const bubbleColor = makeSpeechSprite(spec.bubble);
    bubbleColor.position.set(0, 1.38, 0.04);
    bubbleColor.visible = false;

    const bubbleAnimal = makeSpeechSprite(spec.animalBubble);
    bubbleAnimal.position.set(0, 1.38, 0.04);
    bubbleAnimal.visible = false;

    seatGroup.add(chair, child, redKey, blueKey, pigKey, cowKey, bubbleColor, bubbleAnimal);
    seatGroup.userData.thumbHide = true;
    root.add(seatGroup);

    people[id] = {
      group: seatGroup,
      child: child,
      redKey: redKey,
      blueKey: blueKey,
      pigKey: pigKey,
      cowKey: cowKey,
      bubbleColor: bubbleColor,
      bubbleAnimal: bubbleAnimal,
      spec: spec
    };
  });

  // Unlock ring around square box
  const focusRing = new THREE.Mesh(
    new THREE.RingGeometry(0.28, 0.315, 48),
    new THREE.MeshBasicMaterial({ color: 0x285c3f, side: THREE.DoubleSide, transparent: true, opacity: 0.55 })
  );
  focusRing.rotation.x = -Math.PI / 2;
  focusRing.position.y = 0.623;
  focusRing.userData.thumbHide = true;
  root.add(focusRing);

  // Micro-animation timers & full key-matching state
  let lidPeekUntil = 0;
  let musicChimeUntil = 0;
  let keyMatchStart = -1;
  let condition = "triad";
  let stepIndex = 0;

  // Register click-to-inspect targets!
  inspectables.push(
    tagInspectable(
      boxGroup,
      "square-box",
      "Pure Coordination Task box (40 × 40 cm)",
      "Velcroed to the center of the compact toddler table so children cannot twist it to peek at peers' sides. Each vertical wall has a concealed magnetic socket; only when all active partners place matching keys does the hinged glass lid unlock to release two brass coins per child.",
      [0.48, 1.48, 1.18],
      [0, 0.72, 0],
      function (nowSec) {
        lidPeekUntil = nowSec + 2.6;
      }
    ),
    tagInspectable(
      musicStation,
      "music-box",
      "Coin-Activated Music Box",
      "Positioned near the table to make the shared reward tangible without language-heavy explanation. Dropping a brass token into the top slot plays a celebratory melody—motivating every child during individual training and peer trials.",
      [1.75, 1.28, -0.08],
      [1.18, 0.62, -0.92],
      function (nowSec) {
        musicChimeUntil = nowSec + 2.8;
      }
    )
  );

  Object.keys(people).forEach(function (id) {
    const p = people[id];
    [p.redKey, p.blueKey, p.pigKey, p.cowKey, sockets[id].colorMesh, sockets[id].animalMesh].forEach(function (mesh) {
      const entry = tagInspectable(
        mesh,
        "magnetic-keys",
        "Magnetic Choice Keys (Red/Blue & Pig/Cow)",
        "Each child receives an identical pair of circular magnetic keys on the table edge (red & blue on Trials 1–3; pig & cow on Trial 4). Sticking a key onto one's own vertical side of the square box hides that choice from partners, requiring genuine coordination.",
        [-0.85, 1.32, 0.88],
        [-0.25, 0.66, 0.05],
        function (nowSec) {
          keyMatchStart = nowSec;
        }
      );
      if (inspectables.length < 3) inspectables.push(entry);
    });
  });

  const steps = [
    {
      short: "1. Apparatus",
      title: "The coordination box",
      badge: "Two coins for each child",
      body: "Same-aged peers sit around a child-sized square table. On it is a wooden box with a clear lid, brass coins, and a music box nearby. This walkthrough starts with two children.",
      why: "The box is the same whether two children or three have to match.",
      camera: { pos: [0.18, 2.35, 2.65], look: [0.08, 0.68, -0.06] },
      mode: "color",
      boxVisible: true,
      keysAttached: false,
      bubbles: false,
      condition: "dyad"
    },
    {
      short: "2. Training",
      title: "Individual training with adults",
      badge: "Matched to criterion before peer trials",
      body: "Before peers sit together, each child completes individual training: dropping brass coins into the music box (click the music box to hear/see it!), matching red and blue magnets to criterion, and unlocking the square box with adult scaffolding.",
      why: "Training every child to criterion ensures any group difficulty reflects peer decision coordination—not confusion about the matching rule.",
      camera: { pos: [-1.55, 2.7, 1.65], look: [-0.2, 0.72, -0.05] },
      mode: "color",
      boxVisible: true,
      keysAttached: false,
      bubbles: false
    },
    {
      short: "3. Warm-up",
      title: "Two children practice together",
      badge: "The box waits 10 seconds",
      body: "Two children sit together with red and blue magnetic keys on the table, and no box yet. The experimenter says, “Pick your color… Remember, you all need to pick the same color,” and waits 10 seconds before setting the box down.",
      why: "Holding the box back gives the two children time to agree before a magnet goes down.",
      camera: { pos: [0.1, 2.25, 2.45], look: [0, 0.66, 0] },
      mode: "color",
      boxVisible: false,
      keysAttached: false,
      bubbles: false,
      condition: "dyad"
    },
    {
      short: "4. Key Matching",
      title: "Two children match hidden keys",
      badge: "Each child picks a side the other cannot see",
      body: "Each child sticks one magnet to their own wall of the box, out of the other child's sight. If the keys do not match, the lid stays locked until they switch to the same color and the coins come out.",
      why: "The box blocks each child's view of the other side, so they have to talk, point, or check.",
      camera: { pos: [1.45, 2.7, 1.85], look: [0.05, 0.7, -0.05] },
      mode: "color",
      boxVisible: true,
      keysAttached: true,
      bubbles: false,
      autoPlay: true,
      condition: "dyad"
    },
    {
      short: "5. Three children",
      title: "A third child joins",
      badge: "Three sides of the box",
      body: "A third child sits down. Each child still chooses a key the others cannot see, so all three have to pick the same color before the lid opens.",
      why: "The box does not change. What changes is that three choices now have to match.",
      camera: { pos: [0.08, 2.73, 2.45], look: [0, 0.78, -0.04] },
      mode: "color",
      boxVisible: true,
      keysAttached: true,
      bubbles: true,
      condition: "triad"
    },
    {
      short: "6. Pig and cow",
      title: "The last trial uses animal keys",
      badge: "No extra instruction",
      body: "Red and blue magnets are replaced with pig and cow magnets. The three children still have to match, without being told the rule again.",
      why: "New pictures mean a child cannot simply repeat the color that worked last time.",
      camera: { pos: [0.15, 2.6, 2.25], look: [0, 0.7, 0.02] },
      mode: "animal",
      boxVisible: true,
      keysAttached: false,
      bubbles: false,
      condition: "triad"
    }
  ];

  function activeIds() {
    return condition === "dyad" ? ["west", "east"] : ["west", "north", "east"];
  }

  function resetStaticPose() {
    const st = steps[stepIndex];
    const ids = activeIds();
    const isAnimal = st.mode === "animal";
    layoutCoins(ids.length * 2);
    boxGroup.visible = st.boxVisible;
    boxGroup.position.x = 0;
    lidPivot.rotation.x = 0;
    flyingCoin.visible = false;

    Object.keys(people).forEach(function (id) {
      const p = people[id];
      const active = ids.indexOf(id) !== -1;
      p.group.visible = active;
      p.redKey.position.set(-0.085, 0.632, 0.31);
      p.blueKey.position.set(0.085, 0.632, 0.31);
      p.pigKey.position.set(-0.085, 0.632, 0.31);
      p.cowKey.position.set(0.085, 0.632, 0.31);
      p.redKey.rotation.set(0, 0, 0);
      p.blueKey.rotation.set(0, 0, 0);
      p.pigKey.rotation.set(0, 0, 0);
      p.cowKey.rotation.set(0, 0, 0);

      p.redKey.visible = active && !isAnimal;
      p.blueKey.visible = active && !isAnimal && !st.keysAttached;
      p.pigKey.visible = active && isAnimal && !st.keysAttached;
      p.cowKey.visible = active && isAnimal;

      p.bubbleColor.visible = active && st.bubbles && !isAnimal;
      p.bubbleAnimal.visible = active && st.bubbles && isAnimal;

      sockets[id].colorMesh.material.color.setHex(palette.cobaltBlue);
      sockets[id].colorMesh.visible = active && st.boxVisible && st.keysAttached && !isAnimal;
      sockets[id].animalMesh.visible = active && st.boxVisible && st.keysAttached && isAnimal;
      p.child.userData.leftArm.rotation.x = 0;
      p.child.userData.rightArm.rotation.x = 0;
    });

    focusRing.visible = st.boxVisible;
  }

  return {
    ...STUDY_META_BY_ID["tsa"],
    tabTag: "Ages 2–3 · Dyads & Triads",
    eyebrow: "Tasks · Rivero, Vasil, & Tomasello (2026)",
    dataHref: "../studies/tsa/data/",
    paperHref: "../studies/tsa/files/Rivero-et-al-2026-dyad-triad.pdf",
    condLabel: "Peer group size",
    conditions: [
      { value: "dyad", label: "Dyad (2 peers · 4 coins)" },
      { value: "triad", label: "Triad (3 peers · 6 coins)" }
    ],
    defaultCondition: "triad",
    iv: {
      name: "Peer group size",
      blurb: "Same coordination box and keys. The paper varies how many same-aged partners must match—two versus three—which changes seating and the number of coins on display.",
      mode: "levels",
      levels: [
        {
          value: "dyad",
          title: "Dyad",
          detail: "2 peers across the table · 4 coins under the lid (2 per child)."
        },
        {
          value: "triad",
          title: "Triad",
          detail: "3 peers on three sides · 6 coins under the lid (2 per child)."
        }
      ]
    },
    playLabel: "Watch key matching",
    clickTip: "Click the square box, music box, or keys to inspect",
    steps: steps,
    root: root,
    inspectables: inspectables,
    setCondition: function (val, nowSec) {
      condition = val;
      keyMatchStart = -1;
      resetStaticPose();
      if (steps[stepIndex].autoPlay) keyMatchStart = nowSec;
    },
    setStep: function (idx, nowSec) {
      stepIndex = idx;
      keyMatchStart = -1;
      resetStaticPose();
      if (steps[idx].autoPlay) keyMatchStart = nowSec;
    },
    playAction: function (nowSec) {
      if (!steps[stepIndex].boxVisible) {
        boxGroup.visible = true;
        focusRing.visible = true;
      }
      keyMatchStart = nowSec;
    },
    resetAction: function () {
      keyMatchStart = -1;
      musicChimeUntil = 0;
      lidPeekUntil = 0;
      flyingCoin.visible = false;
      resetStaticPose();
    },
    update: function (t) {
      const st = steps[stepIndex];
      const ids = activeIds();
      const isAnimal = st.mode === "animal";

      // Gentle toddler head & arm idle motion
      ids.forEach(function (id, idx) {
        const p = people[id];
        const head = p.child.userData.head;
        if (head) {
          head.rotation.y = Math.sin(t * 1.3 + idx * 1.7) * 0.1;
          head.rotation.x = 0.08;
        }
      });

      // Multi-phase Key-Matching Animation (7.6s total)
      // 0.0–1.5s: Partners lift keys onto vertical box walls (east places RED/COW mismatch!)
      // 1.5–2.8s: Box shakes gently (locked mismatch!)
      // 2.8–4.6s: Peers communicate ("Blue!" / "Pig!"), east swaps mismatch back to table & places matching BLUE/PIG
      // 4.6–7.6s: Unlock! Glass lid hinges open, gold coin arcs into music box slot, musical notes float!
      if (keyMatchStart >= 0) {
        const elapsed = t - keyMatchStart;
        if (elapsed <= 7.6) {
          boxGroup.visible = true;
          focusRing.visible = true;

          // Phase 1: initial placement
          const p1 = Math.min(1, Math.max(0, elapsed / 1.35));
          const ease1 = p1 * p1 * (3 - 2 * p1);

          ids.forEach(function (id) {
            const p = people[id];
            const isMismatcher = id === "east";
            p.child.userData.rightArm.rotation.x = -Math.sin(p1 * Math.PI) * 0.42;

            if (p1 < 1) {
              sockets[id].colorMesh.visible = false;
              sockets[id].animalMesh.visible = false;
              const movingMesh = isAnimal
                ? (isMismatcher ? p.cowKey : p.pigKey)
                : (isMismatcher ? p.redKey : p.blueKey);
              const startX = isMismatcher ? -0.085 : (isAnimal ? -0.085 : 0.085);
              movingMesh.visible = true;
              movingMesh.position.set(
                startX * (1 - ease1),
                0.632 + Math.sin(ease1 * Math.PI) * 0.14 + ease1 * 0.088,
                0.31 + (0.47 - 0.31) * ease1
              );
              movingMesh.rotation.x = ease1 * (Math.PI / 2);
            } else if (elapsed < 2.9) {
              // Attached with mismatch on east!
              if (!isAnimal) {
                p.blueKey.visible = isMismatcher;
                p.redKey.visible = !isMismatcher;
                p.redKey.position.set(-0.085, 0.632, 0.31);
                p.redKey.rotation.set(0, 0, 0);
                sockets[id].colorMesh.visible = true;
                sockets[id].colorMesh.material.color.setHex(isMismatcher ? palette.coralRed : palette.cobaltBlue);
              } else {
                p.pigKey.visible = isMismatcher;
                p.cowKey.visible = !isMismatcher;
                p.cowKey.position.set(0.085, 0.632, 0.31);
                p.cowKey.rotation.set(0, 0, 0);
                sockets[id].animalMesh.visible = true;
              }
            }
          });

          // Phase 2: Mismatch lock shake (1.45s - 2.65s)
          if (elapsed >= 1.45 && elapsed < 2.65) {
            boxGroup.position.x = Math.sin((elapsed - 1.45) * 34) * 0.014;
            focusRing.material.color.setHex(palette.coralRed);
          } else {
            boxGroup.position.x = 0;
            focusRing.material.color.setHex(0x285c3f);
          }

          // Phase 3: Peer speech bubbles + east swaps to matching key (2.65s - 4.5s)
          if (elapsed >= 2.65 && elapsed < 4.55) {
            const pSwap = Math.min(1, (elapsed - 2.85) / 1.45);
            const easeSwap = Math.max(0, pSwap * pSwap * (3 - 2 * pSwap));
            ids.forEach(function (id) {
              const p = people[id];
              p.bubbleColor.visible = !isAnimal;
              p.bubbleAnimal.visible = isAnimal;
            });
            const eastP = people.east;
            eastP.child.userData.leftArm.rotation.x = -Math.sin(easeSwap * Math.PI) * 0.45;
            if (pSwap < 0.98) {
              sockets.east.colorMesh.visible = false;
              sockets.east.animalMesh.visible = false;
              const goodKey = isAnimal ? eastP.pigKey : eastP.blueKey;
              const oldKey = isAnimal ? eastP.cowKey : eastP.redKey;
              oldKey.visible = true;
              oldKey.position.set(isAnimal ? 0.085 : -0.085, 0.632, 0.31);
              oldKey.rotation.set(0, 0, 0);
              goodKey.visible = true;
              const gx = isAnimal ? -0.085 : 0.085;
              goodKey.position.set(
                gx * (1 - easeSwap),
                0.632 + Math.sin(easeSwap * Math.PI) * 0.14 + easeSwap * 0.088,
                0.31 + (0.47 - 0.31) * easeSwap
              );
              goodKey.rotation.x = easeSwap * (Math.PI / 2);
            }
          }

          // Phase 4: All match -> Lid hinges open + coin flies to music box + chime notes!
          if (elapsed >= 4.55) {
            ids.forEach(function (id) {
              const p = people[id];
              p.bubbleColor.visible = st.bubbles && !isAnimal;
              p.bubbleAnimal.visible = st.bubbles && isAnimal;
              if (!isAnimal) {
                p.blueKey.visible = false;
                p.redKey.visible = true;
                p.redKey.position.set(-0.085, 0.632, 0.31);
                p.redKey.rotation.set(0, 0, 0);
                sockets[id].colorMesh.visible = true;
                sockets[id].colorMesh.material.color.setHex(palette.cobaltBlue);
              } else {
                p.pigKey.visible = false;
                p.cowKey.visible = true;
                p.cowKey.position.set(0.085, 0.632, 0.31);
                p.cowKey.rotation.set(0, 0, 0);
                sockets[id].animalMesh.visible = true;
              }
            });

            const openP = Math.min(1, (elapsed - 4.55) / 0.75);
            lidPivot.rotation.x = -0.92 * (1 - Math.pow(1 - openP, 3));

            const coinP = Math.min(1, Math.max(0, (elapsed - 5.1) / 1.25));
            if (coinP > 0 && coinP < 1) {
              flyingCoin.visible = true;
              flyingCoin.position.set(
                1.18 * coinP,
                0.68 + Math.sin(coinP * Math.PI) * 0.45 + coinP * 0.08,
                -0.92 * coinP
              );
              flyingCoin.rotation.z = coinP * Math.PI * 3;
            } else {
              flyingCoin.visible = false;
            }

            if (elapsed >= 6.2) {
              musicChimeUntil = Math.max(musicChimeUntil, keyMatchStart + 7.6);
            }
          }
        } else {
          keyMatchStart = -1;
          resetStaticPose();
        }
      }

      // Click-lid-peek micro-action
      if (keyMatchStart < 0) {
        const targetLid = t < lidPeekUntil ? -0.78 : 0;
        lidPivot.rotation.x += (targetLid - lidPivot.rotation.x) * 0.14;
      }

      // Floating musical chime notes on Music Box
      const chiming = t < musicChimeUntil;
      notes.forEach(function (n, idx) {
        if (chiming) {
          const cyc = ((t * 1.4 + idx * 0.33) % 1);
          n.position.y = 0.78 + cyc * 0.36;
          n.position.x = (idx - 1) * 0.1 + Math.sin(t * 4 + idx) * 0.025;
          n.material.opacity = Math.sin(cyc * Math.PI);
        } else {
          n.material.opacity *= 0.88;
        }
      });

      if (focusRing.visible) {
        const pulse = 1 + Math.sin(t * 3) * 0.035;
        focusRing.scale.set(pulse, pulse, 1);
      }
    }
  };
}
