// Items, the crafting chain and the buildings. The chain is the spine of the
// game: every tier needs the one before it, so gathering always leads somewhere.
export const ITEMS = {
  wood: { name: 'Wood', icon: '🪵', color: '#a9713f', desc: 'Felled timber. The start of everything.' },
  stone: { name: 'Stone', icon: '🪨', color: '#9aa0a8', desc: 'Hard grey stone for tools and walls.' },
  fiber: { name: 'Fiber', icon: '🌿', color: '#7dc383', desc: 'Tough plant fiber for rope and cloth.' },
  flint: { name: 'Flint', icon: '◈', color: '#5c5f66', desc: 'Sharp flint. Sparks fly from it.' },
  berry: { name: 'Berries', icon: '🫐', color: '#7a5fd0', desc: 'Sweet berries. Eat to restore hunger.' },
  mushroom: { name: 'Mushroom', icon: '🍄', color: '#d97b4f', desc: 'Cook it first — raw it bites back.' },
  ironOre: { name: 'Iron Ore', icon: '⛏', color: '#c98a5a', desc: 'Smelt it in a furnace into iron.' },
  coal: { name: 'Coal', icon: '⬢', color: '#33363b', desc: 'Fuel for the furnace, hot and black.' },
  rawMeat: { name: 'Raw Meat', icon: '🥩', color: '#d96a6a', desc: 'Cook it at a campfire before eating.' },
  cookedMeat: { name: 'Cooked Meat', icon: '🍖', color: '#b5763a', desc: 'Hearty meal. Restores 35 hunger.' },
  hide: { name: 'Hide', icon: '▣', color: '#c9a06a', desc: 'Tough animal hide for armour.' },
  ironIngot: { name: 'Iron Ingot', icon: '▬', color: '#b8c4d4', desc: 'Smelted iron. The second tier of tools.' },
  torch: { name: 'Torch', icon: '🔥', color: '#ff9a3c', desc: 'Light for the night. Hold it in hand.' },
  woodAxe: { name: 'Wooden Axe', icon: '🪓', color: '#a9713f', desc: 'Tier 1 axe. Chops trees, slowly.' },
  stoneAxe: { name: 'Stone Axe', icon: '🪓', color: '#8d929c', desc: 'Tier 2 axe. Chops twice as fast.' },
  ironAxe: { name: 'Iron Axe', icon: '🪓', color: '#c7d3e2', desc: 'Tier 3 axe. Fells trees in two swings.' },
  stonePick: { name: 'Stone Pickaxe', icon: '⛏', color: '#8d929c', desc: 'Tier 2 pick. Cracks stone and ore.' },
  ironPick: { name: 'Iron Pickaxe', icon: '⛏', color: '#c7d3e2', desc: 'Tier 3 pick. Ore yields double.' },
  spear: { name: 'Wooden Spear', icon: '➶', color: '#a9713f', desc: 'Long reach, light damage.' },
  bow: { name: 'Short Bow', icon: '🏹', color: '#a9713f', desc: 'Hunt from a distance. Needs arrows.' },
  arrow: { name: 'Arrow', icon: '➹', color: '#d8c9a3', desc: 'Ammo for the bow, crafted in fives.' },
  stoneSword: { name: 'Stone Sword', icon: '🗡', color: '#8d929c', desc: 'Tier 2 blade for wolves and wraiths.' },
  ironSword: { name: 'Iron Sword', icon: '🗡', color: '#c7d3e2', desc: 'Tier 3 blade. The night fears it.' },
  bandage: { name: 'Bandage', icon: '✚', color: '#e8e0cc', desc: 'Restores 30 health. Fiber and berries.' },
  hideArmor: { name: 'Hide Armour', icon: '🛡', color: '#c9a06a', desc: 'Halves damage taken. Worn, not carried.' },
};

