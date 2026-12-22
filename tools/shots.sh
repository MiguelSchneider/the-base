#!/bin/bash
# Makes the store screenshots android/store/phone-<lang>-<shot>.png (1920x1080) from tools/shots.html with headless Chrome.
# Needs the game served on localhost:8123 (see CLAUDE.md, "Running").
cd "$(dirname "$0")/.." || exit 1
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
for lang in en es; do
	for shot in menu build battle toon; do
		budget=3000; [ "$shot" = battle -o "$shot" = toon ] && budget=9400
		"$CHROME" --headless=new --hide-scrollbars --force-device-scale-factor=1 --window-size=1920,1080 --virtual-time-budget=$budget \
			--user-data-dir="$(mktemp -d)" --screenshot="$PWD/android/store/phone-$lang-$shot.png" \
			"http://127.0.0.1:8123/tools/shots.html?lang=$lang&shot=$shot" >/dev/null 2>&1
	done
done
ls -la android/store
