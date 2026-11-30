// Emberfall Vale — the simulation. No drawing and no browser in here: the
// player, the world, the day/night cycle, weather, needs, gathering, crafting,
// building and the creatures. step() advances one fixed step and returns event
// flags, so the caller can react without the world knowing about screens.
import { DAY_LENGTH, NEEDS, PLAYER, WEATHER, WORLD, daylightAt, isNight } from './config.js';
import { BUILDINGS, EAT, ITEMS, RECIPES, WEAPON } from './items.js';

export const EVENT_HIT = 1;
export const EVENT_PICKUP = 2;
export const EVENT_DEAD = 4;
export const EVENT_CRAFT = 8;
export const EVENT_BUILD = 16;

const TAU = Math.PI * 2;
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }

const NODE_DEFS = {
  pine: { hp: 3, drops: [['wood', 3], ['fiber', 1]], radius: 18, color: '#2e6b34' },
  oak: { hp: 4, drops: [['wood', 4], ['fiber', 1]], radius: 20, color: '#4a7a2e' },
  rock: { hp: 4, drops: [['stone', 3], ['flint', 1]], radius: 20, color: '#8d929c' },
  bush: { hp: 1, drops: [['berry', 3], ['fiber', 2]], radius: 14, color: '#5da24a' },
  mushroomPatch: { hp: 1, drops: [['mushroom', 3]], radius: 12, color: '#c97b4f' },
  ironVein: { hp: 5, drops: [['ironOre', 2], ['stone', 1]], radius: 20, color: '#b0784a' },
  coalVein: { hp: 5, drops: [['coal', 3], ['stone', 1]], radius: 20, color: '#3a3d44' },
};

