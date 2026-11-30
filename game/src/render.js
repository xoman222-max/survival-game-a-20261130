// Emberfall Vale — all drawing on one canvas: the world, the creatures, the
// day/night light, the weather, and the HUD with its panels. Nothing here
// changes the simulation; it only shows it.
import { VIEW, WORLD, WEATHER, daylightAt, hourLabel, isNight } from './config.js';
import { BUILDINGS, ITEMS, RECIPES } from './items.js';

const TAU = Math.PI * 2;

function bar(ctx, x, y, w, h, frac, fill, label, text) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#222';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 5, y + h - 4);
  if (text) {
    ctx.textAlign = 'right';
    ctx.fillText(text, x + w - 5, y + h - 4);
  }
}

function drawTree(ctx, x, y, kind, sway, hp, maxHp) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#6b4a2b';
  ctx.fillRect(-4, -6, 8, 16);
  const lean = Math.sin(sway) * 0.06;
  ctx.rotate(lean);
  ctx.fillStyle = kind === 'pine' ? '#2e6b34' : '#4a7a2e';
  ctx.beginPath();
  ctx.moveTo(0, -46); ctx.lineTo(-20, -6); ctx.lineTo(20, -6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = kind === 'pine' ? '#3a7d40' : '#5d8f3a';
  ctx.beginPath();
  ctx.moveTo(0, -58); ctx.lineTo(-14, -24); ctx.lineTo(14, -24); ctx.closePath(); ctx.fill();
  if (hp < maxHp) {
    ctx.fillStyle = '#000';
    ctx.fillRect(-14, -66, 28, 5);
    ctx.fillStyle = '#e33';
    ctx.fillRect(-14, -66, 28 * (hp / maxHp), 5);
  }
  ctx.restore();
}

function drawRock(ctx, x, y, kind, hp, maxHp) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = kind === 'ironVein' ? '#a06a42' : kind === 'coalVein' ? '#2f3238' : '#8d929c';
  ctx.beginPath();
  ctx.moveTo(-18, 8); ctx.lineTo(-12, -14); ctx.lineTo(6, -18); ctx.lineTo(18, -4); ctx.lineTo(12, 10); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.moveTo(-12, -14); ctx.lineTo(6, -18); ctx.lineTo(2, -6); ctx.lineTo(-8, -4); ctx.closePath(); ctx.fill();
  if (kind === 'ironVein') { ctx.fillStyle = '#e08a4a'; ctx.fillRect(-6, -6, 5, 5); ctx.fillRect(4, -12, 4, 4); }
  if (kind === 'coalVein') { ctx.fillStyle = '#111'; ctx.fillRect(-8, -2, 6, 6); ctx.fillRect(4, -10, 5, 5); }
  if (hp < maxHp) {
    ctx.fillStyle = '#000'; ctx.fillRect(-14, -26, 28, 5);
    ctx.fillStyle = '#e33'; ctx.fillRect(-14, -26, 28 * (hp / maxHp), 5);
  }
  ctx.restore();
}

