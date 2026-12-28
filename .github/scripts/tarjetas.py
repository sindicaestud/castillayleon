"""Crea las imágenes de 1200 × 628 que enseñan X, WhatsApp o Facebook al compartir un enlace.
La foto sale entera; los lados se rellenan con la misma foto desenfocada."""
import glob, io, json, os, re, urllib.request
from PIL import Image, ImageEnhance, ImageFilter, ImageOps

W, H = 1200, 628
os.makedirs("tarjetas", exist_ok=True)


def clave(url):
    """El identificador de imgBB, que cambia si cambia la foto."""
    m = re.match(r"https://i\.ibb\.co/([\w-]+)/", url or "")
    return m and m[1]


fotos = {}
for f in glob.glob("_noticias/**/*.md", recursive=True) + glob.glob("_paginas/*.md"):
    m = re.search(r"^imagen:\s*[\"']?(https://\S+?)[\"']?\s*$", open(f, encoding="utf-8").read().split("\n---", 1)[0], re.M)
    if m and clave(m[1]):
        fotos[clave(m[1])] = (m[1], False)
logo = json.load(open("_data/general.json", encoding="utf-8")).get("logo")
if clave(logo):
    fotos[clave(logo)] = (logo, True)

for k, (url, es_logo) in fotos.items():
    ruta = f"tarjetas/{k}.jpg"
    if os.path.exists(ruta):
        continue
    try:
        p = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (castillayleon)"})
        im = ImageOps.exif_transpose(Image.open(io.BytesIO(urllib.request.urlopen(p, timeout=40).read()))).convert("RGBA")
    except Exception as e:
        print(f"::warning::No se ha podido leer {url}: {e}")
        continue
    plana = Image.new("RGBA", im.size, "#ededed" if es_logo else "white")
    plana.alpha_composite(im)
    im = plana.convert("RGB")
    if es_logo:
        fondo = Image.new("RGB", (W, H), "#ededed")
        im = ImageOps.contain(im, (520, 520), Image.LANCZOS)
    else:
        fondo = ImageOps.fit(im, (W // 8, H // 8), Image.LANCZOS).filter(ImageFilter.GaussianBlur(5)).resize((W, H), Image.BICUBIC)
        fondo = ImageEnhance.Brightness(fondo).enhance(0.6)
        im = ImageOps.contain(im, (W, H), Image.LANCZOS)
    fondo.paste(im, ((W - im.width) // 2, (H - im.height) // 2))
    fondo.save(ruta, quality=84, optimize=True, progressive=True)
    print(ruta, os.path.getsize(ruta) // 1024, "KB")

for f in glob.glob("tarjetas/*.jpg"):
    if os.path.basename(f)[:-4] not in fotos:
        os.remove(f)
hechas = {os.path.basename(f)[:-4]: True for f in sorted(glob.glob("tarjetas/*.jpg"))}
json.dump(hechas, open("_data/tarjetas.json", "w"), indent=1)
