# RustonOS alpha: автозапуск графической сессии при входе на tty1.
if [ -z "$DISPLAY" ] && [ "$(tty)" = "/dev/tty1" ]; then
  exec startx /opt/rustonos/session.sh -- :0 vt1 -keeptty -novtswitch -nolisten tcp
fi
