// Bloques del editor: publicaciones de redes, destacado con foto y cita con autor.
// Cada uno sabe escribirse en HTML (artículos) y en Markdown (páginas), siempre en una sola línea.
(function () {
  if (!window.CMS) return;
  const h = CMS.React.createElement;
  const cod = t => String(t || "").trim().replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const lineas = t => cod(t).replace(/\s*\n\s*/g, "<br>");
  const nodo = html => new DOMParser().parseFromString(html, "text/html").body.firstElementChild;
  const texto = e => { if (!e) return ""; const c = e.cloneNode(true); c.querySelectorAll("br").forEach(b => b.replaceWith("\n")); return c.textContent.trim(); };
  const atr = (e, s, a) => { const x = e.querySelector(s); return x ? x.getAttribute(a) || "" : ""; };
  // El mismo HTML sirve para los dos formatos: así solo hay una manera de leerlo y otra de escribirlo.
  const bloque = ({ etiqueta, clase, lee, escribe, ...resto }) => CMS.registerEditorComponent({
    ...resto, trigger: "button",
    pattern: new RegExp(`^<${etiqueta} class="${clase}[ "].*</${etiqueta}>$`, "m"),
    fromBlock: m => lee(nodo(m[0])), toBlock: escribe,
    htmlSelector: `${etiqueta}.${clase}`, fromBlockHTML: lee, toBlockHTML: escribe
  });

  // Vale el enlace o el código de inserción entero; se guarda solo el enlace.
  const RED = [
    [/instagram\.com\/(?:[\w.]+\/)?(p|reel|tv)s?\/([\w-]+)/, "Instagram", m => `https://www.instagram.com/${m[1]}/${m[2]}/`],
    [/(?:twitter|x)\.com\/(\w+)\/status(?:es)?\/(\d+)/, "X", m => `https://x.com/${m[1]}/status/${m[2]}`],
    [/youtube(?:-nocookie)?\.com\/shorts\/([\w-]{11})/, "YouTube", m => `https://www.youtube.com/shorts/${m[1]}`],
    [/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^"\s]*&(?:amp;)?)?v=|live\/|embed\/))([\w-]{11})/, "YouTube", m => `https://www.youtube.com/watch?v=${m[1]}`],
    [/tiktok\.com\/(@[\w.-]+)\/(video|photo)\/(\d+)/, "TikTok", m => `https://www.tiktok.com/${m[1]}/${m[2]}/${m[3]}`]
  ];
  const mira = t => { for (const [r, n, f] of RED) { const m = String(t || "").match(r); if (m) return { red: n, url: f(m) }; } return null; };
  bloque({
    id: "publicacion", label: "Publicación de redes o vídeo", icon: "add_link", etiqueta: "figure", clase: "publi",
    fields: [
      { name: "enlace", label: "Enlace de la publicación", widget: "string", hint: "De Instagram, X, YouTube o TikTok. Copia la dirección de la publicación, o pega entero su código de inserción.", pattern: [RED.map(r => r[0].source).join("|"), "Tiene que ser el enlace de una publicación de Instagram, X, YouTube o TikTok, no el de un perfil"] },
      { name: "lado", label: "Posición", widget: "select", default: "izquierda", options: [{ label: "Izquierda", value: "izquierda" }, { label: "Centro", value: "centro" }, { label: "Derecha", value: "derecha" }] }
    ],
    lee: e => ({ enlace: atr(e, "a", "href"), lado: ["centro", "derecha"].find(l => e.classList.contains(l)) || "izquierda" }),
    escribe: p => { const v = mira(p.enlace); return `<figure class="publi ${p.lado || "izquierda"}"><a href="${cod(v ? v.url : p.enlace)}">Ver la publicación${v ? " en " + v.red : ""}</a></figure>`; },
    toPreview: p => { const v = mira(p.enlace), l = p.lado;
      return h("div", { style: { border: "1px solid #bbb", borderRadius: 4, padding: 18, maxWidth: 420, margin: `16px ${l === "derecha" ? 0 : l === "centro" ? "auto" : "auto"} 16px ${l === "derecha" || l === "centro" ? "auto" : 0}` } },
        h("strong", null, v ? "Publicación de " + v.red : "Publicación de redes"), h("div", { style: { overflowWrap: "anywhere" } }, v ? v.url : "Falta el enlace")); }
  });

  bloque({
    id: "destacado", label: "Destacado con foto", icon: "art_track", etiqueta: "aside", clase: "destacado",
    fields: [
      { name: "imagen", label: "Foto", widget: "imgbb", required: false, hint: "Apaisada. Sin foto queda solo el recuadro gris con el texto." },
      { name: "texto", label: "Texto destacado", widget: "text" },
      { name: "lado", label: "Lado de la foto", widget: "select", default: "izquierda", options: [{ label: "Izquierda", value: "izquierda" }, { label: "Derecha", value: "derecha" }] }
    ],
    lee: e => ({ imagen: atr(e, "img", "src"), texto: texto(e.querySelector("div")), lado: e.classList.contains("derecha") ? "derecha" : "izquierda" }),
    escribe: p => `<aside class="destacado${p.lado === "derecha" ? " derecha" : ""}">${p.imagen ? `<img src="${cod(p.imagen)}" alt="" loading="lazy">` : ""}<div>${lineas(p.texto)}</div></aside>`,
    onInsert: c => ({ texto: c.selectedText || "" }),
    toPreview: p => h("div", { style: { display: "flex", flexDirection: p.lado === "derecha" ? "row-reverse" : "row", alignItems: "center", background: "#e1e2e5", color: "#111", margin: "20px 0" } },
      p.imagen ? h("img", { src: p.imagen, alt: "", style: { width: "42%", flex: "none", alignSelf: "stretch", objectFit: "cover" } }) : null,
      h("strong", { style: { padding: "20px 26px", whiteSpace: "pre-line" } }, p.texto || "Texto destacado"))
  });

  bloque({
    id: "cita", label: "Cita con autor", icon: "record_voice_over", etiqueta: "figure", clase: "cita",
    fields: [{ name: "texto", label: "Cita", widget: "text" }, { name: "autor", label: "De quién es", widget: "string", required: false }],
    lee: e => ({ texto: texto(e.querySelector("blockquote")), autor: texto(e.querySelector("figcaption")) }),
    escribe: p => `<figure class="cita"><blockquote>${lineas(p.texto)}</blockquote>${(p.autor || "").trim() ? `<figcaption>${cod(p.autor)}</figcaption>` : ""}</figure>`,
    onInsert: c => ({ texto: c.selectedText || "" }),
    toPreview: p => h("blockquote", { style: { borderLeft: "4px solid #be1622", margin: "20px 0", padding: "4px 0 4px 20px", whiteSpace: "pre-line" } }, p.texto || "Cita", p.autor ? h("div", { style: { fontWeight: 700, marginTop: 8 } }, p.autor) : null)
  });
})();
