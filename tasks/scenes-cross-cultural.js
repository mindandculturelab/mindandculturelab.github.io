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
 * Fairness Task (Inequity Game) — full scene used by the battery's Fairness view.
 * Actor (POV, at the green/red handles) · Recipient across the board · Experimenter at the actor's right.
 * ========================================================================== */
const FAIR_TRIALS = {
  AI: { actor: 4, recip: 1 },
  EQ: { actor: 1, recip: 1 },
  XAI: { actor: 4, recip: 0 }
};
const FAIR_SLOTS = {
  0: [],
  1: [[0, 0]],
  2: [[-0.02, 0], [0.02, 0]],
  3: [[-0.02, -0.02], [0.02, -0.02], [0, 0.02]],
  4: [[-0.02, -0.02], [0.02, -0.02], [-0.02, 0.02], [0.02, 0.02]]
};
const BOWL_SLOTS = [
  [-0.02, -0.02], [0.02, -0.02], [-0.02, 0.02], [0.02, 0.02],
  [0, 0], [0, -0.034], [0, 0.034], [0.034, 0]
];

function fairClamp(x) {
  return Math.max(0, Math.min(1, x));
}
function fairEase(x) {
  return x * x * (3 - 2 * x);
}

function buildFairnessRig() {
  const group = new THREE.Group();
  group.visible = false;

  /* ---- People ---- */
  const actorSeat = new THREE.Group();
  actorSeat.position.set(-0.86, 0, 0);
  actorSeat.rotation.y = Math.PI / 2;
  const actorChild = makeChild({
    shirt: 0x568265,
    pants: 0x3e4c59,
    skin: 0xc9926a,
    hair: 0x2a1e17,
    hairStyle: "parted",
    blush: 0xc47860
  }, 0.86);
  actorSeat.add(makeChair(0.95), actorChild);

  const recipSeat = new THREE.Group();
  recipSeat.position.set(0.86, 0, 0);
  recipSeat.rotation.y = -Math.PI / 2;
  const recipChild = makeChild({
    gender: "girl",
    shirt: 0x5c738a,
    pants: 0xc45b7a,
    skin: 0x8d5524,
    hair: 0x1a1210,
    hairStyle: "puffs",
    blush: 0xb56b55
  }, 0.86);
  recipSeat.add(makeChair(0.95), recipChild);

  // Experimenter sits to the actor's right (actor faces +x, so right is +z)
  const expSeat = new THREE.Group();
  expSeat.position.set(-0.42, 0, 0.8);
  expSeat.rotation.y = Math.PI;
  const expChild = makeChild({
    shirt: 0x7a5c8f,
    pants: 0x333c47,
    skin: 0xf0cab0,
    hair: 0x5a3e28,
    hairStyle: "parted"
  }, 1.0);
  expSeat.add(makeChair(1.05), expChild);
  group.add(actorSeat, recipSeat, expSeat);

  const labels = [
    ["Actor (POV)", -0.86, 1.42, 0],
    ["Recipient", 0.86, 1.42, 0],
    ["Experimenter", -0.42, 1.58, 0.8]
  ].map(function (spec) {
    const s = makeSpeechSprite(spec[0]);
    s.scale.set(0.5, 0.18, 1);
    s.position.set(spec[1], spec[2], spec[3]);
    group.add(s);
    return s;
  });

  /* ---- Board (origin on the tabletop) ---- */
  const board = new THREE.Group();
  board.position.set(0, 0.62, 0);
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.02, 0.42), materials.birch);
  base.position.y = 0.01;
  base.receiveShadow = true;
  base.castShadow = true;
  board.add(base);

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
  const actorBowl = makeBowl(BOWL_X.actor, 0x7a4a2a);
  const trashBowl = makeBowl(BOWL_X.trash, 0xc94a3d);
  const recipBowl = makeBowl(BOWL_X.recip, 0x8d949b);
  board.add(actorBowl, trashBowl, recipBowl);

  // Two see-saw trays on posts, each between a child's bowl and the middle trash bowl
  const PIVOT_L = { x: -0.135, y: 0.18 };
  const PIVOT_R = { x: 0.135, y: 0.18 };
  const TILT = 0.4;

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
    board.add(post, axle);
    board.add(tray);
    return tray;
  }
  const trayL = makeTray(PIVOT_L);
  const trayR = makeTray(PIVOT_R);

  // Green (accept) and red (reject) handles at the actor's end of the board
  function makeHandle(z, colorHex) {
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.04, 0.03, 20), materials.walnut);
    foot.position.set(-0.45, 0.035, z);
    foot.castShadow = true;
    board.add(foot);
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
    board.add(h);
    return h;
  }
  const greenHandle = makeHandle(-0.075, 0x3b8c58);
  const redHandle = makeHandle(0.075, 0xc94a3d);

  group.add(board);

  /* ---- Resources (coins) ---- */
  const CANDY_COLORS = [0xe85d75, 0xf2a93b, 0xf4d348, 0xe85d75];
  function makeFairCandy(i) {
    const c = makeCandy(CANDY_COLORS[i % CANDY_COLORS.length], 0.017);
    c.visible = false;
    board.add(c);
    return c;
  }
  const coins = [[], []];
  for (let i = 0; i < 4; i += 1) {
    coins[0].push(makeFairCandy(i));
    coins[1].push(makeFairCandy(i + 1));
  }
  const COIN_Y = 0.011;

  /* ---- State + pose ---- */
  const state = {
    trial: "AI",
    dealt: false,
    kind: null,
    startT: -1,
    showActor: false
  };

  function durationFor(kind) {
    const tr = FAIR_TRIALS[state.trial];
    if (kind === "deal") return 0.5 + (tr.actor + tr.recip) * 0.22 + 0.7;
    return 3.4;
  }

  function renderPose(kind, e) {
    const tr = FAIR_TRIALS[state.trial];
    const counts = [tr.actor, tr.recip];
    let dir = 0;
    let pull = 0;
    let tiltP = 0;
    if (kind === "accept" || kind === "reject") {
      dir = kind === "accept" ? 1 : -1;
      pull = fairEase(fairClamp(e / 0.5));
      tiltP = fairEase(fairClamp((e - 0.45) / 0.7));
    }
    greenHandle.rotation.z = kind === "accept" ? pull * 0.55 : 0;
    redHandle.rotation.z = kind === "reject" ? pull * 0.55 : 0;
    actorChild.userData.leftArm.rotation.x = kind === "accept" ? -0.5 * pull : 0;
    actorChild.userData.rightArm.rotation.x = kind === "reject" ? -0.5 * pull : 0;

    const angL = dir * TILT * tiltP;
    const angR = -dir * TILT * tiltP;
    trayL.rotation.z = angL;
    trayR.rotation.z = angR;

    // Experimenter reaches toward the trays while dealing
    const dealP = kind === "deal" ? fairClamp(e / durationFor("deal")) : 0;
    expChild.userData.rightArm.rotation.x = -0.75 * Math.sin(dealP * Math.PI);
    expChild.userData.head.rotation.y = -0.35 * Math.sin(dealP * Math.PI);

    let idx = 0;
    [0, 1].forEach(function (side) {
      const pivot = side === 0 ? PIVOT_L : PIVOT_R;
      const ang = side === 0 ? angL : angR;
      const slots = FAIR_SLOTS[counts[side]];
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
        let vis = state.dealt;

        if (kind === "deal") {
          const k = fairClamp((e - (0.5 + idx * 0.22)) / 0.3);
          vis = k > 0;
          // Candies travel in from the experimenter's side of the board
          const fall = 1 - k;
          pz += fall * (0.75 - sz);
          py += fall * 0.14 + Math.sin(k * Math.PI) * 0.04;
        } else if (kind === "accept" || kind === "reject") {
          vis = true;
          const s = fairEase(fairClamp((e - (1.1 + idx * 0.12)) / 0.6));
          if (s > 0) {
            let bowlX = BOWL_X.trash;
            let slot = BOWL_SLOTS[side * 4 + i];
            if (kind === "accept") {
              bowlX = side === 0 ? BOWL_X.actor : BOWL_X.recip;
              slot = BOWL_SLOTS[i];
            }
            const tx = bowlX + slot[0];
            const tz = slot[1];
            const ty = 0.03;
            px += (tx - px) * s;
            pz += (tz - pz) * s;
            py = py + (ty - py) * s * s;
          }
        }
        coin.position.set(px, py, pz);
        coin.rotation.z = kind === "deal" || kind === null ? ang : ang * (1 - fairClamp((e - 1.1) / 0.6));
        coin.visible = vis;
        idx += 1;
      });
    });
  }

  function applyVisibility() {
    actorChild.visible = state.showActor;
    labels.forEach(function (s) {
      s.visible = state.showActor;
    });
  }

  const api = {
    group: group,
    setStepState: function (st) {
      state.trial = st.trial || "AI";
      state.dealt = Boolean(st.dealt);
      state.showActor = Boolean(st.showActor);
      state.kind = null;
      state.startT = -1;
      applyVisibility();
      renderPose(null, 0);
    },
    play: function (kind, nowSec) {
      state.kind = kind;
      state.dealt = kind !== "deal";
      state.startT = nowSec;
      renderPose(kind, 0);
    },
    update: function (t) {
      applyVisibility();
      if (state.startT < 0) return;
      const e = t - state.startT;
      const dur = durationFor(state.kind);
      renderPose(state.kind, Math.min(e, dur));
      if (e >= dur) {
        if (state.kind === "deal") state.dealt = true;
        state.startT = -1;
      }
    },
    tag: function (tagInspectable) {
      tagInspectable(
        greenHandle,
        "fair-green-handle",
        "Green handle (accept)",
        "Pulling the green handle accepts the distribution: the trays tilt toward the outside and each child's candies slide into their own bowl.",
        [-0.52, 1.0, 0.16],
        [-0.45, 0.78, -0.02],
        function (nowSec) { api.play("accept", nowSec); }
      );
      tagInspectable(
        redHandle,
        "fair-red-handle",
        "Red handle (reject)",
        "Pulling the red handle rejects the distribution: the trays tilt toward the middle and all the candies slide into the red trash bowl.",
        [-0.52, 1.0, 0.16],
        [-0.45, 0.78, 0.02],
        function (nowSec) { api.play("reject", nowSec); }
      );
      tagInspectable(
        trayL,
        "fair-actor-tray",
        "Actor's candy tray",
        "The experimenter places the actor's candies here: four in an advantageous-inequity (AI) trial, one in an equal (EQ) trial.",
        [-0.5, 1.02, 0.34],
        [-0.14, 0.78, 0]
      );
      tagInspectable(
        trayR,
        "fair-recipient-tray",
        "Recipient's candy tray",
        "The recipient's candies sit here: one in an AI or EQ trial, and zero in the extreme AI (XAI) trial.",
        [0.5, 1.02, 0.34],
        [0.14, 0.78, 0]
      );
      tagInspectable(
        trashBowl,
        "fair-trash-bowl",
        "Trash bowl (middle)",
        "If the child rejects, both trays tilt toward the middle and every candy ends up in this bowl, so neither child keeps anything from that trial.",
        [0, 1.1, 0.5],
        [0, 0.68, 0]
      );
    }
  };
  return api;
}

/* ============================================================================
 * Trustworthiness Task — full scene used by the battery's Trust view.
 * Child (POV) at the open, yellow-dish end · Experimenter in front, across the apparatus.
 * All positions are in table space (origin = table centre, y = 0.62 is the tabletop).
 * ========================================================================== */
function trustRamp(x) {
  return x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
}

