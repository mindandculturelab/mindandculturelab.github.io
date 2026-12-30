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
      [0.72, 1.82, 1.28],
      [-0.28, 0.7, -0.08]
    ),
    tagInspectable(
      riskyBag,
      "risky-bag",
      "Risky bag: five green, one red",
      "Five green marbles pay nothing. The one red marble pays one candy on the first round, then two, three, four, and five. Before those payoffs, the child draws three marbles from this bag without looking, putting each one back.",
      [0.7, 1.82, 1.28],
      [-0.06, 0.7, -0.08],
      function (nowSec) { animStart = nowSec; }
    ),
    tagInspectable(
      redDish,
      "payoff-dishes",
      "One dish for each marble color",
      "A marble of that color is attached to the dish, and the candies for that color sit on it. Yellow shows one candy. Green stays empty. Red starts at one candy and rises to five.",
      [0.74, 1.84, 1.32],
      [0.02, 0.66, 0.08]
    ),
    tagInspectable(
      timeStation,
      "today-tomorrow",
      "One today, or one to five tomorrow",
      "Today is one candy on an open dish. Tomorrow starts as one candy under a clear lid and rises to five. Candy chosen for today goes in the bag marked Today. Candy chosen for tomorrow goes in the bag marked Tomorrow.",
      [0.82, 1.84, 1.3],
      [0.08, 0.66, 0.02]
    )
  );

  const inspectHome = inspectables.map(function (entry) {
    return { p: entry.focusPos.slice(), l: entry.focusLook.slice() };
  });

  function layoutStations() {
    const timeTurn = stepIndex === 3;
    riskStation.visible = !timeTurn;
    timeStation.visible = timeTurn;
    // Keep the active game in front of the child instead of splitting the table.
    riskStation.position.set(timeTurn ? -0.24 : 0, 0.622, -0.02);
    timeStation.position.set(timeTurn ? 0 : 0.5, 0.622, 0);
    const riskShift = timeTurn ? 0 : 0.24;
    const timeShift = timeTurn ? -0.5 : 0;
    inspectables.forEach(function (entry, i) {
      const shift = entry.id === "today-tomorrow" ? timeShift : riskShift;
      entry.focusPos = [inspectHome[i].p[0] + shift, inspectHome[i].p[1], inspectHome[i].p[2]];
      entry.focusLook = [inspectHome[i].l[0] + shift, inspectHome[i].l[1], inspectHome[i].l[2]];
    });
  }

  const steps = [
    {
      short: "1. Two bags",
      title: "Six yellow, or five green and one red",
      badge: "The two bags",
      body: "The child sees two bags and three dishes. The safe bag holds six yellow marbles. The risky bag holds five green marbles and one red marble. Each dish has one of those marbles attached to it.",
      why: "The dishes keep the three colors in view while the bags stay closed.",
      camera: { pos: [1.08, 2.18, 1.78], look: [-0.02, 0.6, -0.02] }
    },
    {
      short: "2. Practice draws",
      title: "Draw from the risky bag, then put it back",
      badge: "Three draws with replacement",
      body: "Before any candy is mentioned, the child draws three marbles from the risky bag without looking. Each marble goes back in the bag before the next draw, and the researcher writes down the three colors.",
      why: "Putting the marble back keeps five green and one red, so the child can feel how often green comes up.",
      camera: { pos: [0.96, 2.02, 1.5], look: [-0.02, 0.58, 0] },
      autoPlay: true
    },
    {
      short: "3. What colors pay",
      title: "Yellow pays one. Green pays nothing. Red rises.",
      badge: "Five choices, then the draw",
      body: "A yellow marble pays one candy every time. A green marble pays nothing. A red marble pays one candy on the first round, then two, then three, then four, then five. The child picks a bag on each round. All five picks are made before any prize marble is drawn.",
      why: "Waiting to draw until the end means one lucky or unlucky marble cannot change the next choice.",
      camera: { pos: [1.08, 2.18, 1.78], look: [-0.02, 0.6, -0.02] },
      autoPlay: true
    },
    {
      short: "4. Today or tomorrow",
      title: "One today, or one to five tomorrow",
      badge: "The other game",
      body: "In the other game, one candy sits on an open dish for today. The tomorrow candies sit under a clear lid, so they cannot be eaten now. The first choice is one today or one tomorrow. Then tomorrow rises to two, three, four, and five. Candy chosen for today goes in the bag marked Today. Candy chosen for tomorrow goes in the bag marked Tomorrow.",
      why: "The lid makes tomorrow look real and out of reach. The same bags, dishes, and lid are used in every community.",
      camera: { pos: [1.02, 2.1, 1.64], look: [0.02, 0.6, -0.02] },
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
      layoutStations();
      animStart = steps[idx].autoPlay ? nowSec : -1;
    },
    playAction: function (nowSec) {
      restScene();
      layoutStations();
      animStart = nowSec;
    },
    resetAction: function () {
      animStart = -1;
      restScene();
      layoutStations();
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
