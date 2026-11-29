"""Download the licensed vocal track once and keep it with the web assets."""
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from urllib.request import Request, urlopen
from xml.etree import ElementTree

SOURCE = 'https://ccmixter.org'
FEED = SOURCE + '/api/query?f=atom&ids=69726&limit=1'
TARGET = Path('web/music/leave-a-legacy.mp3')


def download(url, media=False):
    headers = {'User-Agent': 'OWEDRIVE music asset build', 'Accept': 'audio/mpeg,*/*' if media else 'application/atom+xml,*/*'}
    if media:
        headers['Referer'] = SOURCE + '/files/BOCrew/69726'
    req = Request(url, headers=headers)
    with urlopen(req, timeout=30) as response:
        return response.read()


if not TARGET.exists():
    feed = ElementTree.fromstring(download(FEED))
    links = [*feed.findall('.//{*}link[@rel="enclosure"]'), *feed.findall('.//{*}enclosure')]
    for link in links:
        candidate = link.get('href') or link.get('url')
        if candidate:
            url = urljoin(SOURCE, candidate).replace('http://', 'https://', 1)
            if urlsplit(url).path.lower().endswith('.mp3'):
                break
    else:
        raise RuntimeError('ccMixter did not provide the Leave a Legacy MP3.')

    print(f'Downloading the published MP3: {url}', flush=True)
    track = download(url, media=True)
    if len(track) < 100_000 or not (track.startswith(b'ID3') or (track[0] == 255 and track[1] & 224 == 224)):
        raise RuntimeError('ccMixter returned an invalid MP3.')

    TARGET.parent.mkdir(parents=True, exist_ok=True)
    temporary = TARGET.with_suffix('.tmp')
    temporary.write_bytes(track)
    temporary.replace(TARGET)
    print(f'Bundled Leave a Legacy ({len(track):,} bytes)')