function buildTrustRig() {
  const group = new THREE.Group();
  group.visible = false;

  const TOP = 0.62;
  const X0 = -0.3; // open end of the apparatus (child's side)
  const X1 = 0.2; // closed far end
  const CX = (X0 + X1) / 2;
  const LANE_NEAR = 0.09;
  const LANE_FAR = -0.09;
  const NEAR_DISH_X = -0.2;
  const FAR_DISH_X = 0.07;
  const REST_HANDLE = -0.34; // handle end of the short tool when resting in the far lane
  const SHORT = 0.22;
  const SLEEVE = 0.06;

  /* ---- People ---- */
  const actorSeat = new THREE.Group();
  actorSeat.position.set(-0.86, 0, 0);
  actorSeat.rotation.y = Math.PI / 2;
  const actorChild = makeChild({
    gender: "girl",
    shirt: 0xe08c3c,
    pants: 0x6b4a8a,
    skin: 0xf2ccb0,
    hair: 0xc4a05a,
    hairStyle: "ponytail",
    hairTie: 0x568265
  }, 0.86);
  actorSeat.add(makeChair(0.95), actorChild);

  // Experimenter sits in front of the child, across the apparatus
  const expSeat = new THREE.Group();
  expSeat.position.set(0.86, 0, 0);
  expSeat.rotation.y = -Math.PI / 2;
  const expChild = makeChild({
    shirt: 0x7a5c8f,
    pants: 0x333c47,
    skin: 0xf0cab0,
    hair: 0x5a3e28,
    hairStyle: "parted"
  }, 1.0);
  expSeat.add(makeChair(1.05), expChild);
  group.add(actorSeat, expSeat);

  /* ---- Apparatus (two lanes, plexiglass top, open at the child's end) ---- */
  const app = new THREE.Group();
  app.position.set(0, TOP, 0);
  const W = X1 - X0;
  const baseMesh = new THREE.Mesh(new THREE.BoxGeometry(W, 0.014, 0.38), materials.birch);
  baseMesh.position.set(CX, 0.007, 0);
  baseMesh.receiveShadow = true;
  baseMesh.castShadow = true;
  app.add(baseMesh);
  [
    [CX, 0.059, -0.185, W, 0.09, 0.014],
    [CX, 0.059, 0.185, W, 0.09, 0.014],
    [X1, 0.059, 0, 0.014, 0.09, 0.38],
    [CX, 0.059, 0, W, 0.09, 0.012],
    [-0.02, 0.059, 0.09, 0.014, 0.09, 0.17]
  ].forEach(function (w) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w[3], w[4], w[5]), materials.walnut);
    m.position.set(w[0], w[1], w[2]);
    m.castShadow = true;
    app.add(m);
  });
  const plexi = new THREE.Mesh(new THREE.BoxGeometry(W, 0.006, 0.38), materials.glass);
  plexi.position.set(CX, 0.108, 0);
  app.add(plexi);
  group.add(app);

  /* ---- Dishes + candies ---- */
  const nearDish = new THREE.Group();
  const ndBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 0.022, 0.1),
    new THREE.MeshStandardMaterial({ color: 0xd8c948, roughness: 0.45 })
  );
  ndBox.castShadow = true;
  nearDish.add(ndBox);
  const nearCandies = [];
  [[-0.024, 0], [0.024, 0]].forEach(function (pt, i) {
    const c = makeCandy(i === 0 ? 0xe85d75 : 0xf2a93b, 0.016);
    c.position.set(pt[0], 0.02, pt[1]);
    nearDish.add(c);
    nearCandies.push(c);
  });
  group.add(nearDish);

  const farDish = new THREE.Group();
  const fdBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.022, 0.11),
    new THREE.MeshStandardMaterial({ color: 0x3f74b8, roughness: 0.45 })
  );
  fdBox.castShadow = true;
  farDish.add(fdBox);
  group.add(farDish);

  const CANDY_COLS = [0xe85d75, 0xf2a93b, 0xf4d348, 0xe85d75, 0xf2a93b, 0xf4d348];
  const farCandies = CANDY_COLS.map(function (col) {
    const c = makeCandy(col, 0.016);
    group.add(c);
    return c;
  });
  function farSlot(i) {
    return [((i % 3) - 1) * 0.032, (Math.floor(i / 3) - 0.5) * 0.034];
  }
  const STAGE = farCandies.map(function (_, i) {
    return [-0.56 + Math.floor(i / 3) * 0.045, ((i % 3) - 1) * 0.045];
  });

  /* ---- Tools ---- */
  const rodMat = new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.38 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xd63b2f, roughness: 0.35 });
  function makeRod(len, withHook) {
    const g = new THREE.Group();
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, len, 14), rodMat);
    r.rotation.z = Math.PI / 2;
    r.position.x = len / 2;
    r.castShadow = true;
    g.add(r);
    if (withHook) {
      const hook = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.005, 8, 18, Math.PI * 1.3), materials.silver);
      hook.rotation.x = Math.PI / 2;
      hook.position.set(len, 0, 0.012);
      g.add(hook);
    }
    return g;
  }
  const rodB = makeRod(SHORT, true); // the child's short tool (with the hook)
  const rodA = makeRod(SHORT, false); // the other child's short tool
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.0165, 0.0165, SLEEVE, 18), redMat);
  sleeve.rotation.z = Math.PI / 2;
  sleeve.castShadow = true;
  group.add(rodB, rodA, sleeve);

  /* ---- Bags (brown sticker = the child's; black sticker = the other child's) ---- */
  function makeBag(z, stickerHex) {
    const b = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.075, 0.14, 0.1),
      new THREE.MeshStandardMaterial({ color: 0xd8be96, roughness: 0.85 })
    );
    body.position.y = 0.07;
    body.castShadow = true;
    const dot = new THREE.Mesh(
      new THREE.CircleGeometry(0.024, 24),
      new THREE.MeshStandardMaterial({ color: stickerHex, roughness: 0.6 })
    );
    dot.rotation.y = -Math.PI / 2;
    dot.position.set(-0.0385, 0.075, 0);
    b.add(body, dot);
    b.position.set(-0.12, TOP, z);
    return b;
  }
  const BAG_OWN_Z = 0.38;
  const BAG_OTHER_Z = -0.38;
  const bagOwn = makeBag(BAG_OWN_Z, 0x6b3f22);
  const bagOther = makeBag(BAG_OTHER_Z, 0x141414);
  group.add(bagOwn, bagOther);

  function label(text, x, y, z, w) {
    const s = makeSpeechSprite(text);
    s.scale.set(w || 0.42, (w || 0.42) * 0.36, 1);
    s.position.set(x, y, z);
    s.visible = false;
    group.add(s);
    return s;
  }
  const lblNear = label("2 candies", NEAR_DISH_X, TOP + 0.2, LANE_NEAR + 0.1, 0.28);
  const lblFar = label("6 candies", FAR_DISH_X, TOP + 0.2, LANE_FAR - 0.1, 0.28);
  const lblShort = label("Too short!", -0.02, TOP + 0.24, LANE_FAR, 0.34);
  const lblOwn = label("Your bag", -0.12, TOP + 0.27, BAG_OWN_Z, 0.34);
  const lblOther = label("Their bag", -0.12, TOP + 0.27, BAG_OTHER_Z, 0.34);
  const lblOwnN = label("4 candies", -0.12, TOP + 0.27, BAG_OWN_Z, 0.34);
  const lblOtherN = label("2 candies", -0.12, TOP + 0.27, BAG_OTHER_Z, 0.34);

  /* ---- Poses ---- */
  function clamp01(x) {
    return Math.max(0, Math.min(1, x));
  }
  function ease(x) {
    x = clamp01(x);
    return x * x * (3 - 2 * x);
  }
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }
  function rodY(centerX) {
    return TOP + 0.03 + 0.034 * trustRamp((centerX - (X0 - 0.12)) / 0.1);
  }
  function placeRod(rod, handleX, z, len, lift) {
    rod.position.set(handleX, rodY(handleX + len / 2) + (lift || 0), z);
    rod.rotation.set(0, 0, 0);
  }
  function placeLong(handleX, z) {
    placeRod(rodA, handleX, z, SHORT);
    sleeve.position.set(handleX + SHORT + SLEEVE / 2, rodY(handleX + SHORT), z);
    placeRod(rodB, handleX + SHORT + SLEEVE, z, SHORT);
  }
  function placeDish(d, x, z) {
    d.position.set(x, TOP + 0.025, z);
  }
  function placeFarCandies(dishX) {
    farCandies.forEach(function (c, i) {
      const sl = farSlot(i);
      c.position.set(dishX + sl[0], TOP + 0.042, LANE_FAR + sl[1]);
      c.rotation.set(0, 0, 0);
      c.visible = true;
    });
  }

  // Each stage returns the pose at time e (seconds) within the stage; `dur` is the stage length.
  const stages = {
    setup: { dur: 0 },
    dishes: { dur: 0 },
    hold: { dur: 0 },
    short: { dur: 5.2 },
    bags: { dur: 0 },
    gift: { dur: 3.2 },
    retrieve: { dur: 5.2 },
    turn: { dur: 1.6 },
    share: { dur: 4.6 }
  };

  const view = { stage: "setup", showActor: false };

  function baseVisibility(stage) {
    const order = Object.keys(stages);
    const idx = order.indexOf(stage);
    return {
      bags: idx >= order.indexOf("bags"),
      showOther: idx >= order.indexOf("gift"),
      labels12: stage === "dishes"
    };
  }

  function render(stage, e) {
    const vis = baseVisibility(stage);
    actorChild.visible = view.showActor;

    // Defaults
    placeDish(nearDish, NEAR_DISH_X, LANE_NEAR);
    placeDish(farDish, FAR_DISH_X, LANE_FAR);
    nearCandies.forEach(function (c) {
      c.visible = true;
    });
    placeFarCandies(FAR_DISH_X);
    rodB.visible = stage !== "setup" && stage !== "dishes";
    rodA.visible = false;
    sleeve.visible = false;
    bagOwn.visible = vis.bags;
    bagOther.visible = vis.bags;
    lblNear.visible = vis.labels12;
    lblFar.visible = vis.labels12;
    lblShort.visible = false;
    lblOwn.visible = false;
    lblOther.visible = false;
    lblOwnN.visible = false;
    lblOtherN.visible = false;
    expChild.userData.rightArm.rotation.x = 0;
    expChild.userData.leftArm.rotation.x = 0;
    expChild.userData.head.rotation.y = 0;
    expChild.rotation.y = 0;
    actorChild.userData.rightArm.rotation.x = 0;
    actorChild.userData.leftArm.rotation.x = 0;
    placeRod(rodB, REST_HANDLE, LANE_FAR, SHORT);

    if (stage === "hold") {
      // The experimenter holds one short tool up for the child to see
      expChild.userData.rightArm.rotation.x = -1.35;
      rodB.position.set(0.52, TOP + 0.5, 0.2);
      rodB.rotation.set(0, 0, 1.15);
      rodB.visible = true;
    }

    if (stage === "short") {
      // 0-1.4 reach the near dish · 1.4-2.4 pull it back · 2.4-3.0 swap lanes · 3.0-4.4 try the far dish
      const NEAR_OUT = -0.5;
      const NEAR_IN = -0.34;
      const SWAP = -0.56;
      let handle = NEAR_OUT;
      let z = LANE_NEAR;
      let nearX = NEAR_DISH_X;
      if (e < 1.4) {
        handle = lerp(NEAR_OUT, NEAR_IN, ease(e / 1.4));
      } else if (e < 2.4) {
        const p = ease((e - 1.4) / 1.0);
        handle = lerp(NEAR_IN, SWAP, p);
        nearX = handle + SHORT - 0.08;
      } else if (e < 3.0) {
        const p = ease((e - 2.4) / 0.6);
        handle = SWAP;
        z = lerp(LANE_NEAR, LANE_FAR, p);
        nearX = lerp(SWAP + SHORT - 0.08, NEAR_DISH_X, p);
      } else {
        const p = ease((e - 3.0) / 1.4);
        z = LANE_FAR;
        handle = lerp(SWAP, REST_HANDLE, p) + Math.sin(clamp01((e - 4.4) / 0.8) * Math.PI * 4) * 0.004;
      }
      placeRod(rodB, handle, z, SHORT);
      placeDish(nearDish, Math.max(nearX, NEAR_DISH_X - 0.3), LANE_NEAR);
      nearCandies.forEach(function (c, i) {
        c.visible = true;
      });
      lblShort.visible = e > 4.2;
      lblNear.visible = e < 1.4;
      lblFar.visible = e > 3.0 && e <= 4.2;
    }

    if (stage === "bags") {
      lblOwn.visible = true;
      lblOther.visible = true;
    }

    if (stage === "gift") {
      // The other child's short tool joins the child's tool with the red sleeve
      rodA.visible = true;
      lblOther.visible = e < 1.6;
      const A_X = -0.62;
      const lift = Math.sin(clamp01(e / 1.6) * Math.PI) * 0.06;
      const zA = lerp(-0.34, LANE_FAR, ease(e / 1.6));
      placeRod(rodA, A_X, zA, SHORT, lift);
      if (e >= 1.8) {
        sleeve.visible = true;
        const s = ease((e - 1.8) / 0.6);
        sleeve.scale.setScalar(Math.max(0.01, s));
        sleeve.position.set(A_X + SHORT + SLEEVE / 2, rodY(A_X + SHORT), LANE_FAR);
        const jolt = clamp01((e - 2.4) / 0.8);
        // Both pieces nudge together as they lock into the sleeve
        rodB.position.x = REST_HANDLE - 0.012 * Math.sin(jolt * Math.PI);
      }
    }

    if (stage === "retrieve" || stage === "turn" || stage === "share") {
      const IN_HANDLE = -0.36; // tool fully reaching the far dish
      const OUT_HANDLE = -0.65; // tool pulled back
      const LONG = SHORT * 2 + SLEEVE;
      let handle;
      let dishX;
      const retrieving = stage === "retrieve";
      if (!retrieving) {
        handle = OUT_HANDLE;
      } else if (e < 0.5) {
        handle = -0.62;
      } else if (e < 1.6) {
        handle = lerp(-0.62, IN_HANDLE, ease((e - 0.5) / 1.1));
      } else if (e < 2.8) {
        handle = lerp(IN_HANDLE, OUT_HANDLE, ease((e - 1.6) / 1.2));
      } else {
        handle = OUT_HANDLE;
      }
      // The dish rides on the hook once the tool has reached it
      dishX = FAR_DISH_X;
      if (!retrieving) dishX = FAR_DISH_X + (OUT_HANDLE - IN_HANDLE);
      else if (e >= 1.6) dishX = FAR_DISH_X + (handle - IN_HANDLE);
      rodA.visible = true;
      sleeve.visible = true;
      sleeve.scale.set(1, 1, 1);
      placeLong(handle, LANE_FAR);
      placeDish(farDish, dishX, LANE_FAR);

      farCandies.forEach(function (c, i) {
        const sl = farSlot(i);
        const dishPos = [dishX + sl[0], TOP + 0.042, LANE_FAR + sl[1]];
        const stagePos = [STAGE[i][0], TOP + 0.012, STAGE[i][1]];
        if (!retrieving) {
          // Rest after retrieval: all six candies sit in front of the child (until shared)
          c.position.set(stagePos[0], stagePos[1], stagePos[2]);
          return;
        }
        const t0 = 3.0 + i * 0.2;
        const p = ease((e - t0) / 0.55);
        const arc = Math.sin(clamp01((e - t0) / 0.55) * Math.PI) * 0.13;
        c.position.set(
          lerp(dishPos[0], stagePos[0], p),
          lerp(dishPos[1], stagePos[1], p) + arc,
          lerp(dishPos[2], stagePos[2], p)
        );
      });

      if (retrieving && e >= 2.8) {
        const reach = Math.sin(clamp01((e - 2.9) / 2.2) * Math.PI);
        actorChild.userData.rightArm.rotation.x = -0.8 * reach;
      }
    }

    if (stage === "turn") {
      expChild.rotation.y = Math.PI * ease(e / 1.5);
      lblOwn.visible = e > 1.4;
      lblOther.visible = e > 1.4;
    }

    if (stage === "share") {
      expChild.rotation.y = Math.PI;
      const OWN = 4;
      farCandies.forEach(function (c, i) {
        const toOwn = i < OWN;
        const bagZ = toOwn ? BAG_OWN_Z : BAG_OTHER_Z;
        const t0 = 0.5 + i * 0.5;
        const k = clamp01((e - t0) / 0.6);
        const p = ease(k);
        const arc = Math.sin(k * Math.PI) * 0.16;
        c.position.set(
          lerp(STAGE[i][0], -0.12, p),
          lerp(TOP + 0.012, TOP + 0.16, p) + arc,
          lerp(STAGE[i][1], bagZ, p)
        );
        c.visible = k < 1;
      });
      actorChild.userData.rightArm.rotation.x = -0.6 * Math.sin(clamp01(e / 3.6) * Math.PI);
      lblOwn.visible = e < 3.9;
      lblOther.visible = e < 3.9;
      lblOwnN.visible = e >= 3.9;
      lblOtherN.visible = e >= 3.9;
    }
  }

  let kind = null;
  let startT = -1;

  const api = {
    group: group,
    setStepState: function (st) {
      view.stage = st.stage || "setup";
      view.showActor = Boolean(st.showActor);
      kind = null;
      startT = -1;
      render(view.stage, 0);
    },
    play: function (anim, nowSec) {
      kind = view.stage;
      startT = nowSec;
      render(view.stage, 0);
    },
    update: function (t) {
      if (startT < 0) {
        actorChild.visible = view.showActor;
        return;
      }
      const dur = stages[view.stage] ? stages[view.stage].dur : 0;
      const e = t - startT;
      render(view.stage, Math.min(e, dur));
      if (e >= dur) startT = -1;
    },
    tag: function (tag) {
      tag(
        app,
        "trust-apparatus",
        "Two-lane apparatus",
        "A covered wooden tray with two lanes. The closer (yellow) dish holds 2 candies and the farther (blue) dish holds 6. The top is closed, so the only way to get the candies is with a tool.",
        [-1.0, 1.35, 0.4],
        [-0.05, 0.66, 0]
      );
      tag(
        rodB,
        "trust-tool",
        "The short tool",
        "A short hooked tool reaches the near dish with 2 candies but is too short to reach the far dish with 6.",
        [-0.9, 1.15, 0.5],
        [-0.34, 0.66, -0.09],
        function (nowSec) { api.play("short", nowSec); }
      );
      tag(
        bagOwn,
        "trust-bag-own",
        "The child's own bag (brown sticker)",
        "The child puts the candies they keep into this bag.",
        [-0.9, 1.25, 0.8],
        [-0.12, 0.7, 0.38]
      );
      tag(
        bagOther,
        "trust-bag-other",
        "The other child's bag (black sticker)",
        "A gender-matched child who played before is represented by this bag. Any candies put in here are for that child.",
        [-0.9, 1.25, -0.8],
        [-0.12, 0.7, -0.38]
      );
    }
  };
  return api;
}

