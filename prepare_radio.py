"""Download the licensed songs used by the OWEDRIVE radio."""
from html import unescape
from pathlib import Path
import re
import shutil
from urllib.parse import unquote, urlsplit
from urllib.request import Request, urlopen

OUTPUT = Path('web/music')
LEGACY_PAGE = 'https://ccmixter.org/files/BOCrew/69726'
LEGACY_MP3 = 'https://ccmixter.org/content/BOCrew/BOCrew_-_Leave_a_Legacy_Feat_Poor_Legacy.mp3'
END_PAGE = 'https://freemusicarchive.org/music/anthem-of-rain/freedom/end-of-the-road/'


def download(url, accept, referer=None):
    headers = {'User-Agent': 'OWEDRIVE music asset build', 'Accept': accept}
    if referer:
        headers['Referer'] = referer
    with urlopen(Request(url, headers=headers), timeout=30) as response:
        return response.read()


def fma_mp3_url(track_page, title):
    page = unescape(download(track_page, 'text/html').decode()).replace(r'\/', '/')
    candidates = re.findall(r"""https?://(?:files\.)?freemusicarchive\.org/[^"'<>\s]+?\.mp3""", page)
    # The archive embeds URLs with human-readable filenames alongside player metadata.
    normalized_title = re.sub(r'[^a-z0-9]', '', title.lower())
    for candidate in candidates:
        filename = Path(unquote(urlsplit(candidate).path)).stem
        if normalized_title in re.sub(r'[^a-z0-9]', '', filename.lower()):
            return candidate
    direct = set(candidate for candidate in candidates if urlsplit(candidate).netloc == 'files.freemusicarchive.org' and not urlsplit(candidate).query)
    if len(direct) == 1:
        return direct.pop()
    if len(set(candidates)) == 1:
        return candidates[0]
    raise RuntimeError(f'Free Music Archive did not provide an MP3 for {title}.')


def bundle(filename, url, page):
    target = OUTPUT / filename
    if target.is_file():
        return
    track = download(url(), 'audio/mpeg,*/*', page)
    if len(track) < 100_000 or not (track.startswith(b'ID3') or (track[0] == 255 and track[1] & 224 == 224)):
        raise RuntimeError(f'The source returned an invalid MP3 for {filename}.')
    OUTPUT.mkdir(parents=True, exist_ok=True)
    temporary = target.with_suffix('.tmp')
    temporary.write_bytes(track)
    temporary.replace(target)
    print(f'Bundled {filename} ({len(track):,} bytes)')


bundle('leave-a-legacy.mp3', lambda: LEGACY_MP3, LEGACY_PAGE)
fma_tracks = [
    ('end-of-the-road', 'End of the Road', END_PAGE),
    ('low', "Low", 'https://freemusicarchive.org/music/tiga-maine/single/low-ft-mseventy-deetee-1/'),
    ('storm-surge', "Storm Surge", 'https://freemusicarchive.org/index.php/music/lemon-knife/songs-about-water-and-death/storm-surge/'),
    ('no-im-running', "No, I’m Running", 'https://freemusicarchive.org/music/gagmesharkoff/single/no-im-running/'),
    ('red-flag', "Red Flag", 'https://freemusicarchive.org/music/gagmesharkoff/single/red-flag/'),
    ('silent-grey', 'Silent Grey', 'https://freemusicarchive.org/music/amarent/free-soft-pop/silent-grey/'),
    ('disappointment-room', 'Disappointment Room', 'https://freemusicarchive.org/music/sam-pablo/single/disappointment-room/'),
    ('thats-on-you', 'That’s On You', 'https://freemusicarchive.org/music/gagmesharkoff/single/thats-on-you/'),
    ('made-it-out-alive', 'Made It Out Alive', 'https://freemusicarchive.org/index.php/music/lemon-knife/songs-about-water-and-death/made-it-out-alive/'),
    ('extremely-bizarre-love-triangle', 'Extremely Bizarre Love Triangle', 'https://freemusicarchive.org/music/lemon-knife/ignite/extremely-bizarre-love-triangle/'),
]
for slug, title, page in fma_tracks:
    bundle(f'{slug}.mp3', lambda: fma_mp3_url(page, title), page)

