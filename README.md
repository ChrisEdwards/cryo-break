# CRYO-BREAK

[![CRYO-BREAK: the Scatter-Blaster in a frost-covered corridor beside the resident count display](docs/img/screenshot.jpg)](https://chrisedwards.github.io/cryo-break/)

**[▶ Play in your browser](https://chrisedwards.github.io/cryo-break/)**: https://chrisedwards.github.io/cryo-break/

Desktop Chrome, Edge or Firefox, with mouse and keyboard or a USB DualShock 4. Headphones recommended.

The first visit on Windows can spend a minute or more on "Compile shaders"; the browser keeps them for next time. If the game doesn't start, add `?safe` to the address for simpler lighting, and use "Copy load report" to say what happened.

Browser FPS: industrial hard sci-fi, heavy destruction, freeze-then-shatter combat. Level 1 "WAKE CYCLE" is playable start to finish. Design: [`docs/DESIGN.md`](docs/DESIGN.md).

## Run

```sh
npm install           # needs typescript, vite, vitest, @types/three (devDependencies)
npm run dev           # http://localhost:5173
```

No Vite? Bun fallback: `./build.sh && cd dist-bun && python3 -m http.server 5199`.

`?q=medium` / `?q=low` lowers quality (halves AO, or drops it). Everything else (FOV, brightness, sensitivity, volumes, render scale, AO, crosshair, subtitles…) is in **Settings**, saved to localStorage; add a setting with one entry in `src/ui/settings.ts`.

## Controls

WASD move · Space jump · Shift dash (2 charges, works in air) · Mouse fire · Hold fire with the Arc-Wrench to charge a freezing strike · 1–5 / wheel switch · E interact · Tab comms · Esc pause

**PS4 controller** — Connect the DualShock 4 with a USB data cable, focus the game and press a button. Use HTTPS or localhost in a browser that reports the standard gamepad layout. If audio is blocked, click the page once.

| Control | Action |
| --- | --- |
| Left / right stick | Move / look |
| R2 / L2 | Fire or strike / hold for precision aim |
| ✕ / ○ | Jump / dash (also L3) |
| □ | Hold to interact |
| L1 / R1 | Previous / next weapon (△ also cycles forward) |
| R3 | Equip wrench |
| D-pad ↑ → ← ↓ | Pulse, Scatter, Lance, Nova |
| Touchpad click or Share | Hold for comms |
| Options | Pause / resume |

Hold R2 with the wrench and release when the ring closes to freeze. Hold ✕ to skip guided scenes. In menus use the D-pad or left stick, ✕ to select and ○ to go back. Adjust stick speed, dead zone and Y inversion under Settings → Controls. Walk into ledges mid-air to mantle.

## Layout

| Path | What |
|---|---|
| `src/tuning.ts` | Every gameplay number. Hot-reloads under Vite. |
| `src/game/level.ts` | Level DSL + Level 1 layout (zones A–G, waves, secrets) |
| `src/game/game.ts` | Orchestrator: entities, director/waves, story beats, Cryo-Break, chain |
| `src/game/player.ts` | Movement (Rapier character controller), dash, mantle, grav-lifts |
| `src/game/weapons.ts` | Procedural viewmodels, firing, recoil springs, casings |
| `src/game/enemies.ts` | Wasp, Bulwark, Strider, Bulwark Prime |
| `src/game/fx.ts` | Particles, sparks, physical debris, decals, light pool, shake |
| `src/render/` | Post-processing (AO, bloom, AgX), procedural PBR materials |
| `src/audio/` | Recorded SFX, voices and adaptive score (ElevenLabs), with synthesized fallbacks |
| `scripts/` | `voices.ts`, `music.ts`, `sfx.ts`: regenerate recorded audio from the briefs beside them |

## Debug API (browser console)

`__cryo.give()` all weapons + cards · `__cryo.god()` · `__cryo.teleport('A'..'G')` · `__cryo.spawn('bulwark', x, y, z)` · `__cryo.freezeAll()` · `__cryo.killAll()` · `__cryo.state()`
