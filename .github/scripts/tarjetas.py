"""Crea las imágenes de 1200 × 628 que enseñan X, WhatsApp o Facebook al compartir un enlace.
La foto llena todo el marco, sin franjas. Como el marco es más apaisado que las fotos, se recorta un poco por arriba o por abajo:
se lee el texto de los carteles y pancartas para no cortarlo."""
import glob, io, json, os, re, shutil, subprocess, urllib.request
from PIL import Image, ImageChops, ImageFilter, ImageOps, ImageStat

W, H = 1200, 628
VERSION = "v2"  # Se cambia si cambia el diseño: X solo vuelve a mirar una imagen si cambia de nombre.
ABAJO = {"hRJVxYLj"}  # Fotos con una pancarta abajo que el programa no sabe leer.
os.makedirs("tarjetas", exist_ok=True)


def clave(url):
    """El identificador de imgBB, que cambia si cambia la foto, o el nombre del archivo si está en la web."""
    m = re.match(r"https://i\.ibb\.co/([\w-]+)/", url or "") or re.match(r"/img/articulos/([\w-]+)\.\w+$", url or "")
    return m and m[1]


def texto(im):
    """A qué altura (de 0 a 1) está cada palabra que se lee en la imagen."""
    if not shutil.which("tesseract"):
        return []
    r = []
    for ancho, psm in ((1200, "11"), (1200, "12"), (1600, "11")):
        g, b = im.resize((ancho, round(im.height * ancho / im.width)), Image.LANCZOS), io.BytesIO()
        g.save(b, "PNG")
        try:
            sale = subprocess.run(["tesseract", "-", "-", "--psm", psm, "tsv"], input=b.getvalue(), capture_output=True, timeout=90).stdout.decode("utf-8", "ignore")
        except subprocess.TimeoutExpired:
            continue
        for linea in sale.splitlines()[1:]:
            c = linea.split("\t")
            if len(c) == 12 and float(c[10]) > 60 and sum(x.isalpha() for x in c[11]) >= 4:
                r.append((int(c[7]) / g.height, (int(c[7]) + int(c[9])) / g.height))
    return r


def lisos(im):
    """Si los dos bordes laterales son lisos o están desenfocados: entonces se pueden alargar sin que se note."""
    g = im.convert("L").resize((300, round(300 * im.height / im.width)), Image.LANCZOS)
    d = ImageChops.difference(g, ImageChops.offset(g, 0, 1)).crop((0, 2, 300, g.height))
    return all(ImageStat.Stat(d.crop(c)).mean[0] < 1.5 for c in ((0, 0, 14, d.height), (286, 0, 300, d.height)))


