#!/bin/bash
# usage: scan.sh START END
d="$1"
while [[ "$d" < "$2" || "$d" == "$2" ]]; do
  f=/tmp/scan/$d.html
  if [ ! -s "$f" ]; then
    curl -sS -m 40 -A "Mozilla/5.0" -o "$f" "https://azbyka.ru/molitvoslov/posledovanie-ko-svyatomu-prichashheniyu.html?date=$d" || rm -f "$f"
    sleep 0.7
  fi
  d=$(date -I -d "$d + 1 day")
done
echo done
