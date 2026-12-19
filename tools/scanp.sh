#!/bin/bash
# usage: scanp.sh SLUG START END OUTDIR
mkdir -p "$4"; d="$2"
while [[ "$d" < "$3" || "$d" == "$3" ]]; do
  f="$4/$d.html"
  if [ ! -s "$f" ]; then
    curl -sS -m 40 -A "Mozilla/5.0" -o "$f" "https://azbyka.ru/molitvoslov/$1.html?date=$d" || rm -f "$f"
    sleep 0.6
  fi
  d=$(date -I -d "$d + 1 day")
done