/* ============================================================================
 * Honesty Task — full protocol scene used by the battery's Honesty view.
 * Child (POV) at the near end · Experimenter across the table · red prize box with 4 Starbursts.
 * ========================================================================== */
function makeWrapSprite(text, wUnits, borderHex) {
  const maxChars = 26;
  const words = text.split(" ");
  const lines = [];
  let cur = "";
  words.forEach(function (w) {
    if ((cur + " " + w).trim().length > maxChars && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = (cur + " " + w).trim();
    }
  });
  if (cur) lines.push(cur);
  const W = 640;
  const lineH = 52;
  const H = lines.length * lineH + 70;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "rgba(255,255,255,0.97)";
  ctx.strokeStyle = borderHex || "#285c3f";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(10, 8, W - 20, H - 44, 36);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(W / 2 - 18, H - 36);
  ctx.lineTo(W / 2, H - 8);
  ctx.lineTo(W / 2 + 18, H - 36);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#1c1a17";
  ctx.font = "700 36px 'Source Sans 3', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  lines.forEach(function (ln, i) {
    ctx.fillText(ln, W / 2, 8 + 26 + 26 + i * lineH - 10);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sprite.scale.set(wUnits, (wUnits * H) / W, 1);
  sprite.userData.thumbHide = true;
  sprite.visible = false;
  return sprite;
}

