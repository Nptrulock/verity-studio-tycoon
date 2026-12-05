#!/usr/bin/env python3
"""Stamp version.js + sw.js with a content hash of the core files (same pattern as Dog Dash)."""
import hashlib, os, json, glob
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CORE = ['index.html', 'css/style.css', 'js/layout.js', 'js/data.js', 'js/game.js', 'js/art.js', 'js/audio.js', 'js/maze.js', 'js/show.js', 'js/ui.js',
        'manifest.webmanifest', 'fonts/baloo2.woff2', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'] + sorted(os.path.relpath(p, R) for p in glob.glob(os.path.join(R, 'img', '*')))
h = hashlib.sha1()
for f in CORE: h.update(open(os.path.join(R, f), 'rb').read())
v = h.hexdigest()[:10]
open(os.path.join(R, 'version.js'), 'w').write(f"window.APP_BUILD='{v}';\n")
tpl = open(os.path.join(R, 'tools', 'sw.template.js')).read()
open(os.path.join(R, 'sw.js'), 'w').write(tpl.replace('__VERSION__', v).replace('__CORE__', json.dumps(['./', 'version.js'] + CORE)))
print('build', v)
