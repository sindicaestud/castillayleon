"""Prepara las versiones de cada foto y las sube a imgBB, donde se alojan todas las imágenes: aquí solo se guardan sus enlaces
(_data/imagenes.json). «card» es la de 1200 × 628 que enseñan X, WhatsApp o Facebook al compartir; «m», la ligera de las tarjetas
y los botones; «g», la grande del artículo. Las versiones ligeras no se hacen si la original ya pesa poco.
La foto de «card» llena todo el marco, sin franjas. Como el marco es más apaisado que las fotos, se recorta un poco por arriba o por abajo:
se lee el texto de los carteles y pancartas para no cortarlo."""
import glob, io, json, os, re, shutil, subprocess, threading, time, urllib.error, urllib.request, uuid
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageChops, ImageFilter, ImageOps, ImageStat

W, H = 1200, 628
VERSION = "v2"  # Se cambia si cambia el diseño: X solo vuelve a mirar una imagen si cambia de nombre.
PASARELA = "https://imagenes-castillayleon.yellow-cherry-0a60.workers.dev"
SUBIDAS_MAX, MINUTOS = 60, 10  # Por vez, para dejar margen en imgBB a las fotos del panel. Lo que falte se hace en la siguiente.
ABAJO = {"hRJVxYLj"}  # Fotos con una pancarta abajo que el programa no sabe leer.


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


para = threading.Event()


def bytes_de(im, formato, calidad):
    b = io.BytesIO()
    im.save(b, formato, quality=calidad, **({"method": 6} if formato == "WEBP" else {"optimize": True, "progressive": True}))
    return b.getvalue()


def sube(datos, nombre, tipo):
    """A imgBB por la misma pasarela que usa el panel. Devuelve el enlace."""
    raya = uuid.uuid4().hex
    cuerpo = f'--{raya}\r\nContent-Disposition: form-data; name="imagen"; filename="{nombre}"\r\nContent-Type: {tipo}\r\n\r\n'.encode() + datos + f"\r\n--{raya}--\r\n".encode()
    for i in range(3):
        try:
            p = urllib.request.Request(PASARELA, cuerpo, {"Authorization": "Bearer " + os.environ["GH_TOKEN"], "Origin": "https://www.sindicatodeestudiantescyl.net",
                "User-Agent": "Mozilla/5.0 (castillayleon)", "Content-Type": "multipart/form-data; boundary=" + raya})
            return json.load(urllib.request.urlopen(p, timeout=90))["url"]
        except urllib.error.HTTPError as e:
            error = RuntimeError(f"{e.code} {e.read()[:300].decode(errors='replace')}")
            if "limit" in str(error).lower():  # imgBB no admite más por ahora
                para.set()
                break
        except Exception as e:
            error = e
        time.sleep(5 * (i + 1))
    raise error


fotos = {}
fecha = lambda f: (re.search(r"^date:\s*[\"']?([\d-]+)", open(f, encoding="utf-8").read(), re.M) or ["", ""])[1]
for f in sorted(glob.glob("_noticias/**/*.md", recursive=True), key=fecha, reverse=True) + glob.glob("_paginas/*.md"):
    m = re.search(r"^imagen:\s*[\"']?(\S+?)[\"']?\s*$", open(f, encoding="utf-8").read().split("\n---", 1)[0], re.M)
    if m and clave(m[1]):
        fotos[clave(m[1])] = (m[1], "foto")
for u in re.findall(r"https://i\.ibb\.co/[^\"\s]+", open("_data/botones.json", encoding="utf-8").read()):
    fotos.setdefault(clave(u), (u, "boton"))
logo = json.load(open("_data/general.json", encoding="utf-8")).get("logo")
if clave(logo):
    fotos[clave(logo)] = (logo, "logo")

try:
    hechas = json.load(open("_data/imagenes.json", encoding="utf-8"))
except FileNotFoundError:
    hechas = {}
hechas = {k: v for k, v in hechas.items() if k in fotos}
inicio, cuenta, cerrojo = time.time(), [0], threading.Lock()


def prepara(k):
    url, tipo = fotos[k]
    v = dict(hechas.get(k, {}))
    faltan = [c for c in ("m", "g") if c not in v and (c == "m" or tipo == "foto")] + (["card"] if tipo != "boton" and v.get("v") != VERSION else [])
    if not faltan or para.is_set() or time.time() - inicio > MINUTOS * 60:
        return
    with cerrojo:
        if cuenta[0] + len(faltan) > SUBIDAS_MAX:
            return
        cuenta[0] += len(faltan)
    try:
        if url.startswith("/"):
            datos = open(url[1:], "rb").read()
        else:
            p = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (castillayleon)"})
            datos = urllib.request.urlopen(p, timeout=60).read()
        im = Image.open(io.BytesIO(datos))
        quieta = not getattr(im, "is_animated", False)
        im = ImageOps.exif_transpose(im).convert("RGBA")
        lisa = im if im.getextrema()[3][0] < 255 else im.convert("RGB")
        for c, ancho, calidad in (("m", 720, 82), ("g", 1300, 84)):
            if c in faltan:
                chica = lisa if lisa.width <= ancho else lisa.resize((ancho, round(lisa.height * ancho / lisa.width)), Image.LANCZOS)
                b = bytes_de(chica, "WEBP", calidad)
                vale = quieta and len(b) < len(datos) * 0.8 and (c == "m" or len(datos) > 150000)
                v[c] = sube(b, f"{k}-{c}.webp", "image/webp") if vale else ""
        if "card" in faltan:
            plana = Image.new("RGBA", im.size, "#ededed" if tipo == "logo" else "white")
            plana.alpha_composite(im)
            plana = plana.convert("RGB")
            if tipo == "logo":
                fondo = Image.new("RGB", (W, H), "#ededed")
                dentro = ImageOps.contain(plana, (520, 520), Image.LANCZOS)
                fondo.paste(dentro, ((W - dentro.width) // 2, (H - dentro.height) // 2))
            else:
                fondo = llena(plana, k)
            v["card"], v["v"] = sube(bytes_de(fondo, "JPEG", 84), f"{k}-{VERSION}.jpg", "image/jpeg"), VERSION
        print(k, *faltan)
    except Exception as e:
        print(f"::warning::No se ha podido preparar {url}: {e}")
    if v:
        hechas[k] = v


# Primero lo último publicado, que es lo que se comparte.
with ThreadPoolExecutor(4) as ex:
    list(ex.map(prepara, fotos))
json.dump(dict(sorted(hechas.items())), open("_data/imagenes.json", "w"), indent=1)
print(cuenta[0], "imágenes subidas;", sum("card" not in v for v in hechas.values()), "por terminar")

# Fotos de la newsletter: 536 × 384, las únicas que se guardan aquí: imgBB no deja usarlas en correos. Solo hay las de los 15 últimos artículos.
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
