"""Pack the website and its media into web/owedrive-offline.html."""
import base64, glob, json, os
assets = {}
for f in sorted(glob.glob('web/tex/*.webp')):
    assets['tex/' + os.path.basename(f)] = 'data:image/webp;base64,' + base64.b64encode(open(f, 'rb').read()).decode()
for f in sorted(glob.glob('web/cars/*.b64.txt')):
    assets['cars/' + os.path.basename(f)] = open(f).read().strip()
import shutil, subprocess, tempfile
# The offline file carries every radio song, so it uses 64 kbps copies to stay well under 100 MB.
ffmpeg = shutil.which('ffmpeg')
for f in sorted(glob.glob('web/music/*.mp3')):
    data = open(f, 'rb').read()
    if ffmpeg:
        with tempfile.NamedTemporaryFile(suffix='.mp3') as tmp:
            if subprocess.run([ffmpeg, '-v', 'error', '-y', '-i', f, '-map', '0:a', '-b:a', '64k', tmp.name]).returncode == 0:
                data = open(tmp.name, 'rb').read()
    assets['music/' + os.path.basename(f)] = 'data:audio/mpeg;base64,' + base64.b64encode(data).decode()
html = open('web/index.html').read()
tag = '<script>window.__ASSETS=' + json.dumps(assets) + ';</script>'
i = html.index('<script')
open('web/owedrive-offline.html', 'w').write(html[:i] + tag + html[i:])
print(round(os.path.getsize('web/owedrive-offline.html') / 1e6, 1), 'MB')
