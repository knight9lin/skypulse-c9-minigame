import { ARENA, ROLES, createSeededRng, evaluateCoreSecure, computeFinalGrade, stepEntities } from './engine/gameCore.js';
import { createSoundEngine } from './engine/audio.js';

const LB_KEY = 'skypulse_booth_lb_v1';
const sfx = createSoundEngine();
const $ = (id) => document.getElementById(id);
const canvas = $('arenaCanvas');
const ctx = canvas.getContext('2d');

const defaultLb = [
  { tag: 'SKYPRO', role: 'Tactician', score: 4920, rank: 'S' },
  { tag: 'C9PULSE', role: 'Striker', score: 3840, rank: 'A' },
  { tag: 'JUNIE', role: 'Vanguard', score: 3110, rank: 'A' },
  { tag: 'BOOTH04', role: 'Striker', score: 2150, rank: 'B' },
];

function loadLb() {
  try {
    const d = JSON.parse(localStorage.getItem(LB_KEY) || 'null');
    return Array.isArray(d) && d.length ? d : defaultLb;
  } catch { return defaultLb; }
}

const g = {
  running: false,
  roleId: 'tactician',
  seed: 20261221,
  rng: createSeededRng(20261221),
  timeLeft: ARENA.roundSeconds,
  score: 0,
  combo: 1,
  shield: 3,
  shotsFired: 0,
  shotsHit: 0,
  coresSecured: 0,
  damageTaken: 0,
  player: { x: 480, y: 270, vx: 0, vy: 0, invulnUntil: 0 },
  mouse: { x: 640, y: 270, down: false },
  keys: {},
  bullets: [],
  drones: [],
  particles: [],
  cloud: null,
  core: null,
  nextFireAt: 0,
  nextDashAt: 0,
  nextCloudAt: 0,
  nextDroneAt: 0,
  nextCoreAt: 0,
  lastFrame: 0,
  lb: loadLb(),
  lastGrade: null,
};

function feed(line) {
  const el = $('feedBox');
  const stamp = `${Math.max(0, ARENA.roundSeconds - g.timeLeft).toFixed(1)}s`;
  el.textContent = `[${stamp}] ${line}\n` + el.textContent.split('\n').slice(0, 14).join('\n');
}

function renderRoles() {
  $('roleRow').innerHTML = Object.values(ROLES).map(r => `
    <button class="role-btn ${r.id === g.roleId ? 'active' : ''}" data-role="${r.id}" type="button">
      <strong>${r.name}</strong>
      <span>${r.tagline}</span>
    </button>
  `).join('');
  $('roleRow').querySelectorAll('.role-btn').forEach(b => {
    b.addEventListener('click', () => { g.roleId = b.dataset.role; renderRoles(); });
  });
}

function renderLb() {
  $('lbList').innerHTML = g.lb.slice(0, 6).map((row, idx) => `
    <div class="lb-row">
      <span>#${idx + 1} <strong>${row.tag}</strong> <small style="color:var(--muted)">(${row.role})</small></span>
      <span class="pts">${row.score.toLocaleString()} · ${row.rank}</span>
    </div>
  `).join('');
}

function spawnParticles(x, y, color, count = 10) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 60 + Math.random() * 180;
    g.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.45, color });
  }
}

function startRound() {
  const role = ROLES[g.roleId];
  g.running = true;
  g.rng = createSeededRng(g.seed);
  g.timeLeft = ARENA.roundSeconds;
  g.score = 0; g.combo = 1;
  g.shield = 3 + (role.extraShield || 0);
  g.shotsFired = 0; g.shotsHit = 0; g.coresSecured = 0; g.damageTaken = 0;
  g.player = { x: ARENA.width / 2, y: ARENA.height / 2, vx: 0, vy: 0, invulnUntil: 0 };
  g.bullets = []; g.drones = []; g.particles = []; g.cloud = null; g.core = null;
  const now = performance.now();
  g.nextFireAt = now; g.nextDashAt = now; g.nextCloudAt = now;
  g.nextDroneAt = now + 450; g.nextCoreAt = now + 5500;
  g.lastFrame = now;
  $('startOverlay').classList.add('hidden');
  $('endOverlay').classList.add('hidden');
  $('feedBox').textContent = '';
  feed(`ROUND LIVE! Role: ${role.name}. Hold arena & lock Aegis Cores <=320 HP!`);
  requestAnimationFrame(loop);
}

