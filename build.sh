#!/bin/sh
# Only needed after a change in src/. Joins src/*.js and three.js into assets/js/site.js.
# Usage: ESBUILD=/path/to/esbuild THREE=/path/to/three/package sh build.sh
set -e
cd "$(dirname "$0")"
"${ESBUILD:-esbuild}" src/main.js --bundle --minify --format=esm --target=es2020 --alias:three/examples="${THREE:?folder of the three package}/examples" --alias:three="$THREE/build/three.module.js" --legal-comments=linked --outfile=assets/js/site.js
