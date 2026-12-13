"""Prepare the CC0 engine recording by domasx2, retaining a local fallback."""
from pathlib import Path
import urllib.request,base64,hashlib,io,wave
from urllib.parse import urljoin
import re
def sample():
    local=Path('audio/idle.txt')
    if local.exists():
        return local.read_text().strip()
    for host in ['opengameart.org','lpc.opengameart.org']:
        try:
            url='https://'+host+'/content/racing-car-engine-sound-loops'
            page=urllib.request.urlopen(url,timeout=8).read().decode()
            if not ('domasx2' in page and 'CC0' in page):continue
            path=re.search(r'href="([^"]*/loop_0.wav)"',page).group(1)
            url=urljoin(url,path)
            if not url.startswith(('https://opengameart.org/sites/default/files/','https://lpc.opengameart.org/sites/default/files/')): continue
            data=urllib.request.urlopen(url,timeout=9).read(100000)
            with wave.open(io.BytesIO(data)) as f:
                assert 0.1 < f.getnframes()/f.getframerate() < 2.5
                print("ENGINE",url,f.getparams(),hashlib.sha256(data).hexdigest())
            encoded=base64.b64encode(data).decode()
            for i in range(0,len(encoded),4000):print("IDLE_WAV_"+encoded[i:i+4000]+"_END")
            return encoded
        except Exception as e:print('ENGINE',host,str(e))
    print('ENGINE synth only')
    return ''
if __name__=='__main__':sample()
