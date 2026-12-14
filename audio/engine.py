"""Embed domasx2's CC0 loop_0.wav. Source and attribution in CREDITS.md."""
from pathlib import Path
import base64, hashlib

def sample():
    encoded=Path("audio/idle.txt").read_text().strip()
    raw=base64.b64decode(encoded,validate=True)
    if hashlib.sha256(raw).hexdigest()!="69d74b106509037ce547429e4c3f9ae906b0fffe88d0bb8b3b5a8b0cfc239048":
        raise ValueError("Engine recording corrupted")
    return encoded
