#!/bin/sh
# Fallback dev build (no Vite needed): bundles with Bun into $1 (default dist-bun)
OUT=${1:-dist-bun}
mkdir -p $OUT && bun build src/main.ts --outdir $OUT --target browser --minify-syntax && { [ -d public ] && cp -R public/. $OUT/ || true; } && sed 's#/src/main.ts#/main.js#' index.html > $OUT/index.html
