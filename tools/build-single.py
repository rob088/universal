#!/usr/bin/env python3
"""Baut die Erde als EINE HTML-Datei (läuft auch per file://, ohne Server).
Aufruf:  python3 tools/build-single.py [Ausgabedatei]   (Standard: ../erde-single/erde-single.html)
Braucht esbuild (ESBUILD=Pfad oder npx)."""
import base64, json, os, re, subprocess, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(R), 'erde-single', 'erde-single.html')
os.makedirs(os.path.dirname(out), exist_ok=True)
tmp = os.path.join(os.path.dirname(out), '_build'); os.makedirs(tmp, exist_ok=True)
assets = {}
for f in sorted(os.listdir(os.path.join(R, 'models'))):
    if f.endswith(('.glb', '.png')):
        mime = 'model/gltf-binary' if f.endswith('.glb') else 'image/png'
        assets['./models/' + f] = f'data:{mime};base64,' + base64.b64encode(open(os.path.join(R, 'models', f), 'rb').read()).decode()
ages = json.load(open(os.path.join(R, 'ages.json')))
entry = os.path.join(tmp, 'entry.js')
open(os.path.join(tmp, 'assets.js'), 'w').write('window.__ASSETS=' + json.dumps(assets) + ';window.__AGES=' + json.dumps(ages, ensure_ascii=False) + ';\n')
open(entry, 'w').write('import "./assets.js";\nimport "' + os.path.join(R, 'src/main.js') + '";\n')
esb = os.environ.get('ESBUILD', 'npx -y esbuild@0.20.2').split()
subprocess.check_call(esb + [entry, '--bundle', '--format=iife', '--minify', '--target=es2020', '--legal-comments=none',
    '--alias:three=' + os.path.join(R, 'vendor/three.module.min.js'), '--outfile=' + os.path.join(tmp, 'bundle.js')])
b = open(os.path.join(tmp, 'bundle.js')).read().replace('</script', '<\\/script')
h = open(os.path.join(R, 'index.html')).read()
h = re.sub(r'<script type="importmap">.*?</script>\n', '', h)
h = re.sub(r'<link rel="(manifest|apple-touch-icon|modulepreload)"[^>]*>\n', '', h)
h = h.replace('<link rel="icon" type="image/png" href="./icons/icon-192.png">', '<link rel="icon" href="data:,">')
h = h.replace('href="./feedback.html"', 'href="#" onclick="return false"')
tag = '<script type="module" src="./main.js"></script>'
assert tag in h
h = h.replace(tag, '<script>' + b + '</script>')
open(out, 'w').write(h); print(out, len(h))
