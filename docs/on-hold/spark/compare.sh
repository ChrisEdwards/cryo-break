#!/bin/bash
# SPARK's look in six rooms: photographs the game, pastes SP4 in, writes playtest-out/spark-look/angled-sheet.jpg and
# angled-variants.jpg. Run from the repo: bash docs/on-hold/spark/compare.sh  (needs uv)
set -e
O=playtest-out/spark-look; S=docs/on-hold/spark; mkdir -p $O
shoot() { npm run -s playtest -- $1 --hud --size 1920x1080 --out $O/$1 -e "globalThis.LEVEL='$1';globalThis.SPOTS=$2" --run $S/capture.js; }
shoot wake-cycle '["at1","md1"]' & a=$!
shoot hydroponics '["pump-hall-entry","heart-balcony"]' & b=$!
shoot foundry-refit '["cf1","ig1"]' & c=$!
wait $a; wait $b; wait $c
uv run -q --no-project --with numpy --with pillow python $S/compare.py
