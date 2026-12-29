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
.nl{max-width:1240px}.nl-cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px;align-items:start}.nl-cols>div{display:grid;gap:16px;min-width:0}.nl-dentro{padding:14px}.nl .nl-dentro p{padding:0}
.nl-campo{margin:0 0 14px}.nl-campo label{display:block;margin:0 0 6px;font-weight:500}.nl-campo input,.nl-campo textarea{display:block;box-sizing:border-box;width:100%;padding:9px 10px;font:inherit;color:inherit;background:transparent;border:1px solid color-mix(in srgb,currentColor 35%,transparent);border-radius:4px;resize:vertical}.nl-campo textarea{font-family:ui-monospace,monospace;font-size:13px}
.nl .nl-cuenta{margin:-6px 0 0;opacity:.8}.nl-si{display:flex;gap:8px;align-items:center;margin:-4px 0 14px}.nl-botones{display:flex;flex-wrap:wrap;gap:10px;margin:0 0 14px}
.nl-botones button{padding:9px 16px;font:inherit;font-weight:500;color:inherit;background:transparent;border:1px solid color-mix(in srgb,currentColor 35%,transparent);border-radius:4px;cursor:pointer}.nl-botones button:hover{background:color-mix(in srgb,currentColor 8%,transparent)}.nl-botones .fuerte{color:#fff;background:#be1622;border-color:#be1622}.nl-botones .fuerte:hover{background:#9d121c}.nl-botones button:disabled{opacity:.5;cursor:default}
.nl .nl-aviso{margin:0 0 14px;padding:10px 12px;border-left:4px solid #888;background:color-mix(in srgb,currentColor 7%,transparent);overflow-wrap:anywhere}.nl .nl-aviso.mal{border-color:#be1622}.nl .nl-aviso.bien{border-color:#1a7f37}.nl .nl-nota{margin:0 0 12px;opacity:.8}.nl details{margin:0 0 10px}.nl summary{cursor:pointer;margin:0 0 10px}
.nl .nl-dentro p.nl-aviso{padding:10px 12px}.nl .nl-tira{padding:0;font:inherit;color:inherit;background:none;border:0;text-decoration:underline;cursor:pointer}
.nl-vista iframe{display:block;width:100%;height:760px;border:0;background:#f0f1f5}@media(max-width:900px){.nl-cols{grid-template-columns:minmax(0,1fr)}.nl-vista iframe{height:560px}}`;
  // El apartado de serie «Recursos» no admite imgBB: se esconde y su dirección lleva a «Fotos».
  estilo.textContent += `button[role="radio"][aria-keyshortcuts="Alt+2"]:is([aria-label="Recursos"],[aria-label="Assets"]),[role="menu"][aria-label="Crear una entrada o recurso"]>:is([role="separator"],[role="separator"]~*){display:none!important}`;
  document.head.append(estilo);
  const sinRecursos = () => { if (/^#\/assets/.test(location.hash)) location.replace("#/pages/fotos"); };
  addEventListener("hashchange", sinRecursos); sinRecursos();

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
      return { ruta: a.path.slice(10, -3), titulo: dato(t, "title"), fecha: dato(t, "date"), seccion: dato(t, "category"), borrador: dato(t, "published") === "false", imagen: dato(t, "imagen") };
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
        h("a", { href: "#/pages/fotos" }, "Fotos"),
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

  // Fotos: todas las subidas, con su enlace y dónde se usan.
  if (window.IMAGENES) IMAGENES.borradores = async () => (await lee()).noticias.filter(n => n.imagen).map(n => ({ url: n.imagen, donde: (n.titulo || n.ruta) + (n.borrador ? " (borrador)" : ""), fecha: n.fecha }));
  function Fotos() {
    const [estado, pon] = useState(null), [ocupado, ocupa] = useState(false), [vuelta, da] = useState(0), entrada = CMS.React.useRef(null);
    const sube = async lista => {
      const a = [...lista]; if (!a.length || ocupado) return;
      ocupa(true);
      let hechas = 0; const fallos = [];
      for (const f of a) { pon(["", `Subiendo ${hechas + fallos.length + 1} de ${a.length}…`]); try { await IMAGENES.sube(f); hechas++; } catch (e) { fallos.push(f.name + ": " + e.message); } }
      pon(fallos.length ? ["mal", "No se ha podido subir " + fallos.join(" · ")] : ["bien", hechas === 1 ? "Foto subida." : hechas + " fotos subidas."]);
      if (entrada.current) entrada.current.value = "";
      ocupa(false); da(v => v + 1);
    };
    return h("div", { className: "esc nl", onDragOver: e => e.preventDefault(), onDrop: e => { e.preventDefault(); sube(e.dataTransfer.files); } },
      h("input", { ref: entrada, type: "file", multiple: true, accept: "image/jpeg,image/png,image/webp,image/avif,image/gif", hidden: true, onChange: e => sube(e.target.files) }),
      h("div", { className: "nl-botones" }, h("button", { type: "button", className: "fuerte", disabled: ocupado, onClick: () => entrada.current.click() }, "Subir fotos")),
      estado ? h("p", { className: "nl-aviso " + estado[0], role: estado[0] === "mal" ? "alert" : "status" }, estado[1]) : null,
      h(IMAGENES.Rejilla, { vuelta }));
  }
  if (window.IMAGENES) CMS.registerCustomPage({ id: "fotos", label: "Fotos", icon: "photo_library", component: Fotos });
  CMS.registerCustomPage({ id: "escritorio", label: "Escritorio", icon: "dashboard", component: Escritorio });
  {
  // Newsletter: se rellena sola con ../boletin.txt (portada y 5 noticias siguientes) y la envía el Apps Script del sindicato.
  // Ni la dirección ni la clave se escriben aquí porque este archivo es público: se guardan en el navegador.
  const DIR = "newsletter-cyl.dir", CLAVE = "newsletter-cyl.clave", VALE = /^https:\/\/script\.google\.com\/(?:a\/macros\/[\w.-]+|macros)\/s\/[\w-]+\/exec$/;
  const saca = k => { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } };
  const guarda = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) { } };
  // Google limita los correos por día. Se dejan unos cuantos libres y lo que no cabe queda pendiente, con el mismo contenido, para cuando se renueve.
  const PENDIENTE = "newsletter-cyl.pendiente", MARGEN = 10, DIA = 864e5;
  const leePendiente = () => { try { const p = JSON.parse(saca(PENDIENTE)); return Array.isArray(p.correos) && p.correos.length && p.html ? p : null; } catch (e) { return null; } };
  const enDiaYHora = t => new Date(t).toLocaleString("es-ES", { timeZone: "Europe/Madrid", weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).replace(/, (?=\d+:)/, " a las ");
  const cuantos = n => n === 1 ? "1 correo" : n + " correos";
  const leeDir = () => { const d = saca(DIR); return VALE.test(d) ? d : ""; };
  const correos = t => [...new Set(t.toLowerCase().split(/[\s,;<>"']+/).filter(c => /^[^\s@]+@[^\s@]+\.[^\s@.]+$/.test(c)))];
  const NUESTRA = /src="(https:\/\/(?:(?:www\.)?sindicatodeestudiantescyl\.net|i\.ibb\.co)\/[^"]+)"/g;
  // Las fotos van dentro del correo: se descargan aquí y en el código se cambia cada dirección por su referencia interna.
  async function conFotos(html) {
    const urls = [...new Set([...html.matchAll(NUESTRA)].map(m => m[1]))], imagenes = [];
    for (const [i, u] of urls.entries()) {
      try {
        const r = await fetch(u.replace(/&amp;/g, "&"));
        if (!r.ok) throw 0;
        const f = await r.blob();
        if (!/^image\//.test(f.type)) throw 0;
        const datos = await new Promise((ok, no) => { const l = new FileReader(); l.onload = () => ok(l.result.split(",")[1]); l.onerror = no; l.readAsDataURL(f); });
        imagenes.push({ cid: "foto" + i, tipo: f.type, datos });
      } catch (e) {
        throw new Error(u.includes("i.ibb.co") ? "La foto de una noticia recién publicada todavía se está preparando. Espera unos minutos y pulsa «Volver a coger las noticias»." : "No se ha podido descargar una de las fotos. Comprueba la conexión e inténtalo otra vez.");
      }
    }
    return { html: html.replace(NUESTRA, (t, u) => `src="cid:foto${urls.indexOf(u)}"`), imagenes };
  }
  async function manda(dir, datos) {
    const r = await fetch(dir.replace(/\/a\/macros\/[\w.-]+\//, "/macros/"), { method: "POST", body: JSON.stringify(datos), headers: { "Content-Type": "text/plain;charset=utf-8" } });
    let j;
    try { j = await r.json(); } catch (e) { throw new Error("El programa de envío no ha respondido bien."); }
    if (j.error) throw Object.assign(new Error(j.error), { rechazado: true });
    return j;
  }
  function Newsletter() {
    const [dir, pon] = useState(leeDir), [v, escribe] = useState(""), [mal, ponMal] = useState(false);
    const [pendiente, ponPendiente] = useState(leePendiente), p0 = pendiente || {};
    const [asunto, ponAsunto] = useState(p0.asunto || ""), [remite, ponRemite] = useState(p0.remite || "Sindicato de Estudiantes CyL"), [lista, ponLista] = useState((p0.correos || []).join("\n")), [html, ponHtml] = useState(p0.html || "");
    const apuntaPendiente = p => { guarda(PENDIENTE, p ? JSON.stringify(p) : ""); ponPendiente(p); };
    const [clave, ponClave] = useState(() => saca(CLAVE)), [recuerda, ponRecuerda] = useState(true), [prueba, ponPrueba] = useState(""), [aviso, ponAviso] = useState(null), [ocupado, ocupa] = useState(false), [cupo, ponCupo] = useState(null);
    // Cuántos correos de la newsletter caben hoy, quitando el margen.
    const pideCupo = async () => {
      const r = await manda(dir, { modo: "cupo", claveAuth: clave });
      if (!Number.isInteger(r.cupo)) throw new Error("No se ha podido saber cuántos correos quedan hoy.");
      const n = Math.max(0, r.cupo - MARGEN);
      ponCupo(n); return n;
    };
    const miraCupo = () => dir && clave ? pideCupo().catch(() => { }) : null;
    useEffect(() => { miraCupo(); }, [dir]);
    const carga = async () => {
      ponAviso(null);
      try {
        const r = await fetch("../boletin.txt?" + Date.now(), { cache: "no-store" });
        if (!r.ok) throw 0;
        ponHtml(await r.text());
      } catch (e) { ponAviso(["mal", "No se han podido coger las noticias de la web. Recarga la página para intentarlo otra vez."]); }
    };
    useEffect(() => { if (!pendiente) carga(); }, []);
    useEffect(() => {
      if (!ocupado) return;
      const f = e => { e.preventDefault(); e.returnValue = ""; };
      addEventListener("beforeunload", f);
      return () => removeEventListener("beforeunload", f);
    }, [ocupado]);
    const guardaDir = e => {
      e.preventDefault();
      const d = v.trim().split(/[?#]/)[0];
      if (!VALE.test(d)) return ponMal(true);
      guarda(DIR, d); ponMal(false); pon(d);
    };
    if (!dir) return h("div", { className: "esc" }, h("form", { className: "esc-caja esc-dir", onSubmit: guardaDir }, h("h3", null, "Conectar la newsletter"),
      h("label", { htmlFor: "nl-dir" }, "Pega la dirección de la herramienta de envío. Solo hace falta una vez en cada navegador."),
      h("input", { id: "nl-dir", type: "url", required: true, value: v, placeholder: "https://script.google.com/macros/s/…/exec", onChange: e => escribe(e.target.value), "aria-invalid": mal, "aria-describedby": mal ? "nl-mal" : undefined }),
      mal ? h("p", { id: "nl-mal", role: "alert" }, "Esa dirección no es la de la herramienta. Empieza por https://script.google.com/ y acaba en /exec.") : null,
      h("button", { type: "submit" }, "Conectar")));
    const todos = correos(lista);
    const envia = async modo => {
      const masivo = modo === "masivo", todosAhora = masivo ? todos : correos(prueba);
      const falta = !html.trim() ? "Falta el contenido del correo." : !asunto.trim() ? "Escribe el asunto." : !remite.trim() ? "Escribe el nombre del remitente." : !clave ? "Escribe la clave de envío." : !masivo ? (todosAhora.length !== 1 ? "Escribe un solo correo para la prueba." : "") : !todosAhora.length ? "Pega al menos un correo en la lista de destinatarios." : "";
      if (falta) return ponAviso(["mal", falta]);
      let a = todosAhora, resto = [];
      const queda = (lista, desde) => ({ correos: lista, asunto, remite, html, desde });
      if (masivo) {
        let caben;
        ocupa(true); ponAviso(["", "Comprobando cuántos correos quedan hoy…"]);
        try { caben = await pideCupo(); } catch (e) { ocupa(false); return ponAviso(["mal", (e instanceof TypeError ? "No hay conexión con el programa de envío." : e.message) + " No se ha enviado nada."]); }
        ocupa(false); ponAviso(null);
        if (!caben) {
          const desde = pendiente && pendiente.desde > Date.now() ? pendiente.desde : Date.now() + DIA;
          apuntaPendiente(queda(a, desde));
          return ponAviso(["mal", `Hoy ya no quedan correos para la newsletter. No se ha enviado nada y la lista queda guardada aquí. Podrás mandarla a partir del ${enDiaYHora(desde)}.`]);
        }
        resto = a.slice(caben); a = a.slice(0, caben);
        if (!confirm(resto.length ? `Hoy se enviará la newsletter a ${cuantos(a.length)} y ${resto.length === 1 ? "quedará 1 pendiente" : `quedarán ${resto.length} pendientes`}. La lista de pendientes llegará por correo a coordinación. ¿Continuar?` : `Vas a enviar la newsletter a ${cuantos(a.length)}. ¿Continuar?`)) return;
      }
      ocupa(true); ponAviso(["", "Preparando las fotos…"]);
      let hechos = 0, i = 0, enviando = false;
      const fallos = [];
      try {
        const { html: contenidoHtml, imagenes } = await conFotos(html);
        const base = { modo, nombreRemitente: remite, asunto, contenidoHtml, imagenes, emailAuth: "info@sindicaestudiancyl.net", claveAuth: clave };
        // Por tandas, para que Google no corte un envío largo y se sepa siempre por dónde va.
        enviando = true;
        for (; i < a.length; i += 20) {
          ponAviso(["", masivo ? `Enviando: ${hechos} de ${a.length}. No cierres esta página.` : "Enviando la prueba…"]);
          const t = a.slice(i, i + 20), r = await manda(dir, masivo ? { ...base, destinatariosRaw: t.join("\n") } : { ...base, emailPrueba: t[0] });
          hechos += r.enviados; fallos.push(...(r.errores || []));
          // Se apunta tras cada tanda: aunque se cierre la página, no se repite a nadie.
          if (masivo) { const faltan = todosAhora.slice(i + 20); apuntaPendiente(faltan.length ? queda(faltan, resto.length ? Date.now() + DIA : 0) : null); }
        }
        guarda(CLAVE, recuerda ? clave : "");
        let mas = "", malResto = false;
        if (resto.length) {
          const desde = Math.ceil((Date.now() + DIA) / 6e4) * 6e4, cuando = enDiaYHora(desde);
          ponLista(resto.join("\n")); apuntaPendiente(queda(resto, desde));
          ponAviso(["", "Mandando la lista de pendientes a coordinación…"]);
          mas = ` ${resto.length === 1 ? "Queda 1 pendiente" : `Quedan ${resto.length} pendientes`}, y se podrán mandar a partir del ${cuando}. La lista está guardada aquí`;
          try { await manda(dir, { modo: "pendientes", claveAuth: clave, asunto, cuando, desde, enviados: hechos, pendientes: resto.join("\n") }); mas += " y ha llegado por correo a coordinación."; }
          catch (e) { malResto = true; mas += ", pero no se ha podido mandar por correo a coordinación. Cópiala de Destinatarios."; }
        } else if (masivo) ponLista("");
        ponAviso([fallos.length || malResto ? "mal" : "bien", (fallos.length ? `Enviados ${hechos} de ${a.length}. No ha llegado a: ${fallos.join(" · ")}.` : masivo ? `Newsletter enviada a ${cuantos(hechos)}.` : `Prueba enviada a ${a[0]}. Mírala antes de mandarla a toda la lista.`) + mas]);
      } catch (e) {
        const seguir = masivo && i;
        if (seguir) ponLista(todosAhora.slice(i).join("\n"));
        ponAviso(["mal", (e.rechazado || !(e instanceof TypeError) ? e.message : "Se ha cortado la conexión con el programa de envío.") + (seguir ? ` Se habían enviado ${hechos}. En la lista quedan los que faltan.` : "") + (masivo && !e.rechazado && enviando ? " Antes de repetir, mira en Enviados del correo si a los primeros de la lista ya les ha llegado." : "") + (fallos.length ? ` No ha llegado a: ${fallos.join(" · ")}` : "")]);
      }
      ocupa(false); miraCupo();
    };
    const campo = (id, t, val, cambia, mas) => h("div", { className: "nl-campo" }, h("label", { htmlFor: id }, t), h((mas || {}).rows ? "textarea" : "input", { id, value: val, disabled: ocupado, onChange: e => cambia(e.target.value), ...mas }));
    return h("div", { className: "esc nl" },
      h("div", { className: "nl-cols" },
        h("div", null,
          h("section", { className: "esc-caja" }, h("h3", null, "Mensaje"), h("div", { className: "nl-dentro" },
            campo("nl-asunto", "Asunto", asunto, ponAsunto, { placeholder: "Título que verán en su bandeja de entrada" }),
            campo("nl-remite", "Nombre del remitente", remite, ponRemite))),
          h("section", { className: "esc-caja" }, h("h3", null, "Destinatarios"), h("div", { className: "nl-dentro" },
            pendiente && !ocupado ? h("p", { className: "nl-aviso" }, `Tienes un envío a medias: ${cuantos(pendiente.correos.length)} por mandar de «${pendiente.asunto}». ` + (pendiente.desde > Date.now() ? `Podrás a partir del ${enDiaYHora(pendiente.desde)}. ` : "Ya puedes mandarlo. "), h("button", { type: "button", className: "nl-tira", onClick: () => { if (confirm("Se quitarán del panel los correos pendientes. ¿Continuar?")) { apuntaPendiente(null); ponLista(""); ponAsunto(""); carga(); } } }, "Descartar y empezar otra")) : null,
            campo("nl-lista", "Pega la columna de correos de la hoja, uno debajo de otro", lista, ponLista, { rows: 7, spellCheck: false }),
            h("p", { className: "nl-cuenta" }, cuantos(todos.length), " (sin repetidos)", cupo === null ? "" : ` · Hoy caben ${cupo}, dejando ${MARGEN} de margen`))),
          h("section", { className: "esc-caja" }, h("h3", null, "Enviar"), h("form", { className: "nl-dentro", onSubmit: e => { e.preventDefault(); envia("prueba"); } },
            campo("nl-clave", "Clave de envío", clave, ponClave, { type: "password", autoComplete: "off" }),
            h("label", { className: "nl-si" }, h("input", { type: "checkbox", checked: recuerda, onChange: e => { ponRecuerda(e.target.checked); if (!e.target.checked) guarda(CLAVE, ""); } }), "Recordar la clave en este navegador"),
            campo("nl-prueba", "Correo para la prueba", prueba, ponPrueba, { type: "email" }),
            h("div", { className: "nl-botones" }, h("button", { type: "submit", disabled: ocupado }, "Enviar prueba"), h("button", { type: "button", className: "fuerte", disabled: ocupado, onClick: () => envia("masivo") }, "Enviar a toda la lista")),
            aviso ? h("p", { className: "nl-aviso " + aviso[0], role: aviso[0] === "mal" ? "alert" : "status" }, aviso[1]) : null,
            h("p", { className: "nl-nota" }, "Al final de cada correo se añade solo el aviso legal con el enlace para darse de baja.")))),
        h("section", { className: "esc-caja nl-vista" }, h("h3", null, "Así se verá"),
          h("iframe", { title: "Vista previa de la newsletter", sandbox: "", srcDoc: html }),
          h("div", { className: "nl-dentro" },
            h("p", { className: "nl-nota" }, "Lleva la noticia de portada y las 5 siguientes del inicio de la web."),
            h("div", { className: "nl-botones" }, h("button", { type: "button", disabled: ocupado, onClick: carga }, "Volver a coger las noticias")),
            h("details", null, h("summary", null, "Cambiar el código a mano"), campo("nl-html", "Código HTML del correo", html, ponHtml, { rows: 10, spellCheck: false })),
            h("details", null, h("summary", null, "Conexión con el programa de envío"), h("div", { className: "nl-botones" }, h("button", { type: "button", disabled: ocupado, onClick: () => { guarda(DIR, ""); escribe(""); pon(""); } }, "Cambiar la dirección")))))));
  }
  CMS.registerCustomPage({ id: "newsletter", label: "Newsletter", icon: "mail", component: Newsletter });
  }
  if (!location.hash || location.hash === "#/") history.replaceState(null, "", "#/pages/escritorio");
})();
