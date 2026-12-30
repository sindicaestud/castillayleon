"""Apunta en _data/fechas.json a qué hora se publicó cada artículo y cuándo cambió su texto por última vez.
Sale del historial de la web, así que no hay que escribir nada en el panel. Google usa estas horas para las noticias."""
import datetime, glob, html, json, re, subprocess
from zoneinfo import ZoneInfo

git = lambda *a: subprocess.run(["git", "-c", "core.quotepath=off", *a], capture_output=True, text=True, check=True).stdout


def lee(t):
    """Si está publicado, la sección y solo las palabras: cambiar una foto o el formato no cuenta como actualizar."""
    m = re.match(r"---\n(.*?)\n---\n?(.*)", t, re.S)
    cab, cuerpo = m.groups() if m else ("", t)
    campo = lambda c: (re.search(rf"^{c}:\s*(.*)$", cab, re.M) or [None, ""])[1].strip().strip("\"'")
    palabras = re.findall(r"\w+", html.unescape(re.sub(r"<[^>]+>", " ", campo("title") + " " + cuerpo)))
    return campo("published") != "false", campo("category"), palabras


sale = {}
for ruta in sorted(glob.glob("_noticias/**/*.md", recursive=True)):
    publicado = modificado = antes = None
    for linea in git("log", "--reverse", "--format=%H %ct", "--", ruta).splitlines():
        h, seg = linea.split()
        try:
            visible, _, palabras = lee(git("show", f"{h}:{ruta}"))
        except subprocess.CalledProcessError:
            continue
        if not visible:
            continue
        hora = datetime.datetime.fromtimestamp(int(seg), ZoneInfo("Europe/Madrid")).isoformat()
        if not publicado:
            publicado = modificado = hora
        elif palabras != antes:
            modificado = hora
        antes = palabras
    if publicado:
        seccion = lee(open(ruta, encoding="utf-8").read())[1]
        final = re.sub(r"[^\w]+|_+", "-", ruta.split("/")[-1][:-3].lower()).strip("-")
        sale[f"/articulos/{seccion}/{final}/"] = {"publicado": publicado, "modificado": modificado}
json.dump(sale, open("_data/fechas.json", "w", encoding="utf-8"), indent=1, ensure_ascii=False)
print(len(sale), "artículos con fecha")

# Páginas del listado, de 9 en 9: un archivo por página, que Jekyll rellena con _includes/pagina.html. La 1 va dentro de la propia sección.
import os
cuantos = {"": len(sale)}
for u in sale:
    s = u.split("/")[2]
    cuantos[s] = cuantos.get(s, 0) + 1
os.makedirs("datos", exist_ok=True)
quedan = set()
for s, n in cuantos.items():
    for p in range(2, -(-n // 9) + 1):
        f = f"datos/{s or 'todas'}-{p}.json"
        quedan.add(f)
        open(f, "w", encoding="utf-8").write(f"---\nseccion: \"{s}\"\np: {p}\n---\n{{% include pagina.html seccion=page.seccion p=page.p %}}\n")
for f in set(glob.glob("datos/*.json")) - quedan:
    os.remove(f)
