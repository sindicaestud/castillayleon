(function () {
  const g = i => document.getElementById(i), CAT = window.CATEGORIAS, BOT = window.BOTONES;
  let repo = "", token = "", cfg = null, news = [], editando = null;
  const PRE = { "config.js": "window.CONFIG = ", "noticias.js": "window.NOTICIAS = " };

  const estado = (t, mal) => { g("estado").textContent = t; g("estado").className = "aviso" + (mal ? " mal" : ""); };
  const crea = (tag, props, ...hijos) => { const e = Object.assign(document.createElement(tag), props); e.append(...hijos); return e; };
  const b64 = bytes => { let s = ""; for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768)); return btoa(s); };
  const hoy = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
  const slug = t => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60).replace(/-$/, "") || "noticia";

  async function api(ruta, metodo, datos) {
    const r = await fetch("https://api.github.com/repos/" + repo + ruta, {
      method: metodo || "GET", cache: "no-store",
      headers: { Authorization: "Bearer " + token, Accept: "application/vnd.github+json" },
      body: datos ? JSON.stringify(datos) : undefined
    });
    if (r.ok) return r.json();
    throw new Error({
      401: "La clave no es válida o ha caducado.",
      403: "La clave no tiene permiso para escribir (Contents: Read and write).",
      404: "No encuentro el repositorio o el archivo. Revisa el nombre y a qué repositorio da acceso la clave.",
      409: "Alguien ha guardado a la vez. Vuelve a intentarlo."
    }[r.status] || "GitHub ha respondido con el error " + r.status + ".");
  }
  async function lee(archivo) {
    const f = await api("/contents/" + archivo);
    const t = new TextDecoder().decode(Uint8Array.from(atob(f.content.replace(/\s/g, "")), c => c.charCodeAt(0)));
    return { sha: f.sha, datos: JSON.parse(t.slice(t.indexOf("=") + 1).trim().replace(/;$/, "")) };
  }
  // Siempre aplica el cambio sobre la última versión de GitHub, para no pisar otros cambios.
  async function guarda(archivo, cambio, mensaje) {
    const { sha, datos } = await lee(archivo);
    cambio(datos);
    const texto = PRE[archivo] + JSON.stringify(datos, null, 2) + ";\n";
    await api("/contents/" + archivo, "PUT", { message: mensaje, sha, content: b64(new TextEncoder().encode(texto)) });
    return datos;
  }
  async function comprime(file) {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error("La imagen tiene que ser JPG, PNG o WebP.");
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = crea("canvas", { width: Math.round(bmp.width * k), height: Math.round(bmp.height * k) });
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error("No se ha podido leer la imagen.")), "image/webp", 0.86));
  }
  async function subeFoto(file, carpeta, nombre) {
    const blob = await comprime(file);
    const ruta = `${carpeta}/${nombre}-${Date.now()}.${blob.type === "image/webp" ? "webp" : "png"}`;
    await api("/contents/" + ruta, "PUT", { message: "Sube imagen " + nombre, content: b64(new Uint8Array(await blob.arrayBuffer())) });
    return { ruta, vista: URL.createObjectURL(blob) };
  }
  async function borraFoto(ruta) {
    if (!/^img\/botones\//.test(ruta || "")) return;
    try { const f = await api("/contents/" + ruta); await api("/contents/" + ruta, "DELETE", { message: "Borra imagen sin usar", sha: f.sha }); } catch (e) { /* queda sin usar */ }
  }
  let ocupado = false;
  async function tarea(texto, fn) {
    if (ocupado) return;
    ocupado = true; g("panel").inert = true; estado(texto);
    try { await fn(); estado("Guardado. Se verá en la web en uno o dos minutos."); }
    catch (e) { estado(e.message, true); }
    finally { ocupado = false; g("panel").inert = false; }
  }

  /* Imágenes de los botones */
  const vistas = {};
  function pintaBotones() {
    g("botones").replaceChildren(...Object.entries(BOT).map(([k, nombre]) => {
      const im = (cfg.imagenes || {})[k], red = k in cfg.redes, logo = k === "logo";
      const caja = crea("section", { className: "ficha" }, crea("h3", { textContent: nombre }));
      caja.dataset.boton = k;
      caja.append(im ? crea("img", { src: vistas[k] || im.src, alt: "Imagen actual" }) : crea("p", { className: "vacia", textContent: logo ? "Sin logo: se ve el recuadro con el nombre" : "Sin imagen: se ve el botón de color" }));
      const file = crea("input", { type: "file", accept: "image/jpeg,image/png,image/webp" });
      const modo = crea("select", {}, new Option("La imagen ya lleva el texto", "no"), new Option("Poner el texto encima", "si"));
      modo.value = im && im.texto ? "si" : "no";
      caja.append(crea("label", {}, im ? "Cambiar imagen" : "Subir imagen", file));
      if (logo) caja.append(crea("p", { textContent: "Se ve redondo. Usa una imagen cuadrada, mejor de 500 × 500 px o más; si no lo es, se recorta por el centro." }));
      else caja.append(crea("label", {}, "Texto", modo));
      let enlace;
      if (red) { enlace = crea("input", { type: "url", placeholder: "https://", value: cfg.redes[k] }); caja.append(crea("label", {}, "Enlace", enlace)); }
      const bGuarda = crea("button", { className: "boton", textContent: "Guardar" });
      bGuarda.onclick = () => {
        if (enlace && enlace.value.trim() && !/^https?:\/\//i.test(enlace.value.trim())) return estado("El enlace tiene que empezar por https://", true);
        tarea("Guardando " + nombre + "…", async () => {
          const vieja = im && im.src;
          const nueva = file.files[0] ? await subeFoto(file.files[0], "img/botones", k) : null;
          cfg = await guarda("config.js", c => {
            c.imagenes = c.imagenes || {};
            if (nueva) c.imagenes[k] = { src: nueva.ruta, texto: modo.value === "si" };
            else if (c.imagenes[k]) c.imagenes[k].texto = modo.value === "si";
            if (enlace) c.redes[k] = enlace.value.trim();
          }, "Actualiza el botón " + nombre);
          if (nueva) { vistas[k] = nueva.vista; await borraFoto(vieja); }
          pintaBotones();
        });
      };
      caja.append(bGuarda);
      if (im) {
        const q = crea("button", { className: "boton gris", textContent: "Quitar imagen" });
        q.onclick = () => tarea("Quitando la imagen…", async () => {
          cfg = await guarda("config.js", c => { if (c.imagenes) delete c.imagenes[k]; }, "Quita la imagen de " + nombre);
          delete vistas[k]; await borraFoto(im.src); pintaBotones();
        });
        caja.append(q);
      }
      return caja;
    }));
  }

  /* Noticias */
  for (const [k, v] of Object.entries(CAT)) g("categoria").add(new Option(v[0], k));
  const CAMPOS = ["titulo", "fecha", "categoria", "texto"];
  function limpia() { editando = null; g("f").reset(); g("fecha").value = hoy(); g("publicar").textContent = "Publicar noticia"; }
  function pintaNoticias() {
    g("lista").replaceChildren(...[...news].sort((a, b) => b.fecha.localeCompare(a.fecha)).map(n => {
      const e = crea("button", { textContent: "Editar" }), b = crea("button", { textContent: "Borrar" });
      e.onclick = () => {
        editando = n.id; for (const k of CAMPOS) g(k).value = n[k];
        g("cronica").checked = n.cronica; g("destacada").checked = n.destacada; g("foto").value = "";
        g("publicar").textContent = "Guardar cambios"; g("titulo").focus();
      };
      b.onclick = () => {
        if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = "¿Seguro? Borrar"; return; }
        tarea("Borrando…", async () => {
          news = await guarda("noticias.js", l => { const i = l.findIndex(x => x.id === n.id); if (i >= 0) l.splice(i, 1); }, "Borra noticia: " + n.titulo);
          if (editando === n.id) limpia(); pintaNoticias();
        });
      };
      return crea("div", { className: "fila" }, crea("span", { textContent: n.fecha + " · " + n.titulo }), e, b);
    }));
  }
  g("f").onsubmit = ev => {
    ev.preventDefault();
    tarea("Publicando…", async () => {
      const d = {}; for (const k of CAMPOS) d[k] = g(k).value.trim();
      d.cronica = g("cronica").checked; d.destacada = g("destacada").checked;
      if (g("foto").files[0]) d.imagen = (await subeFoto(g("foto").files[0], "img", slug(d.titulo))).ruta.replace(/^img\//, "");
      const id = editando;
      news = await guarda("noticias.js", l => {
        if (d.destacada) l.forEach(x => { x.destacada = false; });
        const n = id && l.find(x => x.id === id);
        if (n) return Object.assign(n, d);
        const base = slug(d.titulo); let nuevo = base, i = 2;
        while (l.some(x => x.id === nuevo)) nuevo = base + "-" + i++;
        l.unshift({ id: nuevo, imagen: "", ...d });
      }, (id ? "Edita" : "Publica") + " noticia: " + d.titulo);
      limpia(); pintaNoticias();
    });
  };
  g("nueva").onclick = limpia;

  /* Datos */
  function pintaDatos() {
    g("email").value = cfg.email; g("borrador").checked = cfg.borrador;
    g("provs").replaceChildren(...Object.entries(cfg.provincias).map(([k, v]) => {
      const t = crea("textarea", { rows: 2, value: v }); t.dataset.prov = k; return crea("label", {}, k, t);
    }));
  }
  g("d").onsubmit = ev => {
    ev.preventDefault();
    tarea("Guardando datos…", async () => {
      cfg = await guarda("config.js", c => {
        c.email = g("email").value.trim(); c.borrador = g("borrador").checked;
        document.querySelectorAll("[data-prov]").forEach(t => { c.provincias[t.dataset.prov] = t.value.trim(); });
      }, "Actualiza los datos de contacto");
      pintaDatos();
    });
  };

  /* Entrada */
  const m = location.hostname.match(/^([^.]+)\.github\.io$/), carpeta = location.pathname.split("/")[1];
  if (m) g("repo").value = m[1] + "/" + (carpeta && !/\.html$/.test(carpeta) ? carpeta : m[1] + ".github.io");
  async function entra() {
    estado("Conectando…");
    try {
      const [c, n] = await Promise.all([lee("config.js"), lee("noticias.js")]);
      cfg = c.datos; news = n.datos;
      try { sessionStorage.setItem("gestor", JSON.stringify({ repo, token })); } catch (e) { /* habrá que volver a entrar */ }
      g("entrada").hidden = true; g("panel").hidden = false;
      pintaBotones(); limpia(); pintaNoticias(); pintaDatos(); estado("Conectado a " + repo + ".");
    } catch (e) { estado(e.message, true); }
  }
  g("e").onsubmit = ev => { ev.preventDefault(); repo = g("repo").value.trim(); token = g("clave").value.trim(); g("clave").value = ""; entra(); };
  g("salir").onclick = () => { try { sessionStorage.removeItem("gestor"); } catch (e) { /* nada */ } location.reload(); };
  try { const s = JSON.parse(sessionStorage.getItem("gestor")); if (s) { ({ repo, token } = s); g("repo").value = repo; entra(); } } catch (e) { /* entrada normal */ }
})();
