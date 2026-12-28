"""Avisa de las páginas nuevas o cambiadas por IndexNow (Bing y otros) y WebSub (lectores del feed)."""
import glob, json, os, re, subprocess, sys, time, urllib.error, urllib.parse, urllib.request

HOST = "sindicaestud.github.io"
RAIZ = f"https://{HOST}/castillayleon/"
SECCIONES = [s["id"] for s in json.load(open("_data/secciones.json", encoding="utf-8"))]
# La clave de IndexNow es pública: demuestra que la web es nuestra porque está publicada en ella.
CLAVE = next(os.path.basename(f)[:-4] for f in glob.glob("*.txt") if re.fullmatch(r"[0-9a-f]{32}\.txt", f))


def pide(url, datos=None, cabeceras=None):
    p = urllib.request.Request(url, datos, {"User-Agent": "castillayleon-avisos", **(cabeceras or {})})
    try:
        with urllib.request.urlopen(p, timeout=30) as r:
            return r.status, r.read()
    except urllib.error.HTTPError as e:
        return e.code, e.read()
    except OSError as e:
        return 0, str(e).encode()


def articulo(ruta, texto):
    """Dirección de un artículo, o None si es de ejemplo."""
    campo = lambda c: (re.search(rf"^{c}:\s*(.+)$", texto, re.M) or [None, ""])[1].strip().strip("\"'")
    if campo("title").startswith("Ejemplo"):
        return None
    final = re.sub(r"[^\w]+|_+", "-", os.path.basename(ruta)[:-3].lower()).strip("-")
    return f"articulos/{campo('category')}/{final}/".replace("//", "/")


def cambios():
    antes = os.environ.get("ANTES", "")
    if not re.fullmatch(r"[0-9a-f]{40}", antes) or set(antes) == {"0"}:
        return []
    git = lambda *a: subprocess.run(["git", "-c", "core.quotepath=off", *a], capture_output=True, text=True).stdout
    urls = []
    for linea in git("diff", "--name-status", "--no-renames", antes, "HEAD").splitlines():
        estado, ruta = linea.split("\t")
        if ruta.startswith("_noticias/") and ruta.endswith(".md"):
            previo = "" if estado == "A" else git("show", f"{antes}:{ruta}")
            texto = previo if estado == "D" else open(ruta, encoding="utf-8").read()
            # Un borrador solo se avisa si antes estaba publicado, para que los buscadores lo quiten
            es_borrador = lambda t: bool(re.search(r"^published:\s*false\s*$", t, re.M))
            if es_borrador(texto) and (not previo or es_borrador(previo)):
                continue
            urls.append(articulo(ruta, texto))
        elif ruta.startswith("_paginas/") and estado != "D":
            urls.append(os.path.basename(ruta)[:-3] + ".html")
    return [u for u in urls if u]


def espera():
    """Espera a que GitHub publique este cambio."""
    api = f"https://api.github.com/repos/{os.environ['GITHUB_REPOSITORY']}/pages/builds/latest"
    for _ in range(40):
        e, r = pide(api, cabeceras={"Authorization": "Bearer " + os.environ["GITHUB_TOKEN"], "Accept": "application/vnd.github+json"})
        b = json.loads(r) if e == 200 else {}
        if b.get("status") == "built" and subprocess.run(["git", "merge-base", "--is-ancestor", "HEAD", b.get("commit") or "x"], capture_output=True).returncode == 0:
            return
        if b.get("status") == "built" and b.get("commit") == os.environ.get("GITHUB_SHA"):
            return
        time.sleep(15)
    print("::warning::GitHub tarda en publicar; aviso igualmente.")


nuevas = cambios()
if os.environ.get("GITHUB_EVENT_NAME") == "push":
    if not nuevas:
        print("Nada que avisar.")
        sys.exit(0)
    espera()
    time.sleep(20)
lista = list(dict.fromkeys(["", "articulos/", *(f"articulos/{s}/" for s in SECCIONES), *nuevas]))
urls = [RAIZ + urllib.parse.quote(u) for u in lista]
print("\n".join(urls))

# Comprueba, como lo haría X, que la portada y los artículos avisados enseñan la imagen grande.
for u in [RAIZ, *(RAIZ + urllib.parse.quote(n) for n in nuevas)]:
    robot = {"User-Agent": "Twitterbot/1.0", "Cache-Control": "no-cache"}
    estado, html = pide(f"{u}?t={int(time.time())}", cabeceras=robot)
    html = html.decode(errors="replace")
    foto = re.search(r'name="twitter:image" content="([^"]+)"', html)
    grande = "summary_large_image" in html
    e, img = pide(foto[1].replace("&amp;", "&"), cabeceras=robot) if foto else (0, b"")
    print("Tarjeta:", u, estado, "grande" if grande else "NO GRANDE", foto and foto[1], e, len(img) // 1024, "KB")
    if estado == 200 and not (grande and e == 200):
        print(f"::warning::La vista previa de {u} no está bien.")

datos = json.dumps({"host": HOST, "key": CLAVE, "keyLocation": f"{RAIZ}{CLAVE}.txt", "urlList": urls}).encode()
for intento in range(4):
    estado, r = pide("https://api.indexnow.org/indexnow", datos, {"Content-Type": "application/json; charset=utf-8"})
    print("IndexNow:", estado, r[:300].decode(errors="replace"))
    if estado in (200, 202):
        break
    time.sleep(60)
else:
    print("::error::IndexNow no ha aceptado el aviso.")
    sys.exit(1)

if nuevas:
    estado, _ = pide("https://pubsubhubbub.appspot.com/", urllib.parse.urlencode({"hub.mode": "publish", "hub.url": RAIZ + "feed.xml"}).encode())
    print("WebSub:", estado)