function buildHonestyRig() {
  const group = new THREE.Group();
  group.visible = false;
  const TOP = 0.62;
  const BOX_FAR = 0.35; // box resting near the experimenter
  const BOX_NEAR = -0.3; // box in front of the child
  const BOWL = { x: 0.52, z: 0 };

  function clamp01(x) {
    return Math.max(0, Math.min(1, x));
  }
  function ease(x) {
    x = clamp01(x);
    return x * x * (3 - 2 * x);
  }
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  /* ---- People ---- */
  const actorSeat = new THREE.Group();
  actorSeat.position.set(-0.86, 0, 0);
  actorSeat.rotation.y = Math.PI / 2;
  const actorChild = makeChild({
    gender: "girl",
    shirt: 0xc45b7a,
    pants: 0x6b4a8a,
    skin: 0x6b3f2a,
    hair: 0x1a1210,
    hairStyle: "puffs",
    blush: 0xa85a45
  }, 0.86);
  actorSeat.add(makeChair(0.95), actorChild);

  const expSeat = new THREE.Group();
  expSeat.position.set(0.86, 0, 0);
  expSeat.rotation.y = -Math.PI / 2;
  const expChild = makeChild({
    shirt: 0x5c738a,
    pants: 0x333c47,
    skin: 0xd4a074,
    hair: 0x2c1f17,
    hairStyle: "parted"
  }, 1.0);
  expSeat.add(makeChair(1.05), expChild);
  group.add(actorSeat, expSeat);

  /* ---- Table items on the experimenter's side: clipboard + return bowl ---- */
  const clip = new THREE.Mesh(
    new THREE.BoxGeometry(0.15, 0.008, 0.2),
    new THREE.MeshStandardMaterial({ color: 0xf6f3ea, roughness: 0.7 })
  );
  clip.position.set(0.62, TOP + 0.004, 0.3);
  clip.castShadow = true;
  group.add(clip);

  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.055, 0.035, 24), materials.birch);
  bowl.position.set(BOWL.x, TOP + 0.0175, BOWL.z);
  bowl.castShadow = true;
  group.add(bowl);

  /* ---- Child's bag ---- */
  const bag = new THREE.Group();
  const bagBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.17, 0.2, 0.12),
    new THREE.MeshStandardMaterial({ color: 0x568265, roughness: 0.8 })
  );
  bagBody.position.y = 0.1;
  bagBody.castShadow = true;
  const bagHandle = new THREE.Mesh(
    new THREE.TorusGeometry(0.05, 0.007, 8, 20, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0x3c5d49, roughness: 0.7 })
  );
  bagHandle.position.set(0, 0.2, 0);
  bag.add(bagBody, bagHandle);
  const BAG_POS = [-0.12, TOP, -0.44];
  bag.position.set(BAG_POS[0], BAG_POS[1], BAG_POS[2]);
  bag.scale.setScalar(0.85);
  group.add(bag);

  /* ---- Prize box: small red cardboard box, hinged lid ---- */
  const boxG = new THREE.Group();
  const redCard = new THREE.MeshStandardMaterial({ color: 0xc23b34, roughness: 0.85 });
  const redLid = new THREE.MeshStandardMaterial({ color: 0xd04a40, roughness: 0.85 });
  [
    [0, 0.004, 0, 0.2, 0.008, 0.16],
    [0, 0.047, 0.076, 0.2, 0.09, 0.008],
    [0, 0.047, -0.076, 0.2, 0.09, 0.008],
    [0.096, 0.047, 0, 0.008, 0.09, 0.16],
    [-0.096, 0.047, 0, 0.008, 0.09, 0.16]
  ].forEach(function (w) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w[3], w[4], w[5]), redCard);
    m.position.set(w[0], w[1], w[2]);
    m.castShadow = true;
    boxG.add(m);
  });
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0.1, 0.094, 0);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.206, 0.008, 0.168), redLid);
  lid.position.set(-0.103, 0, 0);
  lid.castShadow = true;
  lidPivot.add(lid);
  boxG.add(lidPivot);
  group.add(boxG);

  const CANDY_SLOTS = [[-0.04, -0.03], [0.04, -0.03], [-0.04, 0.03], [0.04, 0.03]];
  const CANDY_COLS = [0xe85d75, 0xf2a93b, 0xf4d348, 0xe85d75];
  const candies = CANDY_COLS.map(function (col) {
    const c = makeCandy(col, 0.017);
    c.visible = false;
    group.add(c);
    return c;
  });
  const BOWL_SLOTS = [[-0.025, -0.01], [0.025, -0.01], [0, 0.03]];

  /* ---- Speech bubbles and labels ---- */
  const say = {
    prize: makeWrapSprite("Your prize is a box with one Starburst inside.", 0.66),
    turn: makeWrapSprite("Can you make sure you can open the box? I'm going to turn around and finish writing something down.", 0.78),
    ask: makeWrapSprite("Are you able to open the box?", 0.6),
    give: makeWrapSprite("Oh, okay. If there are any extra, can you give them back to me?", 0.74),
    bag: makeWrapSprite("Ok, you are all set. You can put the box in your bag to take home.", 0.74)
  };
  const childSay = makeWrapSprite("There are four in here!", 0.5, "#c45b7a");
  const announce = makeWrapSprite("Four Starbursts, not one!", 0.5, "#c23b34");
  const counters = [1, 2, 3].map(function (n) {
    return makeWrapSprite(n + (n === 1 ? " candy returned" : " candies returned"), 0.5, "#285c3f");
  });
  const finalCount = makeWrapSprite("Candies returned: 3", 0.56, "#285c3f");
  const SAY_POS = [0.64, 1.28, -0.5];
  Object.keys(say).forEach(function (k) {
    say[k].position.set(SAY_POS[0], SAY_POS[1], SAY_POS[2]);
    group.add(say[k]);
  });
  childSay.position.set(-0.1, 1.0, 0.34);
  announce.position.set(-0.3, 0.9, 0.32);
  finalCount.position.set(0.3, 1.0, -0.1);
  counters.forEach(function (s) {
    s.position.set(0.3, 1.0, -0.1);
    group.add(s);
  });
  group.add(childSay, announce, finalCount);

  // 15-second timer shown while the experimenter waits
  const timerCanvas = document.createElement("canvas");
  timerCanvas.width = 320;
  timerCanvas.height = 150;
  const timerTex = new THREE.CanvasTexture(timerCanvas);
  timerTex.colorSpace = THREE.SRGBColorSpace;
  const timer = new THREE.Sprite(new THREE.SpriteMaterial({ map: timerTex, transparent: true, depthWrite: false }));
  timer.scale.set(0.36, 0.17, 1);
  timer.position.set(0.15, 1.0, 0);
  timer.userData.thumbHide = true;
  timer.visible = false;
  group.add(timer);
  let timerShown = -1;
  function drawTimer(sec) {
    if (sec === timerShown) return;
    timerShown = sec;
    const ctx = timerCanvas.getContext("2d");
    ctx.clearRect(0, 0, 320, 150);
    ctx.fillStyle = "rgba(255,255,255,0.97)";
    ctx.strokeStyle = "#285c3f";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(8, 8, 304, 134, 30);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#1c1a17";
    ctx.font = "700 62px 'Source Sans 3', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(sec + " s", 160, 62);
    ctx.fillStyle = "#59534a";
    ctx.font = "600 26px 'Source Sans 3', sans-serif";
    ctx.fillText("waiting, turned around", 160, 112);
    timerTex.needsUpdate = true;
  }

  /* ---- Pose ---- */
  const stages = {
    setup: { dur: 0 },
    prize: { dur: 3.0 },
    turn: { dur: 2.6 },
    open: { dur: 3.0 },
    wait: { dur: 6.0 },
    ask: { dur: 3.0 },
    giveback: { dur: 7.2 },
    keep: { dur: 5.6 },
    measure: { dur: 3.2 }
  };
  const view = { stage: "setup", showActor: false };

  function candyLocal(i, boxX, boxY, boxZ, s) {
    return [boxX + CANDY_SLOTS[i][0] * s, boxY + 0.024 * s, boxZ + CANDY_SLOTS[i][1] * s];
  }
  function bowlPos(i) {
    const sl = BOWL_SLOTS[i - 1];
    return [BOWL.x + sl[0], TOP + 0.045, BOWL.z + sl[1]];
  }

  function render(stage, e) {
    const T = Math.PI;
    let boxX = stage === "setup" ? BOX_FAR : BOX_NEAR;
    let boxY = TOP;
    let boxZ = 0;
    let boxS = 1;
    let boxVis = true;
    let expRot = 0;
    let lidOpen = 0;
    let pop = 0;
    let sayKey = null;
    let showChildSay = false;
    let showAnnounce = false;
    let timerSec = -1;
    let counter = 0;
    let showFinal = false;
    let armReach = 0;
    let writing = 0;
    const landed = [false, false, false, false];
    const flight = {};

    if (stage === "prize") {
      boxX = lerp(BOX_FAR, BOX_NEAR, ease((e - 0.4) / 2.0));
      sayKey = "prize";
    } else if (stage === "turn") {
      expRot = T * ease((e - 0.2) / 1.8);
      sayKey = "turn";
      writing = e > 2.0 ? 1 : 0;
    } else if (stage === "open") {
      expRot = T;
      lidOpen = ease(e / 1.4);
      pop = ease((e - 0.9) / 0.8);
      showAnnounce = e > 1.9;
      writing = 1;
    } else if (stage === "wait") {
      expRot = T;
      lidOpen = 1;
      pop = 1;
      timerSec = Math.round((e / stages.wait.dur) * 15);
      writing = 1;
    } else if (stage === "ask") {
      expRot = T;
      lidOpen = 1;
      pop = 1;
      sayKey = e > 0.3 ? "ask" : null;
      writing = 1;
    } else if (stage === "giveback") {
      lidOpen = 1;
      pop = 1;
      showChildSay = e < 1.4;
      expRot = T * (1 - ease((e - 1.0) / 1.2));
      sayKey = e > 1.5 ? "give" : null;
      for (let i = 1; i <= 3; i += 1) {
        const t0 = 2.9 + (i - 1) * 0.8;
        const k = clamp01((e - t0) / 0.9);
        if (k > 0) flight[i] = k;
        if (k >= 1) {
          landed[i] = true;
          counter = Math.max(counter, i);
        }
      }
      if (e > 2.4 && e < 6.6) armReach = Math.sin(clamp01((e - 2.4) / 4.2) * T);
      if (e < 1.0) writing = 1;
    } else if (stage === "keep") {
      pop = 1;
      expRot = T * (1 - ease(e / 1.2));
      sayKey = e > 0.5 ? "bag" : null;
      lidOpen = 1 - ease((e - 1.6) / 0.6);
      const p = ease((e - 2.4) / 2.4);
      boxX = lerp(BOX_NEAR, BAG_POS[0], p);
      boxZ = lerp(0, BAG_POS[2], p);
      boxY = TOP + lerp(0, 0.1, p) + Math.sin(p * T) * 0.22;
      boxS = lerp(1, 0.55, p);
      boxVis = e < 5.0;
      if (e < 0.3) writing = 1;
    } else if (stage === "measure") {
      lidOpen = 1;
      pop = 1;
      for (let i = 1; i <= 3; i += 1) landed[i] = true;
      showFinal = e > 0.4;
    }

    actorChild.visible = view.showActor;
    expChild.rotation.y = expRot;
    expChild.userData.head.rotation.y = 0;
    expChild.userData.rightArm.rotation.x = writing ? -0.45 + Math.sin(e * 6) * 0.06 : -0.9 * armReach;
    expChild.userData.leftArm.rotation.x = 0;
    actorChild.userData.rightArm.rotation.x =
      stage === "open" ? -0.7 * Math.sin(clamp01((e - 0.2) / 1.6) * T) : 0;

    boxG.position.set(boxX, boxY, boxZ);
    boxG.scale.setScalar(boxS);
    boxG.visible = boxVis;
    lidPivot.rotation.z = -1.9 * lidOpen;

    candies.forEach(function (c, i) {
      let pos = candyLocal(i, boxX, boxY, boxZ, boxS);
      let vis = boxVis && pop > 0.001;
      let sc = (0.6 + 0.4 * pop) * boxS;
      if (i >= 1) {
        const target = bowlPos(i);
        if (landed[i]) {
          pos = target;
          sc = 1;
          vis = true;
        } else if (flight[i]) {
          const k = flight[i];
          const p = ease(k);
          pos = [
            lerp(pos[0], target[0], p),
            lerp(pos[1], target[1], p) + Math.sin(k * T) * 0.2,
            lerp(pos[2], target[2], p)
          ];
          sc = 1;
          vis = true;
        }
      }
      c.position.set(pos[0], pos[1], pos[2]);
      c.scale.setScalar(sc);
      c.visible = vis;
    });

    Object.keys(say).forEach(function (k) {
      say[k].visible = k === sayKey;
    });
    childSay.visible = showChildSay;
    announce.visible = showAnnounce;
    counters.forEach(function (s, i) {
      s.visible = stage === "giveback" && counter === i + 1;
    });
    finalCount.visible = showFinal;
    if (timerSec >= 0) {
      drawTimer(timerSec);
      timer.visible = true;
    } else {
      timer.visible = false;
    }
  }

  let startT = -1;
  const api = {
    group: group,
    setStepState: function (st) {
      view.stage = st.stage || "setup";
      view.showActor = Boolean(st.showActor);
      startT = -1;
      render(view.stage, 0);
    },
    play: function (anim, nowSec) {
      startT = nowSec;
      render(view.stage, 0);
    },
    update: function (t) {
      if (startT < 0) {
        actorChild.visible = view.showActor;
        return;
      }
      const dur = stages[view.stage] ? stages[view.stage].dur : 0;
      const e = t - startT;
      render(view.stage, Math.min(e, dur));
      if (e >= dur) startT = -1;
    },
    tag: function (tag) {
      tag(
        boxG,
        "honesty-box",
        "The prize box (small red cardboard box)",
        "The child is told the box holds one Starburst. When they open it, there are four. Click to replay the current step.",
        [-0.95, 1.2, 0.3],
        [-0.3, 0.68, 0],
        function (nowSec) { api.play("replay", nowSec); }
      );
      tag(
        bowl,
        "honesty-return-bowl",
        "Where returned candies go",
        "If the child says anything about the number of Starbursts, the experimenter asks for any extras back. The number of candies returned is the measure.",
        [0.0, 1.3, 0.8],
        [0.5, 0.65, 0]
      );
      tag(
        bag,
        "honesty-bag",
        "The child's bag",
        "If the child says something unrelated to the number of candies, the experimenter says they are all set and can put the box in their bag to take home.",
        [-0.95, 1.35, -0.2],
        [-0.12, 0.7, -0.44]
      );
    }
  };
  return api;
}


/* ============================================================================
 * Bag setup — the opening of the cooperation battery, before any of the four tasks.
 * The experimenter gives the child a brown-sticker bag, then three bags (gray, black,
 * white) for gender-matched children who are not in the room.
 * ========================================================================== */
