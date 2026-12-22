# CRYO-BREAK

[![CRYO-BREAK: the Scatter-Blaster in a frost-covered corridor beside the resident count display](docs/img/screenshot.jpg)](https://chrisedwards.github.io/cryo-break/)

**[▶ Play in your browser](https://chrisedwards.github.io/cryo-break/)**: https://chrisedwards.github.io/cryo-break/

Desktop Chrome, Edge or Firefox, with mouse and keyboard. Headphones recommended.

Browser FPS: industrial hard sci-fi, heavy destruction, freeze-then-shatter combat. Level 1 "WAKE CYCLE" is playable start to finish. Design: [`docs/DESIGN.md`](docs/DESIGN.md).

## Run

```sh
npm install           # needs typescript, vite, vitest, @types/three (devDependencies)
npm run dev           # http://localhost:5173
```

No Vite? Bun fallback: `./build.sh && cd dist-bun && python3 -m http.server 5199`.

`?q=medium` / `?q=low` lowers quality (halves AO, or drops it). Everything else (FOV, brightness, sensitivity, volumes, render scale, AO, crosshair, subtitles…) is in **Settings**, saved to localStorage; add a setting with one entry in `src/ui/settings.ts`.

## Controls

WASD move · Space jump · Shift dash (2 charges, works in air) · Mouse fire · Hold fire with the Arc-Wrench to charge a freezing strike · 1–4 / wheel switch · Esc pause. Walk into ledges mid-air to mantle.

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
