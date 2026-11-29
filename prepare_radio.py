"""Download the licensed songs used by the OWEDRIVE radio."""
from html import unescape
from pathlib import Path
import re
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


def end_of_the_road_url():
    page = unescape(download(END_PAGE, 'text/html').decode()).replace(r'\/', '/')
    candidates = re.findall(r"""https?://(?:files\.)?freemusicarchive\.org/[^"'<>\s]+?\.mp3""", page)
    for candidate in candidates:
        if re.search(r'end.{0,3}of.{0,3}the.{0,3}road', candidate, flags=re.I):
            return candidate
    if len(set(candidates)) == 1:
        return candidates[0]
    raise RuntimeError('Free Music Archive did not provide the End of the Road MP3.')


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
bundle('end-of-the-road.mp3', end_of_the_road_url, END_PAGE)
