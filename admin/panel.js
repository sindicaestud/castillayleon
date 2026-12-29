// Escritorio del panel: resumen, accesos directos y últimos cambios. Se abre al entrar, como en WordPress.
(function () {
  if (!window.CMS) return;
  const REPO = "https://api.github.com/repos/sindicaestud/castillayleon", { useState, useEffect } = CMS.React, h = CMS.React.createElement;
  const NUEVA = "#/collections/noticias/new", LISTA = "#/collections/noticias";
  const SECCIONES = { "movimiento-estudiantil": "Movimiento estudiantil", feminismo: "Feminismo revolucionario", antifascismo: "Antifascismo y antirracismo", "obreros-y-estudiantes": "Obreros y estudiantes", internacional: "Internacional" };

  const estilo = document.createElement("style");
  estilo.textContent = `
.esc{box-sizing:border-box;width:100%;max-width:1180px;margin:0 auto;padding:24px;font-size:14px;line-height:1.5}
.esc *{box-sizing:border-box}.esc h3{font-size:14px;font-weight:600;margin:0;padding:10px 14px;border-bottom:1px solid color-mix(in srgb,currentColor 18%,transparent)}
.esc-cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:18px;align-items:start}
.esc-caja{border:1px solid color-mix(in srgb,currentColor 18%,transparent);border-radius:4px;overflow:hidden}
.esc-caja ul{list-style:none;margin:0;padding:4px 14px}.esc-caja li{display:flex;gap:12px;justify-content:space-between;padding:8px 0;border-top:1px solid color-mix(in srgb,currentColor 9%,transparent)}
.esc-caja li:first-child{border-top:0}.esc-caja p{margin:0;padding:12px 14px}.esc-caja li span:last-child{opacity:.75;white-space:nowrap}
.esc a{color:inherit;text-decoration:underline;text-underline-offset:2px}
.esc-ir{display:flex;flex-wrap:wrap;gap:10px;margin:0 0 20px}
.esc .esc-ir a{text-decoration:none!important;padding:8px 14px;border:1px solid color-mix(in srgb,currentColor 30%,transparent);border-radius:4px;font-weight:500}
.esc .esc-ir a:hover{background:color-mix(in srgb,currentColor 8%,transparent)}.esc .esc-ir a.fuerte{background:#be1622;border-color:#be1622;color:#fff}.esc .esc-ir a.fuerte:hover{background:#9d121c}
.esc-dir{max-width:620px}.esc-dir label{display:block;padding:14px 14px 8px}.esc-dir input{display:block;width:calc(100% - 28px);margin:0 14px;padding:10px;font:inherit;color:#222;background:#fff;border:1px solid #888;border-radius:4px}
.esc-dir button{margin:14px;padding:9px 16px;font:inherit;font-weight:500;color:#fff;background:#be1622;border:0;border-radius:4px;cursor:pointer}
.esc-nl{max-width:none;padding:0}.esc-nl iframe{display:block;width:100%;height:calc(100dvh - 130px);min-height:520px;border:0;background:#f5f6f9}.esc-nl p{margin:0;padding:10px 16px}.esc-nl p button{font:inherit;color:inherit;background:none;border:0;padding:0;text-decoration:underline;cursor:pointer}`;
  document.head.append(estilo);

  async function pide(ruta) {
    const t = window.IMAGENES ? IMAGENES.token() : "";
    const r = await fetch(REPO + ruta, { cache: "no-store", headers: { Accept: "application/vnd.github+json", ...(t ? { Authorization: "Bearer " + t } : {}) } });
    if (!r.ok) throw new Error("GitHub " + r.status);
    return r.json();
  }
  const texto = b => new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\s/g, "")), c => c.charCodeAt(0)));
  const dato = (t, c) => ((t.match(new RegExp("^" + c + ":[ \\t]*(.*)$", "m")) || [])[1] || "").trim().replace(/^(["'])(.*)\1$/, "$2");
  const cuando = f => { const d = new Date(f); return isNaN(d) ? "" : d.toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" }); };
  const guarda = {}; // Solo se vuelve a leer lo que ha cambiado

  async function lee() {
    await new Promise(ok => { const s = document.createElement("script"); s.src = "../noticias.js?" + Date.now(); s.onload = s.onerror = () => { s.remove(); ok(); }; document.head.append(s); });
    const [arbol, cambios] = await Promise.all([pide("/git/trees/main?recursive=1"), pide("/commits?per_page=30")]);
    const es = r => arbol.tree.filter(a => a.type === "blob" && r.test(a.path));
    // Lo ya publicado sale de la propia web; de GitHub solo se leen los borradores y lo recién guardado.
    const web = Object.fromEntries((window.NOTICIAS || []).map(n => [n.url.replace(/^articulos\/|\/$/g, ""), n]));
    const noticias = (await Promise.all(es(/^_noticias\/.+\.md$/).map(async a => {
      const n = web[a.path.slice(10, -3)];
      if (n) return { ruta: a.path.slice(10, -3), titulo: n.titulo, fecha: n.fecha, seccion: n.categoria, borrador: false };
      const t = guarda[a.sha] || (guarda[a.sha] = texto((await pide("/git/blobs/" + a.sha)).content).split(/\n---/)[0]);
      return { ruta: a.path.slice(10, -3), titulo: dato(t, "title"), fecha: dato(t, "date"), seccion: dato(t, "category"), borrador: dato(t, "published") === "false" };
    }))).sort((a, b) => b.fecha.localeCompare(a.fecha));
    return { noticias, paginas: es(/^_paginas\/.+\.md$/).length,
      cambios: cambios.filter(c => !/\[bot\]/.test(c.commit.author.name)).slice(0, 6).map(c => ({ id: c.sha, que: c.commit.message.split("\n")[0], quien: c.commit.author.name, fecha: c.commit.author.date })) };
  }

  const caja = (t, ...hijos) => h("section", { className: "esc-caja" }, h("h3", null, t), ...hijos);
  const fila = (k, a, b) => h("li", { key: k }, h("span", null, a), h("span", null, b));
  const enlace = n => h("a", { href: LISTA + "/entries/" + n.ruta }, n.titulo || n.ruta);
  function Escritorio() {
    const [d, pon] = useState(null), [mal, ponMal] = useState(false);
    useEffect(() => { let vivo = true; lee().then(x => vivo && pon(x), () => vivo && ponMal(true)); return () => { vivo = false; }; }, []);
    const hechas = d ? d.noticias.filter(n => !n.borrador) : [], borradores = d ? d.noticias.filter(n => n.borrador) : [];
    return h("div", { className: "esc" },
      h("nav", { className: "esc-ir", "aria-label": "Accesos directos" },
        h("a", { className: "fuerte", href: NUEVA }, "Añadir noticia"),
        h("a", { href: LISTA }, "Todas las noticias"),
        h("a", { href: "#/collections/paginas" }, "Páginas"),
        h("a", { href: "#/collections/_singletons/entries/botones" }, "Portada y botones"),
        h("a", { href: "#/collections/_singletons/entries/redes" }, "Redes sociales"),
        h("a", { href: "#/pages/newsletter" }, "Newsletter"),
        h("a", { href: "../", target: "_blank", rel: "noopener" }, "Ver la web")),
      mal ? h("p", { role: "alert" }, "No se ha podido cargar el resumen. Los accesos de arriba y el menú funcionan igual.")
      : !d ? h("p", { role: "status" }, "Cargando el resumen…")
      : h("div", { className: "esc-cols" },
        caja("De un vistazo", h("ul", null,
          fila("n", "Noticias publicadas", hechas.length), fila("b", "Borradores", borradores.length), fila("p", "Páginas", d.paginas),
          ...Object.entries(SECCIONES).map(([id, n]) => fila(id, n, hechas.filter(x => x.seccion === id).length)))),
        caja("Publicado hace poco", hechas.length ? h("ul", null, hechas.slice(0, 6).map(n => fila(n.ruta, enlace(n), cuando(n.fecha)))) : h("p", null, "Todavía no hay noticias publicadas.")),
        caja("Borradores", borradores.length ? h("ul", null, borradores.slice(0, 6).map(n => fila(n.ruta, enlace(n), cuando(n.fecha)))) : h("p", null, "No hay borradores. Para guardar uno, apaga «Publicada» en la pestaña Publicación y extracto.")),
        caja("Últimos cambios", h("ul", null, d.cambios.map(c => fila(c.id, c.que, cuando(c.fecha)))))));
  }
  // Entrada con correo: el servicio de usuarios no admite «@», así que el usuario de cada persona es
  // lo que va antes de la @. Aquí se puede escribir el correo entero y se recorta solo.
  const recorta = i => {
    if (!i || i.autocomplete !== "username" || !i.value.includes("@")) return;
    const u = i.value.trim().toLowerCase().split("@")[0].replace(/[^a-z\d._-]/g, "-").slice(0, 30);
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, u);
    i.dispatchEvent(new Event("input", { bubbles: true }));
  };
  // El rótulo de la pantalla de entrada pasa de «Nombre de usuario» a «Correo»
  new MutationObserver(() => {
    const i = document.querySelector('input[autocomplete="username"]');
    if (!i || i.dataset.correo || !document.querySelector('input[autocomplete="current-password"]')) return;
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) if (w.currentNode.data.trim() === "Nombre de usuario") { w.currentNode.data = "Correo"; i.dataset.correo = "1"; i.setAttribute("aria-label", "Correo"); }
  }).observe(document.documentElement, { childList: true, subtree: true });
  addEventListener("focusout", e => recorta(e.target), true);
  addEventListener("keydown", e => e.key === "Enter" && recorta(e.target), true);
  for (const t of ["pointerdown", "submit"]) addEventListener(t, () => document.querySelectorAll('input[autocomplete="username"]').forEach(recorta), true);

  CMS.registerCustomPage({ id: "escritorio", label: "Escritorio", icon: "dashboard", component: Escritorio });
  // Newsletter: la herramienta de envío de Apps Script, tal cual, dentro del panel.
  // La dirección no se escribe aquí porque este archivo es público: se pega una vez y se guarda en el navegador.
  const DIR = "newsletter-cyl.dir", VALE = /^https:\/\/script\.google\.com\/(?:a\/macros\/[\w.-]+|macros)\/s\/[\w-]+\/exec$/;
  const leeDir = () => { try { const d = localStorage.getItem(DIR) || ""; return VALE.test(d) ? d : ""; } catch (e) { return ""; } };
  function Newsletter() {
    const [dir, pon] = useState(leeDir), [v, escribe] = useState(""), [mal, ponMal] = useState(false);
    const guardaDir = e => {
      e.preventDefault();
      const d = v.trim().split(/[?#]/)[0];
      if (!VALE.test(d)) return ponMal(true);
      try { localStorage.setItem(DIR, d); } catch (x) { }
      ponMal(false); pon(d);
    };
    const cambia = () => { try { localStorage.removeItem(DIR); } catch (x) { } escribe(""); pon(""); };
    if (!dir) return h("div", { className: "esc" }, h("form", { className: "esc-caja esc-dir", onSubmit: guardaDir }, h("h3", null, "Conectar la newsletter"),
      h("label", { htmlFor: "nl-dir" }, "Pega la dirección de la herramienta de envío. Solo hace falta una vez en cada navegador."),
      h("input", { id: "nl-dir", type: "url", required: true, value: v, placeholder: "https://script.google.com/macros/s/…/exec", onChange: e => escribe(e.target.value), "aria-invalid": mal, "aria-describedby": mal ? "nl-mal" : undefined }),
      mal ? h("p", { id: "nl-mal", role: "alert" }, "Esa dirección no es la de la herramienta. Empieza por https://script.google.com/ y acaba en /exec.") : null,
      h("button", { type: "submit" }, "Conectar")));
    return h("div", { className: "esc esc-nl" },
      h("iframe", { src: dir, title: "Envío de la newsletter", referrerPolicy: "no-referrer" }),
      h("p", null, h("a", { href: dir, target: "_blank", rel: "noopener noreferrer" }, "Abrir en otra pestaña"), " · ", h("button", { type: "button", onClick: cambia }, "Cambiar la dirección")));
  }
  CMS.registerCustomPage({ id: "newsletter", label: "Newsletter", icon: "mail", component: Newsletter });
  if (!location.hash || location.hash === "#/") history.replaceState(null, "", "#/pages/escritorio");
})();
