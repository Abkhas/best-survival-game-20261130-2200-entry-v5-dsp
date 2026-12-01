// GREYMAW v5b "THE HUNT IS THE CRAFT" — creatures.js
// The pack and the hunter, built from primitives only. Wolves are read by
// SHAPE: size + colour + posture + glowing eyes. GREYMAW is 1.8x,
// near-white, scarred, one torn ear — the alpha you cannot miss.
// Ash is seen from behind, low camera: a hooded figure mid-craft, one arm
// holding a spear horizontally, a half-made spear showing the work.
export function createWolves(THREE, scene, WOLVES) {
  const groups = [];
  for (const w of WOLVES) {
    const g = new THREE.Group();
    const s = w.size;
    const bodyMat = new THREE.MeshLambertMaterial({ color: w.colour, flatShading: true });
    // GREYMAW reads white in the dark: a faint emissive so the alpha is
    // unmistakable even in the night fog.
    if (w.id === 'greymaw') bodyMat.emissive = new THREE.Color(0x4a4a42);
    const bellyMat = new THREE.MeshLambertMaterial({ color: w.belly, flatShading: true });
    const darkMat = new THREE.MeshLambertMaterial({ color: 0x1a1512, flatShading: true });

    // Posture by state: LUNGING stretches forward and low, HOWLING raises
    // the head, STALKING is low and long, BRISTLING raises hackles.
    const lunging = w.state === 'LUNGING';
    const howling = w.state === 'HOWLING';
    const stalking = w.state === 'STALKING';
    const bodyLen = (lunging ? 1.9 : stalking ? 1.7 : 1.5) * s;
    const bodyH = (lunging || stalking ? 0.55 : 0.72) * s;

    const body = new THREE.Mesh(new THREE.BoxGeometry(bodyLen, bodyH, 0.62 * s), bodyMat);
    body.position.y = (lunging || stalking ? 0.75 : 0.95) * s;
    if (lunging) body.rotation.z = -0.18;
    g.add(body);
    const belly = new THREE.Mesh(new THREE.BoxGeometry(bodyLen * 0.85, bodyH * 0.45, 0.5 * s), bellyMat);
    belly.position.set(0, body.position.y - bodyH * 0.32, 0);
    g.add(belly);

    const headY = howling ? body.position.y + 0.75 * s : body.position.y + 0.32 * s;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.55 * s, 0.5 * s, 0.5 * s), bodyMat);
    head.position.set(bodyLen / 2 + 0.15 * s, headY, 0);
    if (howling) head.rotation.z = -0.5;
    g.add(head);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.42 * s, 0.26 * s, 0.3 * s), bellyMat);
    snout.position.set(bodyLen / 2 + 0.5 * s, headY - 0.08 * s, 0);
    g.add(snout);

    // Ears: GREYMAW's left ear is torn (shorter).
    for (let i = 0; i < 2; i++) {
      const torn = w.id === 'greymaw' && i === 0;
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.13 * s, (torn ? 0.18 : 0.34) * s, 4), bodyMat);
      ear.position.set(bodyLen / 2 + 0.05 * s, headY + 0.38 * s, (i === 0 ? 0.18 : -0.18) * s);
      g.add(ear);
    }

    // GREYMAW's scar: a thin dark-red box across the muzzle.
    if (w.mark === 'scar') {
      const scar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.3 * s, 0.06), new THREE.MeshBasicMaterial({ color: 0x8a2a1e }));
      scar.position.set(bodyLen / 2 + 0.42 * s, headY + 0.05 * s, 0.26 * s);
      g.add(scar);
    }
    // BRISTLE's hackles: a row of small dark cones along the back.
    if (w.state === 'BRISTLING') {
      for (let i = 0; i < 5; i++) {
        const h = new THREE.Mesh(new THREE.ConeGeometry(0.09 * s, 0.4 * s, 4), darkMat);
        h.position.set(-bodyLen / 2 + 0.3 * s + i * 0.28 * s, body.position.y + bodyH * 0.5 + 0.15 * s, 0);
        g.add(h);
      }
    }
    // White chest patch for SABLE and KRAA.
    if (w.mark === 'white chest') {
      const patch = new THREE.Mesh(new THREE.BoxGeometry(0.3 * s, 0.3 * s, 0.1), new THREE.MeshBasicMaterial({ color: 0xe8e2d4 }));
      patch.position.set(bodyLen / 2 - 0.1 * s, body.position.y - 0.1 * s, 0.28 * s);
      g.add(patch);
    }

    // Legs: thin cylinders. LUNGING extends the front pair forward.
    for (let i = 0; i < 4; i++) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.07 * s, 0.06 * s, 0.8 * s, 5), darkMat);
      const front = i < 2;
      const lx = front ? bodyLen / 2 - 0.25 * s : -bodyLen / 2 + 0.25 * s;
      leg.position.set(lx, 0.4 * s, (i % 2 === 0 ? 0.22 : -0.22) * s);
      if (lunging && front) { leg.rotation.z = -0.7; leg.position.x += 0.3 * s; }
      if (lunging && !front) { leg.rotation.z = 0.5; leg.position.x -= 0.25 * s; }
      g.add(leg);
    }

    // Tail.
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.12 * s, 0.7 * s, 5), bodyMat);
    tail.position.set(-bodyLen / 2 - 0.3 * s, body.position.y + 0.1 * s, 0);
    tail.rotation.z = 1.1;
    g.add(tail);

    // Glowing eyes — the cheap differentiator. Two small emissive spheres.
    const eyeMat = new THREE.MeshBasicMaterial({ color: w.eyes });
    for (const z of [0.16, -0.16]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06 * s, 6, 5), eyeMat);
      eye.position.set(bodyLen / 2 + 0.42 * s, headY + 0.08 * s, z * s);
      g.add(eye);
    }

    // Place around the fire: angle 0 = behind the camera, +angle = right.
    // The camera looks from behind Ash toward the treeline (+x).
    const a = w.angle;
    const r = w.dist;
    g.position.set(Math.cos(a) * r - 2, 0, Math.sin(a) * r + 2);
    // Face the fire (the origin-ish point near the camp).
    g.lookAt(-6, 0, 2);
    g.userData = { name: w.name, state: w.state, dist: w.dist, angle: w.angle, size: w.size };
    scene.add(g);
    groups.push(g);
  }
  return groups;
}