# More CC BY songs with English vocals from ccMixter: hip-hop, rock, heavy metal.
CCMIXTER_TRACKS = [
    ('rich.mp3', 'https://ccmixter.org/content/hansatom/hansatom_-_Rich.mp3', 'https://ccmixter.org/files/hansatom/32556'),
    ('tiny-spaceships.mp3', 'https://ccmixter.org/content/hansatom/hansatom_-_Tiny_Spaceships_1.mp3', 'https://ccmixter.org/files/hansatom/60364'),
    ('give-it-up.mp3', 'https://ccmixter.org/content/djlang59/djlang59_-_Give_It_Up-Urban_Mix.mp3', 'https://ccmixter.org/files/djlang59/31698'),
    ('singularity.mp3', 'https://ccmixter.org/content/JeffSpeed68/JeffSpeed68_-_Singularity_1.mp3', 'https://ccmixter.org/files/JeffSpeed68/57573'),
    ('city-life.mp3', 'https://ccmixter.org/content/zep_hurme/zep_hurme_-_City_Life.mp3', 'https://ccmixter.org/files/zep_hurme/47229'),
    ('hard-wired-born-blind.mp3', 'https://ccmixter.org/content/JeffSpeed68/JeffSpeed68_-_Hard_Wired_Born_Blind.mp3', 'https://ccmixter.org/files/JeffSpeed68/56449'),
    # Spanish rap / latin urban
    ('me-robo-el-show.mp3', 'https://ccmixter.org/content/Coruscate/Coruscate_-_Me_Robo_El_Show_Ft._Farina.mp3', 'https://ccmixter.org/files/Coruscate/34925'),
    ('sacudete.mp3', 'https://ccmixter.org/content/yuyomc/yuyomc_-_SACUDETE.mp3', 'https://ccmixter.org/files/yuyomc/3428'),
    ('suenos-perdidos.mp3', 'https://ccmixter.org/content/Coruscate/Coruscate_-_Sue_os_perdidos_Ft_Sanchez_Band.mp3', 'https://ccmixter.org/files/Coruscate/34787'),
    ('sola-solita.mp3', 'https://ccmixter.org/content/Coruscate/Coruscate_-_Sola_Solita.mp3', 'https://ccmixter.org/files/Coruscate/40709'),
]
for filename, mp3, page in CCMIXTER_TRACKS:
    bundle(filename, lambda mp3=mp3: mp3, page)

# ASPHALT ROCK 99.1: guitar rock with vocals from ccMixter (CC BY 3.0).
for filename, mp3, page in [
    ('come-home.mp3', 'https://ccmixter.org/content/AlexBeroza/AlexBeroza_-_Come_Home_2.mp3', 'https://ccmixter.org/files/AlexBeroza/46603'),
    ('where-you-are-now.mp3', 'https://ccmixter.org/content/hansatom/hansatom_-_Where_you_are_now.mp3', 'https://ccmixter.org/files/hansatom/42021'),
    ('numbers.mp3', 'https://ccmixter.org/content/salvatoreJ/salvatoreJ_-_Numbers_16.mp3', 'https://ccmixter.org/files/salvatoreJ/63285'),
    ('world-we-wanted.mp3', 'https://ccmixter.org/content/dtchris/dtchris_-_This_Is_The_World_We_Wanted_-_DT_Chris.mp3', 'https://ccmixter.org/files/dtchris/57263'),
    ('could-be.mp3', 'https://ccmixter.org/content/BABADI/BABADI_-_Could_Be_BABADI_Remix_.mp3', 'https://ccmixter.org/files/BABADI/51563'),
    ('remixin-blues.mp3', 'https://ccmixter.org/content/JeffSpeed68/JeffSpeed68_-_The_Remixin_Blues.mp3', 'https://ccmixter.org/files/JeffSpeed68/50600'),
]:
    bundle(filename, lambda mp3=mp3: mp3, page)

# CLASSIC OVERDRIVE 88.8: rock and metal takes on classical music.
bundle('quasi-una-fantasia.mp3', lambda: 'https://ccmixter.org/content/KarLos/KarLos_-_Quasi_una_fantasia.mp3', 'https://ccmixter.org/files/KarLos/58249')
for slug, title, page in [
    ('mountain-king', 'In the Hall of the Mountain King', 'https://freemusicarchive.org/music/mark-wilson-x/single/in-the-hall-of-the-mountain-king/'),
    ('night-on-bald-mountain', 'Night on Bald Mountain', 'https://freemusicarchive.org/music/john-lopker/spaceship-earth/night-on-bald-mountain/'),
    ('toccata-and-fugue', 'Toccata and Fugue in D Minor', 'https://freemusicarchive.org/music/Kevin_MacLeod/Classical_Sampler/Toccata_and_Fugue_in_D_Minor/'),
]:
    bundle(f'{slug}.mp3', lambda page=page, title=title: fma_mp3_url(page, title), page)

# Original OWEDRIVE songs are stored in the repository and copied as they are.
for original in sorted(Path('audio/originals').glob('*.mp3')):
    target = OUTPUT / original.name
    if not target.is_file() or target.stat().st_size != original.stat().st_size:
        OUTPUT.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(original, target)
        print(f'Bundled original {original.name}')