function drawAnimal(ctx, a) {
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.rotate(a.angle);
  if (a.flash > 0) ctx.fillStyle = '#fff';
  else ctx.fillStyle = a.kind === 'rabbit' ? '#c9b8a3' : a.kind === 'deer' ? '#a9713f' : '#6b4a3a';
  if (a.kind === 'rabbit') {
    ctx.beginPath(); ctx.ellipse(0, 0, 11, 8, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-9, -3, 5, 2.5, -0.5, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-9, 3, 5, 2.5, 0.5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(8, -3, 2, 0, TAU); ctx.fill();
  } else if (a.kind === 'deer') {
    ctx.beginPath(); ctx.ellipse(0, 0, 18, 11, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(16, 0, 7, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#6b4a2b'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(16, -6); ctx.lineTo(20, -16); ctx.moveTo(16, -6); ctx.lineTo(13, -15); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.ellipse(0, 0, 19, 12, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(16, -6); ctx.lineTo(24, -10); ctx.lineTo(22, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(19, -3, 2, 0, TAU); ctx.fill();
  }
  ctx.restore();
  if (a.hp < (a.kind === 'rabbit' ? 6 : a.kind === 'deer' ? 14 : 26)) {
    const max = a.kind === 'rabbit' ? 6 : a.kind === 'deer' ? 14 : 26;
    ctx.fillStyle = '#000'; ctx.fillRect(a.x - 14, a.y - 26, 28, 4);
    ctx.fillStyle = '#e33'; ctx.fillRect(a.x - 14, a.y - 26, 28 * (a.hp / max), 4);
  }
}

function drawEnemy(ctx, e, time) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.angle);
  if (e.kind === 'wolf') {
    ctx.fillStyle = e.flash > 0 ? '#fff' : '#7a7f8a';
    ctx.beginPath(); ctx.ellipse(0, 0, 18, 11, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(14, -7); ctx.lineTo(26, -11); ctx.lineTo(22, 2); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(12, -10); ctx.lineTo(15, -20); ctx.lineTo(19, -9); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ff2d2d'; ctx.beginPath(); ctx.arc(20, -4, 2.4, 0, TAU); ctx.fill();
    ctx.fillStyle = '#5d616b'; ctx.beginPath(); ctx.ellipse(-14, 0, 8, 9, 0.4, 0, TAU); ctx.fill();
  } else {
    const pulse = 0.7 + Math.sin(time * 4) * 0.3;
    ctx.fillStyle = e.flash > 0 ? '#fff' : `rgba(60,30,110,${pulse})`;
    ctx.beginPath(); ctx.ellipse(0, 0, 17, 20, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-14, 8); ctx.lineTo(-8, 26 + Math.sin(time * 6) * 4); ctx.lineTo(-2, 10); ctx.lineTo(4, 26); ctx.lineTo(12, 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#b78cff'; ctx.beginPath(); ctx.arc(6, -6, 2.6, 0, TAU); ctx.arc(13, -6, 2.6, 0, TAU); ctx.fill();
  }
  ctx.restore();
  const max = e.kind === 'wolf' ? 30 : 44;
  ctx.fillStyle = '#000'; ctx.fillRect(e.x - 16, e.y - 32, 32, 4);
  ctx.fillStyle = '#c33'; ctx.fillRect(e.x - 16, e.y - 32, 32 * (e.hp / max), 4);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(e.kind === 'wolf' ? 'WOLF' : 'WRAITH', e.x, e.y - 38);
}

function drawBuilding(ctx, b, time) {
  ctx.save();
  ctx.translate(b.x, b.y);
  if (b.kind === 'campfire') {
    ctx.fillStyle = '#6b6f78';
    ctx.beginPath(); ctx.arc(0, 0, 20, 0, TAU); ctx.fill();
    ctx.fillStyle = '#4a4d55';
    ctx.beginPath(); ctx.arc(0, 0, 13, 0, TAU); ctx.fill();
    if (b.lit) {
      const f = 1 + Math.sin(time * 9) * 0.15;
      ctx.fillStyle = '#ff7a1a';
      ctx.beginPath(); ctx.moveTo(0, -26 * f); ctx.quadraticCurveTo(10, -6, 0, 6); ctx.quadraticCurveTo(-10, -6, 0, -26 * f); ctx.fill();
      ctx.fillStyle = '#ffd23c';
      ctx.beginPath(); ctx.moveTo(0, -14 * f); ctx.quadraticCurveTo(6, -2, 0, 5); ctx.quadraticCurveTo(-6, -2, 0, -14 * f); ctx.fill();
    } else {
      ctx.fillStyle = '#999'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('OUT — click to relight', 0, -28);
    }
  } else if (b.kind === 'workbench') {
    ctx.fillStyle = '#7a5230'; ctx.fillRect(-22, -10, 44, 20);
    ctx.fillStyle = '#a9713f'; ctx.fillRect(-24, -14, 48, 8);
    ctx.fillStyle = '#5c3d22'; ctx.fillRect(-20, 10, 5, 8); ctx.fillRect(15, 10, 5, 8);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('WORKBENCH', 0, -20);
  } else if (b.kind === 'furnace') {
    ctx.fillStyle = '#5c5f66'; ctx.fillRect(-18, -22, 36, 34);
    ctx.fillStyle = '#3a3d44'; ctx.fillRect(-10, -30, 20, 10);
    ctx.fillStyle = b.lit ? '#ff7a1a' : '#222';
    ctx.fillRect(-7, -6, 14, 10);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('FURNACE', 0, -36);
  } else if (b.kind === 'wall') {
    ctx.fillStyle = '#8a6238'; ctx.fillRect(-24, -16, 48, 32);
    ctx.fillStyle = '#a9713f';
    for (let i = -24; i < 24; i += 12) ctx.fillRect(i, -16, 3, 32);
    ctx.fillStyle = '#6b4a2b'; ctx.fillRect(-24, -16, 48, 4);
  } else if (b.kind === 'floor') {
    ctx.fillStyle = '#9c7748'; ctx.fillRect(-26, -26, 52, 52);
    ctx.strokeStyle = '#7a5a34'; ctx.lineWidth = 2;
    ctx.strokeRect(-26, -26, 52, 52);
    ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(26, 0); ctx.moveTo(0, -26); ctx.lineTo(0, 26); ctx.stroke();
  } else if (b.kind === 'chest') {
    ctx.fillStyle = '#7a5230'; ctx.fillRect(-16, -10, 32, 20);
    ctx.fillStyle = '#a9713f'; ctx.fillRect(-16, -14, 32, 8);
    ctx.fillStyle = '#ffd23c'; ctx.fillRect(-2, -8, 4, 8);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('CHEST', 0, -20);
  } else if (b.kind === 'torchPost') {
    ctx.fillStyle = '#6b4a2b'; ctx.fillRect(-3, -14, 6, 26);
    ctx.fillStyle = '#ff9a3c';
    ctx.beginPath(); ctx.arc(0, -18, 7 + Math.sin(time * 8) * 1.5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffd23c'; ctx.beginPath(); ctx.arc(0, -18, 3.5, 0, TAU); ctx.fill();
  }
  if (b.hp < b.maxHp) {
    ctx.fillStyle = '#000'; ctx.fillRect(-20, -34, 40, 4);
    ctx.fillStyle = '#e33'; ctx.fillRect(-20, -34, 40 * (b.hp / b.maxHp), 4);
  }
  ctx.restore();
}

export function drawWorld(ctx, world, time) {
  const s = world.state;
  const p = s.player;
  const cam = s.camera;
  const shakeX = s.screenShake ? (Math.random() - 0.5) * s.screenShake : 0;
  const shakeY = s.screenShake ? (Math.random() - 0.5) * s.screenShake : 0;
  ctx.save();
  ctx.translate(-cam.x + shakeX, -cam.y + shakeY);

  // Ground: grass with patch variation, a pond and a dirt clearing at the camp.
  ctx.fillStyle = '#4d7a35';
  ctx.fillRect(cam.x - 20, cam.y - 20, VIEW.width + 40, VIEW.height + 40);
  const tile = 130;
  const x0 = Math.floor(cam.x / tile) * tile;
  const y0 = Math.floor(cam.y / tile) * tile;
  for (let x = x0; x < cam.x + VIEW.width + tile; x += tile) {
    for (let y = y0; y < cam.y + VIEW.height + tile; y += tile) {
      const h = ((x * 31 + y * 17) % 7 + 7) % 7;
      ctx.fillStyle = h < 2 ? '#55853c' : h < 4 ? '#4d7a35' : '#476f31';
      ctx.fillRect(x, y, tile, tile);
      ctx.fillStyle = 'rgba(0,0,0,0.08)';
      ctx.fillRect(x + ((x * 13) % 90), y + ((y * 7) % 90), 26, 8);
    }
  }
  // Pond (north-west) and camp clearing.
  ctx.fillStyle = '#3f7fa8';
  ctx.beginPath(); ctx.ellipse(420, 330, 150, 95, 0.3, 0, TAU); ctx.fill();
  ctx.fillStyle = '#5aa3c9';
  ctx.beginPath(); ctx.ellipse(400, 320, 110, 60, 0.3, 0, TAU); ctx.fill();
  ctx.fillStyle = '#8a6f4a';
  ctx.beginPath(); ctx.ellipse(WORLD.width / 2, WORLD.height / 2, 190, 150, 0, 0, TAU); ctx.fill();

  // Drops.
  for (const d of s.drops) {
    const it = ITEMS[d.id];
    ctx.fillStyle = it.color;
    ctx.beginPath(); ctx.arc(d.x, d.y, 8, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(it.icon, d.x, d.y + 4);
  }
  // Buildings, nodes, animals, enemies — sorted by y so nearer things overlap.
  const drawables = [];
  for (const b of s.buildings) drawables.push({ y: b.y, fn: () => drawBuilding(ctx, b, time) });
  for (const n of s.nodes) {
    drawables.push({
      y: n.y,
      fn: () => {
        if (n.kind === 'pine' || n.kind === 'oak') drawTree(ctx, n.x, n.y, n.kind, n.sway + time * 0.5, n.hp, n.maxHp);
        else if (n.kind === 'bush') {
          ctx.fillStyle = '#5da24a'; ctx.beginPath(); ctx.arc(n.x, n.y, 14, 0, TAU); ctx.fill();
          ctx.fillStyle = '#7a5fd0';
          ctx.beginPath(); ctx.arc(n.x - 5, n.y - 3, 3, 0, TAU); ctx.arc(n.x + 5, n.y + 2, 3, 0, TAU); ctx.arc(n.x + 2, n.y - 6, 3, 0, TAU); ctx.fill();
        } else if (n.kind === 'mushroomPatch') {
          ctx.fillStyle = '#c97b4f';
          ctx.beginPath(); ctx.arc(n.x - 5, n.y, 6, Math.PI, 0); ctx.fill();
          ctx.beginPath(); ctx.arc(n.x + 6, n.y + 2, 5, Math.PI, 0); ctx.fill();
          ctx.fillStyle = '#fff'; ctx.fillRect(n.x - 7, n.y - 2, 2, 2); ctx.fillRect(n.x + 4, n.y, 2, 2);
        } else drawRock(ctx, n.x, n.y, n.kind, n.hp, n.maxHp);
      },
    });
  }
  for (const a of s.animals) drawables.push({ y: a.y, fn: () => drawAnimal(ctx, a) });
  for (const e of s.enemies) drawables.push({ y: e.y, fn: () => drawEnemy(ctx, e, time) });
  drawables.push({ y: p.y, fn: () => drawPlayer(ctx, world, time) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.fn();

  // Projectiles.
  for (const pr of s.projectiles) {
    ctx.fillStyle = pr.friendly ? '#ffd23c' : '#b78cff';
    ctx.beginPath(); ctx.arc(pr.x, pr.y, 5, 0, TAU); ctx.fill();
  }
  // Particles.
  for (const pt of s.particles) {
    ctx.globalAlpha = Math.max(0, pt.life * 1.4);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
  // Floating text.
  ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
  for (const f of s.floats) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  // Build ghost preview.
  if (s.ui.build && s.buildGhost) {
    const g = s.buildGhost;
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = '#ffd23c';
    ctx.fillRect(g.x - 24, g.y - 24, 48, 48);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#fff'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(`${g.name} — click to place`, g.x, g.y - 32);
  }
  ctx.restore();

  drawLighting(ctx, world, time);
  drawWeather(ctx, world);
  drawHUD(ctx, world);
}

function drawPlayer(ctx, world, time) {
  const s = world.state;
  const p = s.player;
  ctx.save();
  ctx.translate(p.x, p.y);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 12, 14, 6, 0, 0, TAU); ctx.fill();
  const bob = p.moving ? Math.sin(time * 12) * 2 : 0;
  ctx.rotate(p.angle);
  // Axe / weapon in hand.
  const w = s.hotbar[s.hotSlot];
  const swing = p.swingAnim > 0 ? Math.sin((0.22 - p.swingAnim) / 0.22 * Math.PI) * 1.4 : 0;
  ctx.save();
  ctx.rotate(swing);
  ctx.fillStyle = '#6b4a2b';
  ctx.fillRect(10, -2, 22, 4);
  ctx.fillStyle = w && w.includes('ron') ? '#c7d3e2' : '#9aa0a8';
  ctx.beginPath(); ctx.moveTo(30, -8); ctx.lineTo(38, 0); ctx.lineTo(30, 8); ctx.lineTo(28, 0); ctx.closePath(); ctx.fill();
  ctx.restore();
  // Body: hooded survivor.
  ctx.fillStyle = p.hurtTimer > 0 && Math.floor(time * 12) % 2 === 0 ? '#fff' : '#7a5230';
  ctx.beginPath(); ctx.arc(0, 0, 15, 0, TAU); ctx.fill();
  ctx.fillStyle = '#3d6b35';
  ctx.beginPath(); ctx.arc(2, 0, 11, 0, TAU); ctx.fill();
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath(); ctx.arc(8, 0, 6, 0, TAU); ctx.fill();
  ctx.fillStyle = '#222';
  ctx.beginPath(); ctx.arc(10, -2, 1.6, 0, TAU); ctx.arc(10, 2, 1.6, 0, TAU); ctx.fill();
  // Torch glow in off-hand when equipped.
  if (w === 'torch') {
    ctx.fillStyle = '#ff9a3c';
    ctx.beginPath(); ctx.arc(-12, 8, 6, 0, TAU); ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('YOU', p.x, p.y - 26);
}

function drawLighting(ctx, world, time) {
  const s = world.state;
  const p = s.player;
  const day = daylightAt(s.hour);
  const night = 1 - day;
  if (night <= 0.02 && s.flash <= 0) return;
  const light = document.createElement('canvas');
  light.width = VIEW.width; light.height = VIEW.height;
  const lctx = light.getContext('2d');
  lctx.fillStyle = `rgba(8,10,34,${0.62 * night})`;
  lctx.fillRect(0, 0, VIEW.width, VIEW.height);
  lctx.globalCompositeOperation = 'destination-out';
  const cam = s.camera;
  const cut = (x, y, r) => {
    const g = lctx.createRadialGradient(x - cam.x, y - cam.y, 10, x - cam.x, y - cam.y, r);
    g.addColorStop(0, 'rgba(0,0,0,0.95)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    lctx.fillStyle = g;
    lctx.beginPath(); lctx.arc(x - cam.x, y - cam.y, r, 0, TAU); lctx.fill();
  };
  cut(p.x, p.y, 150);
  for (const b of s.buildings) {
    if (!b.lit) continue;
    const def = BUILDINGS.find((x) => x.id === b.kind);
    if (def && def.light) cut(b.x, b.y, def.light);
  }
  if (s.hotbar[s.hotSlot] === 'torch') cut(p.x, p.y, 200);
  ctx.drawImage(light, 0, 0);
  // Warm tint at dawn/dusk.
  if (day > 0 && day < 0.55) {
    ctx.fillStyle = `rgba(255,140,50,${0.10 * (1 - day / 0.55)})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
  if (s.flash > 0) {
    ctx.fillStyle = `rgba(220,230,255,${s.flash * 2.4})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
}

function drawWeather(ctx, world) {
  const s = world.state;
  const w = WEATHER[s.weather];
  if (w.rain > 0) {
    ctx.strokeStyle = 'rgba(170,200,255,0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < 90 * w.rain; i += 1) {
      const x = ((i * 137.5 + s.elapsed * 900) % (VIEW.width + 40)) - 20;
      const y = (i * 89.3 + s.elapsed * 700) % (VIEW.height + 40) - 20;
      ctx.moveTo(x, y); ctx.lineTo(x - 6, y + 16);
    }
    ctx.stroke();
  }
  if (w.fog > 0) {
    ctx.fillStyle = `rgba(200,205,215,${0.16 * w.fog})`;
    for (let i = 0; i < 5; i += 1) {
      const x = ((i * 331 + s.elapsed * 12) % (VIEW.width + 300)) - 150;
      ctx.beginPath(); ctx.ellipse(x, 120 + i * 120, 260, 70, 0, 0, TAU); ctx.fill();
    }
  }
}

function drawHUD(ctx, world) {
  const s = world.state;
  const p = s.player;
  // Top-left: vitals.
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(10, 10, 250, 108);
  bar(ctx, 18, 18, 234, 16, p.health / 100, '#d93838', '❤ HEALTH', `${Math.round(p.health)}`);
  bar(ctx, 18, 40, 234, 16, p.hunger / 100, '#e8912d', '🍖 HUNGER', `${Math.round(p.hunger)}`);
  bar(ctx, 18, 62, 234, 16, p.warmth / 100, '#3fa7d6', '🔥 WARMTH', `${Math.round(p.warmth)}`);
  bar(ctx, 18, 84, 234, 12, p.stamina / 100, '#7dc383', '⚡ STAMINA', '');
  // Top-center: clock, day, weather.
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(490, 10, 300, 44);
  ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 20px sans-serif'; ctx.textAlign = 'center';
  const w = WEATHER[s.weather];
  ctx.fillText(`☀ DAY ${s.day}  ${hourLabel(s.hour)}  ${isNight(s.hour) ? '🌙 NIGHT' : '☀️ DAY'}`, 640, 28);
  ctx.fillStyle = '#fff'; ctx.font = '13px sans-serif';
  ctx.fillText(`${w.label}${s.weather === 'storm' ? ' ⚡' : ''}  ·  ${s.enemies.length} threat${s.enemies.length === 1 ? '' : 's'} near`, 640, 46);
  // Day/night dial.
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(812, 32, 16, 0, TAU); ctx.stroke();
  ctx.fillStyle = '#ffd23c';
  const ang = ((s.hour / 24) * TAU) - Math.PI / 2;
  ctx.beginPath(); ctx.arc(812 + Math.cos(ang) * 11, 32 + Math.sin(ang) * 11, 4, 0, TAU); ctx.fill();
  // Quest banner under the clock.
  const quests = world.quests();
  const q = quests[Math.min(s.quest, quests.length - 1)];
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(430, 60, 420, 26);
  ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(`QUEST ${Math.min(s.quest + 1, quests.length)}/${quests.length}: ${q.text}`, 442, 77);
  // Minimap top-right.
  const mx = 1050, my = 10, mw = 220, mh = 150;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(mx - 4, my - 4, mw + 8, mh + 8);
  ctx.fillStyle = '#3d6b2e';
  ctx.fillRect(mx, my, mw, mh);
  ctx.fillStyle = '#3f7fa8';
  ctx.beginPath(); ctx.ellipse(mx + 420 * mw / WORLD.width, my + 330 * mh / WORLD.height, 13, 8, 0, 0, TAU); ctx.fill();
  for (const b of s.buildings) {
    ctx.fillStyle = '#ffd23c';
    ctx.fillRect(mx + b.x * mw / WORLD.width - 3, my + b.y * mh / WORLD.height - 3, 6, 6);
  }
  for (const e of s.enemies) {
    ctx.fillStyle = '#ff2d2d';
    ctx.beginPath(); ctx.arc(mx + e.x * mw / WORLD.width, my + e.y * mh / WORLD.height, 4, 0, TAU); ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(mx + p.x * mw / WORLD.width, my + p.y * mh / WORLD.height, 4, 0, TAU); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('VALE MAP', mx, my + mh + 14);
  // Hotbar bottom-center.
  const slots = 5;
  const bw = 52, gap = 6;
  const bx = 640 - (slots * (bw + gap)) / 2;
  for (let i = 0; i < slots; i += 1) {
    const x = bx + i * (bw + gap);
    const y = VIEW.height - 66;
    ctx.fillStyle = i === s.hotSlot ? 'rgba(255,210,60,0.85)' : 'rgba(0,0,0,0.6)';
    ctx.fillRect(x - 2, y - 2, bw + 4, bw + 4);
    ctx.fillStyle = '#1c1c22';
    ctx.fillRect(x, y, bw, bw);
    const id = s.hotbar[i];
    if (id) {
      const it = ITEMS[id];
      ctx.fillStyle = '#fff'; ctx.font = '20px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(it.icon, x + bw / 2, y + 24);
      ctx.font = 'bold 10px sans-serif';
      ctx.fillText(it.name, x + bw / 2, y + 40);
      ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'right';
      ctx.fillText(`×${s.inv[id] || 0}`, x + bw - 4, y + 14);
    }
    ctx.fillStyle = '#aaa'; ctx.font = '10px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(`${i + 1}`, x + 3, y + 12);
  }
  // Bottom-left: controls hint.
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(10, VIEW.height - 66, 300, 56);
  ctx.fillStyle = '#ddd'; ctx.font = '12px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('WASD move · Mouse aim · Click chop / fight', 18, VIEW.height - 48);
  ctx.fillText('Q craft · B build · I bag · E eat · Shift sprint', 18, VIEW.height - 30);
  ctx.fillText('Gather wood, stone, fiber — craft, build, survive.', 18, VIEW.height - 14);
  // Toast message.
  if (s.messageTimer > 0) {
    ctx.globalAlpha = Math.min(1, s.messageTimer);
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    const tw = ctx.measureText(s.message).width + 24;
    ctx.fillRect(640 - tw / 2, 96, tw, 26);
    ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(s.message, 640, 113);
    ctx.globalAlpha = 1;
  }
  // Log, bottom-right above hotbar.
  ctx.font = '12px sans-serif'; ctx.textAlign = 'right';
  s.log.slice(0, 3).forEach((line, i) => {
    ctx.fillStyle = `rgba(255,255,255,${0.9 - i * 0.25})`;
    ctx.fillText(line, VIEW.width - 12, VIEW.height - 84 - (2 - i) * 16);
  });
  // Panels.
  if (s.ui.craft) drawCraftPanel(ctx, world);
  if (s.ui.build) drawBuildPanel(ctx, world);
  if (s.ui.inv) drawInvPanel(ctx, world);
  // Help overlay on first open.
  if (s.ui.help && !s.ui.craft && !s.ui.build && !s.ui.inv) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(380, 220, 520, 150);
    ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 22px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('EMBERFALL VALE', 640, 258);
    ctx.fillStyle = '#fff'; ctx.font = '14px sans-serif';
    ctx.fillText('The last hearth went out. Yours must not.', 640, 286);
    ctx.fillText('Chop trees · mine stone · craft tools · build a camp', 640, 312);
    ctx.fillText('before night — the wolves and wraiths are coming.', 640, 334);
    ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 13px sans-serif';
    ctx.fillText('Click anywhere to begin  ·  H hides this', 640, 358);
  }
  // Death overlay.
  if (s.over) {
    ctx.fillStyle = 'rgba(20,0,0,0.72)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#ff6b6b'; ctx.font = 'bold 44px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('YOU DIED', 640, 320);
    ctx.fillStyle = '#fff'; ctx.font = '16px sans-serif';
    ctx.fillText(`Survived ${s.day} day${s.day === 1 ? '' : 's'} · ${s.stats.kills} kills · ${s.stats.gathered} nodes felled · ${s.stats.crafted} crafted`, 640, 356);
    ctx.fillText('Press R to try again', 640, 388);
  }
  // Stats strip, top-right under map.
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(1050, 178, 220, 30);
  ctx.fillStyle = '#fff'; ctx.font = '12px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(`⚒ ${s.stats.crafted} crafted   🏠 ${s.stats.built} built   💀 ${s.stats.kills} kills`, 1058, 197);
}

function drawCraftPanel(ctx, world) {
  const s = world.state;
  ctx.fillStyle = 'rgba(10,12,20,0.92)';
  ctx.fillRect(14, 140, 330, 448);
  ctx.strokeStyle = '#ffd23c'; ctx.lineWidth = 2; ctx.strokeRect(14, 140, 330, 448);
  ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('⚒ CRAFTING — 15 recipes, 3 tiers', 26, 164);
  ctx.font = '11px sans-serif'; ctx.fillStyle = '#aaa';
  ctx.fillText('Tier 1 by hand · Tier 2 needs Workbench · Tier 3 needs Furnace', 26, 182);
  let y = 196;
  for (const r of RECIPES) {
    const ok = world.has(r.cost) && (!r.station || s.buildings.some((b) => b.kind === r.station));
    const it = ITEMS[r.out];
    ctx.fillStyle = ok ? 'rgba(255,210,60,0.12)' : 'rgba(255,255,255,0.03)';
    ctx.fillRect(20, y, 318, 22);
    ctx.fillStyle = ok ? '#fff' : '#999';
    ctx.font = '13px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(`${it.icon} ${r.name}  [T${r.tier}]`, 26, y + 15);
    ctx.textAlign = 'right';
    ctx.fillText(Object.entries(r.cost).map(([id, n]) => `${n} ${ITEMS[id].name}`).join(' + '), 332, y + 15);
    y += 25;
  }
  ctx.fillStyle = '#aaa'; ctx.font = '11px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('Click a recipe to craft it. Q closes.', 26, 580);
}

function drawBuildPanel(ctx, world) {
  const s = world.state;
  ctx.fillStyle = 'rgba(10,12,20,0.92)';
  ctx.fillRect(936, 140, 330, 330);
  ctx.strokeStyle = '#ffd23c'; ctx.lineWidth = 2; ctx.strokeRect(936, 140, 330, 330);
  ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('🏠 BUILD — 7 structures', 948, 164);
  let y = 182;
  for (const b of BUILDINGS) {
    const ok = world.has(b.cost);
    ctx.fillStyle = ok ? 'rgba(255,210,60,0.12)' : 'rgba(255,255,255,0.03)';
    ctx.fillRect(942, y, 318, 34);
    ctx.fillStyle = ok ? '#fff' : '#999';
    ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(b.name, 948, y + 14);
    ctx.font = '11px sans-serif'; ctx.fillStyle = '#ccc';
    ctx.fillText(b.desc, 948, y + 28);
    ctx.textAlign = 'right'; ctx.fillStyle = ok ? '#ffd76a' : '#888';
    ctx.fillText(Object.entries(b.cost).map(([id, n]) => `${n} ${ITEMS[id].name}`).join(' + '), 1254, y + 14);
    y += 38;
  }
  ctx.fillStyle = '#aaa'; ctx.font = '11px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('Click a structure, then click the ground to place it.', 948, 460);
}

function drawInvPanel(ctx, world) {
  const s = world.state;
  ctx.fillStyle = 'rgba(10,12,20,0.92)';
  ctx.fillRect(480, 140, 320, 480);
  ctx.strokeStyle = '#ffd23c'; ctx.lineWidth = 2; ctx.strokeRect(480, 140, 320, 480);
  ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('🎒 BACKPACK', 492, 164);
  let y = 186;
  const ids = Object.keys(s.inv).filter((id) => s.inv[id] > 0);
  for (const id of ids) {
    const it = ITEMS[id];
    ctx.fillStyle = '#fff'; ctx.font = '13px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(`${it.icon} ${it.name}`, 492, y);
    ctx.textAlign = 'right'; ctx.fillStyle = '#ffd76a';
    ctx.fillText(`×${s.inv[id]}`, 788, y);
    y += 20;
  }
  ctx.fillStyle = '#aaa'; ctx.font = '11px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('E eats food · click a weapon to equip it', 492, 606);
}
