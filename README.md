# Verity Ballet Studio Tycoon

A cozy isometric idle builder about running Verity Ballet (2173 W Main St, Lowell, MI). Build up the
studio spot by spot, register dancers, schedule classes with the real Verity faculty, rehearse and
put on in-studio shows, deck out the teacher lounge, and explore the surreal costume-storage maze.

**Play:** https://nptrulock.github.io/verity-studio-tycoon/ (best in landscape on iPad or desktop)

- Static HTML/JS + canvas, no build step, no dependencies, works offline (service worker), saves to localStorage.
- No ads, no purchases, no energy timers. Glitter is a free, earned currency only.
- All dancers are made-up characters. Teachers are the real Verity faculty (photos from verityballet.com).
- Music is an original synthesized waltz. No recorded or copyrighted score.

## Dev
```
python3 -m http.server 8797          # serve
python3 tools/build_sw.py            # stamp version.js + sw.js after any change
python3 tools/test.py [base_url]     # headless Playwright checks (Chrome iPad / iPhone / portrait)
```

## Swapping the map
Everything spatial lives in `js/layout.js` (rooms incl. L-shapes, walls, doors, windows, walk graph,
item positions, seats, queue spots, the W Main St front strip, the storefront sign config and the
1 Peter 4:10 mural config). It follows sheet A101.2 (1 tile = 3 ft, x = rear to storefront,
y = right neighbor wall to left neighbor wall). Edit or replace that file, then run `tools/build_sw.py`.