function endRound() {
  g.running = false;
  g.lastGrade = computeFinalGrade({
    score: g.score,
    coresSecured: g.coresSecured,
    shotsFired: g.shotsFired,
    shotsHit: g.shotsHit,
    damageTaken: g.damageTaken,
  });
  $('endBadge').textContent = g.lastGrade.badge;
  $('endRank').textContent = g.lastGrade.rank;
  $('endScoreTitle').textContent = `${g.lastGrade.score.toLocaleString()} PTS`;
  $('endSummary').textContent = `Role: ${ROLES[g.roleId].name} · Secured ${g.coresSecured} Aegis Core(s) with ${g.lastGrade.accuracyPct}% bolt accuracy.`;
  $('endStats').innerHTML = `
    <div class="es-box"><strong>${g.coresSecured}</strong><span>Cores Secured</span></div>
    <div class="es-box"><strong>${g.lastGrade.accuracyPct}%</strong><span>Bolt Accuracy</span></div>
    <div class="es-box"><strong>${g.damageTaken}</strong><span>Hits Taken</span></div>
  `;
  $('endOverlay').classList.remove('hidden');
}

function triggerFire(now) {
  const role = ROLES[g.roleId];
  if (now < g.nextFireAt) return;
  g.nextFireAt = now + role.fireCooldownMs;
  const dx = g.mouse.x - g.player.x;
  const dy = g.mouse.y - g.player.y;
  const len = Math.hypot(dx, dy) || 1;
  g.bullets.push({ x: g.player.x, y: g.player.y, vx: (dx / len) * 680, vy: (dy / len) * 680 });
  g.shotsFired++;
  sfx.shoot();
}

function triggerCloud(now) {
  const role = ROLES[g.roleId];
  if (!g.running || now < g.nextCloudAt) return;
  g.nextCloudAt = now + 7000;
  g.cloud = { x: g.mouse.x, y: g.mouse.y, radius: role.cloudRadius, endsAt: now + 4200 };
  sfx.cloud();
  feed(`Cloud Veil deployed! Enemy flankers slowed 62%.`);
}

function triggerDash(now) {
  const role = ROLES[g.roleId];
  if (!g.running || now < g.nextDashAt) return;
  g.nextDashAt = now + role.dashCooldownMs;
  const dx = g.mouse.x - g.player.x;
  const dy = g.mouse.y - g.player.y;
  const len = Math.hypot(dx, dy) || 1;
  g.player.x = Math.max(24, Math.min(ARENA.width - 24, g.player.x + (dx / len) * 145));
  g.player.y = Math.max(24, Math.min(ARENA.height - 24, g.player.y + (dy / len) * 145));
  g.player.invulnUntil = now + 450;
  spawnParticles(g.player.x, g.player.y, '#38bdf8', 12);
  sfx.dash();
}

function triggerCoreLock() {
  if (!g.running || !g.core) return;
  const role = ROLES[g.roleId];
  const res = evaluateCoreSecure({ coreHp: g.core.hp, roleMultiplier: role.clutchMultiplier });
  if (res.secured) {
    g.score += res.bonus;
    g.coresSecured++;
    g.combo = Math.min(5, g.combo + 1);
    spawnParticles(g.core.x, g.core.y, '#fbbf24', 24);
    sfx.clutch();
    feed(res.msg);
    g.core = null;
  } else {
    g.combo = 1;
    sfx.miss();
    feed(res.msg);
  }
}

