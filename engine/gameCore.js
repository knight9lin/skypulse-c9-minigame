// Deterministic core mechanics, seeded arena RNG, objective clutch evaluator, and scoring for SkyPulse
export const ARENA = { width: 960, height: 540, roundSeconds: 45, clutchWindowHp: 320 };

export const ROLES = {
  striker: {
    id: 'striker',
    name: 'Sky Striker',
    tagline: 'Rapid-fire bolts · Faster combo ramp',
    moveSpeed: 295,
    fireCooldownMs: 145,
    dashCooldownMs: 3200,
    cloudRadius: 110,
    clutchMultiplier: 1.0,
    accent: '#38bdf8',
  },
  tactician: {
    id: 'tactician',
    name: 'Cloud Tactician',
    tagline: 'Wide slow dome · +25% Objective Clutch bonus',
    moveSpeed: 270,
    fireCooldownMs: 185,
    dashCooldownMs: 3600,
    cloudRadius: 155,
    clutchMultiplier: 1.25,
    accent: '#0ea5e9',
  },
  vanguard: {
    id: 'vanguard',
    name: 'Pulse Vanguard',
    tagline: 'Ultra-fast Jet Dash · +1 Extra Shield',
    moveSpeed: 310,
    fireCooldownMs: 175,
    dashCooldownMs: 2200,
    cloudRadius: 120,
    clutchMultiplier: 1.1,
    extraShield: 1,
    accent: '#60a5fa',
  },
};

export function createSeededRng(seedNum = 20261221) {
  let s = (Number(seedNum) || 20261221) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function evaluateCoreSecure({ coreHp, maxHp = 1000, clutchWindowHp = ARENA.clutchWindowHp, roleMultiplier = 1.0 }) {
  if (coreHp <= 0) {
    return { secured: false, quality: 'MISSED_LATE', bonus: 0, msg: 'Core collapsed too early!' };
  }
  if (coreHp > clutchWindowHp) {
    return { secured: false, quality: 'TOO_EARLY', bonus: 0, msg: `Early Lock (${Math.round(coreHp)} HP > ${clutchWindowHp} HP window)!` };
  }
  const precision = 1 - coreHp / clutchWindowHp; // closer to 0 HP = tighter clutch!
  const raw = precision >= 0.72 ? 850 : precision >= 0.35 ? 620 : 450;
  const quality = precision >= 0.72 ? 'PERFECT CLUTCH' : precision >= 0.35 ? 'GREAT SECURE' : 'CLEAN SECURE';
  return {
    secured: true,
    quality,
    bonus: Math.round(raw * roleMultiplier),
    precisionPct: Math.round(precision * 100),
    msg: `${quality}! Secured at ${Math.round(coreHp)} HP (+${Math.round(raw * roleMultiplier)})`,
  };
}

export function computeFinalGrade({ score, coresSecured, shotsFired, shotsHit, damageTaken }) {
  const accuracyPct = shotsFired > 0 ? Math.round((shotsHit / shotsFired) * 100) : 0;
  let rank = 'C';
  if (score >= 4200 && coresSecured >= 2) rank = 'S';
  else if (score >= 2800 && coresSecured >= 1) rank = 'A';
  else if (score >= 1500) rank = 'B';
  return {
    rank,
    accuracyPct,
    score: Math.round(score),
    coresSecured,
    damageTaken,
    badge: rank === 'S' ? 'PRO BOOTH MVP' : rank === 'A' ? 'CLUTCH CHALLENGER' : rank === 'B' ? 'SKY CONTENDER' : 'ROOKIE PILOT',
  };
}

export function stepEntities(state, dtSec) {
  const nextBullets = [];
  for (const b of state.bullets) {
    const x = b.x + b.vx * dtSec;
    const y = b.y + b.vy * dtSec;
    if (x >= -10 && x <= ARENA.width + 10 && y >= -10 && y <= ARENA.height + 10) {
      nextBullets.push({ ...b, x, y });
    }
  }
  const nextDrones = state.drones.map(d => {
    const dx = state.player.x - d.x;
    const dy = state.player.y - d.y;
    const dist = Math.hypot(dx, dy) || 1;
    const slowed = state.cloud && Math.hypot(d.x - state.cloud.x, d.y - state.cloud.y) <= state.cloud.radius;
    const spd = d.speed * (slowed ? 0.38 : 1.0);
    return { ...d, x: d.x + (dx / dist) * spd * dtSec, y: d.y + (dy / dist) * spd * dtSec, slowed };
  });
  return { bullets: nextBullets, drones: nextDrones };
}
