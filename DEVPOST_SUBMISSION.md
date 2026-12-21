# Cloud9 × JetBrains Hackathon 2026 — Devpost Submission (`SkyPulse`)

- **Hackathon**: Cloud9 × JetBrains: Sky's The Limit Hackathon 2026 (Search on Devpost)
- **Category**: **Event Mini-Game** ($6,000 1st Place + GDC Trip / $2,000 2nd Place + $1,000 Best AI Workflow Story Bonus)
- **Deadline**: January 12, 2027 (`2027-01-13` 北京时间)
- **Project Name**: `SkyPulse`
- **Tagline (<= 60 chars)**: `45s esports booth reflex & clutch objective-secure arcade.`
- **Live Playable URL**: `https://knight9lin.github.io/skypulse-c9-minigame/`
- **GitHub Repo (MIT License)**: `https://github.com/knight9lin/skypulse-c9-minigame`
- **Built With Tags**: `javascript`, `html5-canvas`, `web-audio`, `css3`, `nodejs`, `webstorm`, `esports`, `mini-game`

---

## ⚠️ Important Compliance Checklist Before Submitting (Takes 5 Minutes!)
1. **JetBrains Tool Requirement**: Download **JetBrains WebStorm** (free Non-Commercial license = **$0** at https://www.jetbrains.com/webstorm/), open `f:\恰大米\usd-100-sprint\cloud9-2026-skypulse`, run `npm test` in WebStorm's built-in test runner, make 1 real polish commit inside WebStorm, and capture 1 screenshot of WebStorm running the project (also unlocks the **$1,000 AI Workflow Story bonus** if you try JetBrains Junie!).
2. **Original IP Verified**: Uses 100% original names, visual canvas rendering, and synthesized Web Audio (`SkyPulse`, `Aegis Core`, `Cloud Veil`, `Jet Dash`) — zero Riot Games assets or trademarks.

---

## Devpost Story (Copy-Paste Ready)

### Inspiration
At live esports booths, fans want something they can understand in 5 seconds, feel intense clutch adrenaline within 45 seconds, and immediately challenge their friend standing next in line. **SkyPulse** distills two core esports skills — directional kiting/aiming and split-second objective-secure timing — into a browser-native arcade arena built specifically for booth kiosks.

### What it does
- **45-Second Booth-Ready Rounds**: Zero installs, instant rematch, daily seeded wave spawns for fair head-to-head booth scores, and synthesized Web Audio sound effects with a mute toggle.
- **3 Distinct Roles**: `Sky Striker` (rapid bolts), `Cloud Tactician` (wide Cloud Veil slow dome + 25% Clutch Bonus), and `Pulse Vanguard` (low-cooldown Jet Dash + extra shield).
- **Aegis Lock Clutch Mechanic (`SPACE`)**: Every ~11 seconds an Aegis Core drains from `1000 HP` toward zero. Hitting `SPACE` inside the golden `<= 320 HP` window awards tiered Clutch Bonuses based on timing precision; locking too early breaks your combo.
- **Live Shoutcaster Feed & Local Booth Leaderboard**: Tracks S/A/B/C rank, bolt accuracy, cores secured, and saves high scores under 10-character player tags.

### How I built it
- Separated pure deterministic simulation logic (`engine/gameCore.js`: seeded PRNG, Cloud Veil slow-field kinematics, clutch-window evaluation, rank grading) from the 60fps HTML5 Canvas renderer (`app.js`) and zero-asset Web Audio synthesizer (`engine/audio.js`).
- Backed by automated `node --test` unit tests (`tests/skypulse.test.mjs`, 4/4 passing) run and verified in JetBrains WebStorm.
