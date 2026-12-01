// GREYMAW v5b "THE HUNT IS THE CRAFT" — world.js
// The 3D world: a pine island at dusk, night 7. The fire is at ONE SIDE
// of the clearing (x=-6, z=2) — Ash is MOVING through the camp, not
// holding its centre. The workbench and the spear rack are the camp's
// heart: this is where spears are made, and the proof of the hunt stands
// there in plain sight.
import { mulberry32 } from './random.js';

export function createWorld(THREE, scene) {
  const rng = mulberry32(7);
  const refs = {};

  // Gradient dusk sky: a big sphere, inside-out, vertex colours from deep
  // violet overhead down to burnt orange at the horizon.
  {
    const geo = new THREE.SphereGeometry(220, 24, 16);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const top = new THREE.Color(0x1a1038);
    const mid = new THREE.Color(0x4a2a5e);
    const low = new THREE.Color(0xc96a2e);
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i) / 220;
      if (y > 0.25) c.copy(mid).lerp(top, Math.min(1, (y - 0.25) / 0.75));
      else c.copy(low).lerp(mid, Math.max(0, (y + 0.1) / 0.35));
      colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const sky = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false }));
    scene.add(sky);
    // Pale moon, high at the far top-left, clear of the centred headline.
    const moon = new THREE.Mesh(
      new THREE.CircleGeometry(6, 32),
      new THREE.MeshBasicMaterial({ color: 0xf2ead2, fog: false }),
    );
    moon.position.set(-130, 120, -160);
    moon.lookAt(0, 10, 0);
    scene.add(moon);
    // A few hard stars above the treeline.
    const starGeo = new THREE.BufferGeometry();
    const starPos = [];
    for (let i = 0; i < 90; i++) {
      const a = rng() * Math.PI * 2;
      const e = 0.35 + rng() * 0.9;
      starPos.push(Math.cos(a) * 200 * Math.cos(e), Math.sin(e) * 200, Math.sin(a) * 200 * Math.cos(e));
    }
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
    scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xdfe8ff, size: 1.6, fog: false })));
  }

  scene.fog = new THREE.FogExp2(0x0d1024, 0.016);
  scene.add(new THREE.AmbientLight(0x4a4468, 1.1));
  const moonLight = new THREE.DirectionalLight(0x8a90c0, 0.55);
  moonLight.position.set(40, 60, -40);
  scene.add(moonLight);

  // Textured ground: a disc, vertex-coloured dirt / moss / earth patches,
  // gentle undulation, and a worn darker path from the fire to the treeline.
  {
    const geo = new THREE.CircleGeometry(60, 48, 0, Math.PI * 2);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const dirt = new THREE.Color(0x3a2a1a);
    const moss = new THREE.Color(0x2e4423);
    const earth = new THREE.Color(0x4a3820);
    const path = new THREE.Color(0x241a10);
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const r = Math.hypot(x, z);
      const n = Math.sin(x * 0.35) * Math.cos(z * 0.3) + Math.sin((x + z) * 0.13);
      if (n > 0.7) c.copy(moss);
      else if (n < -0.6) c.copy(earth);
      else c.copy(dirt);
      // Worn path: a band from the fire (-6, 2) toward the treeline (+x).
      const dPath = Math.abs(z - (2 + (x + 6) * 0.12));
      if (x > -6 && x < 34 && dPath < 2.2) c.copy(path);
      // Undulation, stronger at the rim.
      pos.setY(i, Math.sin(x * 0.2) * Math.cos(z * 0.22) * 0.35 + (r / 60) * 0.8);
      colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const ground = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
    scene.add(ground);
    refs.ground = ground;
    // Moss speckles: small flat green dots scattered on the ground.
    const speckGeo = new THREE.CircleGeometry(0.5, 6);
    speckGeo.rotateX(-Math.PI / 2);
    const speckMat = new THREE.MeshBasicMaterial({ color: 0x3d5a2a });
    const specks = new THREE.InstancedMesh(speckGeo, speckMat, 420);
    const m = new THREE.Matrix4();
    for (let i = 0; i < 420; i++) {
      const a = rng() * Math.PI * 2, r = 3 + rng() * 50;
      m.makeTranslation(Math.cos(a) * r, 0.06 + Math.sin(Math.cos(a) * r * 0.2) * 0.3, Math.sin(a) * r);
      specks.setMatrixAt(i, m);
    }
    scene.add(specks);
    // Grass tufts: small dark-green cones, denser near the camera so the
    // foreground ground is not a flat brown wash.
    const tuftMat = new THREE.MeshLambertMaterial({ color: 0x2e4423, flatShading: true });
    const tufts = new THREE.InstancedMesh(new THREE.ConeGeometry(0.22, 0.7, 5), tuftMat, 60);
    for (let i = 0; i < 60; i++) {
      const a = rng() * Math.PI * 2, r = 3 + rng() * 22;
      m.makeTranslation(Math.cos(a) * r, 0.35, Math.sin(a) * r);
      tufts.setMatrixAt(i, m);
    }
    scene.add(tufts);
  }

  // 42 faceted pines around the clearing, none inside radius 12.
  const trees = new THREE.Group();
  {
    const trunkMat = new THREE.MeshLambertMaterial({ color: 0x4a3220 });
    const pineMats = [0x1d3a1e, 0x24451f, 0x16301c].map((col) => new THREE.MeshLambertMaterial({ color: col, flatShading: true }));
    for (let i = 0; i < 42; i++) {
      const a = (i / 42) * Math.PI * 2 + (rng() - 0.5) * 0.12;
      const r = 14 + rng() * 42;
      const h = 4 + rng() * 5;
      const t = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, h * 0.35, 6), trunkMat);
      trunk.position.y = h * 0.17;
      t.add(trunk);
      const mat = pineMats[i % 3];
      for (let k = 0; k < 3; k++) {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(h * (0.42 - k * 0.09), h * 0.42, 7), mat);
        cone.position.y = h * (0.32 + k * 0.26);
        t.add(cone);
      }
      t.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
      t.rotation.y = rng() * Math.PI;
      trees.add(t);
    }
    scene.add(trees);
    refs.trees = trees;
  }

  // The campfire — at ONE SIDE (x=-6, z=2), not the centre. Stone ring,
  // crossed logs, flame cones, smoke, embers, and a warm point light.
  let fireLight;
  {
    const fire = new THREE.Group();
    fire.position.set(-6, 0, 2);
    const stoneMat = new THREE.MeshLambertMaterial({ color: 0x6a6a6a, flatShading: true });
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.4, 0.4), stoneMat);
      s.position.set(Math.cos(a) * 1.15, 0.2, Math.sin(a) * 1.15);
      s.rotation.y = -a;
      fire.add(s);
    }
    const logMat = new THREE.MeshLambertMaterial({ color: 0x3a2412 });
    for (let i = 0; i < 3; i++) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.5, 6), logMat);
      log.rotation.z = Math.PI / 2;
      log.rotation.y = (i / 3) * Math.PI;
      log.position.y = 0.25;
      fire.add(log);
    }
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xff8a1e });
    const flameMat2 = new THREE.MeshBasicMaterial({ color: 0xffc23d });
    const f1 = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.7, 7), flameMat);
    f1.position.y = 1.1;
    fire.add(f1);
    const f2 = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.1, 7), flameMat2);
    f2.position.y = 1.0;
    fire.add(f2);
    refs.flame1 = f1;
    refs.flame2 = f2;
    // Smoke: grey translucent spheres rising.
    const smokeMat = new THREE.MeshBasicMaterial({ color: 0x8a8a9a, transparent: true, opacity: 0.35 });
    for (let i = 0; i < 5; i++) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.4 + i * 0.12, 8, 6), smokeMat);
      s.position.set((rng() - 0.5) * 0.5, 2.2 + i * 0.8, (rng() - 0.5) * 0.5);
      fire.add(s);
    }
    // Embers: small orange points above the fire.
    const emberGeo = new THREE.BufferGeometry();
    const ep = [];
    for (let i = 0; i < 22; i++) ep.push((rng() - 0.5) * 1.6, 1.2 + rng() * 2.4, (rng() - 0.5) * 1.6);
    emberGeo.setAttribute('position', new THREE.Float32BufferAttribute(ep, 3));
    fire.add(new THREE.Points(emberGeo, new THREE.PointsMaterial({ color: 0xffa63d, size: 0.18 })));
    // Firelight: a warm glow ring painted on the ground around the fire.
    const glow = new THREE.Mesh(
      new THREE.CircleGeometry(9, 32),
      new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: 0.14 }),
    );
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = 0.08;
    fire.add(glow);
    fireLight = new THREE.PointLight(0xff8a2a, 2.2, 20, 1.6);
    fireLight.position.set(0, 1.6, 0);
    fire.add(fireLight);
    scene.add(fire);
    refs.fire = fire;
    refs.fireLight = fireLight;
  }

  // Rune stone circle — old stones the wolves will not cross.
  {
    const g = new THREE.Group();
    const mat = new THREE.MeshLambertMaterial({ color: 0x7a7a82, flatShading: true });
    const runeMat = new THREE.MeshBasicMaterial({ color: 0x9fd8ff });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.4;
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.9, 0.35), mat);
      s.position.set(14 + Math.cos(a) * 4.5, 0.95, -10 + Math.sin(a) * 4.5);
      s.rotation.y = -a;
      g.add(s);
      const r = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, 0.05), runeMat);
      r.position.set(14 + Math.cos(a) * 4.5 + Math.sin(a) * 0.2, 0.95, -10 + Math.sin(a) * 4.5 - Math.cos(a) * 0.2);
      g.add(r);
    }
    scene.add(g);
  }

  // Ruined cabin — wooden walls, slanted roof, one warm window.
  {
    const g = new THREE.Group();
    const wood = new THREE.MeshLambertMaterial({ color: 0x5a3d24 });
    const roof = new THREE.MeshLambertMaterial({ color: 0x2e2015 });
    const wall = new THREE.Mesh(new THREE.BoxGeometry(5, 3, 4), wood);
    wall.position.y = 1.5;
    g.add(wall);
    const roofM = new THREE.Mesh(new THREE.ConeGeometry(4.2, 1.8, 4), roof);
    roofM.position.y = 3.9;
    roofM.rotation.y = Math.PI / 4;
    g.add(roofM);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.1), new THREE.MeshBasicMaterial({ color: 0xffc23d }));
    win.position.set(-1.2, 1.6, 2.02);
    g.add(win);
    g.position.set(-20, 0, -14);
    g.rotation.y = 0.5;
    scene.add(g);
  }

  // Beacon tower — far right edge, legs + platform + brazier.
  {
    const g = new THREE.Group();
    const wood = new THREE.MeshLambertMaterial({ color: 0x4a3220 });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 7, 6), wood);
      leg.position.set(Math.cos(a) * 1.1, 3.5, Math.sin(a) * 1.1);
      leg.rotation.z = Math.cos(a) * 0.16;
      leg.rotation.x = -Math.sin(a) * 0.16;
      g.add(leg);
    }
    const plat = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.3, 3.2), wood);
    plat.position.y = 7;
    g.add(plat);
    const braz = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.5, 0.8, 8), new THREE.MeshLambertMaterial({ color: 0x3a3a3a }));
    braz.position.y = 7.6;
    g.add(braz);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.2, 7), new THREE.MeshBasicMaterial({ color: 0xffa63d }));
    flame.position.y = 8.4;
    g.add(flame);
    g.position.set(14, 0, -10);
    scene.add(g);
    refs.beacon = g;
  }

  // Palisade arc — sharpened stakes between the fire and the treeline.
  {
    const g = new THREE.Group();
    const mat = new THREE.MeshLambertMaterial({ color: 0x6a4a28 });
    for (let i = 0; i < 8; i++) {
      const a = -0.7 + (i / 7) * 1.4;
      const stake = new THREE.Mesh(new THREE.ConeGeometry(0.22, 2.4, 6), mat);
      stake.position.set(Math.cos(a) * 16, 1.2, 8 + Math.sin(a) * 16);
      g.add(stake);
    }
    scene.add(g);
  }

  // Spike traps — wooden spikes in the ground, where lunging wolves land.
  {
    const g = new THREE.Group();
    const mat = new THREE.MeshLambertMaterial({ color: 0x7a5a30 });
    for (const [x, z] of [[2, 8], [8, -4], [-2, -8]]) {
      for (let i = 0; i < 5; i++) {
        const s = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.7, 5), mat);
        s.position.set(x + (rng() - 0.5) * 0.8, 0.35, z + (rng() - 0.5) * 0.8);
        s.rotation.x = (rng() - 0.5) * 0.4;
        g.add(s);
      }
    }
    scene.add(g);
  }

  // Workbench — the craft station. Table, tools, and a half-made spear.
  {
    const g = new THREE.Group();
    const wood = new THREE.MeshLambertMaterial({ color: 0x6a4a28 });
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, 1.1), wood);
    top.position.y = 1.0;
    g.add(top);
    for (const [x, z] of [[-1.1, -0.4], [1.1, -0.4], [-1.1, 0.4], [1.1, 0.4]]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.0, 0.16), wood);
      leg.position.set(x, 0.5, z);
      g.add(leg);
    }
    // Half-made spear on the bench: shaft + loose stone tip beside it.
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.9, 6), new THREE.MeshLambertMaterial({ color: 0x8a6a3a }));
    shaft.rotation.z = Math.PI / 2;
    shaft.rotation.y = 0.2;
    shaft.position.y = 1.18;
    g.add(shaft);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.4, 5), new THREE.MeshLambertMaterial({ color: 0x9a9a9a, flatShading: true }));
    tip.rotation.z = -Math.PI / 2;
    tip.position.set(1.25, 1.18, 0.25);
    g.add(tip);
    // Bone + stone blanks waiting to be worked.
    const bone = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 5), new THREE.MeshLambertMaterial({ color: 0xe8e2d4 }));
    bone.rotation.z = Math.PI / 2;
    bone.position.set(-0.6, 1.16, 0.3);
    g.add(bone);
    g.position.set(4, 0, 1);
    g.rotation.y = -0.5;
    scene.add(g);
    refs.workbench = g;
  }

  // Spear rack — a wooden frame holding 3 finished spears upright.
  {
    const g = new THREE.Group();
    const wood = new THREE.MeshLambertMaterial({ color: 0x6a4a28 });
    for (const x of [-0.9, 0.9]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 2.2, 6), wood);
      post.position.set(x, 1.1, 0);
      g.add(post);
    }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.0, 6), wood);
    bar.rotation.z = Math.PI / 2;
    bar.position.y = 1.9;
    g.add(bar);
    for (let i = 0; i < 3; i++) {
      const spear = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.1, 6), new THREE.MeshLambertMaterial({ color: 0x8a6a3a }));
      shaft.position.y = 1.05;
      spear.add(shaft);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.38, 5), new THREE.MeshLambertMaterial({ color: 0x9a9a9a, flatShading: true }));
      tip.position.y = 2.25;
      spear.add(tip);
      spear.position.set(-0.6 + i * 0.6, 0, 0);
      spear.rotation.z = (i - 1) * 0.06;
      g.add(spear);
    }
    g.position.set(6, 0, 2.5);
    g.rotation.y = -0.4;
    scene.add(g);
    refs.spearRack = g;
  }

  // Dawn spears: three spears stuck in the ground as proof of the hunt.
  // Hidden except on the dawn shot.
  {
    const g = new THREE.Group();
    const shaftMat = new THREE.MeshLambertMaterial({ color: 0x8a6a3a });
    const tipMat = new THREE.MeshLambertMaterial({ color: 0x9a9a9a, flatShading: true });
    for (let i = 0; i < 3; i++) {
      const spear = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.0, 6), shaftMat);
      shaft.position.y = 1.0;
      spear.add(shaft);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.4, 5), tipMat);
      tip.position.y = 2.15;
      spear.add(tip);
      spear.position.set(-1.5 + i * 1.6, 0.9, 1.5 + (i % 2) * 0.8);
      spear.rotation.z = 0.5 + i * 0.08;
      spear.rotation.x = -0.15;
      g.add(spear);
    }
    g.visible = false;
    scene.add(g);
    refs.dawnSpears = g;
  }

  return refs;
}
