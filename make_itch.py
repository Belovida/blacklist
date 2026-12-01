#!/usr/bin/env python3
"""Build the itch.io HTML5 upload: dist/owedrive-itch.zip (index.html at the root + cars/, tex/, music/).
Music is re-encoded to 112 kbps for faster loading in the browser; the repo keeps the originals."""
import os, subprocess, zipfile, shutil
ROOT = os.path.dirname(os.path.abspath(__file__)); WEB = os.path.join(ROOT, 'web'); DIST = os.path.join(ROOT, 'dist')
os.makedirs(os.path.join(DIST, 'music112'), exist_ok=True)
out = os.path.join(DIST, 'owedrive-itch.zip')
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
    z.write(os.path.join(WEB, 'index.html'), 'index.html')
    for f in sorted(os.listdir(os.path.join(WEB, 'cars'))): z.write(os.path.join(WEB, 'cars', f), 'cars/' + f)
    for f in sorted(os.listdir(os.path.join(WEB, 'tex'))):
        if f.endswith('.webp'): z.write(os.path.join(WEB, 'tex', f), 'tex/' + f)
    for f in sorted(os.listdir(os.path.join(WEB, 'music'))):
        src = os.path.join(WEB, 'music', f); dst = os.path.join(DIST, 'music112', f)
        if not os.path.exists(dst) or os.path.getmtime(dst) < os.path.getmtime(src):
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-map', '0:a', '-b:a', '112k', '-ar', '44100', dst], check=True)
        z.write(dst, 'music/' + f, zipfile.ZIP_STORED)
    z.write(os.path.join(ROOT, 'CREDITS.md'), 'CREDITS.md')
print(out, round(os.path.getsize(out) / 1e6, 1), 'MB')
