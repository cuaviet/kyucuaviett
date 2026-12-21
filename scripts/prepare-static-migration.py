"""Build a standalone copy of the public Chạm Cửa Việt site during migration.

Use Python 3.10+ at the repository root while the existing site is online.
Only read the public, named site resources over HTTPS. Never import a hosting
account, private backup, uploaded form data or Firebase data. No credentials.
By default, preserve the already-committed media and documents, refreshing
published frontend files and the Chạm 5 clip changed after the repository copy.
The source checkout is not modified. A failed run cannot produce a final dist.
"""
import hashlib
import json
import re
import shutil
import sys
import tempfile
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "https://chamcuaviet.site/"
HOSTS = {"chamcuaviet.site", "www.chamcuaviet.site"}
OUT = ROOT / "dist"
FRONT = {".html", ".css", ".js", ".json", ".webmanifest", ".xml", ".txt"}
MEDIA = {".jpg", ".jpeg", ".webp", ".png", ".avif", ".mp4", ".mp3", ".pdf", ".woff", ".woff2"}
CAP = 96 * 1024 * 1024


def local_name(url):
    item = urlsplit(urljoin(ORIGIN, url))
    if item.scheme != "https" or item.netloc not in HOSTS:
        raise ValueError("Only same-site resources are supported")
    name = unquote(item.path).lstrip("/")
    if not re.fullmatch(r"[a-zA-Z0-9_][a-zA-Z0-9_./ -]*", name) or any(
        x.startswith(".") or not x for x in name.split("/")
    ):
        raise ValueError("Invalid public file name")
    if "/" in name and name.split("/")[0] not in {"assets", "media", "vendor"}:
        raise ValueError("Unknown resource folder")
    if Path(name).suffix.lower() not in FRONT | MEDIA:
        raise ValueError("Unexpected public file type")
    return name


