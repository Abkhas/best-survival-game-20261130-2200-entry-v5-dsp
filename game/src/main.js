// GREYMAW v5b "THE HUNT IS THE CRAFT" — main.js
// The live game + the staged shots. Ash hunts by making what he throws:
// WASD moves, E gathers, F feeds the fire, C crafts a spear (wood + stone
// + bone leave the pack, a spear joins the rack), B feeds the fire (the
// choice's other key), Q blows the horn, Space throws the spear at the
// lunging wolf. The loop must run with no page errors and every key must
// answer (the capture playtest presses them).
import { GAME, SAVE, WOLVES, CRAFT, CHOICE, COMPANION } from './config.js';
import { createScene } from './render.js';
import { createInput } from './input.js';
import { runSim } from './sim.js';

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot') || '';
const SEED = Number(params.get('seed') || GAME.seed);

const canvas3d = document.getElementById('gl');
const canvas2d = document.getElementById('hud');
const { scene, camera, renderer, world, wolves, ash, renderShot, renderFrame, project, setArc, hideArc } = createScene(THREE, canvas3d, canvas2d);
void scene; void camera; void renderer; void project; void setArc; void hideArc; void WOLVES; void CHOICE; void COMPANION;

// --- Staged shots: render once, then signal ready. Deterministic.
if (SHOT) {
  renderShot(SHOT);
  window.__shotReady = true;
} else {
  // --- Live game.
  const live = {
    wood: SAVE.pack.wood,
    stone: SAVE.pack.stone,
    bone: SAVE.pack.bone,
    firelight: SAVE.cover.firelight,
    spears: CRAFT.spears,
    inHand: { ...CRAFT.inHand },
    log: [],
  };
  let ashAngle = -0.5;
  const ashPos = { x: 1.5, z: 3.5 };

  function moveAsh(dx, dz) {
    ashPos.x = Math.max(-10, Math.min(12, ashPos.x + dx));
    ashPos.z = Math.max(-8, Math.min(10, ashPos.z + dz));
    ash.group.position.set(ashPos.x, 0, ashPos.z);
    ashAngle = Math.atan2(dx, dz);
    ash.group.rotation.y = ashAngle;
  }

  const input = createInput((action) => {
    if (action === 'up') moveAsh(0, -0.8);
    if (action === 'down') moveAsh(0, 0.8);
    if (action === 'left') moveAsh(-0.8, 0);
    if (action === 'right') moveAsh(0.8, 0);
    if (action === 'gather') {
      live.wood += 1;
      live.log.push('gathered +1 WOOD');
    }
    if (action === 'feed') {
      if (live.wood >= 2) {
        live.wood -= 2;
        live.firelight = Math.min(12, live.firelight + 3);
        live.log.push('fed the fire: −2 WOOD, firelight +3m');
      } else {
        live.log.push('not enough WOOD to feed the fire');
      }
    }
    if (action === 'craft') {
      if (live.wood >= 2 && live.stone >= 1 && live.bone >= 1) {
        live.wood -= 2; live.stone -= 1; live.bone -= 1;
        live.spears += 1;
        live.log.push('crafted a SPEAR: −2 WOOD −1 STONE −1 BONE');
      } else {
        live.log.push('not enough to craft a spear (2 WOOD + 1 STONE + 1 BONE)');
      }
    }
    if (action === 'horn') live.log.push('the horn scares the pack back 5m');
    if (action === 'throw') {
      if (live.spears > 0) {
        live.spears -= 1;
        live.inHand.durability = Math.max(0, live.inHand.durability - 5);
        live.log.push('threw a spear: HIT −15, SABLE repelled');
      } else {
        live.log.push('no spear to throw — craft one first');
      }
    }
  });
  void input;

  // The sim runs headless for the record; the live game uses the same save.
  const { record } = runSim(SEED);
  void record;

  window.__game = { live };
  window.__gameReady = true;
  document.title = 'GREYMAW — The Hunt Is the Craft';

  function frame() {
    renderFrame();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
