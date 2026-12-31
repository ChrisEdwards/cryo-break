# CRYO-BREAK

[![CRYO-BREAK: the Scatter-Blaster in a frost-covered corridor beside the resident count display](docs/img/screenshot.jpg)](https://chrisedwards.github.io/cryo-break/)

**[▶ Play in your browser](https://chrisedwards.github.io/cryo-break/)**: https://chrisedwards.github.io/cryo-break/

A fast first-person shooter in the browser. You wake from a failed cryo-pod aboard the station Aegis-9, whose AI wants you back asleep, with a battered maintenance drone called SPARK for company. Freeze its robots until they turn brittle, then shatter them: that's a **Cryo-Break**. Every shot also warms the station, and HALCYON notices.

## The campaign

| Level | Interactive map | What happens |
| --- | --- | --- |
| 1 | **[Wake Cycle](https://chrisedwards.github.io/cryo-break/level-1-map.html)** | Break out of your pod, find the keycards, reach the Spire Lift. |
| 2 | **[Hydroponics](https://chrisedwards.github.io/cryo-break/level-2-redesign.html)** | A frozen farm. Turn two valves, win the fight, climb the pipe. |
| 3 | **[Foundry](https://chrisedwards.github.io/cryo-break/level-3-map.html)** | Eleven years cold. Light the arc furnace and survive what answers. *The map shows the coming redesign.* |

All three are playable from start to finish, with voiced dialogue, recorded music and sound, and secrets to find. Your weapons and ammo carry from one level to the next.

## Playing

Desktop Chrome, Edge or Firefox, with mouse and keyboard or a PS4 controller (DualShock 4). Headphones recommended.

The loading screen shows what is being downloaded and prepared. The first visit on Windows can spend a minute or more on "Compile shaders"; the browser keeps them for next time. If the game doesn't start, add `?safe` to the address for simpler lighting, and use "Copy load report" to say what happened.

`?q=medium` or `?q=low` lowers the quality. Field of view, brightness, sensitivity, volumes, render resolution, ambient occlusion, crosshair, subtitles and the rest are in **Settings**, saved in your browser.

### Keyboard and mouse

| Control | Action |
| --- | --- |
| WASD | Move |
| Space | Jump; walk into a ledge in mid-air to mantle it |
| Shift | Dash (2 charges, works in the air) |
| Left mouse | Fire or strike; hold with the Arc-Wrench to charge a freezing strike |
| F or right mouse | Focus: zoom in to read notes and labels. Hold it, or tap to keep it on; firing or being hit drops it |
| 1–5 / wheel | Switch weapon |
| E | Interact |
| Tab | Comms log |
| Esc | Pause |

### PS4 controller

Connect the DualShock 4 by USB or Bluetooth, focus the game and press a button. Use HTTPS or localhost in a browser that reports the standard gamepad layout. If audio is blocked, click the page once.

| Control | Action |
| --- | --- |
| Left / right stick | Move / look |
| R2 / L2 | Fire or strike / hold to focus (zoom in) and aim finely |
| ✕ / ○ | Jump / dash (also L3) |
| □ | Hold to interact |
| L1 / R1 | Previous / next weapon (△ also cycles forward) |
| R3 | Equip wrench |
| D-pad ↑ → ← ↓ | Pulse, Scatter, Lance, Nova |
| Touchpad click or Share | Hold for comms |
| Options | Pause / resume, from Settings too |

Hold R2 with the wrench and release when the ring closes to freeze. Hold ✕ to skip guided scenes. In menus the D-pad or left stick moves and changes a setting's value (hold for faster), ✕ selects, ○ goes back one step, L1 / R1 turn the Settings tabs and the right stick scrolls. The buttons are shown at the foot of the screen. Adjust stick speed, dead zone and Y inversion under Settings → Controls.

## Development

Built with TypeScript, [three.js](https://threejs.org/), [Rapier](https://rapier.rs/) and Web Audio, bundled by Vite. Needs Node 22.18 or newer.

```sh
npm install
npm run dev           # http://localhost:5173
```

| Command | What it does |
| --- | --- |
| `npm run typecheck` | Type-check |
| `npm test` | Unit and level tests (Vitest) |
| `npm run build` | Type-check and build into `dist/` |
| `npm run playtest` | Screenshot, walk or script the running game ([skill](.claude/skills/playtest/SKILL.md)) |
| `npm run showroom` | Look at a model up close on a turntable |
| `npm run listen` | Audition sounds that are waiting for approval |
| `npm run load-time` | Time a load |

Every push to `main` runs the tests, builds, and deploys to GitHub Pages.

### Dev addresses and console

`?dev` unlocks work-in-progress levels, `?level=<id>` (`wake-cycle`, `hydroponics`, `foundry`) starts there without touching your campaign save, and `?heat` graphs the station's heat.

In the browser console: `__cryo.load(id)` · `__cryo.give()` (weapons up to the Lance, and keycards) · `__cryo.god()` · `__cryo.teleport(zone)` · `__cryo.spawn('bulwark', x, y, z)` · `__cryo.freezeAll()` · `__cryo.killAll()` · `__cryo.state()` · `__cryo.gpu()`

### Layout

| Path | What |
| --- | --- |
| `src/levels/` | One folder per level: geometry, story beats and definition |
| `src/game/` | Level-agnostic play: player, weapons, enemies, effects, heat, dialogue |
| `src/render/` | Models, procedural materials, lighting, water, ice, foliage, post-processing |
| `src/audio/` | Recorded effects, voices and adaptive score (ElevenLabs), with synthesized fallbacks |
| `src/boot/` | Loading screen and load progress |
| `src/ui/` | HUD and settings; add a setting with one entry in `settings.ts` |
| `src/tuning.ts` | Gameplay numbers; hot-reloads under Vite |
| `scripts/` | Playtesting, level baking, and regenerating voices, music and sound from their briefs |

### Docs

| Read | For |
| --- | --- |
| [CONTEXT.md](CONTEXT.md) | Vocabulary and code rules; start here |
| [docs/DESIGN.md](docs/DESIGN.md) | The original design |
| [docs/STORY.md](docs/STORY.md) | The story (**spoilers**) |
| [docs/level-2/README.md](docs/level-2/README.md) | Level 2 |
| [docs/building-blocks.md](docs/building-blocks.md) | Reusable engine systems |
| [docs/DECISIONS.md](docs/DECISIONS.md) | Why things are the way they are (**spoilers**) |
| [TODO.md](TODO.md) | What's next |
