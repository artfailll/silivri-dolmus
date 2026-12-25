# DEV=1: ölçüm için sıkıştırmadan derler
if [ -n "$DEV" ]; then A=--keep-names; else A=--minify; fi
npx esbuild src/main.js --bundle $A --target=es2021 --outfile=web/game.js --log-level=warning &&
npx esbuild src/worker.js --bundle $A --target=es2021 --outfile=web/worker.js --log-level=warning