export function createAsh(THREE, scene) {
  const g = new THREE.Group();
  const cloakMat = new THREE.MeshLambertMaterial({ color: 0x7a6440, flatShading: true });
  const skinMat = new THREE.MeshLambertMaterial({ color: 0xc9a06a });

  // Cloak: a cone, seen from behind. Hood: a sphere, face hidden.
  const cloak = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.7, 8), cloakMat);
  cloak.position.y = 0.85;
  g.add(cloak);
  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), cloakMat);
  hood.position.y = 1.75;
  g.add(hood);
  // One arm reaching forward, holding the spear horizontally.
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.9, 6), cloakMat);
  arm.rotation.x = Math.PI / 2 - 0.25;
  arm.position.set(0.35, 1.25, 0.45);
  g.add(arm);
  const hand = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 5), skinMat);
  hand.position.set(0.35, 1.3, 0.9);
  g.add(hand);

  // The spear in hand: shaft + stone tip, held across the body.
  const spear = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 6), new THREE.MeshLambertMaterial({ color: 0xb08a4a }));
  shaft.rotation.x = Math.PI / 2;
  spear.add(shaft);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.42, 5), new THREE.MeshLambertMaterial({ color: 0xc9c9c9, flatShading: true }));
  tip.rotation.x = Math.PI / 2;
  tip.position.z = 1.25;
  spear.add(tip);
  spear.position.set(0.35, 1.3, 0.9);
  spear.rotation.y = 0.35;
  g.add(spear);

  // The half-made spear: a shaft leaning on Ash's leg, stone tip loose.
  const halfShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 6), new THREE.MeshLambertMaterial({ color: 0x8a6a3a }));
  halfShaft.position.set(-0.45, 0.8, 0.35);
  halfShaft.rotation.z = 0.35;
  g.add(halfShaft);

  // Ash stands between the fire (left) and the pack, slightly right of
  // centre, facing the treeline. The camera sits behind his shoulder.
  g.position.set(1.5, 0, 3.5);
  g.rotation.y = -0.5;
  scene.add(g);
  return { group: g, spear };
}
