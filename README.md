# SkyPulse — Cloud9 × JetBrains Event Booth Mini-Game

**Built for Cloud9 × JetBrains: Sky's The Limit Hackathon 2026 (Category: Event Mini-Game)**  
**Live Playable Booth Demo:** https://knight9lin.github.io/skypulse-c9-minigame/

## Designed for Live Esports Fan Booths
At live LCS/VCT events, fans wait in line for 45–60 second bursts of high-energy competition. **SkyPulse** delivers an instant-pickup, zero-install 60fps HTML5 Canvas reflex & objective-secure arcade game using **100% original IP, original artwork, and synthesized Web Audio**.

## Gameplay Loop (45-Second Rounds)
- **3 Playable Loadout Roles**: `Sky Striker` (rapid bolts), `Cloud Tactician` (wide Cloud Veil slow dome + 25% objective clutch bonus), and `Pulse Vanguard` (fast Jet Dash + bonus shield).
- **High-Stakes Objective Secure (`SPACE` — Aegis Lock)**: Periodic `Aegis Cores` spawn in the arena draining from `1000 HP` down to `0 HP`. Triggering `SPACE` inside the golden `<= 320 HP` clutch window rewards precision secures (`+450` to `+1,063` bonus points) while premature locks reset your combo!
- **Booth Kiosk Leaderboard & Daily Seed**: Deterministic seeded RNG (`createSeededRng`) keeps booth challenges fair across players, with an S/A/B/C rank summary and instant rematch button.

## JetBrains Tooling Workflow
Open this repository in **JetBrains WebStorm** (free for non-commercial / student use) or **IntelliJ IDEA / Rider**:
1. Run the built-in Node test runner configuration (`node --test tests/skypulse.test.mjs`).
2. Use WebStorm's built-in HTTP preview server (`index.html`) or `npx serve .` to live-test 60fps gameplay and debug physics/scoring in `engine/gameCore.js`.

## Run Locally & Verify Tests
```bash
node --test tests/skypulse.test.mjs
```