function update(dt, now) {
  const role = ROLES[g.roleId];
  g.timeLeft = Math.max(0, g.timeLeft - dt);
  if (g.timeLeft <= 0 || g.shield <= 0) { endRound(); return; }

  let mx = 0, my = 0;
  if (g.keys.KeyW || g.keys.ArrowUp) my -= 1;
  if (g.keys.KeyS || g.keys.ArrowDown) my += 1;
  if (g.keys.KeyA || g.keys.ArrowLeft) mx -= 1;
  if (g.keys.KeyD || g.keys.ArrowRight) mx += 1;
  const mlen = Math.hypot(mx, my) || 1;
  g.player.x = Math.max(22, Math.min(ARENA.width - 22, g.player.x + (mx / mlen) * role.moveSpeed * dt));
  g.player.y = Math.max(22, Math.min(ARENA.height - 22, g.player.y + (my / mlen) * role.moveSpeed * dt));

  if (g.mouse.down) triggerFire(now);
  if (g.cloud && now > g.cloud.endsAt) g.cloud = null;

  // Spawn drones from arena edges
  if (now >= g.nextDroneAt) {
    g.nextDroneAt = now + Math.max(420, 960 - (ARENA.roundSeconds - g.timeLeft) * 10);
    const edge = Math.floor(g.rng() * 4);
    const x = edge === 0 ? 15 : edge === 1 ? ARENA.width - 15 : g.rng() * ARENA.width;
    const y = edge === 2 ? 15 : edge === 3 ? ARENA.height - 15 : g.rng() * ARENA.height;
    g.drones.push({ x, y, hp: 2, speed: 95 + g.rng() * 55, r: 15, slowed: false });
  }

  // Spawn Aegis Core objective periodically
  if (!g.core && now >= g.nextCoreAt) {
    g.nextCoreAt = now + 11500;
    g.core = { x: 240 + g.rng() * 480, y: 140 + g.rng() * 260, hp: 1000, maxHp: 1000, drainPerSec: 175 };
    feed('AEGIS CORE SPAWNED! Hit SPACE when HP drops <= 320!');
  }
  if (g.core) {
    g.core.hp -= g.core.drainPerSec * dt;
    if (g.core.hp <= 0) {
      feed('Aegis Core expired! Stay sharp for next spawn.');
      sfx.miss();
      g.core = null;
    }
  }

  const stepped = stepEntities({ player: g.player, bullets: g.bullets, drones: g.drones, cloud: g.cloud }, dt);
  g.bullets = stepped.bullets;
  g.drones = stepped.drones;

  // Bullet collisions
  const remBullets = [];
  for (const b of g.bullets) {
    let hit = false;
    for (const d of g.drones) {
      if (d.hp > 0 && Math.hypot(b.x - d.x, b.y - d.y) < d.r + 6) {
        d.hp--;
        hit = true; g.shotsHit++;
        spawnParticles(b.x, b.y, '#38bdf8', 5);
        if (d.hp <= 0) {
          g.score += 110 * g.combo;
          g.combo = Math.min(5, g.combo + (g.shotsHit % 3 === 0 ? 1 : 0));
          spawnParticles(d.x, d.y, '#00aeef', 12);
          sfx.hit();
        }
        break;
      }
    }
    if (!hit && g.core && Math.hypot(b.x - g.core.x, b.y - g.core.y) < 34) {
      g.core.hp = Math.max(10, g.core.hp - 55);
      hit = true; g.shotsHit++;
      spawnParticles(b.x, b.y, '#fbbf24', 4);
    }
    if (!hit) remBullets.push(b);
  }
  g.bullets = remBullets;
  g.drones = g.drones.filter(d => d.hp > 0);

  // Player collisions
  for (const d of g.drones) {
    if (now > g.player.invulnUntil && Math.hypot(d.x - g.player.x, d.y - g.player.y) < d.r + 16) {
      d.hp = 0;
      g.shield--; g.damageTaken++; g.combo = 1;
      g.player.invulnUntil = now + 900;
      spawnParticles(g.player.x, g.player.y, '#fb7185', 16);
      sfx.miss();
      feed(`Shield hit! (${g.shield} remaining)`);
    }
  }
  g.drones = g.drones.filter(d => d.hp > 0);

  for (const p of g.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
  g.particles = g.particles.filter(p => p.life > 0);

  // HUD refresh
  $('hudScore').textContent = Math.round(g.score).toLocaleString();
  $('hudCombo').textContent = `x${g.combo}`;
  $('hudTime').textContent = `${g.timeLeft.toFixed(1)}s`;
  $('hudShield').textContent = String(g.shield);
  $('cdCloud').textContent = now < g.nextCloudAt ? `${((g.nextCloudAt - now) / 1000).toFixed(1)}s` : 'Ready';
  $('cdDash').textContent = now < g.nextDashAt ? `${((g.nextDashAt - now) / 1000).toFixed(1)}s` : 'Ready';
  $('cdCore').textContent = g.core ? (g.core.hp <= ARENA.clutchWindowHp ? 'LOCK NOW!' : `${Math.round(g.core.hp)} HP`) : 'Standby';
}

function draw(now) {
  ctx.fillStyle = '#060b14';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);

  // Tactical grid
  ctx.strokeStyle = 'rgba(56,189,248,0.08)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= ARENA.width; x += 60) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, ARENA.height); ctx.stroke(); }
  for (let y = 0; y <= ARENA.height; y += 60) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(ARENA.width, y); ctx.stroke(); }

  // Cloud Veil slow field
  if (g.cloud) {
    ctx.fillStyle = 'rgba(0, 174, 239, 0.17)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(g.cloud.x, g.cloud.y, g.cloud.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  // Aegis Core objective
  if (g.core) {
    const inClutch = g.core.hp <= ARENA.clutchWindowHp;
    ctx.fillStyle = inClutch ? 'rgba(251,191,36,0.28)' : 'rgba(56,189,248,0.16)';
    ctx.strokeStyle = inClutch ? '#fbbf24' : '#38bdf8';
    ctx.lineWidth = inClutch ? 4 : 2.5;
    ctx.beginPath(); ctx.arc(g.core.x, g.core.y, 34, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // HP bar
    const bw = 96;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(g.core.x - bw / 2, g.core.y - 52, bw, 10);
    ctx.fillStyle = inClutch ? '#fbbf24' : '#38bdf8';
    ctx.fillRect(g.core.x - bw / 2, g.core.y - 52, bw * (g.core.hp / g.core.maxHp), 10);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 12px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(inClutch ? `SPACE! ${Math.round(g.core.hp)} HP` : `AEGIS ${Math.round(g.core.hp)} HP`, g.core.x, g.core.y - 58);
  }

  // Drones
  for (const d of g.drones) {
    ctx.fillStyle = d.slowed ? '#38bdf8' : '#fb7185';
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();
  }

  // Bullets
  ctx.fillStyle = '#7dd3fc';
  for (const b of g.bullets) {
    ctx.beginPath(); ctx.arc(b.x, b.y, 4.5, 0, Math.PI * 2); ctx.fill();
  }

  // Player
  const inv = now < g.player.invulnUntil;
  ctx.fillStyle = inv ? '#fbbf24' : '#00aeef';
  ctx.beginPath(); ctx.arc(g.player.x, g.player.y, 16, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.stroke();

  // Aim reticle line
  ctx.strokeStyle = 'rgba(56,189,248,0.35)';
  ctx.setLineDash([5, 5]);
  ctx.beginPath(); ctx.moveTo(g.player.x, g.player.y); ctx.lineTo(g.mouse.x, g.mouse.y); ctx.stroke();
  ctx.setLineDash([]);

  // Particles
  for (const p of g.particles) {
    ctx.globalAlpha = Math.max(0, p.life * 2);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - 2.5, p.y - 2.5, 5, 5);
  }
  ctx.globalAlpha = 1;
}

function loop(now) {
  if (!g.running) return;
  const dt = Math.min(0.05, (now - g.lastFrame) / 1000);
  g.lastFrame = now;
  update(dt, now);
  draw(now);
  if (g.running) requestAnimationFrame(loop);
}

// Inputs
window.addEventListener('keydown', (e) => {
  g.keys[e.code] = true;
  if (e.code === 'KeyQ') triggerCloud(performance.now());
  if (e.code === 'KeyE') triggerDash(performance.now());
  if (e.code === 'Space') {
    e.preventDefault();
    if (!g.running && !$('startOverlay').classList.contains('hidden')) startRound();
    else triggerCoreLock();
  }
});
window.addEventListener('keyup', (e) => { g.keys[e.code] = false; });

canvas.addEventListener('mousemove', (e) => {
  const r = canvas.getBoundingClientRect();
  g.mouse.x = ((e.clientX - r.left) / r.width) * ARENA.width;
  g.mouse.y = ((e.clientY - r.top) / r.height) * ARENA.height;
});
canvas.addEventListener('mousedown', () => { g.mouse.down = true; if (g.running) triggerFire(performance.now()); });
window.addEventListener('mouseup', () => { g.mouse.down = false; });

$('startGameBtn').addEventListener('click', startRound);
$('rematchBtn').addEventListener('click', startRound);
$('muteBtn').addEventListener('click', () => {
  sfx.setMuted(!sfx.isMuted());
  $('muteBtn').textContent = sfx.isMuted() ? 'SFX: OFF' : 'SFX: ON';
});
$('saveScoreBtn').addEventListener('click', () => {
  if (!g.lastGrade) return;
  const tag = ($('pilotTag').value.trim().toUpperCase() || 'C9FAN').slice(0, 10);
  g.lb.push({ tag, role: ROLES[g.roleId].name.replace(/^(Sky|Cloud|Pulse) /, ''), score: g.lastGrade.score, rank: g.lastGrade.rank });
  g.lb.sort((a, b) => b.score - a.score);
  g.lb = g.lb.slice(0, 8);
  try { localStorage.setItem(LB_KEY, JSON.stringify(g.lb)); } catch {}
  renderLb();
  $('saveScoreBtn').textContent = 'Saved ✓';
});

renderRoles();
renderLb();

// Support ?demo=1 live action snapshot for judge gallery screenshots
if (new URLSearchParams(window.location.search).get('demo') === '1') {
  $('startOverlay').classList.add('hidden');
  g.score = 3420; g.combo = 4; g.timeLeft = 18.4; g.shield = 3;
  g.player = { x: 420, y: 310, invulnUntil: 0 };
  g.mouse = { x: 640, y: 210 };
  g.cloud = { x: 260, y: 210, radius: 145 };
  g.core = { x: 560, y: 235, hp: 215, maxHp: 1000 };
  g.drones = [
    { x: 230, y: 195, r: 15, slowed: true },
    { x: 295, y: 245, r: 15, slowed: true },
    { x: 740, y: 175, r: 15, slowed: false },
    { x: 780, y: 365, r: 15, slowed: false },
    { x: 620, y: 425, r: 15, slowed: false },
  ];
  g.bullets = [
    { x: 490, y: 280 }, { x: 535, y: 260 }, { x: 605, y: 225 },
  ];
  $('hudScore').textContent = '3,420';
  $('hudCombo').textContent = 'x4';
  $('hudTime').textContent = '18.4s';
  $('cdCore').textContent = 'LOCK NOW!';
  feed('PERFECT CLUTCH! Secured Aegis Core #1 at 88 HP (+1,063)');
  feed('Cloud Veil deployed! Enemy flankers slowed 62%.');
  draw(0);
} else {
  draw(0);
}
