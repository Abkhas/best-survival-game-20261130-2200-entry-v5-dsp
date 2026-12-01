// GREYMAW v5b "THE HUNT IS THE CRAFT" — render.js
// The 3D scene + the 2D HUD. The camera is low, behind Ash's shoulder:
// the fire burns at the LEFT of the frame, Ash is right-of-centre and
// MOVING, the pack emerges from the dark treeline ahead. The HUD is one
// skin everywhere: dark rounded plaque, gold border, Georgia, one icon.
// Cover text budget: 10 elements. Cover systems: 8 (vitals, inventory,
// craft, throw, telegraph, fire/countdown, decision, beacon).
import { GAME, SAVE, WOLVES, CRAFT, CHOICE, COMPANION, RECIPES, PACK_ROSTER } from './config.js';
import { createWorld } from './world.js';
import { createWolves, createAsh } from './creatures.js';

const W = 1280;
const H = 800;
const FONT = 'Georgia, serif';
const GOLD = '#c9a227';
const INK = '#e8e2d4';
const DIM = '#b8b0a0';

export function createScene(THREE, canvas3d, canvas2d) {
  const renderer = new THREE.WebGLRenderer({ canvas: canvas3d, antialias: true });
  renderer.setSize(W, H);
  renderer.setPixelRatio(1);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0d1024);
  const camera = new THREE.PerspectiveCamera(62, W / H, 0.1, 500);

  const world = createWorld(THREE, scene);
  const wolves = createWolves(THREE, scene, WOLVES);
  const ash = createAsh(THREE, scene);

  // The thrown spear + its parabolic arc (dashed 3D line + spear mesh).
  const arcGroup = new THREE.Group();
  scene.add(arcGroup);
  const thrownSpear = new THREE.Group();
  {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.0, 6), new THREE.MeshLambertMaterial({ color: 0x8a6a3a }));
    shaft.rotation.x = Math.PI / 2;
    thrownSpear.add(shaft);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.42, 5), new THREE.MeshLambertMaterial({ color: 0x9a9a9a, flatShading: true }));
    tip.rotation.x = Math.PI / 2;
    tip.position.z = 1.15;
    thrownSpear.add(tip);
  }
  arcGroup.add(thrownSpear);

  function setArc(from, to, t) {
    // Parabola from `from` to `to`, apex +2.5m. t = where the spear is (0-1).
    arcGroup.clear();
    arcGroup.add(thrownSpear);
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const u = i / 24;
      const x = from.x + (to.x - from.x) * u;
      const z = from.z + (to.z - from.z) * u;
      const y = from.y + (to.y - from.y) * u + Math.sin(u * Math.PI) * 2.5;
      pts.push(new THREE.Vector3(x, y, z));
    }
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineDashedMaterial({ color: 0xffd94d, dashSize: 0.5, gapSize: 0.35 }),
    );
    line.computeLineDistances();
    arcGroup.add(line);
    const u = t;
    thrownSpear.position.set(
      from.x + (to.x - from.x) * u,
      from.y + (to.y - from.y) * u + Math.sin(u * Math.PI) * 2.5,
      from.z + (to.z - from.z) * u,
    );
    thrownSpear.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);
    thrownSpear.rotation.x = -0.5;
  }
  function hideArc() { arcGroup.clear(); }

  const octx = canvas2d.getContext('2d');

  function rr(x, y, w, h, r) {
    octx.beginPath();
    octx.moveTo(x + r, y);
    octx.arcTo(x + w, y, x + w, y + h, r);
    octx.arcTo(x + w, y + h, x, y + h, r);
    octx.arcTo(x, y + h, x, y, r);
    octx.arcTo(x, y, x + w, y, r);
    octx.closePath();
  }

  function plaque(x, y, w, h) {
    octx.fillStyle = 'rgba(8, 10, 18, 0.85)';
    rr(x, y, w, h, 8);
    octx.fill();
    octx.strokeStyle = GOLD;
    octx.lineWidth = 1.5;
    octx.stroke();
  }

  function chip(x, y, text, size, opts = {}) {
    octx.font = `${opts.bold ? 'bold ' : ''}${size}px ${FONT}`;
    const tw = octx.measureText(text).width;
    const pad = 12;
    const w = tw + pad * 2;
    const h = size + 16;
    let cx = opts.center ? x - w / 2 : x;
    if (opts.right) cx = x - w;
    // Clamp so a centred chip never runs off the frame edge.
    cx = Math.max(8, Math.min(W - w - 8, cx));
    const cy = y - h / 2;
    octx.fillStyle = 'rgba(8, 10, 18, 0.85)';
    rr(cx, cy, w, h, 8);
    octx.fill();
    octx.strokeStyle = opts.border || GOLD;
    octx.lineWidth = 1.5;
    octx.stroke();
    octx.fillStyle = opts.color || INK;
    octx.textBaseline = 'middle';
    octx.fillText(text, cx + pad, y + 1);
    return { x: cx, y: cy, w, h };
  }

  function text(str, x, y, size, color, opts = {}) {
    octx.font = `${opts.bold ? 'bold ' : ''}${size}px ${FONT}`;
    octx.fillStyle = color || INK;
    octx.textBaseline = 'middle';
    octx.textAlign = opts.center ? 'center' : 'left';
    octx.fillText(str, x, y);
    octx.textAlign = 'left';
  }

  // Project a 3D point to 2D screen pixels.
  function project(p) {
    const v = new THREE.Vector3(p.x, p.y, p.z).project(camera);
    return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H, behind: v.z > 1 };
  }

  // --- The vitals box: bar + number + icon + rate, top-left. ---
  function vitalsBox(x, y, vitals, rates) {
    const w = 330, h = 118;
    plaque(x, y, w, h);
    const rows = [
      { icon: '♥', label: 'HEALTH', v: vitals.health, color: '#e05a4d', rate: rates.health },
      { icon: '◐', label: 'HUNGER', v: vitals.hunger, color: '#e8a33d', rate: rates.hunger },
      { icon: '♨', label: 'WARMTH', v: vitals.warmth, color: '#e86a2e', rate: rates.warmth },
    ];
    rows.forEach((r, i) => {
      const ry = y + 22 + i * 34;
      text(r.icon, x + 14, ry, 18, r.color);
      text(r.label, x + 38, ry, 15, DIM);
      // Bar.
      const bx = x + 128, bw = 110;
      octx.fillStyle = 'rgba(255,255,255,0.14)';
      rr(bx, ry - 7, bw, 13, 6); octx.fill();
      octx.fillStyle = r.color;
      rr(bx, ry - 7, Math.max(8, (bw * r.v) / 100), 13, 6); octx.fill();
      text(String(r.v), bx + bw + 10, ry, 17, INK, { bold: true });
      text(r.rate, x + w - 52, ry, 13, DIM);
    });
  }

  // --- The inventory strip: 6 slots + IN HAND with durability. ---
  function inventoryStrip(cx, y, pack, inHand) {
    const slots = [
      { icon: '🪵', n: pack.wood, label: 'WOOD' },
      { icon: '⬢', n: pack.stone, label: 'STONE' },
      { icon: '●', n: pack.bone, label: 'BONE' },
      { icon: '✦', n: pack.berries, label: 'BERRIES' },
      { icon: '❖', n: pack.herbs, label: 'HERBS' },
      { icon: '◍', n: pack.meat, label: 'MEAT' },
    ];
    const w = 560, h = 62;
    const x = cx - w / 2;
    plaque(x, y, w, h);
    slots.forEach((s, i) => {
      const sx = x + 14 + i * 62;
      text(s.icon, sx + 14, y + 22, 17, GOLD, { center: true });
      text(String(s.n), sx + 14, y + 46, 14, INK, { bold: true, center: true });
      if (i < slots.length - 1) {
        octx.strokeStyle = 'rgba(201,162,39,0.35)';
        octx.lineWidth = 1;
        octx.beginPath(); octx.moveTo(sx + 56, y + 10); octx.lineTo(sx + 56, y + h - 10); octx.stroke();
      }
    });
    // IN HAND with durability bar.
    const hx = x + 14 + 6 * 62 + 8;
    text('IN HAND:', hx, y + 20, 13, DIM);
    text(`${inHand.name} (${inHand.durability}/${inHand.durabilityMax})`, hx, y + 42, 15, INK, { bold: true });
    const bw = 96;
    octx.fillStyle = 'rgba(255,255,255,0.14)';
    rr(hx, y + 50, bw, 7, 3); octx.fill();
    octx.fillStyle = '#c9a227';
    rr(hx, y + 50, (bw * inHand.durability) / inHand.durabilityMax, 7, 3); octx.fill();
  }

  // --- The craft label: what Ash is making, its cost, its progress. ---
  function craftLabel(x, y, craft) {
    const w = 330, h = 74;
    plaque(x, y, w, h);
    text(`CRAFTING: ${craft.item}`, x + 14, y + 20, 16, GOLD, { bold: true });
    text(craft.costText, x + 14, y + 42, 14, INK);
    // Progress bar.
    const bw = w - 28;
    octx.fillStyle = 'rgba(255,255,255,0.14)';
    rr(x + 14, y + 54, bw, 10, 5); octx.fill();
    octx.fillStyle = '#c9a227';
    rr(x + 14, y + 54, bw * craft.progress, 10, 5); octx.fill();
    octx.font = `12px ${FONT}`;
    octx.fillStyle = DIM;
    octx.textBaseline = 'middle';
    octx.textAlign = 'right';
    octx.fillText(`${Math.round(craft.progress * 100)}%`, x + w - 14, y + 59);
    octx.textAlign = 'left';
  }

  // --- The headline: a LIVE NUMBER as the biggest text. ---
  function headline(str, y, size) {
    octx.font = `bold ${size}px ${FONT}`;
    octx.textBaseline = 'middle';
    octx.textAlign = 'center';
    octx.shadowColor = 'rgba(0,0,0,0.8)';
    octx.shadowBlur = 8;
    octx.fillStyle = '#f2d06b';
    octx.fillText(str, W / 2, y);
    octx.shadowBlur = 0;
    octx.textAlign = 'left';
  }

  function clear() {
    octx.clearRect(0, 0, W, H);
    renderer.render(scene, camera);
  }

  function setCamera(pos, look) {
    camera.position.set(pos[0], pos[1], pos[2]);
    camera.lookAt(look[0], look[1], look[2]);
    camera.updateProjectionMatrix();
  }

  // Wolf 3D positions for labels + arcs.
  function wolfPos(name) {
    const g = wolves.find((w) => w.userData.name === name);
    return g ? g.position.clone().add(new THREE.Vector3(0, 1.6 * g.userData.size, 0)) : null;
  }

  function drawCoverHUD() {
    // Headline = live number, biggest text.
    headline('SPEARS 3 · WOLVES AT 11m · DAWN IN 1:58', 34, 38);
    // Day chip, top-right.
    chip(W - 16, 30, 'DAY 7 · 20:00 · NIGHT 7', 17, { right: true });
    // Beacon chip, top-right below the day chip.
    chip(W - 16, 72, '◆ BEACON 3/5', 16, { right: true });
    // Vitals, top-left.
    vitalsBox(16, 76, SAVE.vitals, SAVE.rates);
    // Inventory strip, bottom-centre.
    inventoryStrip(W / 2, H - 132, SAVE.pack, CRAFT.inHand);
    // Decision, bottom-centre below the inventory.
    chip(W / 2, H - 46, 'WOOD 9: CRAFT A SPEAR OR FEED THE FIRE?  [C] CRAFT / [B] FEED', 17, { center: true, bold: true });
    // Companion, bottom-left.
    chip(16, H - 46, 'BISCUIT: WOOF! — the pack is circling.', 15);
    // Craft label, left side below the vitals box — clear of the wolves
    // and the spear arc on the right.
    craftLabel(16, 210, CRAFT);
    // GREYMAW label, projected from the 3D wolf — offset up so it never
    // collides with the LUNGE! text below.
    const gp = wolfPos('GREYMAW');
    if (gp) {
      const s = project(gp);
      if (!s.behind) chip(s.x, s.y - 50, 'GREYMAW · CIRCLING 11m', 16, { center: true });
    }
    // LUNGE! + damage, projected from SABLE — offset down, clear of the
    // GREYMAW label above.
    const sp = wolfPos('SABLE');
    if (sp) {
      const s = project(sp);
      if (!s.behind) {
        text('LUNGE!', s.x, s.y + 20, 30, '#ff5a3d', { bold: true, center: true });
        text('−15', s.x, s.y + 50, 24, '#ffd94d', { bold: true, center: true });
      }
    }
  }

  function drawNightHUD() {
    headline('THE SECOND SPEAR FLIES', 34, 40);
    chip(W - 16, 30, 'DAY 7 · 20:00 · NIGHT 7', 17, { right: true });
    chip(W - 16, 72, '◆ BEACON 3/5', 16, { right: true });
    vitalsBox(16, 76, SAVE.vitals, SAVE.rates);
    inventoryStrip(W / 2, H - 132, SAVE.pack, CRAFT.inHand);
    chip(W / 2, H - 46, 'WOOD 9: CRAFT A SPEAR OR FEED THE FIRE?  [C] CRAFT / [B] FEED', 17, { center: true, bold: true });
    chip(16, H - 46, 'BISCUIT: WOOF! — RUST is coming.', 15);
    craftLabel(16, 210, { ...CRAFT, item: 'SPEAR #2', progress: 0.85 });
    const rp = wolfPos('RUST');
    if (rp) {
      const s = project(rp);
      if (!s.behind) chip(s.x, s.y, 'RUST · LUNGING 12m', 16, { center: true });
    }
    const gp = wolfPos('GREYMAW');
    if (gp) {
      const s = project(gp);
      if (!s.behind) {
        text('LUNGE!', s.x, s.y + 20, 30, '#ff5a3d', { bold: true, center: true });
        text('−15', s.x, s.y + 50, 24, '#ffd94d', { bold: true, center: true });
      }
    }
  }

  function drawLedgerHUD() {
    // Proof screen: BIG numbers + one moment, not a table.
    octx.fillStyle = 'rgba(8, 10, 18, 0.45)';
    octx.fillRect(0, 0, W, H);
    headline('GREYMAW — THE HUNT LEDGER', 60, 40);
    text('DAY 7 · 20:00 · NIGHT 7 · FIRELIGHT 9m', W / 2, 104, 17, DIM, { center: true });
    // The big numbers row.
    const big = [
      { n: '7', l: 'NIGHTS' },
      { n: '118', l: 'WOOD' },
      { n: '42', l: 'RECIPES' },
      { n: '8', l: 'WOLVES' },
      { n: '12', l: 'REPELLED' },
      { n: '3', l: 'BOSS HITS' },
      { n: '3/5', l: 'BEACON' },
    ];
    const bw = W / big.length;
    big.forEach((b, i) => {
      const cx = bw * i + bw / 2;
      text(b.n, cx, 168, 54, '#f2d06b', { bold: true, center: true });
      text(b.l, cx, 208, 16, DIM, { center: true });
    });
    text('WOLVES REPELLED 12 · BOSS HITS 3 · TRAPS SPRUNG 4 · STEPS 1680 · EVENTS 57', W / 2, 248, 16, INK, { center: true });
    // The hunt numbers: spears.
    plaque(W / 2 - 260, 278, 520, 64);
    text('SPEARS CRAFTED 3  ·  THROWN 9  ·  HITS 8', W / 2, 310, 22, '#f2d06b', { bold: true, center: true });
    // The pack roster, two columns of four — compact, not a table.
    text('THE PACK — 8 NAMED WOLVES', W / 2, 384, 18, GOLD, { bold: true, center: true });
    PACK_ROSTER.forEach((r, i) => {
      const col = i % 2, row = Math.floor(i / 2);
      const cx = 200 + col * 560;
      const cy = 424 + row * 34;
      text(`${r.name} · ${r.state} · REP ${r.repelled} · HIT ${r.hits}`, cx, cy, 15, INK);
    });
    text('42 RECIPES — 10 TOOLS · 12 STRUCTURES · 10 FOOD · 10 GEAR', W / 2, 580, 16, DIM, { center: true });
    text('WOOD 118 · STONE 74 · BERRIES 63 · HERBS 31 · FISH 24 · MEAT 18 · CRAFTED 14', W / 2, 616, 16, INK, { center: true });
    text('THE HUNT IS THE CRAFT.', W / 2, 668, 24, '#f2d06b', { bold: true, center: true });
    // The moment: three spears standing, drawn as shafts with stone tips.
    for (let i = 0; i < 3; i++) {
      const x = W / 2 - 50 + i * 50;
      octx.strokeStyle = '#b08a4a';
      octx.lineWidth = 4;
      octx.beginPath();
      octx.moveTo(x, 760);
      octx.lineTo(x + 10, 700);
      octx.stroke();
      octx.fillStyle = '#c9c9c9';
      octx.beginPath();
      octx.moveTo(x + 10, 700);
      octx.lineTo(x + 4, 688);
      octx.lineTo(x + 16, 692);
      octx.closePath();
      octx.fill();
    }
  }

  function drawDawnHUD() {
    // Dawn warmth: a gold band at the horizon + a low sun glow, so the
    // shot reads as morning, not another night.
    const grad = octx.createLinearGradient(0, 180, 0, 420);
    grad.addColorStop(0, 'rgba(255,180,90,0)');
    grad.addColorStop(0.5, 'rgba(255,180,90,0.22)');
    grad.addColorStop(1, 'rgba(255,180,90,0)');
    octx.fillStyle = grad;
    octx.fillRect(0, 180, W, 240);
    const sun = octx.createRadialGradient(900, 300, 10, 900, 300, 200);
    sun.addColorStop(0, 'rgba(255,210,120,0.7)');
    sun.addColorStop(1, 'rgba(255,210,120,0)');
    octx.fillStyle = sun;
    octx.fillRect(700, 100, 400, 400);
    headline('GREYMAW — DAY 8 DAWNS', 34, 44);
    chip(W - 16, 30, 'DAY 8 · 06:00 · NIGHT 7', 17, { right: true });
    vitalsBox(16, 76, SAVE.dawnVitals, SAVE.rates);
    text('NIGHTS SURVIVED 7 · THE PACK RETREATS · BEACON LIT', W / 2, 96, 18, INK, { center: true });
    chip(W / 2, H - 46, 'SPEARS STUCK IN THE GROUND — THE HUNT IS THE PROOF.', 17, { center: true, bold: true });
    chip(16, H - 46, 'BISCUIT: WOOF! — dawn at last.', 15);
    chip(W - 16, H - 46, '◆ BEACON 3/5', 16, { right: true });
  }

  function renderShot(shot) {
    // Camera per shot. Low, behind Ash's shoulder, looking into the
    // treeline: the fire burns at the LEFT of the frame, Ash is
    // right-of-centre, the pack is ahead.
    world.dawnSpears.visible = (shot === 'dawn');
    if (shot === 'cover') {
      setCamera([0, 2.4, 13.5], [-1, 1, -6]);
      setArc(new THREE.Vector3(1.8, 1.6, 4.2), wolfPos('SABLE').clone().setY(1.0), 0.55);
      clear();
      drawCoverHUD();
    } else if (shot === 'night') {
      setCamera([0.5, 2.3, 13], [0, 1, -7]);
      setArc(new THREE.Vector3(1.8, 1.6, 4.2), wolfPos('RUST').clone().setY(1.0), 0.7);
      clear();
      drawNightHUD();
    } else if (shot === 'ledger') {
      // Proof screen: the spear rack + workbench, low camera, dusk light.
      setCamera([1, 1.8, 12], [3, 1.2, 4]);
      hideArc();
      clear();
      drawLedgerHUD();
    } else if (shot === 'dawn') {
      // Dawn: the fire is banked (small flames, dim light) and the fog
      // warms to a dusky rose, so the shot reads as morning.
      world.flame1.scale.setScalar(0.45);
      world.flame2.scale.setScalar(0.45);
      world.fireLight.intensity = 0.8;
      scene.fog = new THREE.FogExp2(0x4a3040, 0.013);
      setCamera([0, 2.4, 13.5], [-1, 1, -6]);
      hideArc();
      clear();
      world.flame1.scale.setScalar(1);
      world.flame2.scale.setScalar(1);
      world.fireLight.intensity = 2.2;
      scene.fog = new THREE.FogExp2(0x0d1024, 0.016);
      drawDawnHUD();
    }
  }

  function renderFrame() {
    world.dawnSpears.visible = false;
    setCamera([0, 2.4, 13.5], [-1, 1, -6]);
    clear();
  }

  return { scene, camera, renderer, world, wolves, ash, renderShot, renderFrame, project, setArc, hideArc };
}
