// Emberfall Vale — tuning constants. One place for every number the rules use,
// so a balance change never means hunting through the simulation.
export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 2600, height: 1900 };
export const DAY_LENGTH = 240; // seconds per full day/night cycle
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 16,
  speed: 165,
  sprintSpeed: 235,
  maxHealth: 100,
  maxHunger: 100,
  maxWarmth: 100,
  maxStamina: 100,
  swingRange: 62,
  swingArc: 1.9,
  swingCooldown: 0.38,
  pickupRadius: 34,
};

export const NEEDS = {
  hungerPerSecond: 0.55, // a full belly lasts about 3 minutes of play
  hungerDamagePerSecond: 3.0, // starving hurts
  coldPerSecondNight: 1.4,
  coldPerSecondRain: 2.2,
  coldPerSecondStorm: 3.2,
  warmthNearFirePerSecond: 9.0,
  fireWarmRadius: 170,
  healthRegenPerSecond: 1.6, // only while fed and warm
  staminaSprintPerSecond: 22,
  staminaRegenPerSecond: 14,
};

export const WEATHER = {
  // name, how long it lasts, warmth drain multiplier, visibility, rain intensity
  clear: { label: 'Clear', duration: [45, 90], cold: 0, fog: 0, rain: 0 },
  rain: { label: 'Rain', duration: [25, 50], cold: 1, fog: 0.25, rain: 0.7 },
  fog: { label: 'Fog', duration: [20, 40], cold: 0.3, fog: 0.8, rain: 0 },
  storm: { label: 'Storm', duration: [20, 35], cold: 1.6, fog: 0.45, rain: 1 },
};

// Daylight factor by hour of day (0..24): 1 at noon, 0 deep at night.
export function daylightAt(hour) {
  const t = (hour - 6) / 12; // 0 at 06:00, 1 at 18:00
  if (t <= 0 || t >= 1) return 0;
  return Math.sin(t * Math.PI);
}
export function isNight(hour) {
  return hour < 5.5 || hour >= 18.5;
}
export function hourLabel(hour) {
  const h = Math.floor(hour) % 24;
  const m = Math.floor((hour % 1) * 60);
  const ap = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${ap}`;
}
