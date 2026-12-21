import test from 'node:test';
import assert from 'node:assert/strict';
import { createSeededRng, evaluateCoreSecure, computeFinalGrade, stepEntities, ROLES } from '../engine/gameCore.js';

test('Seeded RNG generates deterministic booth challenge sequences', () => {
  const a = createSeededRng(2026);
  const b = createSeededRng(2026);
  assert.deepEqual([a(), a(), a()], [b(), b(), b()]);
});

test('Aegis Core clutch evaluator rewards late-window secures and rejects premature locks', () => {
  const early = evaluateCoreSecure({ coreHp: 640 });
  assert.equal(early.secured, false);
  assert.equal(early.quality, 'TOO_EARLY');

  const perfect = evaluateCoreSecure({ coreHp: 45, roleMultiplier: ROLES.tactician.clutchMultiplier });
  assert.equal(perfect.secured, true);
  assert.equal(perfect.quality, 'PERFECT CLUTCH');
  assert.equal(perfect.bonus, Math.round(850 * 1.25));
});

test('Cloud Veil slow field reduces enemy drone movement speed to 38%', () => {
  const baseState = {
    player: { x: 400, y: 270 },
    bullets: [{ x: 100, y: 100, vx: 200, vy: 0 }],
    drones: [{ x: 200, y: 270, speed: 100 }],
    cloud: { x: 210, y: 270, radius: 100 },
  };
  const next = stepEntities(baseState, 1.0);
  assert.equal(next.drones[0].slowed, true);
  assert.ok(Math.abs(next.drones[0].x - 238) < 0.01);
  assert.equal(next.bullets[0].x, 300);
});

test('Final arcade rank grader awards S-rank for high-score clutch runs', () => {
  const s = computeFinalGrade({ score: 4800, coresSecured: 3, shotsFired: 50, shotsHit: 40, damageTaken: 1 });
  assert.equal(s.rank, 'S');
  assert.equal(s.accuracyPct, 80);
  assert.equal(s.badge, 'PRO BOOTH MVP');
});