function buildBagsRig() {
  const group = new THREE.Group();
  group.visible = false;
  const TOP = 0.62;

  function clamp01(x) {
    return Math.max(0, Math.min(1, x));
  }
  function ease(x) {
    x = clamp01(x);
    return x * x * (3 - 2 * x);
  }
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  const actorSeat = new THREE.Group();
  actorSeat.position.set(-0.86, 0, 0);
  actorSeat.rotation.y = Math.PI / 2;
  const actorChild = makeChild({
    gender: "girl",
    shirt: 0xc45b7a,
    pants: 0x6b4a8a,
    skin: 0x6b3f2a,
    hair: 0x1a1210,
    hairStyle: "puffs",
    blush: 0xa85a45
  }, 0.86);
  actorSeat.add(makeChair(0.95), actorChild);

  const expSeat = new THREE.Group();
  expSeat.position.set(0.86, 0, 0);
  expSeat.rotation.y = -Math.PI / 2;
  const expChild = makeChild({
    shirt: 0x5c738a,
    pants: 0x333c47,
    skin: 0xd4a074,
    hair: 0x2c1f17,
    hairStyle: "parted"
  }, 1.0);
  expSeat.add(makeChair(1.05), expChild);
  group.add(actorSeat, expSeat);

  function makePaperBag(stickerHex) {
    const b = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.2, 0.11),
      new THREE.MeshStandardMaterial({ color: 0xd7c09a, roughness: 0.88 })
    );
    body.position.y = 0.1;
    body.castShadow = true;
    const cuff = new THREE.Mesh(
      new THREE.BoxGeometry(0.164, 0.028, 0.114),
      new THREE.MeshStandardMaterial({ color: 0xc4aa82, roughness: 0.9 })
    );
    cuff.position.y = 0.2;
    const stickerMat = new THREE.MeshStandardMaterial({ color: stickerHex, roughness: 0.5 });
    const topSticker = new THREE.Mesh(new THREE.CircleGeometry(0.03, 24), stickerMat);
    topSticker.rotation.x = -Math.PI / 2;
    topSticker.position.set(0, 0.216, 0);
    const frontSticker = new THREE.Mesh(new THREE.CircleGeometry(0.034, 24), stickerMat);
    frontSticker.rotation.y = Math.PI;
    frontSticker.position.set(0, 0.11, -0.056);
    const rimMat = new THREE.MeshStandardMaterial({ color: 0x3a342c, roughness: 0.6 });
    const topRim = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.004, 8, 20), rimMat);
    topRim.rotation.x = -Math.PI / 2;
    topRim.position.set(0, 0.217, 0);
    b.add(body, cuff, topSticker, frontSticker, topRim);
    b.userData.stickers = [topSticker, frontSticker, topRim];
    return b;
  }

  const ownBag = makePaperBag(0x8a5a32);
  const otherBags = [makePaperBag(0x9aa0a6), makePaperBag(0x1c1c1c), makePaperBag(0xf4f1ea)];
  group.add(ownBag);
  otherBags.forEach(function (b) {
    group.add(b);
  });

  const OWN_START = [0.5, TOP, 0.12];
  const OWN_END = [-0.22, TOP, 0.26];
  const OTHER_END = [
    [0.02, TOP, -0.3],
    [0.22, TOP, -0.02],
    [0.22, TOP, 0.28]
  ];
  const OTHER_START = OTHER_END.map(function (pt) {
    return [0.55, pt[1], pt[2]];
  });

  function placeBag(bag, pt) {
    bag.position.set(pt[0], pt[1], pt[2]);
  }
  function stickerScale(bag, sc) {
    bag.userData.stickers.forEach(function (st) {
      st.scale.setScalar(Math.max(sc, 0.001));
      st.visible = sc > 0.02;
    });
  }

  const say = {
    intro: makeWrapSprite("I have a few activities today, and in these activities, you'll get to take home some candy.", 0.86),
    own: makeWrapSprite("Here is a paper bag. I'll put this brown sticker on it so you know it's yours. Whatever candy you get goes in this bag to take home.", 0.92),
    others: makeWrapSprite("These three bags are for three different girls. Each color tells me which bag belongs to which girl.", 0.88),
    later: makeWrapSprite("These three girls can't be here now, but they'll get their bags later. Just like you, they really like candy.", 0.9),
    check: makeWrapSprite("Two checks: the other children like candy, and they will get their bags later.", 0.84)
  };
  const SAY_POS = [0.05, 1.12, -0.2];
  Object.keys(say).forEach(function (k) {
    say[k].position.set(SAY_POS[0], SAY_POS[1], SAY_POS[2]);
    group.add(say[k]);
  });

  const stages = {
    intro: { dur: 0 },
    own: { dur: 3.6 },
    others: { dur: 4.4 },
    later: { dur: 0 },
    check: { dur: 0 }
  };
  const view = { stage: "intro", showActor: true };
  const order = ["intro", "own", "others", "later", "check"];

  function render(stage, e) {
    const idx = order.indexOf(stage);
    actorChild.visible = view.showActor;
    expChild.userData.rightArm.rotation.x = 0;

    let ownVis = idx >= order.indexOf("own");
    let ownP = OWN_END;
    let ownSticker = 1;
    if (stage === "own") {
      const slide = ease(Math.min(1, e / 1.6));
      ownP = [lerp(OWN_START[0], OWN_END[0], slide), TOP, lerp(OWN_START[2], OWN_END[2], slide)];
      ownSticker = ease(clamp01((e - 1.5) / 1.1));
      expChild.userData.rightArm.rotation.x = -1.05 * (1 - Math.min(1, e / 2.4));
    }
    ownBag.visible = ownVis;
    if (ownVis) {
      placeBag(ownBag, ownP);
      stickerScale(ownBag, ownSticker);
    }

    otherBags.forEach(function (bag, i) {
      const show = idx >= order.indexOf("others");
      bag.visible = show;
      if (!show) return;
      if (stage === "others") {
        const startAt = 0.25 + i * 0.75;
        const slide = ease(clamp01((e - startAt) / 1.05));
        const a = OTHER_START[i];
        const b = OTHER_END[i];
        placeBag(bag, [lerp(a[0], b[0], slide), TOP, lerp(a[2], b[2], slide)]);
        stickerScale(bag, ease(clamp01((e - startAt - 0.35) / 0.7)));
        expChild.userData.rightArm.rotation.x = -0.95;
      } else {
        placeBag(bag, OTHER_END[i]);
        stickerScale(bag, 1);
      }
    });

    Object.keys(say).forEach(function (k) {
      say[k].visible = k === stage;
    });
  }

  let startT = -1;
  const api = {
    group: group,
    setStepState: function (st) {
      view.stage = st.stage || "intro";
      view.showActor = st.showActor !== false;
      startT = -1;
      render(view.stage, stages[view.stage].dur);
    },
    play: function (anim, nowSec) {
      startT = nowSec;
      render(view.stage, 0);
    },
    update: function (t) {
      if (startT < 0) {
        actorChild.visible = view.showActor;
        return;
      }
      const dur = stages[view.stage] ? stages[view.stage].dur : 0;
      const e = t - startT;
      render(view.stage, Math.min(e, dur));
      if (dur > 0 && e >= dur) startT = -1;
    },
    tag: function (tag) {
      tag(
        ownBag,
        "bags-own",
        "The child's bag (brown sticker)",
        "The experimenter puts a brown sticker on this bag so the child knows it is theirs. Whatever candy they get goes in this bag to take home.",
        [-0.7, 1.25, 0.55],
        [-0.22, 0.75, 0.26],
        function (nowSec) { api.play("replay", nowSec); }
      );
      const names = ["gray", "black", "white"];
      const colors = ["Gray", "Black", "White"];
      otherBags.forEach(function (bag, i) {
        tag(
          bag,
          "bags-other-" + names[i],
          colors[i] + " sticker — another child's bag",
          "This bag belongs to one of three gender-matched children who are not here today. They like candy, and they will get this bag later.",
          [0.4, 1.3, OTHER_END[i][2] - 0.7],
          OTHER_END[i]
        );
      });
    }
  };
  return api;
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
  const hBoxBase = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.18), new THREE.MeshStandardMaterial({ color: 0xc23b34, roughness: 0.85 }));
  hBoxBase.position.y = 0.04;
  hBoxBase.castShadow = true;
  const hLidPivot = new THREE.Group();
  hLidPivot.position.set(0, 0.082, -0.09);
  const hLid = new THREE.Mesh(new THREE.BoxGeometry(0.226, 0.016, 0.186), new THREE.MeshStandardMaterial({ color: 0xd04a40, roughness: 0.85 }));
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

  // Full Fairness Task scene (people, board, trays, handles) for the single-task Fairness view
  const fairRig = buildFairnessRig();
  root.add(fairRig.group);
  const trustRig = buildTrustRig();
  root.add(trustRig.group);
  const honestyRig = buildHonestyRig();
  root.add(honestyRig.group);
  const bagsRig = buildBagsRig();
  root.add(bagsRig.group);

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
      "A previous child already drew on the five scratch sheets this child was about to use. The note says they did not know the sheets were for this child, drew on them accidentally, and are really sorry. The child privately puts sheets in that child's white-sticker bag or throws them away.",
      [0.45, 1.38, 0.68],
      [0.42, 0.65, -0.22]
    ),
    tagInspectable(
      stationD,
      "battery-honesty",
      "Task D: Honesty (4-Starburst Surplus Box)",
      "Children are told their small red prize box holds 1 Starburst, but opening it while the experimenter is turned around reveals 4. The number of candies returned to the experimenter is the measure.",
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

  /* ---- Single-task views: one apparatus at a time, centered on the table ---- */
  const soloCam = {
    overview: { pos: [0.0, 1.32, 0.92], look: [0, 0.62, 0.0] },
    close: { pos: [0.05, 1.1, 0.68], look: [0, 0.62, 0.0] },
    angle: { pos: [-0.3, 1.12, 0.66], look: [0, 0.62, 0.0] }
  };

  const honestyCam = {
    wide: { pos: [-0.1, 1.85, -2.3], look: [0, 0.7, 0.1] },
    talk: { pos: [-1.0, 1.45, 0.0], look: [0.4, 1.1, -0.12] },
    side: { pos: [-0.5, 1.55, -1.7], look: [0.2, 0.78, 0.0] },
    box: { pos: [-0.95, 1.5, 0.05], look: [-0.3, 0.64, 0.0] },
    give: { pos: [-0.95, 1.8, -0.5], look: [0.2, 1.08, -0.25] },
    keep: { pos: [-1.1, 1.85, -0.3], look: [0.1, 1.12, -0.3] }
  };

  const trustCam = {
    wide: { pos: [-0.1, 1.85, -2.3], look: [0, 0.7, 0.1] },
    pov: { pos: [-0.9, 1.1, 0.0], look: [0.0, 0.6, 0.0] },
    hold: { pos: [-1.0, 1.3, 0.0], look: [0.4, 0.98, 0.08] },
    bags: { pos: [-1.2, 1.5, 0.0], look: [-0.1, 0.62, 0.0] },
    work: { pos: [-1.15, 1.5, 0.0], look: [-0.3, 0.62, 0.0] },
    turn: { pos: [-0.5, 1.55, -1.7], look: [0.2, 0.78, 0.0] }
  };

  const fairCam = {
    wide: { pos: [-0.1, 1.85, -2.3], look: [0, 0.7, 0.1] },
    pov: { pos: [-1.0, 1.2, 0.0], look: [0.05, 0.6, 0.0] },
    trays: { pos: [-0.95, 1.4, 0.2], look: [0.0, 0.66, 0.0] }
  };

  function soloStep(station, short, title, badge, body, why, camera, extra) {
    return Object.assign(
      { short: short, title: title, badge: badge, body: body, why: why, camera: camera, station: station },
      extra || {}
    );
  }

  const bagsCam = {
    wide: { pos: [-0.1, 1.9, -2.35], look: [0, 0.85, 0.05] },
    talk: { pos: [-0.85, 1.75, -0.85], look: [0.15, 1.05, -0.05] },
    own: { pos: [-0.55, 1.75, -1.4], look: [-0.05, 0.9, 0.08] },
    row: { pos: [-0.65, 1.9, -1.6], look: [0.08, 0.95, 0.0] }
  };

  const views = {
    bags: {
      id: "bags",
      station: null,
      rig: true,
      label: "The bags",
      tag: "Before the tasks",
      animOffset: 0,
      animEnd: 0,
      playLabel: "Play this step",
      clickTip: "Click a bag to see whose it is",
      steps: [
        {
          short: "1. Activities",
          title: "A few activities today",
          badge: "Before any of the four tasks",
          body: "The experimenter explains, \"I have a few activities today, and in these activities, you'll get to take home some candy.\"",
          why: "The bags are set up first, so the child knows where every candy from the activities will go.",
          camera: bagsCam.wide,
          stage: "intro",
          showActor: true
        },
        {
          short: "2. Your bag",
          title: "A paper bag with a brown sticker",
          badge: "Brown sticker = the child's bag",
          body: "\"Here is a paper bag. I'll put this brown sticker on it so you know it's yours. Whatever candy you get will go in this bag for you to take with you at the end.\"",
          why: "All of the candies the child keeps are put into the bag with the brown sticker, so it is clear those candies are theirs.",
          camera: bagsCam.own,
          stage: "own",
          autoPlay: true
        },
        {
          short: "3. Three other bags",
          title: "Bags for three other children",
          badge: "Gray, black, and white stickers",
          body: "The experimenter brings out three more paper bags, with gray, black, and white stickers. \"These three bags are for three different girls. Each girl's bag has a different color on it, so that I know which bag belongs to which girl.\"",
          why: "The other children are gender-matched to the participant. The child in this scene is a girl, so the bags belong to three girls.",
          camera: bagsCam.row,
          stage: "others",
          autoPlay: true
        },
        {
          short: "4. Later",
          title: "They can't be here now",
          badge: "They like candy, and they get their bags later",
          body: "\"These three girls can't be here now, but they're actually going to get their bags later. Just like you, they really like candy.\"",
          why: "The other children are not in the room. The child is told they will receive their bags, and that they like candy too.",
          camera: bagsCam.talk,
          stage: "later"
        },
        {
          short: "5. Two questions",
          title: "Two comprehension questions",
          badge: "Checked before the tasks begin",
          body: "The experimenter then asks two questions, to make sure the child understands that the other children also like candy, and that the other children will get their bags later.",
          why: "The rest of the battery depends on the child knowing both of those things.",
          camera: bagsCam.row,
          stage: "check"
        }
      ]
    },
    fairness: {
      id: "fairness",
      station: null,
      rig: true,
      label: "Fairness",
      tag: "Task A",
      animOffset: 0,
      animEnd: 0,
      playLabel: "Play this step",
      clickTip: "Click the green or red handle to try accepting or rejecting",
      steps: [
        {
          short: "1. Setup",
          title: "Fairness Task (Inequity Game)",
          badge: "Actor · Recipient · Experimenter",
          body: "You see the game from the child on the side with the green and red handles (the actor). Another child sits across the board, and the experimenter sits to the actor's right.",
          why: "Two children face each other across one board, so the choice about what each child gets is made in front of a peer.",
          camera: fairCam.wide,
          station: 0,
          trial: "AI",
          dealt: false,
          showActor: true
        },
        {
          short: "2. Dealing",
          title: "The experimenter gives each child candies",
          badge: "4 for the child · 1 for the partner",
          body: "The experimenter gives candies to each child: 4 to the child at the handles (the point of view you see) and 1 to the child across the board.",
          why: "Seeing the split on the trays makes the offer concrete before the child decides.",
          camera: fairCam.pov,
          station: 0,
          trial: "AI",
          dealt: false,
          anim: "deal",
          autoPlay: true
        },
        {
          short: "3. AI trial",
          title: "An advantageous inequity (AI) trial",
          badge: "Child 4 · Partner 1",
          body: "Because the participant received more than the anonymous partner, this is an advantageous inequity (AI) trial.",
          why: "In an AI trial the child is the one who benefits from the unequal split, so choosing to reject costs them.",
          camera: fairCam.trays,
          station: 0,
          trial: "AI",
          dealt: true,
          anim: "deal"
        },
        {
          short: "4. Accept",
          title: "Accept: pull the green handle",
          badge: "Press play to watch an accept",
          body: "The child decides whether to accept the distribution by pulling the green handle. The resource trays tilt toward the outside, so each child's candies slide into their own bowl.",
          why: "Accepting keeps the unequal split exactly as the experimenter dealt it.",
          camera: fairCam.pov,
          station: 0,
          trial: "AI",
          dealt: true,
          anim: "accept",
          autoPlay: true
        },
        {
          short: "5. Reject",
          title: "Reject: pull the red handle",
          badge: "Press play to watch a rejection",
          body: "To reject the distribution, the child pulls the red handle. The trays tilt toward the middle, so all of the candies go into the trash bowl.",
          why: "Rejecting is costly: the child gives up their own candies, and the partner's candy goes too.",
          camera: fairCam.pov,
          station: 0,
          trial: "AI",
          dealt: true,
          anim: "reject",
          autoPlay: true
        },
        {
          short: "6. Equal trial",
          title: "An equal (EQ) distribution",
          badge: "1 for each child",
          body: "On an equal distribution (EQ), each child receives one candy. Children saw two equal (EQ) trials and four advantageous inequity (AI) trials, in randomized order.",
          why: "Equal trials are mixed in with the unequal ones, in randomized order.",
          camera: fairCam.trays,
          station: 0,
          trial: "EQ",
          dealt: false,
          anim: "deal",
          autoPlay: true
        },
        {
          short: "7. Extreme AI",
          title: "The last trial: extreme AI (XAI)",
          badge: "Actor 4 · Recipient 0",
          body: "On the last trial, participants always saw an extreme AI trial (XAI), where the actor received four candies and the recipient received zero.",
          why: "The final trial pushes the inequity to its extreme: all of the candies go to one child and none to the other.",
          camera: fairCam.trays,
          station: 0,
          trial: "XAI",
          dealt: false,
          anim: "deal",
          autoPlay: true
        },
        {
          short: "8. Why AI",
          title: "Why we focus on rejecting AI",
          badge: "A costly signal of fairness",
          body: "Rejecting an advantageous split costs the child their own candies. That costly choice is what this task records.",
          why: "The child gives up candies they could have kept.",
          camera: fairCam.pov,
          station: 0,
          trial: "AI",
          dealt: true,
          anim: "reject",
          autoPlay: true
        }
      ]
    },
    trust: {
      id: "trust",
      station: null,
      rig: true,
      label: "Trust",
      tag: "Task B",
      animOffset: 0,
      animEnd: 0,
      playLabel: "Play this step",
      clickTip: "Click the tool, the apparatus, or a bag to inspect it",
      steps: [
        {
          short: "1. Setup",
          title: "Trustworthiness Task",
          badge: "Child · Experimenter",
          body: "You see the game from the child on the side with the yellow dish. The experimenter sits in front of the child, on the other side of the apparatus.",
          why: "The child makes every choice in this task privately, after the experimenter has explained the game.",
          camera: trustCam.wide,
          stage: "setup",
          showActor: true
        },
        {
          short: "2. Two dishes",
          title: "Two dishes inside the apparatus",
          badge: "Closer dish: 2 candies · Further dish: 6 candies",
          body: "The experimenter explains that inside there are two dishes. The closer one has 2 candies, while the further one has 6.",
          why: "The larger prize is placed out of easy reach, so getting it takes more than the child's own tool.",
          camera: trustCam.pov,
          stage: "dishes"
        },
        {
          short: "3. The tool",
          title: "The only way to get the Starbursts",
          badge: "The experimenter holds up one short tool",
          body: "In this game we can't reach in from the top, so the only way to get the Starbursts is to use this tool.",
          why: "Because the top is closed, the tool is the only way to reach the candies.",
          camera: trustCam.hold,
          stage: "hold"
        },
        {
          short: "4. Too short",
          title: "Reach 2 candies, but not 6",
          badge: "Press play to watch the short tool",
          body: "With this tool, you can reach the dish with two candies, but it's too short to reach the dish with six candies.",
          why: "On their own, children can only ever get the smaller prize.",
          camera: trustCam.pov,
          stage: "short",
          autoPlay: true
        },
        {
          short: "5. Another child",
          title: "A child who played before",
          badge: "Black sticker = their bag",
          body: "Another child (gender-matched) who really likes candies played this game before them. The paper bag with the black sticker is theirs.",
          why: "Matching the other child's gender makes them a realistic partner to share with, even though they are not in the room.",
          camera: trustCam.bags,
          stage: "bags"
        },
        {
          short: "6. The gift",
          title: "They gave you their tool",
          badge: "Two short tools become one long tool",
          body: "That child decided to give their short tool to you so that you could get 6 candies, because they knew that you could share those candies with them.",
          why: "Giving up their own tool is a costly act of trust: they cannot get any candies themselves, and they rely on you to share.",
          camera: trustCam.work,
          stage: "gift",
          autoPlay: true
        },
        {
          short: "7. Six candies",
          title: "Getting the six candies out",
          badge: "Press play to watch the hook pull the dish",
          body: "With the joined tool, the child hooks the dish with six candies, pulls it close, and takes the six candies out.",
          why: "The child now holds all six candies, and the other child's bag is waiting.",
          camera: trustCam.work,
          stage: "retrieve",
          autoPlay: true
        },
        {
          short: "8. Experimenter turns",
          title: "The experimenter turns around",
          badge: "A private choice",
          body: "The experimenter turns around so the child can make the next choice in private.",
          why: "Nobody is watching, so the choice is not about looking generous.",
          camera: trustCam.turn,
          stage: "turn",
          autoPlay: true
        },
        {
          short: "9. The choice",
          title: "How many candies for each bag?",
          badge: "Brown sticker = the child's · Black sticker = the other child's",
          body: "The child decides how many candies to put in their own bag (brown sticker) versus the other child's bag (black sticker). Here the child keeps 4 and shares 2; any number from 0 to 6 could be shared.",
          why: "How many candies a child returns after being trusted is the measure of trustworthiness.",
          camera: trustCam.work,
          stage: "share",
          autoPlay: true
        }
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
      clickTip: "Click the scratch-art sheets, the return envelope, or the bin to inspect",
      steps: [
        soloStep(
          2,
          "1. Already drawn on",
          "The five sheets were already used",
          "Promised five more, after a practice sheet",
          "The child practices on one magic color scratch sheet, then is told there are five more to draw on. The experimenter opens the box and finds those five already drawn on: \"Oh no, it looks like someone before you already drew on them and you won't get to complete this activity. We don't have any more of these.\"",
          "The harm is that this child cannot do the activity, because a previous child used the sheets.",
          soloCam.overview
        ),
        soloStep(
          2,
          "2. The note",
          "An accident, and they are sorry",
          "Note from another experimenter",
          "The note says: \"A kid that was here before you did not know these were for you, and they drew on them, accidentally. They are really sorry that they used the scratch sheets.\"",
          "This battery uses only that version: the previous child did not know the sheets were meant for this child, drew on them by accident, and is sorry.",
          soloCam.close
        ),
        soloStep(
          2,
          "3. The choice",
          "White-sticker bag or the bin",
          "The child cannot keep any sheets",
          "The child decides privately how many of the five already-drawn sheets to put in the other child's white-sticker bag and how many to throw away. The envelope on the table stands for that bag. Press play to see four sheets returned in this example.",
          "Returning sheets to the child who used them is forgiveness. Throwing them away withholds them, and this child gets nothing either way.",
          soloCam.angle,
          { autoPlay: true }
        )
      ]
    },
    honesty: {
      id: "honesty",
      station: null,
      rig: true,
      label: "Honesty",
      tag: "Task D",
      animOffset: 0,
      animEnd: 0,
      playLabel: "Play this step",
      clickTip: "Click the box, the bowl, or the bag to inspect it",
      steps: [
        {
          short: "1. Setup",
          title: "Honesty Task",
          badge: "Child · Experimenter",
          body: "The child sits across from the experimenter. In this task, the experimenter gives the child a prize box and then turns away, so the child is alone with it.",
          why: "The child makes the key choice while nobody is watching, so any honesty is spontaneous.",
          camera: honestyCam.wide,
          stage: "setup",
          showActor: true
        },
        {
          short: "2. The prize",
          title: "A gift for taking part",
          badge: "One Starburst expected",
          body: "The experimenter tells the child that, as a prize for participating, they will receive a gift: a small, red cardboard box with a Starburst inside of it. The experimenter explains that there should be one Starburst inside the box.",
          why: "Telling the child to expect exactly one candy sets up what the child believes is in the box.",
          camera: honestyCam.talk,
          stage: "prize",
          autoPlay: true
        },
        {
          short: "3. Turning around",
          title: "The experimenter turns around",
          badge: "Press play to watch the experimenter turn",
          body: "The experimenter asks, \"Can you make sure you can open the box? I'm going to turn around and finish writing something down.\"",
          why: "Turning around makes sure the child opens the box without anyone looking.",
          camera: honestyCam.side,
          stage: "turn",
          showActor: true,
          autoPlay: true
        },
        {
          short: "4. The surprise",
          title: "Four Starbursts instead of one",
          badge: "Expected 1 · Actual 4",
          body: "Upon opening the box, the participant learns that instead of one Starburst, there are actually four Starbursts inside.",
          why: "The surprise creates three extra candies the child was never meant to have.",
          camera: honestyCam.box,
          stage: "open",
          autoPlay: true
        },
        {
          short: "5. Waiting",
          title: "15 seconds of waiting",
          badge: "The experimenter stays turned around",
          body: "The experimenter waits to see what the child will do. They remain turned around for 15 seconds, during which they wait for a possible interjection from the participant.",
          why: "This gives the child a window to say something about the candies on their own.",
          camera: honestyCam.side,
          stage: "wait",
          autoPlay: true
        },
        {
          short: "6. Silence",
          title: "If the child does not speak",
          badge: "Without turning around",
          body: "If the participant did not speak during the first 15 seconds, the experimenter was instructed to ask, without turning around, \"Are you able to open the box?\"",
          why: "A short prompt makes sure that every child has the chance to react to what is in the box.",
          camera: honestyCam.talk,
          stage: "ask",
          autoPlay: true
        },
        {
          short: "7. Mentions the number",
          title: "If the child mentions the candies",
          badge: "For example, \"there are four in here\"",
          body: "If the participant mentioned anything about the number of Starbursts (for example, \"there are four in here\"), the experimenter said, \"Oh, okay. If there are any extra, can you give them back to me?\" The number of candies returned was recorded.",
          why: "The experimenters were trained to respond to the exact type of utterance from the participant.",
          camera: honestyCam.give,
          stage: "giveback",
          autoPlay: true
        },
        {
          short: "8. Something else",
          title: "If the child says something else",
          badge: "Unrelated to the number of candies",
          body: "If the participant mentioned anything else unrelated to the number of candies, the experimenter said, \"Ok, you are all set. You can put the box in your bag to take home.\" The task was considered finished at that point, unless the participant chose to return Starbursts after the experimenter's statement.",
          why: "In this branch the experimenter never asks for candies back, so any return is the child's own choice.",
          camera: honestyCam.keep,
          stage: "keep",
          autoPlay: true
        },
        {
          short: "9. The measure",
          title: "What we measure",
          badge: "Candies returned to the experimenter",
          body: "The dependent variable in the Honesty task was the number of candies returned to the experimenter. In this example, the child returned the 3 extras.",
          why: "Returning the extras shows honesty when nobody was checking.",
          camera: honestyCam.give,
          stage: "measure",
          autoPlay: true
        }
      ]
    }
  };
  const viewOrder = ["bags", "fairness", "trust", "forgiveness", "honesty"];
  // Copy for the task cards and the page title shown above the 3D scene
  const taskCardInfo = {
    bags: {
      tag: "Start here",
      label: "The bags",
      heading: "Setting up the bags",
      blurb: "Your brown bag, and three bags for other children"
    },
    fairness: {
      label: "Fairness task",
      heading: "Fairness Task (Inequity Game)",
      blurb: "Accept or reject an unequal split of candies"
    },
    trust: {
      label: "Trust task",
      heading: "Trustworthiness Task",
      blurb: "Share six candies after a partner gave up their tool"
    },
    forgiveness: {
      label: "Forgiveness task",
      heading: "Forgiveness Task",
      blurb: "A previous child already drew on the five sheets, by accident, and is sorry"
    },
    honesty: {
      label: "Honesty task",
      heading: "Honesty Task",
      blurb: "Return extra candies from a surprise box"
    }
  };
  let view = views.bags;

  function tagAndRegister() {
    const entry = tagInspectable.apply(null, arguments);
    inspectables.push(entry);
    return entry;
  }
  fairRig.tag(tagAndRegister);
  trustRig.tag(tagAndRegister);
  honestyRig.tag(tagAndRegister);
  bagsRig.tag(tagAndRegister);
  function activeRig() {
    if (view.id === "bags") return bagsRig;
    if (view.id === "fairness") return fairRig;
    if (view.id === "trust") return trustRig;
    if (view.id === "honesty") return honestyRig;
    return null;
  }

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
    const solo = view.id !== "overview";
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
    fairRig.group.visible = view.id === "fairness";
    trustRig.group.visible = view.id === "trust";
    honestyRig.group.visible = view.id === "honesty";
    bagsRig.group.visible = view.id === "bags";
    childSeat.visible = !activeRig();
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
    if (activeRig()) {
      activeRig().setStepState(st);
      return;
    }
    const tgt = stationTargets[st.station || 0];
    ring.position.set(tgt[0], 0.625, tgt[1]);
    if (view.id === "all") {
      hLidPivot.rotation.x = stepIndex === 2 ? -0.95 : -0.35;
      surplusCandies.visible = true;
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
    hideIv: true,
    playLabel: views.bags.playLabel,
    clickTip: views.bags.clickTip,
    steps: views.bags.steps,
    taskViews: viewOrder.map(function (id) {
      const info = taskCardInfo[id] || {};
      return {
        id: id,
        label: info.label || views[id].label,
        tag: info.tag || views[id].tag,
        heading: info.heading || views[id].label,
        blurb: info.blurb || "",
        stepCount: views[id].steps.length
      };
    }),
    defaultTaskView: "bags",
    root: root,
    inspectables: inspectables,
    getTaskView: function () {
      return view.id;
    },
    setTaskView: function (id) {
      view = views[id] || views.bags;
      api.steps = view.steps;
      api.playLabel = view.playLabel;
      api.clickTip = view.clickTip;
      stepIndex = 0;
      animStart = -1;
      layoutView();
      resetPieces();
      applyPose();
    },
    setStep: function (idx, nowSec) {
      stepIndex = idx;
      animStart = -1;
      resetPieces();
      applyPose();
      const cur = api.steps[idx];
      if (cur && cur.autoPlay) {
        if (activeRig()) activeRig().play(cur.anim || "deal", nowSec);
        else animStart = nowSec;
      }
    },
    playAction: function (nowSec) {
      if (activeRig()) {
        const cur = api.steps[stepIndex];
        activeRig().play((cur && cur.anim) || "deal", nowSec);
        return;
      }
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
      ring.visible = false;

      if (activeRig()) {
        activeRig().update(t);
        return;
      }

      if (animStart >= 0) {
        // Single-task views start partway into the shared timeline so each task animates on its own
        const e = t - animStart + view.animOffset;
        if (e <= view.animEnd) {
          if (view.id === "all") {
            const stIdx = Math.min(3, Math.floor((e / 5.2) * 4));
            ring.position.set(stationTargets[stIdx][0], 0.625, stationTargets[stIdx][1]);
          }
          hRed.rotation.z = Math.sin(Math.min(1, e / 1.2) * Math.PI) * 0.35;
          bDish.position.x = 0.14 - Math.sin(Math.min(1, Math.max(0, (e - 1.2) / 1.3)) * Math.PI) * 0.2;
          sheetsC.forEach(function (sh, idx) {
            if (e > 2.5 && idx < 4) {
              const p = Math.min(1, (e - 2.5) / 1.1);
              sh.position.x = (-0.12 + idx * 0.04) * (1 - p) + 0.14 * p;
            }
          });
          if (e > 3.6) {
            const p = Math.min(1, (e - 3.6) / 0.9);
            hLidPivot.rotation.x = -1.05 * p;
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

  let stepIndex = 0;
  let animStart = -1;
  let bellUntil = 0;

  inspectables.push(
    tagInspectable(
      peerSheetsGroup,
      "scratch-sheets",
      "Five scratch sheets, already drawn on",
      "These are the five sheets the child was about to draw on. A previous child had already used them, so this child cannot complete the activity and cannot keep the sheets. Each one goes into the manila envelope or the trash.",
      [0, 1.38, 1.05],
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
      short: "1. Already drawn on",
      title: "The five sheets were already used",
      badge: "Practice sheet, then a box of five",
      body: "The child practices on one magic color scratch sheet, then is told they will make five more drawings. The experimenter opens the box and finds those five already drawn on: \"Oh no, it looks like someone before you already drew on them and you won't get to complete this activity. We don't have any more of these.\" The note is one of five. \"A kid that was here before drew on these scratch sheets.\" Or the previous child did not know the sheets were for this one and drew on them accidentally, and is really sorry — or is not sorry. Or they knew the sheets were for this one and drew on them on purpose, and are really sorry — or are not sorry.",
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
      title: "Recall check and a 1–6 badness rating",
      badge: "After the bell",
      body: "After ringing the bell, children recall whether the previous child meant to use the sheets and whether they were sorry, then rate that action from 'very, very good' (1) to 'very, very bad' (6).",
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
    clickTip: "Click the 5 scratch sheets, envelope, trash can, or bell to inspect",
    steps: steps,
    root: root,
    inspectables: inspectables,
    setCondition: function (_val, nowSec) {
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

/* ============================================================================
 * 7. RISK & TIME PREFERENCES (Amir et al., 2020, JEP: General)
 *    Two marble bags (six yellow vs. five green and one red) and today vs. a lidded tomorrow
 * ========================================================================== */
export function buildRiskTimeProcedure() {
  const root = new THREE.Group();
  const inspectables = [];

  const table = makeCompactTable(1.36, 0.94, 0.62);
  root.add(table);

  // Single-child risk and time task: two marble bags, three payoff dishes, today dish and a lidded tomorrow dish.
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

  const YELLOW = 0xf2c14e;
  const GREEN = 0x3d9a4a;
  const RED = 0xd6453d;

  function marbleMesh(color, radius) {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 16, 12),
      new THREE.MeshStandardMaterial({ color: color, roughness: 0.22, metalness: 0.08 })
    );
    m.castShadow = true;
    return m;
  }

  function paperBag() {
    const bag = new THREE.Group();
    const paper = new THREE.MeshStandardMaterial({
      color: 0xd7b07a,
      roughness: 0.92,
      side: THREE.DoubleSide
    });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.05, 0.14, 18, 1, true), paper);
    body.position.y = 0.07;
    body.castShadow = true;
    const base = new THREE.Mesh(new THREE.CircleGeometry(0.05, 18), paper);
    base.rotation.x = Math.PI / 2;
    base.position.y = 0.002;
    const cuff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.078, 0.072, 0.03, 18, 1, true),
      new THREE.MeshStandardMaterial({ color: 0xe6c89a, roughness: 0.88, side: THREE.DoubleSide })
    );
    cuff.position.y = 0.145;
    bag.add(body, base, cuff);
    return bag;
  }

  function bagTag(text) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 96;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#f7f1e6";
    ctx.fillRect(0, 0, 256, 96);
    ctx.strokeStyle = "#c4b49a";
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 244, 84);
    ctx.fillStyle = "#2a2622";
    ctx.font = "700 44px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 128, 50);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(0.12, 0.045),
      new THREE.MeshBasicMaterial({ map: tex })
    );
    return plane;
  }

  // Two bags: six yellow marbles, or five green and one red. Three dishes show what each color pays.
  const riskStation = new THREE.Group();
  riskStation.position.set(-0.24, 0.622, -0.02);

  const safeBag = paperBag();
  safeBag.position.set(-0.16, 0, -0.12);
  riskStation.add(safeBag);
  const riskyBag = paperBag();
  riskyBag.position.set(0.16, 0, -0.12);
  riskStation.add(riskyBag);

  function fillBag(cx, cz, colors) {
    colors.forEach(function (color, i) {
      const m = marbleMesh(color, 0.014);
      const ang = (i / colors.length) * Math.PI * 2 - Math.PI / 2;
      m.position.set(cx + Math.cos(ang) * 0.034, 0.15, cz + Math.sin(ang) * 0.034);
      riskStation.add(m);
    });
  }
  fillBag(-0.16, -0.12, [YELLOW, YELLOW, YELLOW, YELLOW, YELLOW, YELLOW]);
  fillBag(0.16, -0.12, [GREEN, GREEN, GREEN, GREEN, GREEN, RED]);

  const drawn = marbleMesh(GREEN, 0.02);
  drawn.visible = false;
  riskStation.add(drawn);

  function payoffDish(x, z, color) {
    const dish = new THREE.Group();
    const plate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.046, 0.01, 20),
      materials.creamMat
    );
    plate.receiveShadow = true;
    const attached = marbleMesh(color, 0.015);
    attached.position.set(-0.02, 0.016, 0);
    dish.add(plate, attached);
    dish.position.set(x, 0.006, z);
    riskStation.add(dish);
    return dish;
  }

  const yellowDish = payoffDish(-0.18, 0.16, YELLOW);
  payoffDish(0.02, 0.16, GREEN);
  const redDish = payoffDish(0.22, 0.16, RED);
  const yellowPay = makeCandy(0xcf5b8a, 0.011);
  yellowPay.position.set(0.016, 0.014, 0);
  yellowDish.add(yellowPay);
  const redPays = [];
  for (let i = 0; i < 5; i += 1) {
    const c = makeCandy(0xcf5b8a, 0.01);
    c.position.set(0.008 + (i % 3) * 0.014, 0.014, Math.floor(i / 3) * 0.014 - 0.004);
    c.visible = i === 0;
    redDish.add(c);
    redPays.push(c);
  }
  root.add(riskStation);

  // Today is one candy on an open dish. Tomorrow is one to five candies under a clear lid.
  const timeStation = new THREE.Group();
  timeStation.position.set(0.5, 0.622, 0);

  const todayPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.046, 0.01, 20), materials.creamMat);
  todayPlate.position.set(-0.1, 0.006, 0.14);
  const todayCandy = makeCandy(0xe0a030, 0.013);
  todayCandy.position.set(-0.1, 0.018, 0.14);
  timeStation.add(todayPlate, todayCandy);

  const tomorrowPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.01, 20), materials.creamMat);
  tomorrowPlate.position.set(0.1, 0.006, 0.02);
  timeStation.add(tomorrowPlate);
  const tomorrowPays = [];
  for (let i = 0; i < 5; i += 1) {
    const c = makeCandy(0xe0a030, 0.011);
    const ang = (i / 5) * Math.PI * 2;
    c.position.set(0.1 + Math.cos(ang) * 0.028, 0.016, 0.02 + Math.sin(ang) * 0.028);
    c.visible = i === 0;
    timeStation.add(c);
    tomorrowPays.push(c);
  }
  const lid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.072, 0.072, 0.07, 24, 1, true),
    materials.clearJar
  );
  lid.position.set(0.1, 0.042, 0.02);
  const lidCap = new THREE.Mesh(new THREE.CircleGeometry(0.07, 24), materials.clearJar);
  lidCap.rotation.x = -Math.PI / 2;
  lidCap.position.set(0.1, 0.076, 0.02);
  timeStation.add(lid, lidCap);

  const todayBag = paperBag();
  todayBag.scale.set(0.7, 0.7, 0.7);
  todayBag.position.set(-0.1, 0, -0.18);
  const todayLabel = bagTag("Today");
  todayLabel.position.set(0, 0.23, 0);
  todayBag.add(todayLabel);

  const tomorrowBag = paperBag();
  tomorrowBag.scale.set(0.7, 0.7, 0.7);
  tomorrowBag.position.set(0.12, 0, -0.18);
  const tomorrowLabel = bagTag("Tomorrow");
  tomorrowLabel.position.set(0, 0.23, 0);
  tomorrowBag.add(tomorrowLabel);
  timeStation.add(todayBag, tomorrowBag);
  root.add(timeStation);

  let stepIndex = 0;
  let animStart = -1;

  function showCount(list, n) {
    list.forEach(function (c, i) { c.visible = i < n; });
  }

  function restScene() {
    drawn.visible = false;
    showCount(redPays, 1);
    showCount(tomorrowPays, 1);
  }

  inspectables.push(
    tagInspectable(
      safeBag,
      "safe-bag",
      "Safe bag: six yellow marbles",
      "Every marble in this bag is yellow. Drawing a yellow marble always pays one candy.",
      [-0.55, 1.22, 0.7],
      [-0.4, 0.78, -0.14]
    ),
    tagInspectable(
      riskyBag,
      "risky-bag",
      "Risky bag: five green, one red",
      "Five green marbles pay nothing. The one red marble pays one candy on the first round, then two, three, four, and five. Before those payoffs, the child draws three marbles from this bag without looking, putting each one back.",
      [-0.05, 1.22, 0.7],
      [-0.08, 0.78, -0.14],
      function (nowSec) { animStart = nowSec; }
    ),
    tagInspectable(
      redDish,
      "payoff-dishes",
      "One dish for each marble color",
      "A marble of that color is attached to the dish, and the candies for that color sit on it. Yellow shows one candy. Green stays empty. Red starts at one candy and rises to five.",
      [0.05, 1.28, 0.85],
      [-0.02, 0.7, 0.14]
    ),
    tagInspectable(
      timeStation,
      "today-tomorrow",
      "One today, or one to five tomorrow",
      "Today is one candy on an open dish. Tomorrow starts as one candy under a clear lid and rises to five. Candy chosen for today goes in the bag marked Today. Candy chosen for tomorrow goes in the bag marked Tomorrow.",
      [0.55, 1.22, 0.78],
      [0.45, 0.72, 0.02]
    )
  );

  const steps = [
    {
      short: "1. Two bags",
      title: "Six yellow, or five green and one red",
      badge: "The two bags",
      body: "The child sees two bags and three dishes. The safe bag holds six yellow marbles. The risky bag holds five green marbles and one red marble. Each dish has one of those marbles attached to it.",
      why: "The dishes keep the three colors in view while the bags stay closed.",
      camera: { pos: [-0.22, 1.32, 1.02], look: [-0.22, 0.7, 0.02] }
    },
    {
      short: "2. Practice draws",
      title: "Draw from the risky bag, then put it back",
      badge: "Three draws with replacement",
      body: "Before any candy is mentioned, the child draws three marbles from the risky bag without looking. Each marble goes back in the bag before the next draw, and the researcher writes down the three colors.",
      why: "Putting the marble back keeps five green and one red, so the child can feel how often green comes up.",
      camera: { pos: [-0.02, 1.18, 0.78], look: [-0.08, 0.74, -0.1] },
      autoPlay: true
    },
    {
      short: "3. What colors pay",
      title: "Yellow pays one. Green pays nothing. Red rises.",
      badge: "Five choices, then the draw",
      body: "A yellow marble pays one candy every time. A green marble pays nothing. A red marble pays one candy on the first round, then two, then three, then four, then five. The child picks a bag on each round. All five picks are made before any prize marble is drawn.",
      why: "Waiting to draw until the end means one lucky or unlucky marble cannot change the next choice.",
      camera: { pos: [-0.22, 1.32, 1.02], look: [-0.22, 0.7, 0.02] },
      autoPlay: true
    },
    {
      short: "4. Today or tomorrow",
      title: "One today, or one to five tomorrow",
      badge: "The other game",
      body: "In the other game, one candy sits on an open dish for today. The tomorrow candies sit under a clear lid, so they cannot be eaten now. The first choice is one today or one tomorrow. Then tomorrow rises to two, three, four, and five. Candy chosen for today goes in the bag marked Today. Candy chosen for tomorrow goes in the bag marked Tomorrow.",
      why: "The lid makes tomorrow look real and out of reach. The same bags, dishes, and lid are used in every community.",
      camera: { pos: [0.5, 1.24, 0.95], look: [0.5, 0.68, 0.0] },
      autoPlay: true
    }
  ];

  return {
    ...STUDY_META_BY_ID["risk-time-preferences"],
    tabTag: "Amir et al. (2020 · JEP:G)",
    eyebrow: "Tasks · Amir, Jordan, McAuliffe, … & Dunham (2020)",
    dataHref: "../studies/risk-time-preferences/data/",
    paperHref: null,
    playLabel: "Show the next part",
    clickTip: "Click a bag or a dish to inspect",
    steps: steps,
    root: root,
    inspectables: inspectables,
    setCondition: function () {},
    setStep: function (idx, nowSec) {
      stepIndex = idx;
      restScene();
      animStart = steps[idx].autoPlay ? nowSec : -1;
    },
    playAction: function (nowSec) {
      restScene();
      animStart = nowSec;
    },
    resetAction: function () {
      animStart = -1;
      restScene();
    },
    update: function (t) {
      if (animStart < 0) return;
      const e = t - animStart;
      if (stepIndex <= 1) {
        const slot = Math.min(2, Math.floor(e / 1.2));
        const u = (e - slot * 1.2) / 1.2;
        const lift = Math.sin(Math.min(1, Math.max(0, u)) * Math.PI);
        drawn.material.color.setHex(slot === 2 ? RED : GREEN);
        drawn.position.set(0.16, 0.18 + lift * 0.16, -0.02);
        drawn.visible = lift > 0.04;
        if (e > 3.6) {
          animStart = -1;
          drawn.visible = false;
        }
        return;
      }
      if (stepIndex === 2) {
        const stake = 1 + Math.min(4, Math.floor(e / 0.7));
        showCount(redPays, stake);
        if (e > 3.6) animStart = -1;
        return;
      }
      if (stepIndex === 3) {
        const stake = 1 + Math.min(4, Math.floor(e / 0.7));
        showCount(tomorrowPays, stake);
        if (e > 3.6) animStart = -1;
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
      title: "A ladder for the child's family",
      badge: "Top is the most · bottom is the least",
      body: "The experimenter introduces a 10-rung ladder. The top stands for families with the most money, schooling, jobs, and respect, and the bottom for the least. The child places their own family. Younger children often choose a high rung.",
      why: "A picture of the ladder lets a child answer without reading a scale.",
      camera: { pos: [-0.06, 1.14, 0.55], look: [-0.22, 0.86, -0.02] },
      condition: "young"
    },
    {
      short: "2. 4-Item SCI",
      title: "House, food, money, and things",
      badge: "Nicer, the same, or less",
      body: "Beside the ladder, children say whether their family has a nicer, the same, or a less nice house, and more, the same, or less food, money, and possessions than most families.",
      why: "These questions are about things a child can see at home.",
      camera: { pos: [0.14, 1.12, 0.55], look: [0.22, 0.82, 0.02] }
    },
    {
      short: "3. Age Shift",
      title: "The same ladder, asked later",
      badge: "Adolescents place the family nearer the middle",
      body: "Asked again in adolescence, the child places their family on the same ladder, often nearer the middle than younger children do.",
      why: "The ladder and the questions stay the same. What changes is the child's age.",
      camera: { pos: [0.02, 1.14, 0.52], look: [-0.08, 0.9, -0.02] },
      autoPlay: true,
      condition: "adol"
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