class SameSite(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        dst = urlsplit(newurl)
        if dst.scheme != "https" or dst.netloc not in HOSTS or dst.path != urlsplit(req.full_url).path:
            raise ValueError("Unexpected redirect from the current web host")
        return super().redirect_request(req, fp, code, msg, headers, newurl)


class Assets(HTMLParser):
    def __init__(self):
        super().__init__()
        self.paths = set()

    def handle_starttag(self, tag, attrs):
        attr = dict(attrs)
        loc = None
        if tag == "script" or tag in {"img", "source", "audio", "video"}:
            loc = attr.get("src")
        if tag == "link" and attr.get("rel") in {"stylesheet", "icon", "manifest", "modulepreload"}:
            loc = attr.get("href")
        if loc and not urlsplit(loc).netloc and not urlsplit(loc).scheme:
            self.paths.add(local_name(loc))


def sha(data):
    return hashlib.sha256(data).hexdigest()


def build(folder):
    client = build_opener(SameSite())
    pulled = set()
    changed = []
    for file in ROOT.iterdir():
        if file.is_file() and not file.is_symlink() and (
            file.name in {"CNAME", ".nojekyll"} or
            (not file.name.startswith(".") and file.suffix.lower() in FRONT | {".png"})
        ):
            shutil.copyfile(file, folder / file.name)
    for name in ("assets", "vendor", "media"):
        for file in (ROOT / name).rglob("*"):
            if not file.is_file() or file.is_symlink():
                continue
            key = file.relative_to(ROOT)
            if file.name != "LICENSE" and file.suffix.lower() not in MEDIA | {".js", ".css"}:
                continue
            if any(part.startswith(".") for part in key.parts):
                continue
            (folder / key).parent.mkdir(exist_ok=True, parents=True)
            shutil.copyfile(file, folder / key)

    def refresh(name):
        name = local_name(name)
        if name in pulled:
            return
        if len(pulled) > 100:
            raise ValueError("Unexpected resource count")
        dest = folder / name
        old = sha(dest.read_bytes()) if dest.exists() else None
        limit = 4*1024*1024 if dest.suffix in FRONT else CAP
        req = Request(ORIGIN + ("" if name == "index.html" else name.replace(" ", "%20")),
                      headers={"User-Agent": "Cham-Cua-Viet-Static-Migration/1.0", "Accept-Encoding": "identity"})
        print("Reading", name, flush=True)
        with client.open(req, timeout=75) as resp:
            if resp.status != 200:
                raise ValueError("Incomplete response for " + name)
            data = resp.read(limit + 1)
            length = resp.headers.get("Content-Length")
            if not data or len(data) > limit or (length and int(length) != len(data)):
                raise ValueError("Invalid length for " + name)
        if dest.suffix in FRONT:
            body = data.decode("utf-8-sig")
            if dest.suffix == ".html":
                if "cửa việt" not in body.lower():
                    raise ValueError("Expected project HTML for " + name)
            elif re.search(r"<!doctype\s+html|<html\b", body[:160], re.I):
                raise ValueError("HTML returned for " + name)
            if dest.suffix in {".json", ".webmanifest"}:
                json.loads(body)
        elif dest.suffix == ".mp4" and data[4:8] != b"ftyp":
            raise ValueError("Invalid video")
        elif dest.suffix == ".webp" and data[8:12] != b"WEBP":
            raise ValueError("Invalid WebP")
        elif data[:256].lower().lstrip().startswith((b"<!doctype", b"<html")):
            raise ValueError("Unexpected response type")
        digest = sha(data)
        if old != digest:
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(data)
            changed.append(name)
            print("Updated", name, len(data), digest, flush=True)
        pulled.add(name)

    refresh("index.html")
    parser = Assets()
    index = (folder / "index.html").read_text(encoding="utf-8-sig")
    parser.feed(index)
    if not {"navigation.js", "app.js", "world3d.js"}.issubset(parser.paths):
        raise ValueError("Unexpected homepage, not the five-stop project")
    refresh("media-catalog.json")
    media = json.loads((folder / "media-catalog.json").read_text(encoding="utf-8-sig"))
    if not media.get("cham-5"):
        raise ValueError("Missing fifth stop")
    for key, clips in media.items():
        for clip in clips:
            for field in ("path", "poster", "fallback"):
                if not clip.get(field):
                    continue
                name = local_name(clip[field])
                if not name.startswith(("media/", "assets/")) or Path(name).suffix.lower() not in MEDIA:
                    raise ValueError("Unexpected catalogue entry")
                if key == "cham-5" or not (folder / name).is_file():
                    refresh(name)
                if key == "cham-5" and field == "path":
                    print("Chạm 5", name, (folder / name).stat().st_size, sha((folder/name).read_bytes()))
    for name in sorted(parser.paths | {"world3d-scene.js", "english.json", "ban-do-thuc.js"}):
        if Path(name).suffix.lower() in FRONT or not (folder / name).exists():
            refresh(name)
    for name in ("index.html", "navigation.js", "app.js", "world3d.js", "world3d-scene.js", "community.js"):
        content = (folder/name).read_text(encoding="utf-8-sig")
        for ref in set(re.findall(r"""(?<![/\w-])((?:media|assets|vendor)/[\w./-]+\.(?:mp4|mp3|webp|jpg|jpeg|png|avif|pdf|js))\b""", content)):
            if not (folder / ref).exists():
                refresh(ref)
    if (folder / "CNAME").read_text().strip() != "chamcuaviet.site":
        raise ValueError("Domain mismatch")
    for name in parser.paths:
        if not (folder / name).is_file():
            raise ValueError("Missing resource: " + name)
    files = [e for e in folder.rglob("*") if e.is_file()]
    total = sum(e.stat().st_size for e in files)
    print("Public files", len(files), "bytes", total, "checked live", len(pulled), "changed", changed)
    if total >= 1_000_000_000:
        raise ValueError("Size exceeds the chosen static hosting budget")


if __name__ == "__main__":
    if OUT.exists():
        sys.exit("dist already exists; please start with a clean checkout")
    with tempfile.TemporaryDirectory(dir=ROOT) as base:
        draft = Path(base) / "public"
        draft.mkdir()
        build(draft)
        draft.rename(OUT)
    print("Ready:", OUT)
