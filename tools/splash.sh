#!/bin/bash
# Makes icons/splash/*.png from tools/splash.html with headless Chrome. Sizes: every iPad, both ways up, in pixels.
cd "$(dirname "$0")/.." || exit 1
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
for s in 1536x2048 2048x1536 1488x2266 2266x1488 1620x2160 2160x1620 1640x2360 2360x1640 1668x2224 2224x1668 1668x2388 2388x1668 1668x2420 2420x1668 2048x2732 2732x2048 2064x2752 2752x2064; do
	"$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 --window-size="${s/x/,}" --screenshot="$PWD/icons/splash/$s.png" "file://$PWD/tools/splash.html" >/dev/null 2>&1
done
ls -la icons/splash
