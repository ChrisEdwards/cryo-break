# On hold: a new look for SPARK

**Chris put this on hold on 2026-12-30. Nothing is in the game, and nothing here is approved to build.** Ask Chris before picking it up.

Pictures: [SP4](../../reference-images/spark/SP4.jpeg), the leading design (SP1 to SP3 beside it are the earlier shapes). [In six rooms](spark/in-six-rooms.jpg) and [its variants up close](spark/variants.jpg) are SP4 pasted into the game. Prompts: [spark-images.md](../prompts/spark-images.md).

## Why change him

- He is a glowing ball with one round eye and a pod each side, which is close to Portal's robots. Chris wants him unique.
- His green looks unreal because the whole shell glows (`buildSpark` in `src/render/props.ts`).
- His eye flickers on a timer when he talks (`game.ts`), not with his voice.

## What Chris asked for

- His voice as a waveform on a screen on his front, bending slightly up for a smile and down for a frown.
- A light built into him. A front and a back, so he turns round at times.
- Still green, so he never looks like an enemy, but a believable green.
- Not much bigger, if at all: he must not block the view or distract.
- SP1's test-instrument shape, made narrower. That became SP4.

## Where the design stands

- **Shape:** SP4, a battered portable oscilloscope. Nearly square, low handle, black rubber corners, folding arms, caged lamp on a swivel, one bare metal repair panel.
- **Size (Claude's suggestion):** 22 cm wide. At 1920×1080 that is about 135 pixels head-on, 115 turned; today's SPARK is about 210.
- **Paint (Claude's suggestion):** a fresher green than SP4's picture, with the dark screen and black corners kept, a thicker line and only a faint glow behind it.

## What the tests showed

- **Judge him turned, not head-on** (Chris spotted this). In his usual place he is about 40° off to the side, so you see his painted side. Pasted flat, he vanished into the walls and gave wrong answers about the paint.
- Turned, fresher green alone stood out in all six rooms. A glowing green screen merged with the green case. Cream corners gave an outline but made him busier.
- A narrower screen makes the line's bend read better. SP1's smile nearly vanished at 100 pixels wide.
- Not tested: him moving, lit by the room, or seen slightly from below as in the game.

## Ideas, none agreed

- He floats turned, and swings round to face you when he talks. In a fight he doesn't turn: a small light on his back pulses with his voice.
- He drifts closer for jokes and story moments, further aside and dimmer in fights.
- Flat line for deadpan, a spike when startled, a small ripple when thinking, too big a smile on *"You're absolutely right"*, a blinking cursor on *"Did you just prompt me?"*
- The line stutters when he lies about the coolant in the cold open, and runs steady in the Level 2 confession.
- A small copy of the line by his subtitles when he is out of view. In Level 8 it goes flat.
- The lamp droops when he is sad.

## If it is picked up

- **Test a new look the same way:** `bash docs/on-hold/spark/compare.sh` photographs six rooms in three levels and pastes the design in, turned and at true size. The paint variants and size are in `compare.py`; its outlines are traced from SP4's big picture, so a new picture needs new ones.
- `voiceLevel()` in `src/audio/index.ts` measures only the player's voice. SPARK's lines need the same tap in `voice-chain.ts`.
- His lens faces −Z in his own space, so `lookAt` points his back at the target. Check every `placeSpark` once he has a real front.
- Levels fake his light with separate lamps (`SPARK_LAMP`, `sparkLamp`, `cardLamp`, `pipeLamp`).
- Fitted to today's shape: his shadow (`T.shadows.spark` in `src/tuning.ts`), the dock's cradle (`heart-dock.ts`) and the hatch check (`scripts/playtests/lift-spark.js`).
