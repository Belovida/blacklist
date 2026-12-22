set -e
if [ "${OWD_UI_ONLY:-0}" != 1 ]; then python3 prepare_radio.py; fi
npx esbuild src/game.js --bundle --minify --format=iife --target=es2019 --outfile=web/game.js --log-level=warning
python3 - <<'PY'
import base64, json, re
from io import BytesIO
from PIL import Image
art={}
from audio.engine import sample
art['engine-wav']=sample()
for k,f in [('race','art/s_race.jpg'),('garage','art/s_garage.jpg'),('emma','art/s_emma.jpg'),('oliver','art/s_oliver.jpg'),('tank','art/tank.jpg'),('diablo','art/diablo.jpg')]:
    art[k]='data:image/jpeg;base64,'+base64.b64encode(open(f,'rb').read()).decode()
for k,f in [('p_crane','crane'),('p_morgan','morgan'),('p_tank','tanktalk'),('p_emma','emmaradio')]:
    art[k]='data:image/webp;base64,'+base64.b64encode(open(f'art/dialogue-{f}.webp','rb').read()).decode()
for k in ('tuner','muscle'):
    art[k]='data:image/webp;base64,'+base64.b64encode(open(f'art/ui-{k}.webp','rb').read()).decode()
# Compress the full-screen menu art once for both builds.
with Image.open('art/title-san-ardo.png') as source:
    image = BytesIO()
    source.convert('RGB').save(image, 'WEBP', quality=84, method=6)
    art['title'] = 'data:image/webp;base64,' + base64.b64encode(image.getvalue()).decode()

with Image.open('art/sa-sky.png') as im:
    im.convert('RGB').save('web/tex/sa-sky.webp','WEBP',quality=88)
# Only the active district fetches its horizon in the web build.
for key in ('downtown', 'port'):
    with Image.open(f'art/horizon-{key}.png') as source:
        panorama = source.convert('RGB')
        panorama.thumbnail((2048, 1024), Image.Resampling.LANCZOS)
        panorama.save(f'web/tex/horizon-{key}.webp', 'WEBP', quality=82, method=6)

# Each atlas cell becomes a separate compressed image for the web and offline builds.
atlases = {
    'sa-fronts': (('sa-vista','sa-plaza'),('sa-office','sa-motel')),
    'sun-places': (('roof',), ('workshop',)),
    'sun-story': (('envelope',), ('last-duel',)),
    'sun-rivals': (('tank',), ('diablo',)),
    'sun-early': (('rival9','rival8'),('rival7','rival6')),
    'sun-late': (('rival5','rival4'),('rival3','rival2')),
    'story': (('crane', None), ('launch', 'roadblock')),
    'scenes': (('morgan-station', 'morgan-port'), ('crane-arrest', 'ride-home')),

    'districts': (('downtown', 'port', 'hills'), ('highway', 'vista', 'finish')),
    'district-expansion': (('railyard', 'spillway', 'pier'),),
    'story-expansion': (('hayes-night', 'port-briefing'), ('meet-tank', 'vista-reveal')),
}
for name, rows in atlases.items():
    with Image.open(f'art/comic-{name}.png') as atlas:
        width, height = atlas.size
        for y, row in enumerate(rows):
            for x, key in enumerate(row):
                if key is None:
                    continue
                left, right = x * width // len(row), (x + 1) * width // len(row)
                top, bottom = y * height // len(rows), (y + 1) * height // len(rows)
                # Trim a narrow strip where panels meet.
                cell = atlas.crop((left + 3, top + 3, right - 3, bottom - 3)).convert('RGB')
                image = BytesIO()
                cell.save(image, 'WEBP', quality=83, method=6)
                art[key] = 'data:image/webp;base64,' + base64.b64encode(image.getvalue()).decode()

art['railyard']=art['sa-plaza']
art['spillway']=art['sa-motel']
art['meet-tank'] = art['tank']
game_source = open('src/game.js', encoding='utf-8').read()
district_source = game_source.split('const DISTRICTS = {', 1)[1].split('};', 1)[0]
required = set(re.findall(r"\bimg: '([^']+)'", game_source))
required.update(re.findall(r"\bid: '([^']+)'", district_source))
if missing := required - art.keys():
    raise ValueError(f'Missing story or district illustrations: {sorted(missing)}')

# Own typefaces travel inside the page: same look offline, on itch and on every phone.
faces=''
for family,style,weight,adjust,stem in (('OWE Display','italic','700 900','122%','display-italic'),('OWE Display','normal','700 900','122%','display'),('OWE Text','normal','400 800','106%','text')):
    for subset,span in (('cyrillic','U+0400-04FF,U+2116'),('latin','U+0000-03FF,U+1E00-1EFF,U+2000-206F,U+20A0-20CF,U+2122,U+2212')):
        data=base64.b64encode(open(f'art/fonts/{stem}-{subset}.woff2','rb').read()).decode()
        faces+=f"@font-face{{font-family:'{family}';font-style:{style};font-weight:{weight};font-display:block;size-adjust:{adjust};unicode-range:{span};src:url(data:font/woff2;base64,{data}) format('woff2')}}\n"
html=open('src/index.html').read().replace('__UI_CSS__',faces+open('src/ui.css').read()+open('src/screens.css').read())
js=open('web/game.js').read().replace('</script','<\\/script')
html=html.replace('__ART__',json.dumps(art)).replace('__JS__',js)
open('web/index.html','w').write(html)
print(len(html)//1024,'KB')
PY
if [ "${OWD_UI_ONLY:-0}" != 1 ]; then python3 build_standalone.py; fi
