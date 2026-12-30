"""Copias ligeras de las fotos de imgBB, servidas desde la propia web porque imgBB tarda varios segundos en cada una.
Dos tamaños: «m» para tarjetas y botones, «g» para la foto grande del artículo. Las originales siguen en imgBB."""
import glob, io, json, os, re, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageOps

TAM = {"m": (720, 72), "g": (1200, 76)}
RE = re.compile(r"https://i\.ibb\.co/([\w-]+)/[^\s\"'<>)]+|/img/articulos/([\w-]+)\.\w+")
os.makedirs("fotos", exist_ok=True)
urls = {}
for f in glob.glob("_noticias/**/*.md", recursive=True) + glob.glob("_paginas/*.md") + ["_data/botones.json", "_data/general.json"]:
    t = open(f, encoding="utf-8").read()
    for m in RE.finditer(t.split("\n---", 1)[0] if f.endswith(".md") else t):
        urls[m[1] or m[2]] = m[0]


def hace(par):
    k, u = par
    if all(os.path.exists(f"fotos/{k}-{t}.webp") for t in TAM):
        return
    try:
        if u.startswith("/"):
            datos = open(u[1:], "rb").read()
        else:
            datos = urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0 (castillayleon)"}), timeout=60).read()
        im = Image.open(io.BytesIO(datos))
        if getattr(im, "is_animated", False):
            return
        im = ImageOps.exif_transpose(im)
        im = im.convert("RGBA" if im.mode in ("RGBA", "LA", "P") else "RGB")
        for t, (ancho, calidad) in TAM.items():
            c = im if im.width <= ancho else im.resize((ancho, round(im.height * ancho / im.width)), Image.LANCZOS)
            c.save(f"fotos/{k}-{t}.webp", quality=calidad, method=6)
    except Exception as e:
        print(f"::warning::Sin copia ligera de {u}: {e}")


with ThreadPoolExecutor(8) as ex:
    list(ex.map(hace, urls.items()))
for f in glob.glob("fotos/*.webp"):
    if os.path.basename(f)[:-7] not in urls:
        os.remove(f)
hechas = sorted(k for k in urls if all(os.path.exists(f"fotos/{k}-{t}.webp") for t in TAM))
json.dump(hechas, open("_data/copias.json", "w"))
print(len(hechas), "de", len(urls), "fotos,", sum(os.path.getsize(f) for f in glob.glob("fotos/*.webp")) // 1024 ** 2, "MB")