// cost: {item: count}. station: null = by hand, 'workbench' | 'furnace' | 'campfire'.
export const RECIPES = [
  { id: 'torch', name: 'Torch', out: 'torch', n: 1, cost: { wood: 1, fiber: 1 }, station: null, tier: 1 },
  { id: 'woodAxe', name: 'Wooden Axe', out: 'woodAxe', n: 1, cost: { wood: 3, fiber: 1 }, station: null, tier: 1 },
  { id: 'spear', name: 'Wooden Spear', out: 'spear', n: 1, cost: { wood: 2, fiber: 2 }, station: null, tier: 1 },
  { id: 'bandage', name: 'Bandage', out: 'bandage', n: 1, cost: { fiber: 2, berry: 1 }, station: null, tier: 1 },
  { id: 'stoneAxe', name: 'Stone Axe', out: 'stoneAxe', n: 1, cost: { wood: 2, stone: 3, flint: 1 }, station: 'workbench', tier: 2 },
  { id: 'stonePick', name: 'Stone Pickaxe', out: 'stonePick', n: 1, cost: { wood: 2, stone: 3 }, station: 'workbench', tier: 2 },
  { id: 'stoneSword', name: 'Stone Sword', out: 'stoneSword', n: 1, cost: { wood: 1, stone: 4, flint: 1 }, station: 'workbench', tier: 2 },
  { id: 'bow', name: 'Short Bow', out: 'bow', n: 1, cost: { wood: 3, fiber: 3 }, station: 'workbench', tier: 2 },
  { id: 'arrow', name: 'Arrows ×5', out: 'arrow', n: 5, cost: { wood: 1, stone: 1, fiber: 1 }, station: 'workbench', tier: 2 },
  { id: 'hideArmor', name: 'Hide Armour', out: 'hideArmor', n: 1, cost: { hide: 4, fiber: 2 }, station: 'workbench', tier: 2 },
  { id: 'cookedMeat', name: 'Cooked Meat', out: 'cookedMeat', n: 1, cost: { rawMeat: 1 }, station: 'campfire', tier: 2 },
  { id: 'ironIngot', name: 'Iron Ingot', out: 'ironIngot', n: 1, cost: { ironOre: 2, coal: 1 }, station: 'furnace', tier: 3 },
  { id: 'ironAxe', name: 'Iron Axe', out: 'ironAxe', n: 1, cost: { ironIngot: 2, wood: 2 }, station: 'workbench', tier: 3 },
  { id: 'ironPick', name: 'Iron Pickaxe', out: 'ironPick', n: 1, cost: { ironIngot: 2, wood: 2 }, station: 'workbench', tier: 3 },
  { id: 'ironSword', name: 'Iron Sword', out: 'ironSword', n: 1, cost: { ironIngot: 3, wood: 1 }, station: 'workbench', tier: 3 },
];

// Buildings placed with the build menu (B). cost in raw materials.
export const BUILDINGS = [
  { id: 'campfire', name: 'Campfire', cost: { stone: 5, wood: 3 }, hp: 60, light: 190, desc: 'Warmth, light and cooking. The heart of a base.' },
  { id: 'workbench', name: 'Workbench', cost: { wood: 8, stone: 2 }, hp: 80, light: 0, desc: 'Unlocks tier 2 and tier 3 crafting.' },
  { id: 'furnace', name: 'Furnace', cost: { stone: 10, coal: 2 }, hp: 100, light: 120, desc: 'Smelts iron ore into ingots.' },
  { id: 'wall', name: 'Wood Wall', cost: { wood: 4 }, hp: 120, light: 0, desc: 'Blocks wolves and wraiths.' },
  { id: 'floor', name: 'Wood Floor', cost: { wood: 2 }, hp: 40, light: 0, desc: 'A dry floor for the camp.' },
  { id: 'chest', name: 'Storage Chest', cost: { wood: 6 }, hp: 60, light: 0, desc: 'Stores 12 extra stacks.' },
  { id: 'torchPost', name: 'Torch Post', cost: { wood: 2, fiber: 1 }, hp: 30, light: 130, desc: 'A standing torch that lights the night.' },
];

export const EAT = { berry: 12, mushroom: -8, cookedMeat: 35, rawMeat: 4 };
export const WEAPON = {
  woodAxe: { dmg: 8, rate: 0.42, reach: 62, gather: 1 },
  stoneAxe: { dmg: 12, rate: 0.38, reach: 66, gather: 2 },
  ironAxe: { dmg: 18, rate: 0.34, reach: 70, gather: 3 },
  stonePick: { dmg: 10, rate: 0.4, reach: 62, gather: 2, mine: 2 },
  ironPick: { dmg: 16, rate: 0.36, reach: 66, gather: 3, mine: 3 },
  spear: { dmg: 10, rate: 0.5, reach: 92, gather: 1 },
  bow: { dmg: 16, rate: 0.7, reach: 320, gather: 0, ranged: true },
  stoneSword: { dmg: 16, rate: 0.32, reach: 70, gather: 0 },
  ironSword: { dmg: 26, rate: 0.28, reach: 74, gather: 0 },
};
