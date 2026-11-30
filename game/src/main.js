// Emberfall Vale — entry point. Owns the frame loop, the screen state and the
// wiring between input, simulation and drawing. ?shot=<name>&seed=<n> stages
// a screenshot scene instead of a fresh game.
import { STEP, VIEW } from './config.js';
import { makeRandom } from './random.js';
import { createWorld } from './world.js';
import { drawWorld } from './render.js';
import { createInput } from './input.js';
import { stageShot } from './shots.js';
import { BUILDINGS, RECIPES } from './items.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || '20261130');
const shotName = params.get('shot');
const random = makeRandom(seed);
const world = createWorld(random);
window.__world = world; // debug handle: lets a play-test read live state
const input = createInput(canvas);

let screen = 'play';
if (shotName) {
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  document.title = `Emberfall Vale — shot ${shotName}`;
} else {
  world.reset(seed);
}
world.state.camera.x = world.state.player.x - 640;
world.state.camera.y = world.state.player.y - 360;

let last = performance.now();
let time = 0;
let accumulator = 0;

function panelClick(x, y) {
  const s = world.state;
  // Crafting panel: rows start at y=196, 25px each.
  if (s.ui.craft && x >= 20 && x <= 338 && y >= 196 && y < 196 + RECIPES.length * 25) {
    const idx = Math.floor((y - 196) / 25);
    if (RECIPES[idx]) world.craft(RECIPES[idx].id);
    return true;
  }
  // Build panel: rows start at y=182, 38px each.
  if (s.ui.build && x >= 942 && x <= 1260 && y >= 182 && y < 182 + BUILDINGS.length * 38) {
    const idx = Math.floor((y - 182) / 38);
    if (BUILDINGS[idx]) {
      s.buildSelected = BUILDINGS[idx].id;
      s.buildGhost = { x: s.player.x + 80, y: s.player.y + 40, name: BUILDINGS[idx].name };
    }
    return true;
  }
  // Inventory panel: click a food row to eat it.
  if (s.ui.inv && x >= 480 && x <= 800 && y >= 186) {
    const ids = Object.keys(s.inv).filter((id) => s.inv[id] > 0);
    const idx = Math.floor((y - 186) / 20);
    if (ids[idx] && ['berry', 'cookedMeat', 'rawMeat', 'mushroom'].includes(ids[idx])) world.eat(ids[idx]);
    return true;
  }
  return false;
}

function placeAt(x, y) {
  const s = world.state;
  if (!s.ui.build || !s.buildSelected) return false;
  const wx = x + s.camera.x;
  const wy = y + s.camera.y;
  if (world.placeBuilding(s.buildSelected, wx, wy)) {
    s.buildGhost = null;
    s.buildSelected = null;
    return true;
  }
  return false;
}

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  time += dt;
  const s = world.state;

  // Key toggles.
  if (input.wasPressed('KeyQ')) { s.ui.craft = !s.ui.craft; s.ui.build = false; }
  if (input.wasPressed('KeyB')) { s.ui.build = !s.ui.build; s.ui.craft = false; }
  if (input.wasPressed('KeyI')) { s.ui.inv = !s.ui.inv; }
  if (input.wasPressed('KeyH')) { s.ui.help = !s.ui.help; }
  if (input.wasPressed('KeyE')) {
    const p = s.player;
    if (!world.relightFire()) {
      const foods = ['cookedMeat', 'berry', 'rawMeat', 'mushroom'].filter((id) => (s.inv[id] || 0) > 0);
      if (foods[0]) world.eat(foods[0]);
    }
  }
  if (input.wasPressed('KeyR') && s.over) { world.reset(seed); screen = 'play'; }
  for (let i = 1; i <= 5; i += 1) {
    if (input.wasPressed(`Digit${i}`)) s.hotSlot = i - 1;
  }
  // Mouse: panel clicks and build placement eat the click, the rest swings.
  const inp = input.poll();
  if (inp.clicked) {
    if (s.ui.help) { s.ui.help = false; inp.swing = false; }
    else {
      const inPanel = panelClick(inp.clickX, inp.clickY);
      const placed = !inPanel && placeAt(inp.clickX, inp.clickY);
      inp.swing = !inPanel && !placed;
    }
  } else {
    inp.swing = false;
  }
  // Build ghost follows the mouse.
  if (s.ui.build && s.buildSelected) {
    s.buildGhost = { x: inp.mouseX + s.camera.x, y: inp.mouseY + s.camera.y, name: (BUILDINGS.find((b) => b.id === s.buildSelected) || {}).name || '' };
  }

  accumulator += dt;
  while (accumulator >= STEP) {
    world.step(STEP, inp);
    accumulator -= STEP;
  }
  s.messageTimer = Math.max(0, s.messageTimer - dt);
  drawWorld(ctx, world, time);
  status.textContent = `Day ${s.day}, ${s.weather}. Health ${Math.round(s.player.health)}, hunger ${Math.round(s.player.hunger)}, warmth ${Math.round(s.player.warmth)}.`;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
