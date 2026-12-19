# Data tools

`prayers.js` is generated from azbyka.ru. Pipeline (paths in scripts point to /tmp):

1. Scan a full church year of each page with `?date=YYYY-MM-DD`: `scan.sh` (Communion), `scanp.sh SLUG START END DIR` (others).
2. `analyze.py` + `build_comm.py`: Communion rule modes and troparion tables (verified against every scanned day).
3. `build_all.py`: builds `prayers.js` (shared block pool, modes, hunks).
4. `test_comm.js`, `test_page.js`: check the app's date logic reproduces azbyka for every scanned day.

Skip `p.translate` (Russian translation). Pages have `section.type-male` / `section.type-female`.
