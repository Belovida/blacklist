"""Pack web/index.html + textures + car models into one offline file: web/owedrive-offline.html"""
import base64, glob, json, os
assets = {}
for f in sorted(glob.glob('web/tex/*.jpg')):
    assets['tex/' + os.path.basename(f)] = 'data:image/jpeg;base64,' + base64.b64encode(open(f, 'rb').read()).decode()
for f in sorted(glob.glob('web/cars/*.b64.txt')):
    assets['cars/' + os.path.basename(f)] = open(f).read().strip()
html = open('web/index.html').read()
tag = '<script>window.__ASSETS=' + json.dumps(assets) + ';</script>'
i = html.index('<script')
open('web/owedrive-offline.html', 'w').write(html[:i] + tag + html[i:])
print(round(os.path.getsize('web/owedrive-offline.html') / 1e6, 1), 'MB')
