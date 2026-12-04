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
 * 3. TRUSTWORTHINESS vs. GENEROSITY (Amir, Parsons, Ahl, & McAuliffe, 2021)
 *    Modeled directly after Figure 1: Two-Channel Plexiglass Trust Apparatus
 * ========================================================================== */
export function buildTrustProcedure() {
  const root = new THREE.Group();
  const inspectables = [];

  const table = makeCompactTable(1.36, 0.96, 0.62);
  root.add(table);

  // Participant (west end of apparatus) & Peer Partner (north side)
  const actorSeat = new THREE.Group();
  actorSeat.position.set(-0.84, 0, 0);
  actorSeat.rotation.y = Math.PI / 2;
  actorSeat.add(
    makeChair(0.95),
    makeChild({
      gender: "girl",
      shirt: 0xe08c3c,
      pants: 0x6b4a8a,
      skin: 0xf2ccb0,
      hair: 0xc4a05a,
      hairStyle: "ponytail",
      hairTie: 0x568265
    }, 0.86)
  );
  root.add(actorSeat);

  const peerSeat = new THREE.Group();
  peerSeat.position.set(0.05, 0, -0.66);
  peerSeat.add(
    makeChair(0.95),
    makeChild({
      shirt: 0x568265,
      pants: 0x3e4c59,
      skin: 0x6b3f2a,
      hair: 0x1a1210,
      hairStyle: "curls",
      blush: 0xa85a45
    }, 0.86)
  );
  const peerBubble = makeSpeechSprite("“Use my rod piece!”", "#285c3f");
  peerBubble.position.set(0, 1.36, 0);
  peerBubble.visible = false;
  peerSeat.add(peerBubble);
  root.add(peerSeat);

  // Figure 1: Rectangular light-wood Trust Apparatus divided longitudinally into 2 parallel channels
  const apparatus = new THREE.Group();
  apparatus.position.set(0.02, 0.622, 0.02);

  const trayBase = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.018, 0.38), materials.birch);
  trayBase.position.y = 0.009;
  trayBase.receiveShadow = true;
  apparatus.add(trayBase);

  // Outer walls (open on actor's left end x = -0.41 so dishes can be pulled out!)
  [
    [0, 0.055, -0.182, 0.82, 0.09, 0.018], // back wall
    [0, 0.055, 0.182, 0.82, 0.09, 0.018],  // front wall
    [0.401, 0.055, 0, 0.018, 0.09, 0.38],  // far end wall
    [0, 0.055, 0, 0.8, 0.088, 0.016],      // longitudinal center divider!
    [0.04, 0.055, 0.091, 0.02, 0.088, 0.166] // block making lower/near channel shorter!
  ].forEach(function (w) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w[3], w[4], w[5]), materials.walnut);
    m.position.set(w[0], w[1], w[2]);
    m.castShadow = true;
    apparatus.add(m);
  });

  // Transparent Plexiglass top cover
  const plexi = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.008, 0.36), materials.glass);
  plexi.position.set(0.02, 0.102, 0);
  apparatus.add(plexi);

  // Near square yellow/green dish (2 Starburst candies) in front/short channel (z = +0.091)
  const yellowDish = new THREE.Group();
  yellowDish.position.set(-0.14, 0.024, 0.091);
  const ydBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.024, 0.11),
    new THREE.MeshStandardMaterial({ color: 0xd8c948, roughness: 0.45 })
  );
  ydBox.castShadow = true;
  yellowDish.add(ydBox);
  [[-0.022, 0], [0.022, 0]].forEach(function (pt, idx) {
    const sb = makeCandy(idx === 0 ? 0xe85d75 : 0xf2a93b, 0.018);
    sb.position.set(pt[0], 0.02, pt[1]);
    yellowDish.add(sb);
  });
  apparatus.add(yellowDish);

  // Far square blue dish (6 Starburst candies) in back/long channel (z = -0.091)
  const blueDish = new THREE.Group();
  blueDish.position.set(0.27, 0.024, -0.091);
  const bdBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.125, 0.024, 0.125),
    new THREE.MeshStandardMaterial({ color: 0x3f74b8, roughness: 0.45 })
  );
  bdBox.castShadow = true;
  blueDish.add(bdBox);
  const candies6 = [];
  for (let i = 0; i < 6; i += 1) {
    const cols = [0xe85d75, 0xf2a93b, 0xf4d348, 0xe85d75, 0xf2a93b, 0xf4d348];
    const sb = makeCandy(cols[i], 0.017);
    sb.position.set(((i % 3) - 1) * 0.034, 0.02, (Math.floor(i / 3) - 0.5) * 0.038);
    blueDish.add(sb);
    candies6.push(sb);
  }
  apparatus.add(blueDish);
  root.add(apparatus);

  // Figure 1 Hooked Stick Tool: Two white cylindrical rods + bright RED connector sleeve + metal hook!
  const toolGroup = new THREE.Group();
  const rodMat = new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.38 });
  const redConnectorMat = new THREE.MeshStandardMaterial({ color: 0xd63b2f, roughness: 0.35 });

  const rodActor = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.34, 16), rodMat);
  rodActor.rotation.z = Math.PI / 2;
  const redSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.075, 18), redConnectorMat);
  redSleeve.rotation.z = Math.PI / 2;
  const rodPartner = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.34, 16), rodMat);
  rodPartner.rotation.z = Math.PI / 2;
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.005, 8, 18, Math.PI * 1.25), materials.silver);
  hook.rotation.x = Math.PI / 2;
  hook.position.set(0.17, 0, 0.015);
  const rodPartnerWithHook = new THREE.Group();
  rodPartnerWithHook.add(rodPartner, hook);

  toolGroup.add(rodActor, redSleeve, rodPartnerWithHook);
  root.add(toolGroup);

  // Two marked paper bags (Participant's bag vs. Partner's bag)
  const bagsGroup = new THREE.Group();
  function makeBag(x, z, tintHex) {
    const b = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.095, 0.13, 0.065),
      new THREE.MeshStandardMaterial({ color: 0xd8be96, roughness: 0.85 })
    );
    body.position.y = 0.065;
    body.castShadow = true;
    const badge = new THREE.Mesh(
      new THREE.PlaneGeometry(0.065, 0.045),
      new THREE.MeshStandardMaterial({ color: tintHex, roughness: 0.6 })
    );
    badge.position.set(0, 0.07, 0.034);
    b.add(body, badge);
    b.position.set(x, 0.622, z);
    return b;
  }
  bagsGroup.add(makeBag(-0.48, 0.3, 0x568265), makeBag(-0.34, -0.32, 0xcf7a40));
  root.add(bagsGroup);

  let cond = "trustworthiness";
  let stepIndex = 0;
  let animStart = -1;

  inspectables.push(
    tagInspectable(
      apparatus,
      "trust-tray",
      "Two-Channel Plexiglass Trust Apparatus (Figure 1)",
      "Divided longitudinally into a short channel (holding the yellow 2-Starburst dish within reach of one short rod) and a long channel (holding the blue 6-Starburst dish out of reach unless two rods are joined).",
      [0.05, 1.52, 1.22],
      [0.02, 0.66, 0.02]
    ),
    tagInspectable(
      toolGroup,
      "hooked-tool",
      "Two-Piece Hooked Rod & Red Connector Sleeve",
      "In the Trustworthiness condition, the peer forfeits their own short rod—giving up a guaranteed 2 candies—so the actor can snap both white rods into the bright red sleeve to hook the far 6-candy dish.",
      [-0.28, 1.32, 0.95],
      [-0.08, 0.66, -0.06],
      function (nowSec) { animStart = nowSec; }
    ),
    tagInspectable(
      bagsGroup,
      "paper-bags",
      "Marked Paper Allocation Bags",
      "The child privately puts candies in their own bag and in the other child's bag.",
      [-0.65, 1.28, 0.78],
      [-0.42, 0.68, 0]
    )
  );

  const steps = [
    {
      short: "1. Two Channels",
      title: "Two dishes under a cover",
      badge: "2 candies near · 6 candies far",
      body: "A clear cover sits over two channels. A short hooked tool reaches the closer metal dish, which holds 2 Starbursts, and does not reach the farther dish, which holds 6. Two short tools join with a red attachment piece.",
      why: "The child can see 2 and 6 without having to add.",
      camera: { pos: [1.35, 2.7, 1.55], look: [0, 0.66, 0] },
      assembled: false,
      condition: "trustworthiness"
    },
    {
      short: "2. Red Connector",
      title: "The other child gives up their rod",
      badge: "Their short tool, so you can reach 6",
      body: "In the trustworthiness version, a child who played before could take the 2 Starbursts with their own short tool, or give that tool away. They give it away, and get nothing, knowing this child can share some of the 6.",
      why: "Giving up the rod means that child cannot get the candies unless this child shares.",
      camera: { pos: [-1.25, 2.6, 1.35], look: [-0.05, 0.68, -0.05] },
      assembled: true,
      condition: "trustworthiness"
    },
    {
      short: "3. Retrieve & Share",
      title: "Hook the far dish, then share",
      badge: "Six candies, two bags",
      body: "The child joins the tools, hooks the dish of 6, and puts Starbursts into two marked paper bags. The experimenter turns away. The child rings a bell when they are done.",
      why: "The other child is not in the room. The bags are how the candies get back to them.",
      camera: { pos: [1.2, 2.7, 1.55], look: [-0.06, 0.66, 0] },
      assembled: true,
      autoPlay: true,
      condition: "trustworthiness"
    },
    {
      short: "4. Generosity",
      title: "The generosity control",
      badge: "The child already has both rods",
      body: "In the generosity version, the experimenter hands over the second tool and does not mention another child until the 6 Starbursts are already out. Then the child hears that another child who likes candy could not be here, and that they may share if they want.",
      why: "The candies and the tool are the same. What changes is whether another child first gave something up.",
      camera: { pos: [1.2, 2.7, 1.55], look: [-0.06, 0.66, 0] },
      assembled: true,
      condition: "generosity"
    }
  ];

  function resetPose() {
    const st = steps[stepIndex];
    blueDish.position.set(0.27, 0.024, -0.091);
    peerSeat.visible = true;
    peerBubble.visible = cond === "trustworthiness" && st.assembled;
    if (!st.assembled) {
      rodActor.position.set(-0.34, 0.64, 0.34);
      redSleeve.position.set(-0.14, 0.64, 0.34);
      rodPartnerWithHook.position.set(cond === "trustworthiness" ? 0.05 : 0.08, 0.64, cond === "trustworthiness" ? -0.28 : 0.34);
    } else {
      rodActor.position.set(-0.42, 0.665, -0.07);
      redSleeve.position.set(-0.24, 0.665, -0.07);
      rodPartnerWithHook.position.set(-0.06, 0.665, -0.07);
    }
  }

  return {
    ...STUDY_META_BY_ID["trustworthiness-generosity"],
    tabTag: "Amir et al. (2021 · Dev Psych)",
    eyebrow: "Tasks · Amir, Parsons, Ahl, & McAuliffe (2021)",
    dataHref: "../studies/trustworthiness-generosity/data/",
    paperHref: "../studies/trustworthiness-generosity/files/Amir-et-al-2021-trustworthiness-generosity.pdf",
    condLabel: "Social condition",
    conditions: [
      { value: "trustworthiness", label: "Trustworthiness" },
      { value: "generosity", label: "Generosity" }
    ],
    defaultCondition: "trustworthiness",
    iv: {
      name: "Social condition",
      blurb: "Same two-channel tray and hooked rods. The paper contrasts whether a peer first sacrifices their short rod (trustworthiness) or the child already holds both pieces alone (generosity control).",
      mode: "levels",
      levels: [
        {
          value: "trustworthiness",
          title: "Trustworthiness",
          detail: "Peer gives up their short rod so you can assemble the long tool—then you decide how many candies to return."
        },
        {
          value: "generosity",
          title: "Generosity control",
          detail: "You already have both rod pieces with no peer sacrifice—sharing is generosity without prior trust."
        }
      ]
    },
    playLabel: "Watch tool & sharing",
    clickTip: "Click the two-channel tray, hooked rod, or paper bags to inspect",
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
        if (e <= 5.6) {
          // 0–1.5s: snap rods into red connector sleeve
          if (e < 1.5) {
            const p = e / 1.5;
            const ep = p * p * (3 - 2 * p);
            peerBubble.visible = cond === "trustworthiness";
            rodActor.position.set(-0.42, 0.665, 0.3 * (1 - ep) - 0.07 * ep);
            redSleeve.position.set(-0.24, 0.665, 0.3 * (1 - ep) - 0.07 * ep);
            const startZ = cond === "trustworthiness" ? -0.28 : 0.3;
            rodPartnerWithHook.position.set(0.05 * (1 - ep) - 0.06 * ep, 0.665, startZ * (1 - ep) - 0.07 * ep);
            blueDish.position.x = 0.27;
          } else if (e < 3.2) {
            // 1.5–3.2s: reach assembled long rod down far channel to hook blue dish
            const p = (e - 1.5) / 1.7;
            const reach = Math.sin(p * Math.PI * 0.5) * 0.24;
            rodActor.position.set(-0.42 + reach, 0.665, -0.07);
            redSleeve.position.set(-0.24 + reach, 0.665, -0.07);
            rodPartnerWithHook.position.set(-0.06 + reach, 0.665, -0.07);
          } else {
            // 3.2–5.6s: pull blue 6-candy dish all the way out to actor!
            const p = Math.min(1, (e - 3.2) / 1.8);
            const pull = 0.24 * (1 - p) - 0.36 * p;
            rodActor.position.set(-0.42 + pull, 0.665, -0.07);
            redSleeve.position.set(-0.24 + pull, 0.665, -0.07);
            rodPartnerWithHook.position.set(-0.06 + pull, 0.665, -0.07);
            blueDish.position.x = 0.27 - p * 0.62;
          }
        } else {
          animStart = -1;
          resetPose();
        }
      }
    }
  };
}
