set -e
npx esbuild src/game.js --bundle --minify --format=iife --target=es2019 --outfile=web/game.js --log-level=warning
python3 - <<'PY'
import base64,json
art={}
for k,f in [('race','art/s_race.jpg'),('garage','art/s_garage.jpg'),('emma','art/s_emma.jpg'),('oliver','art/s_oliver.jpg'),('tank','art/tank.jpg'),('diablo','art/diablo.jpg')]:
    art[k]='data:image/jpeg;base64,'+base64.b64encode(open(f,'rb').read()).decode()
for k in ('tuner','muscle'):
    art[k]='data:image/webp;base64,'+base64.b64encode(open(f'art/ui-{k}.webp','rb').read()).decode()
for k in ('crane','morgan','tankTalk','emmaRadio'):
    art[k]='data:image/webp;base64,'+base64.b64encode(open(f'art/dialogue-{k.lower()}.webp','rb').read()).decode()
html=open('src/index.html').read().replace('__UI_CSS__',open('src/ui.css').read())
js=open('web/game.js').read().replace('</script','<\\/script')
html=html.replace('__ART__',json.dumps(art)).replace('__JS__',js)
open('web/index.html','w').write(html)
print(len(html)//1024,'KB')
PY
python3 build_standalone.py