export function createWorld(random) {
  const state = {
    seed: 0, day: 1, hour: 9.5, weather: 'clear', weatherTimer: 60,
    lightning: 0, flash: 0,
    player: null, nodes: [], animals: [], enemies: [], buildings: [],
    drops: [], floats: [], projectiles: [], particles: [],
    inv: {}, hotbar: ['woodAxe', null, null, null, null], hotSlot: 0,
    ui: { craft: false, build: false, inv: false, help: true },
    quest: 0, log: [], stats: { gathered: 0, crafted: 0, built: 0, kills: 0, eaten: 0 },
    camera: { x: 0, y: 0 }, screenShake: 0, over: false, elapsed: 0,
    spawnTimer: 8, message: '', messageTimer: 0, title: 'EMBERFALL VALE',
  };

  const QUESTS = [
    { text: 'Gather 10 wood from the pines', done: () => (state.stats.wood || 0) >= 10 },
    { text: 'Craft a Stone Axe at a Workbench', done: () => !!state.inv.stoneAxe || state.stats.craftedTier2 },
    { text: 'Build a Campfire before nightfall', done: () => state.buildings.some((b) => b.kind === 'campfire') },
    { text: 'Survive the first night', done: () => state.day >= 2 },
    { text: 'Smelt your first Iron Ingot', done: () => !!state.inv.ironIngot || state.stats.iron },
    { text: 'Slay 3 night creatures', done: () => state.stats.kills >= 3 },
  ];

  function say(text) {
    state.log.unshift(text);
    if (state.log.length > 5) state.log.pop();
    state.message = text;
    state.messageTimer = 3.2;
  }

  function addItem(id, n) {
    state.inv[id] = (state.inv[id] || 0) + n;
    if (id === 'wood') state.stats.wood = (state.stats.wood || 0) + n;
  }
  function has(cost) {
    return Object.entries(cost).every(([id, n]) => (state.inv[id] || 0) >= n);
  }
  function spend(cost) {
    for (const [id, n] of Object.entries(cost)) state.inv[id] -= n;
  }

  function scatter(kind, count, minR, maxR) {
    const out = [];
    for (let i = 0; i < count; i += 1) {
      const a = random.next() * TAU;
      const r = random.range(minR, maxR);
      const x = clamp(WORLD.width / 2 + Math.cos(a) * r, 60, WORLD.width - 60);
      const y = clamp(WORLD.height / 2 + Math.sin(a) * r, 60, WORLD.height - 60);
      out.push({ kind, x, y, hp: NODE_DEFS[kind].hp, maxHp: NODE_DEFS[kind].hp, sway: random.next() * TAU });
    }
    return out;
  }

  function reset(seed) {
    state.seed = seed;
    state.day = 1; state.hour = 9.5; state.weather = 'clear'; state.weatherTimer = 60;
    state.lightning = 0; state.flash = 0;
    state.nodes = [
      ...scatter('pine', 46, 80, 1150), ...scatter('oak', 26, 80, 1150),
      ...scatter('rock', 30, 80, 1150), ...scatter('bush', 22, 60, 1000),
      ...scatter('mushroomPatch', 12, 60, 1000), ...scatter('ironVein', 10, 200, 1150),
      ...scatter('coalVein', 8, 200, 1150),
    ];
    state.animals = [];
    for (let i = 0; i < 7; i += 1) state.animals.push(spawnAnimal('rabbit'));
    for (let i = 0; i < 4; i += 1) state.animals.push(spawnAnimal('deer'));
    for (let i = 0; i < 3; i += 1) state.animals.push(spawnAnimal('boar'));
    state.enemies = []; state.buildings = []; state.drops = []; state.floats = [];
    state.projectiles = []; state.particles = [];
    state.inv = { wood: 4, stone: 2, fiber: 2, berry: 3, woodAxe: 1, torch: 1 };
    state.hotbar = ['woodAxe', 'torch', null, null, null]; state.hotSlot = 0;
    state.ui = { craft: false, build: false, inv: false, help: true };
    state.quest = 0; state.log = []; state.stats = { gathered: 0, crafted: 0, built: 0, kills: 0, eaten: 0 };
    state.over = false; state.elapsed = 0; state.spawnTimer = 8;
    state.player = {
      x: WORLD.width / 2, y: WORLD.height / 2, angle: -Math.PI / 2,
      health: 100, hunger: 92, warmth: 100, stamina: 100,
      swingTimer: 0, swingAnim: 0, hurtTimer: 0, armor: false, moving: false,
    };
    state.camera.x = state.player.x - 640; state.camera.y = state.player.y - 360;
    say('Day 1 — gather wood and stone before dark. Press Q to craft, B to build.');
  }

  function spawnAnimal(kind) {
    const a = random.next() * TAU;
    const r = random.range(150, 700);
    const defs = {
      rabbit: { hp: 6, speed: 120, radius: 10, drops: [['rawMeat', 1], ['hide', 1]] },
      deer: { hp: 14, speed: 150, radius: 16, drops: [['rawMeat', 3], ['hide', 2]] },
      boar: { hp: 26, speed: 95, radius: 18, drops: [['rawMeat', 3], ['hide', 2]] },
    };
    return {
      kind, ...defs[kind], x: clamp(WORLD.width / 2 + Math.cos(a) * r, 80, WORLD.width - 80),
      y: clamp(WORLD.height / 2 + Math.sin(a) * r, 80, WORLD.height - 80),
      angle: random.next() * TAU, wander: random.range(1, 3), flee: 0, flash: 0,
    };
  }

  function spawnEnemy(kind) {
    const p = state.player;
    const a = random.next() * TAU;
    const r = random.range(420, 560);
    const defs = {
      wolf: { hp: 30, speed: 132, radius: 16, dmg: 9, drops: [['rawMeat', 2], ['hide', 1]] },
      wraith: { hp: 44, speed: 108, radius: 18, dmg: 14, drops: [['coal', 2], ['flint', 2]] },
    };
    return {
      kind, ...defs[kind], x: clamp(p.x + Math.cos(a) * r, 60, WORLD.width - 60),
      y: clamp(p.y + Math.sin(a) * r, 60, WORLD.height - 60),
      angle: 0, flash: 0, attackTimer: 0, howl: 0,
    };
  }

  function addFloat(x, y, text, color) {
    state.floats.push({ x, y, text, color: color || '#fff', life: 1.1 });
  }
  function burst(x, y, color, n) {
    for (let i = 0; i < n; i += 1) {
      state.particles.push({
        x, y, vx: random.range(-70, 70), vy: random.range(-90, 20),
        life: random.range(0.3, 0.8), color, size: random.range(2, 5),
      });
    }
  }

  function dropLoot(x, y, drops) {
    for (const [id, n] of drops) {
      for (let i = 0; i < n; i += 1) {
        state.drops.push({
          id, x: x + random.range(-18, 18), y: y + random.range(-18, 18),
          vx: random.range(-20, 20), vy: random.range(-20, 20), life: 45,
        });
      }
    }
  }

  function hurtPlayer(dmg, from) {
    const p = state.player;
    if (p.hurtTimer > 0 || state.over) return;
    const real = p.armor ? Math.ceil(dmg / 2) : dmg;
    p.health -= real;
    p.hurtTimer = 0.7;
    state.screenShake = 7;
    burst(p.x, p.y, '#e33', 10);
    addFloat(p.x, p.y - 24, `-${real}`, '#ff6b6b');
    say(`${from} hits you for ${real}.`);
    if (p.health <= 0) {
      p.health = 0; state.over = true;
      say(`You fell on day ${state.day}. The vale keeps your bones.`);
    }
  }

  function equippedWeapon() {
    const id = state.hotbar[state.hotSlot];
    return id && WEAPON[id] ? { id, ...WEAPON[id] } : { id: 'fists', dmg: 4, rate: 0.45, reach: 48, gather: 1 };
  }

  function swing() {
    const p = state.player;
    if (p.swingTimer > 0 || state.over) return 0;
    const w = equippedWeapon();
    p.swingTimer = w.rate; p.swingAnim = 0.22;
    let events = 0;
    const px = p.x + Math.cos(p.angle) * w.reach * 0.6;
    const py = p.y + Math.sin(p.angle) * w.reach * 0.6;
    if (w.ranged) {
      if ((state.inv.arrow || 0) < 1) { say('No arrows! Craft some at a workbench.'); return 0; }
      state.inv.arrow -= 1;
      state.projectiles.push({ x: p.x, y: p.y, vx: Math.cos(p.angle) * 520, vy: Math.sin(p.angle) * 520, dmg: w.dmg, life: 0.8, friendly: true });
      return EVENT_HIT;
    }
    // Hit the nearest node in the swing arc.
    let best = null; let bestD = 1e9;
    for (const n of state.nodes) {
      const d = dist(p.x, p.y, n.x, n.y);
      if (d < w.reach + NODE_DEFS[n.kind].radius) {
        const ang = Math.atan2(n.y - p.y, n.x - p.x);
        let diff = Math.abs(ang - p.angle);
        if (diff > Math.PI) diff = TAU - diff;
        if (diff < 1.2 && d < bestD) { best = n; bestD = d; }
      }
    }
    if (best) {
      const def = NODE_DEFS[best.kind];
      const gatherMult = (w.mine && (best.kind === 'ironVein' || best.kind === 'coalVein' || best.kind === 'rock')) ? w.mine : w.gather;
      best.hp -= gatherMult;
      burst(best.x, best.y, def.color, 6);
      events |= EVENT_HIT;
      if (best.hp <= 0) {
        dropLoot(best.x, best.y, def.drops);
        addFloat(best.x, best.y - 20, def.drops.map(([id, n]) => `+${n} ${ITEMS[id].name}`).join(' '), '#ffd76a');
        state.nodes.splice(state.nodes.indexOf(best), 1);
        state.stats.gathered += 1;
      }
      return events;
    }
    // Hit animals and enemies in the arc.
    for (const list of [state.animals, state.enemies]) {
      for (const e of list) {
        const d = dist(p.x, p.y, e.x, e.y);
        if (d > w.reach + e.radius) continue;
        const ang = Math.atan2(e.y - p.y, e.x - p.x);
        let diff = Math.abs(ang - p.angle);
        if (diff > Math.PI) diff = TAU - diff;
        if (diff > 1.2) continue;
        e.hp -= w.dmg; e.flash = 0.15;
        burst(e.x, e.y, '#e33', 8);
        addFloat(e.x, e.y - 22, `-${w.dmg}`, '#ff8a5c');
        events |= EVENT_HIT;
        if (e.kind === 'boar' || e.kind === 'wolf' || e.kind === 'wraith') e.flee = 0;
        if (e.hp <= 0) {
          dropLoot(e.x, e.y, e.drops);
          state.stats.kills += 1;
          if (list === state.animals) state.animals.splice(state.animals.indexOf(e), 1);
          else state.enemies.splice(state.enemies.indexOf(e), 1);
          say(`You slew the ${e.kind}.`);
        } else if (e.kind === 'rabbit' || e.kind === 'deer') {
          e.flee = 2.5; e.angle = Math.atan2(e.y - p.y, e.x - p.x);
        }
        return events;
      }
    }
    // Hit a building? No — swinging at air just whooshes.
    return events;
  }

  function craft(recipeId) {
    const r = RECIPES.find((x) => x.id === recipeId);
    if (!r) return false;
    if (r.station) {
      const hasStation = state.buildings.some((b) => b.kind === r.station);
      if (!hasStation) { say(`Needs a ${r.station}. Build one with B.`); return false; }
    }
    if (!has(r.cost)) { say(`Not enough materials for ${r.name}.`); return false; }
    spend(r.cost);
    addItem(r.out, r.n);
    state.stats.crafted += 1;
    if (r.tier === 2) state.stats.craftedTier2 = true;
    if (r.out === 'ironIngot') state.stats.iron = true;
    if (r.out === 'hideArmor') { state.player.armor = true; state.inv.hideArmor -= 1; say('Hide Armour worn — damage halved.'); }
    else say(`Crafted ${r.name}.`);
    return true;
  }

  function canBuild(kind) {
    const b = BUILDINGS.find((x) => x.id === kind);
    return b && has(b.cost);
  }
  function placeBuilding(kind, x, y) {
    const b = BUILDINGS.find((x2) => x2.id === kind);
    if (!b || !has(b.cost)) return false;
    spend(b.cost);
    state.buildings.push({ kind, x, y, hp: b.hp, maxHp: b.hp, lit: kind === 'campfire' || kind === 'torchPost' || kind === 'furnace' });
    state.stats.built += 1;
    say(`Built a ${b.name}.`);
    return true;
  }

  function eat(id) {
    const gain = EAT[id];
    if (gain === undefined || (state.inv[id] || 0) < 1) return false;
    state.inv[id] -= 1;
    state.player.hunger = clamp(state.player.hunger + gain, 0, 100);
    state.stats.eaten += 1;
    if (gain < 0) { state.player.health = Math.max(1, state.player.health - 10); say('That mushroom was a bad idea. -10 health.'); }
    else say(`Ate ${ITEMS[id].name}. +${gain} hunger.`);
    return true;
  }

  function updateNeeds(dt) {
    const p = state.player;
    p.hunger = clamp(p.hunger - NEEDS.hungerPerSecond * dt, 0, 100);
    if (p.hunger <= 0) p.health -= NEEDS.hungerDamagePerSecond * dt;
    const night = isNight(state.hour);
    const w = WEATHER[state.weather];
    let cold = (night ? NEEDS.coldPerSecondNight : 0) + w.cold * (w.cold >= 1 ? NEEDS.coldPerSecondRain : NEEDS.coldPerSecondRain * 0.4);
    if (state.weather === 'storm') cold = NEEDS.coldPerSecondNight * 0.6 + NEEDS.coldPerSecondStorm;
    // Warmth from a lit fire nearby.
    let nearFire = false;
    for (const b of state.buildings) {
      if (!b.lit) continue;
      if (dist(p.x, p.y, b.x, b.y) < NEEDS.fireWarmRadius) { nearFire = true; break; }
    }
    if (nearFire) p.warmth = clamp(p.warmth + NEEDS.warmthNearFirePerSecond * dt, 0, 100);
    else p.warmth = clamp(p.warmth - cold * dt, 0, 100);
    if (p.warmth <= 0) p.health -= 2 * dt;
    if (p.hunger > 30 && p.warmth > 30 && p.health > 0 && !state.over) {
      p.health = clamp(p.health + NEEDS.healthRegenPerSecond * dt, 0, 100);
    }
    if (p.health <= 0 && !state.over) { p.health = 0; state.over = true; say(`You fell on day ${state.day}.`); }
  }

  function step(dt, input) {
    const p = state.player;
    if (!p) return 0;
    let events = 0;
    state.elapsed += dt;
    // --- clock ---
    state.hour += (dt / DAY_LENGTH) * 24;
    if (state.hour >= 24) { state.hour -= 24; state.day += 1; say(`Day ${state.day} dawns over the vale.`); }
    // --- weather ---
    state.weatherTimer -= dt;
    if (state.weatherTimer <= 0) {
      const kinds = ['clear', 'clear', 'rain', 'fog', 'storm'];
      state.weather = kinds[Math.floor(random.next() * kinds.length)];
      state.weatherTimer = random.range(...WEATHER[state.weather].duration);
      say(`The weather turns: ${WEATHER[state.weather].label}.`);
    }
    if (state.weather === 'storm') {
      state.lightning -= dt;
      if (state.lightning <= 0) { state.flash = 0.18; state.lightning = random.range(4, 11); }
    }
    state.flash = Math.max(0, state.flash - dt);
    // --- quest progress ---
    if (state.quest < QUESTS.length && QUESTS[state.quest].done()) {
      say(`Quest done: ${QUESTS[state.quest].text}`);
      state.quest += 1;
    }
    if (state.over) { updateFloats(dt); return EVENT_DEAD; }

    // --- movement ---
    const mx = (input.moveX || 0); const my = (input.moveY || 0);
    const moving = mx !== 0 || my !== 0;
    p.moving = moving;
    const sprint = input.sprint && p.stamina > 1 && moving;
    const speed = sprint ? PLAYER.sprintSpeed : PLAYER.speed;
    if (sprint) p.stamina = Math.max(0, p.stamina - NEEDS.staminaSprintPerSecond * dt);
    else p.stamina = Math.min(100, p.stamina + NEEDS.staminaRegenPerSecond * dt);
    if (moving) {
      const len = Math.hypot(mx, my) || 1;
      p.x = clamp(p.x + (mx / len) * speed * dt, 30, WORLD.width - 30);
      p.y = clamp(p.y + (my / len) * speed * dt, 30, WORLD.height - 30);
    }
    // Face the mouse.
    if (input.mouseX !== undefined) {
      p.angle = Math.atan2(input.mouseY + state.camera.y - p.y, input.mouseX + state.camera.x - p.x);
    }
    p.swingTimer = Math.max(0, p.swingTimer - dt);
    p.swingAnim = Math.max(0, p.swingAnim - dt);
    p.hurtTimer = Math.max(0, p.hurtTimer - dt);
    if (input.swing) events |= swing();
    if (input.eat) eat(input.eat);

    // --- pickups ---
    for (let i = state.drops.length - 1; i >= 0; i -= 1) {
      const d = state.drops[i];
      d.life -= dt;
      d.x += d.vx * dt; d.y += d.vy * dt; d.vx *= 0.9; d.vy *= 0.9;
      if (d.life <= 0) { state.drops.splice(i, 1); continue; }
      if (dist(p.x, p.y, d.x, d.y) < PLAYER.pickupRadius) {
        addItem(d.id, 1);
        state.drops.splice(i, 1);
        events |= EVENT_PICKUP;
      }
    }
    // --- projectiles ---
    for (let i = state.projectiles.length - 1; i >= 0; i -= 1) {
      const pr = state.projectiles[i];
      pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.life -= dt;
      let dead = pr.life <= 0;
      if (pr.friendly) {
        for (const list of [state.animals, state.enemies]) {
          for (const e of list) {
            if (dist(pr.x, pr.y, e.x, e.y) < e.radius + 6) {
              e.hp -= pr.dmg; e.flash = 0.15; burst(e.x, e.y, '#e33', 6);
              if (e.hp <= 0) {
                dropLoot(e.x, e.y, e.drops); state.stats.kills += 1;
                list.splice(list.indexOf(e), 1); say(`You slew the ${e.kind}.`);
              }
              dead = true; break;
            }
          }
          if (dead) break;
        }
      } else if (dist(pr.x, pr.y, p.x, p.y) < PLAYER.radius + 6) {
        hurtPlayer(pr.dmg, 'A wraith bolt'); dead = true;
      }
      if (dead) state.projectiles.splice(i, 1);
    }
    // --- animals ---
    for (const a of state.animals) {
      if (a.still) { a.flash = Math.max(0, a.flash - dt); continue; }
      a.wander -= dt;
      const pd = dist(p.x, p.y, a.x, a.y);
      if (a.flee > 0) { a.flee -= dt; a.angle = Math.atan2(a.y - p.y, a.x - p.x); }
      else if (pd < 110) { a.flee = 1.2; a.angle = Math.atan2(a.y - p.y, a.x - p.x); }
      else if (a.wander <= 0) { a.wander = random.range(1.5, 4); a.angle = random.next() * TAU; }
      const sp = a.flee > 0 ? a.speed : a.speed * 0.35;
      a.x = clamp(a.x + Math.cos(a.angle) * sp * dt, 40, WORLD.width - 40);
      a.y = clamp(a.y + Math.sin(a.angle) * sp * dt, 40, WORLD.height - 40);
      a.flash = Math.max(0, a.flash - dt);
      if (a.kind === 'boar' && pd < 130 && a.flee <= 0) {
        // A boar charges when you get close.
        a.angle = Math.atan2(p.y - a.y, p.x - a.x);
        a.x += Math.cos(a.angle) * a.speed * 0.8 * dt;
        a.y += Math.sin(a.angle) * a.speed * 0.8 * dt;
        if (pd < a.radius + PLAYER.radius + 4) hurtPlayer(7, 'A boar');
      }
    }
    // --- enemies: spawn at night, hunt the player ---
    state.spawnTimer -= dt;
    const night = isNight(state.hour);
    const cap = night ? 5 : 1;
    if (state.spawnTimer <= 0 && state.enemies.length < cap) {
      state.spawnTimer = night ? random.range(6, 12) : random.range(25, 40);
      const kind = night && random.chance(0.45) ? 'wraith' : 'wolf';
      state.enemies.push(spawnEnemy(kind));
      if (night) say(`Something stirs in the dark — a ${kind}!`);
    }
    for (let i = state.enemies.length - 1; i >= 0; i -= 1) {
      const e = state.enemies[i];
      const d = dist(p.x, p.y, e.x, e.y);
      if (!night && e.kind === 'wraith' && state.hour > 6) {
        // Wraiths burn away at dawn.
        burst(e.x, e.y, '#9a6bff', 12); state.enemies.splice(i, 1); continue;
      }
      if (d > 700) { state.enemies.splice(i, 1); continue; }
      e.angle = Math.atan2(p.y - e.y, p.x - e.x);
      const sp = d > 200 ? e.speed * 1.15 : e.speed;
      e.x += Math.cos(e.angle) * sp * dt;
      e.y += Math.sin(e.angle) * sp * dt;
      e.flash = Math.max(0, e.flash - dt);
      e.attackTimer -= dt;
      if (d < e.radius + PLAYER.radius + 6 && e.attackTimer <= 0) {
        e.attackTimer = 1.1;
        hurtPlayer(e.dmg, e.kind === 'wolf' ? 'A wolf' : 'A wraith');
      }
      if (e.kind === 'wraith') {
        e.howl -= dt;
        if (e.howl <= 0 && d < 420 && d > 120) {
          e.howl = random.range(3, 5);
          const a = Math.atan2(p.y - e.y, p.x - e.x);
          state.projectiles.push({ x: e.x, y: e.y, vx: Math.cos(a) * 220, vy: Math.sin(a) * 220, dmg: 8, life: 2.2, friendly: false });
        }
      }
    }
    // --- needs, camera, floats ---
    updateNeeds(dt);
    state.camera.x = clamp(p.x - 640, 0, WORLD.width - 1280);
    state.camera.y = clamp(p.y - 360, 0, WORLD.height - 720);
    state.screenShake = Math.max(0, state.screenShake - dt * 22);
    updateFloats(dt);
    // Rain slowly douses unprotected campfires.
    if ((state.weather === 'rain' || state.weather === 'storm') && random.chance(dt * 0.02)) {
      const fire = state.buildings.find((b) => b.kind === 'campfire' && b.lit);
      if (fire) { fire.lit = false; say('The rain drowns your campfire! Relight it with 2 wood (click it).'); }
    }
    return events;
  }

  function updateFloats(dt) {
    for (let i = state.floats.length - 1; i >= 0; i -= 1) {
      const f = state.floats[i];
      f.life -= dt; f.y -= 26 * dt;
      if (f.life <= 0) state.floats.splice(i, 1);
    }
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const pt = state.particles[i];
      pt.life -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 160 * dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
  }

  function relightFire() {
    const p = state.player;
    const fire = state.buildings.find((b) => b.kind === 'campfire' && !b.lit && dist(p.x, p.y, b.x, b.y) < 90);
    if (!fire) return false;
    if ((state.inv.wood || 0) < 2) { say('Need 2 wood to relight the campfire.'); return false; }
    state.inv.wood -= 2; fire.lit = true; say('The campfire roars back to life.');
    return true;
  }

  return {
    state, reset, step, craft, placeBuilding, canBuild, eat, swing, say,
    addItem, relightFire,
    daylight: () => daylightAt(state.hour),
    quests: () => QUESTS,
    has, spend,
  };
}