def llena(im, k):
    ratio = im.width / im.height
    if ratio >= W / H:
        return ImageOps.fit(im, (W, H), Image.LANCZOS)
    if lisos(im) or ratio < 1.2:
        dentro = ImageOps.contain(im, (W, H), Image.LANCZOS)
        x = (W - dentro.width) // 2
        if ratio < 1.2:  # Cartel vertical: recortarlo se comería el texto. Va entero sobre su propia imagen desenfocada.
            fondo = ImageOps.fit(im, (W // 8, H // 8), Image.LANCZOS).filter(ImageFilter.GaussianBlur(5)).resize((W, H), Image.BICUBIC)
        else:
            fondo, tira = Image.new("RGB", (W, H)), max(4, dentro.width // 50)
            fondo.paste(dentro.crop((0, 0, tira, H)).resize((x + 2, H), Image.BICUBIC), (0, 0))
            fondo.paste(dentro.crop((dentro.width - tira, 0, dentro.width, H)).resize((W - x - dentro.width + 2, H), Image.BICUBIC), (x + dentro.width - 2, 0))
        fondo.paste(dentro, (x, (H - dentro.height) // 2))
        return fondo
    # «sobra» es la parte del alto que hay que quitar; «arriba», cuánto de eso se quita por arriba.
    sobra, palabras = 1 - ratio * H / W, texto(im)
    arriba = sobra * 0.35
    if k in ABAJO:
        arriba = sobra
    elif palabras:
        primera, ultima = min(a for a, _ in palabras), max(b for _, b in palabras)
        if primera < 0.2:
            arriba = 0
        else:
            hace_falta = min(sobra, max(0, ultima + 0.04 - (1 - sobra)))  # Para que la última línea no quede cortada.
            arriba = hace_falta if len(palabras) > 6 else max(arriba, hace_falta)
    donde = arriba / sobra
    return ImageOps.fit(im, (W, H), Image.LANCZOS, centering=(0.5, donde))


fotos = {}
for f in glob.glob("_noticias/**/*.md", recursive=True) + glob.glob("_paginas/*.md"):
    m = re.search(r"^imagen:\s*[\"']?(\S+?)[\"']?\s*$", open(f, encoding="utf-8").read().split("\n---", 1)[0], re.M)
    if m and clave(m[1]):
        fotos[clave(m[1])] = (m[1], False)
logo = json.load(open("_data/general.json", encoding="utf-8")).get("logo")
if clave(logo):
    fotos[clave(logo)] = (logo, True)

for k, (url, es_logo) in fotos.items():
    ruta = f"tarjetas/{k}-{VERSION}.jpg"
    if os.path.exists(ruta):
        continue
    try:
        if url.startswith("/"):
            datos = open(url[1:], "rb").read()
        else:
            p = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (castillayleon)"})
            datos = urllib.request.urlopen(p, timeout=40).read()
        im = ImageOps.exif_transpose(Image.open(io.BytesIO(datos))).convert("RGBA")
    except Exception as e:
        print(f"::warning::No se ha podido leer {url}: {e}")
        continue
    plana = Image.new("RGBA", im.size, "#ededed" if es_logo else "white")
    plana.alpha_composite(im)
    im = plana.convert("RGB")
    if es_logo:
        fondo = Image.new("RGB", (W, H), "#ededed")
        im = ImageOps.contain(im, (520, 520), Image.LANCZOS)
        fondo.paste(im, ((W - im.width) // 2, (H - im.height) // 2))
    else:
        fondo = llena(im, k)
    fondo.save(ruta, quality=84, optimize=True, progressive=True)
    print(ruta, os.path.getsize(ruta) // 1024, "KB")

hechas = {k: f"{k}-{VERSION}.jpg" for k in sorted(fotos) if os.path.exists(f"tarjetas/{k}-{VERSION}.jpg")}
# Las viejas solo se quitan cuando ya existe la nueva o la foto no se usa.
for f in glob.glob("tarjetas/*.jpg"):
    n = os.path.basename(f)
    k = n[:-4].removesuffix("-" + VERSION)
    if n in hechas.values():
        continue
    if k in fotos and k not in hechas:
        hechas[k] = n
    else:
        os.remove(f)
json.dump(hechas, open("_data/tarjetas.json", "w"), indent=1)

# Fotos de la newsletter: 536 × 384, en JPG y en la propia web, para que la herramienta de envío las meta dentro del correo.
import hashlib
os.makedirs("boletin", exist_ok=True)
ultimas = []
for f in glob.glob("_noticias/**/*.md", recursive=True):
    c = open(f, encoding="utf-8").read().split("\n---", 1)[0]
    m = re.search(r"^imagen:\s*[\"']?(\S+?)[\"']?\s*$", c, re.M)
    d = re.search(r"^date:\s*[\"']?(\d{4}-\d{2}-\d{2})", c, re.M)
    if m and d:
        ultimas.append((bool(re.search(r"^destacada:\s*true", c, re.M)), d[1], m[1]))
ultimas = sorted(ultimas, key=lambda x: x[1], reverse=True)[:15] + [x for x in ultimas if x[0]]
fotos_boletin = {}
for _, _, url in ultimas:
    nombre = hashlib.sha1(url.encode()).hexdigest()[:12] + ".jpg"
    ruta = "boletin/" + nombre
    if not os.path.exists(ruta):
        try:
            if url.startswith("/"):
                datos = open(url[1:], "rb").read()
            else:
                p = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (castillayleon)"})
                datos = urllib.request.urlopen(p, timeout=40).read()
            im = ImageOps.exif_transpose(Image.open(io.BytesIO(datos))).convert("RGBA")
        except Exception as e:
            print(f"::warning::Sin foto de newsletter para {url}: {e}")
            continue
        plana = Image.new("RGBA", im.size, "white")
        plana.alpha_composite(im)
        ImageOps.fit(plana.convert("RGB"), (536, 384), Image.LANCZOS).save(ruta, quality=82, optimize=True)
    fotos_boletin[url] = nombre
for f in glob.glob("boletin/*.jpg"):
    if os.path.basename(f) not in fotos_boletin.values():
        os.remove(f)
json.dump(fotos_boletin, open("_data/boletin.json", "w"), indent=1, ensure_ascii=False)
