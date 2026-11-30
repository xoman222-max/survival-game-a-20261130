// The screenshot scenes behind ?shot=cover|night|storm|dawn. Each one stages a
// real game state — a fresh world, then real rules played forward or a real
// base built with the game's own craft and build calls — so the frame is what
// a long game really looks like, and the same seed always gives the same frame.
import { STEP } from './config.js';
import { BUILDINGS } from './items.js';

function give(world, items) {
  for (const [id, n] of Object.entries(items)) world.addItem(id, n);
}

function buildBase(world, withWalls) {
  const s = world.state;
  const p = s.player;
  give(world, { wood: 120, stone: 80, fiber: 40, flint: 10, ironOre: 10, coal: 10 });
  const spots = [
    ['campfire', 0, 70], ['workbench', -90, 40], ['furnace', 90, 40],
    ['chest', -60, 110], ['torchPost', -140, -20], ['torchPost', 140, -20],
  ];
  for (const [kind, dx, dy] of spots) world.placeBuilding(kind, p.x + dx, p.y + dy);
  if (withWalls) {
    const wallSpots = [[-170, -60], [-170, 0], [-170, 60], [170, -60], [170, 0], [170, 60], [-110, -110], [0, -110], [110, -110]];
    for (const [dx, dy] of wallSpots) world.placeBuilding('wall', p.x + dx, p.y + dy);
    world.placeBuilding('floor', p.x - 40, p.y + 30);
    world.placeBuilding('floor', p.x + 40, p.y + 30);
  }
  // A lived-in inventory: the full chain, tier 1 to tier 3.
  give(world, {
    wood: 24, stone: 18, fiber: 12, flint: 6, berry: 9, mushroom: 4,
    ironOre: 8, coal: 6, rawMeat: 4, cookedMeat: 3, hide: 5,
  });
  world.craft('stoneAxe'); world.craft('stonePick'); world.craft('stoneSword');
  world.craft('bow'); world.craft('arrow'); world.craft('cookedMeat');
  world.craft('bandage'); world.craft('torch');
  world.craft('ironIngot'); world.craft('ironIngot'); world.craft('ironIngot'); world.craft('ironSword');
  s.hotbar = ['ironSword', 'stoneAxe', 'bow', 'torch', 'cookedMeat'];
  s.hotSlot = 0;
  // Some loot on the ground and some nodes already half-cut nearby.
  world.state.drops.push(
    { id: 'wood', x: p.x - 60, y: p.y + 120, vx: 0, vy: 0, life: 45 },
    { id: 'stone', x: p.x - 40, y: p.y + 130, vx: 0, vy: 0, life: 45 },
    { id: 'berry', x: p.x + 70, y: p.y + 120, vx: 0, vy: 0, life: 45 },
    { id: 'ironOre', x: p.x + 50, y: p.y + 135, vx: 0, vy: 0, life: 45 },
  );
}

function idle(world, seconds) {
  for (let i = 0; i < seconds / STEP; i += 1) {
    world.step(STEP, { moveX: 0, moveY: 0 });
  }
}

/**
 * Set `world` to the named scene and return the screen to draw.
 * cover: golden afternoon, base built, crafting open, wolf closing in.
 * night: deep night, torches lit, two wraiths and a wolf at the firelight edge.
 * storm: storm at dusk, build menu open, boar charging, rain and lightning.
 * dawn: misty morning, deer and rabbits, backpack open, bow drawn.
 */
export function stageShot(name, world) {
  world.reset(20261130);
  const s = world.state;
  const p = s.player;
  s.ui.help = false;
  if (name === 'night') {
    buildBase(world, true);
    s.hour = 23.2; s.day = 2; s.weather = 'clear'; s.weatherTimer = 60;
    s.ui.craft = false; s.ui.build = false; s.ui.inv = false;
    world.state.enemies.push(
      { kind: 'wraith', hp: 44, speed: 108, radius: 18, dmg: 14, x: p.x + 260, y: p.y - 120, angle: 0, flash: 0, attackTimer: 0, howl: 2 },
      { kind: 'wraith', hp: 44, speed: 108, radius: 18, dmg: 14, x: p.x - 300, y: p.y + 60, angle: 0, flash: 0, attackTimer: 0, howl: 3 },
      { kind: 'wolf', hp: 30, speed: 132, radius: 16, dmg: 9, x: p.x + 180, y: p.y + 180, angle: 0, flash: 0, attackTimer: 0, howl: 0 },
    );
    p.angle = Math.atan2(-120, 260);
    s.spawnTimer = 60;
    idle(world, 1);
    return { screen: 'play' };
  }
  if (name === 'storm') {
    buildBase(world, false);
    s.hour = 17.4; s.weather = 'storm'; s.weatherTimer = 30; s.flash = 0.1;
    s.ui.build = true;
    s.buildGhost = { x: p.x + 150, y: p.y - 90, name: 'Wood Wall' };
    world.state.enemies.push(
      { kind: 'wolf', hp: 30, speed: 132, radius: 16, dmg: 9, x: p.x + 320, y: p.y - 40, angle: 0, flash: 0, attackTimer: 0, howl: 0 },
    );
    world.state.animals.push(
      { kind: 'boar', hp: 26, speed: 95, radius: 18, x: p.x - 240, y: p.y + 90, angle: 0.3, wander: 2, flee: 0, flash: 0, still: true, drops: [['rawMeat', 3], ['hide', 2]] },
    );
    p.angle = 0.2;
    s.spawnTimer = 60;
    idle(world, 1);
    return { screen: 'play' };
  }
  if (name === 'dawn') {
    buildBase(world, false);
    s.hour = 7.8; s.weather = 'fog'; s.weatherTimer = 40;
    s.ui.inv = true;
    s.hotbar = ['bow', 'stoneAxe', 'torch', 'cookedMeat', 'bandage'];
    s.hotSlot = 0;
    world.state.animals.push(
      { kind: 'deer', hp: 14, speed: 150, radius: 16, x: p.x + 330, y: p.y + 30, angle: 2.6, wander: 2, flee: 0, flash: 0, still: true, drops: [['rawMeat', 3], ['hide', 2]] },
      { kind: 'rabbit', hp: 6, speed: 120, radius: 10, x: p.x - 330, y: p.y + 170, angle: 0.5, wander: 2, flee: 0, flash: 0, still: true, drops: [['rawMeat', 1], ['hide', 1]] },
    );
    p.angle = Math.atan2(-100, 220);
    s.spawnTimer = 60;
    idle(world, 1);
    return { screen: 'play' };
  }
  // cover — the densest frame: golden afternoon, full base, crafting open,
  // a wolf at the wall, loot on the ground, every HUD element live.
  buildBase(world, true);
  s.hour = 16.6; s.weather = 'clear'; s.weatherTimer = 60;
  s.ui.craft = true;
  world.state.enemies.push(
    { kind: 'wolf', hp: 22, speed: 132, radius: 16, dmg: 9, x: p.x + 380, y: p.y - 180, angle: 0, flash: 0, attackTimer: 0, howl: 0 },
  );
  world.state.animals.push(
    { kind: 'deer', hp: 14, speed: 150, radius: 16, x: p.x - 320, y: p.y + 190, angle: 2.8, wander: 2, flee: 0, flash: 0, still: true, drops: [['rawMeat', 3], ['hide', 2]] },
  );
  p.angle = Math.atan2(-140, 300);
  p.health = 86; p.hunger = 74; p.warmth = 92;
  s.spawnTimer = 60;
  idle(world, 1);
  return { screen: 'play' };
}
