#!/bin/sh
# X11-сессия RustonOS alpha: openbox + Chromium в режиме kiosk с веб-оболочкой.
log=/tmp/rustonos-session.log
exec >"$log" 2>&1
echo "== RustonOS session $(date -u +%FT%TZ) DISPLAY=$DISPLAY =="

xset -dpms 2>/dev/null || true
xset s off 2>/dev/null || true
xset s noblank 2>/dev/null || true

openbox &
sleep 0.5

# Ждём, пока rustonos-web.service поднимет локальный HTTP-сервер оболочки.
i=0
while [ "$i" -lt 60 ]; do
  if python3 -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8080/', timeout=1)" >/dev/null 2>&1; then
    break
  fi
  i=$((i + 1))
  sleep 0.25
done
echo "web server check: i=$i"

export HOME=/home/ruston
mkdir -p "$HOME/.config/chromium"

# Если Chromium завершится, перезапускаем его в этой же X-сессии.
while true; do
  echo "launching chromium $(date -u +%FT%TZ)"
  chromium \
    --no-sandbox \
    --disable-gpu \
    --disable-dev-shm-usage \
    --disable-crash-reporter \
    --disable-breakpad \
    --no-first-run \
    --no-default-browser-check \
    --disable-infobars \
    --disable-session-crashed-bubble \
    --hide-crash-restore-bubble \
    --disable-translate \
    --disable-features=Translate,TranslateUI \
    --autoplay-policy=no-user-gesture-required \
    --password-store=basic \
    --mute-audio \
    --check-for-update-interval=31536000 \
    --lang=ru \
    --user-data-dir="$HOME/.config/chromium" \
    --kiosk \
    --app=http://127.0.0.1:8080/
  echo "chromium exited rc=$? $(date -u +%FT%TZ)"
  sleep 2
done
