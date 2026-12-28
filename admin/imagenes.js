// Campo de imagen del panel: sube a imgBB a través de la pasarela de Cloudflare.
(function () {
  const PASARELA = "https://imagenes-castillayleon.yellow-cherry-0a60.workers.dev";

  const token = () => { try { return JSON.parse(localStorage.getItem("sveltia-cms.user")).token || ""; } catch (e) { return ""; } };
  const nombre = n => (n || "imagen").replace(/\.\w+$/, "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "imagen";

  async function reduce(file) {
    if (file.type === "image/gif") return new File([file], nombre(file.name) + ".gif", { type: file.type });
    if (!/^image\/(jpeg|png|webp|avif)$/.test(file.type)) throw new Error("La imagen tiene que ser JPG, PNG, WebP, AVIF o GIF.");
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    if (k === 1 && file.type === "image/webp") return new File([file], nombre(file.name) + ".webp", { type: file.type });
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    const b = await new Promise(ok => c.toBlob(ok, "image/webp", 0.86));
    if (!b) throw new Error("No se ha podido leer la imagen.");
    return new File([b], nombre(file.name) + (b.type === "image/webp" ? ".webp" : ".png"), { type: b.type });
  }
  async function sube(file) {
    if (!token()) throw new Error("Vuelve a iniciar sesión en el panel para subir imágenes.");
    const f = new FormData();
    f.append("imagen", await reduce(file));
    const r = await fetch(PASARELA, { method: "POST", headers: { Authorization: "Bearer " + token() }, body: f })
      .catch(() => { throw new Error("No hay conexión con la pasarela de imágenes."); });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !/^https:\/\//.test(j.url || "")) throw new Error(j.error || "No se ha podido subir la imagen.");
    return j.url;
  }
  window.IMAGENES = { sube, token };
  if (!window.CMS) return;

  const { useState, useRef, useImperativeHandle, forwardRef } = CMS.React, h = CMS.React.createElement;
  const boton = { padding: "7px 14px", border: "1px solid #aaa", borderRadius: 4, background: "#fff", color: "#222", cursor: "pointer", font: "inherit", marginRight: 8 };
  const Control = forwardRef(function (p, ref) {
    const [estado, pon] = useState(""), [mal, ponMal] = useState(false), [encima, ponEncima] = useState(false), entrada = useRef(null), ocupado = useRef(false);
    useImperativeHandle(ref, () => ({ isValid: () => ocupado.current ? { error: { message: "Espera a que termine de subirse la imagen." } } : true }));
    const elige = async file => {
      if (!file || ocupado.current) return;
      ocupado.current = true; ponMal(false); pon("Subiendo la imagen a imgBB…");
      try { p.onChange(await sube(file)); pon("Imagen subida."); }
      catch (e) { ponMal(true); pon(e.message); }
      finally { ocupado.current = false; if (entrada.current) entrada.current.value = ""; }
    };
    return h("div", {
      onDragOver: e => { e.preventDefault(); ponEncima(true); }, onDragLeave: () => ponEncima(false),
      onDrop: e => { e.preventDefault(); ponEncima(false); elige(e.dataTransfer.files[0]); },
      style: { border: "2px dashed " + (encima ? "#be1622" : "#b5b5b5"), borderRadius: 4, padding: 14 }
    },
    p.value ? h("img", { src: p.value, alt: "Imagen actual", style: { display: "block", maxWidth: "100%", maxHeight: 220, marginBottom: 12 } }) : null,
    h("input", { ref: entrada, id: p.forID, type: "file", accept: "image/jpeg,image/png,image/webp,image/avif,image/gif", style: { display: "none" }, onChange: e => elige(e.target.files[0]) }),
    h("button", { type: "button", style: boton, onClick: () => entrada.current.click() }, p.value ? "Cambiar imagen" : "Subir imagen"),
    p.value ? h("button", { type: "button", style: boton, onClick: () => { p.onChange(""); pon(""); } }, "Quitar") : h("span", null, "o arrástrala aquí"),
    h("div", { role: "status", style: { marginTop: estado ? 10 : 0, color: mal ? "#c1121f" : "inherit" } }, estado));
  });
  const Vista = p => p.value ? h("img", { src: p.value, alt: "", style: { maxWidth: "100%" } }) : null;
  CMS.registerFieldType("imgbb", Control, Vista);

  const cod = t => (t || "").trim().replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  CMS.registerEditorComponent({
    id: "foto", label: "Foto", icon: "image", trigger: "button",
    fields: [{ name: "imagen", label: "Foto", widget: "imgbb" }, { name: "alt", label: "Descripción de la foto", widget: "string", required: false }],
    pattern: /^!\[(?<alt>[^\]]*)\]\((?<imagen>[^)\s]+)\)$/m,
    toBlock: p => `![${(p.alt || "").replace(/[[\]]/g, "")}](${p.imagen || ""})`,
    htmlSelector: "figure.foto-texto",
    fromBlockHTML: e => { const i = e.querySelector("img"); return i ? { imagen: i.getAttribute("src") || "", alt: i.getAttribute("alt") || "" } : undefined; },
    toBlockHTML: p => `<figure class="foto-texto"><img src="${cod(p.imagen)}" alt="${cod(p.alt)}" loading="lazy"></figure>`,
    toPreview: p => p.imagen ? h("img", { src: p.imagen, alt: p.alt || "", style: { maxWidth: "100%" } }) : ""
  });

  // Botón rojo centrado. Se inserta a mano; un enlace normal se queda como texto en rojo.
  const des = t => (t || "").replace(/&quot;/g, '"').replace(/&gt;/g, ">").replace(/&lt;/g, "<").replace(/&amp;/g, "&");
  CMS.registerEditorComponent({
    id: "boton", label: "Botón", icon: "smart_button", trigger: "button",
    fields: [
      { name: "texto", label: "Texto del botón", widget: "string" },
      { name: "enlace", label: "Enlace", widget: "string", hint: "Completo, empezando por https://. También vale una página de esta web, como contacto.html, o mailto:correo", pattern: ["^(https?://|mailto:|tel:|[a-z0-9_-]+\\.html).*$", "Tiene que empezar por https://, mailto: o tel:, o ser una página de esta web"] }
    ],
    pattern: /^<p class="centrado"><a class="boton" href="(?<enlace>[^"]*)">(?<texto>[^<]*)<\/a><\/p>$/m,
    fromBlock: m => ({ enlace: des(m.groups.enlace), texto: des(m.groups.texto) }),
    toBlock: p => `<p class="centrado"><a class="boton" href="${cod(p.enlace)}">${cod(p.texto)}</a></p>`,
    htmlSelector: "p.centrado",
    fromBlockHTML: e => { const a = e.querySelector("a.boton"); return a ? { enlace: a.getAttribute("href") || "", texto: a.textContent } : undefined; },
    toBlockHTML: p => `<p class="centrado"><a class="boton" href="${cod(p.enlace)}">${cod(p.texto)}</a></p>`,
    toPreview: p => h("p", { style: { textAlign: "center" } }, h("span", { style: { display: "inline-block", background: "#be1622", color: "#fff", borderRadius: 4, padding: "12px 22px", fontWeight: 700 } }, p.texto || "Botón"))
  });
})();
