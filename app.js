(function () {
  const K = window.CONFIG, G = K.general || {}, B = K.botones || {};
  const C = { nombre: K.nombre, subtitulo: K.subtitulo, webEstatal: K.webEstatal, borrador: !!G.borrador, email: G.email || "" };
  const enlace = k => (B[k] && B[k].enlace) || "";
  const N = [...window.NOTICIAS].sort((a, b) => b.fecha.localeCompare(a.fecha));
  const CAT = {
    movimiento: ["Movimiento estudiantil", "#be1622"],
    feminismo: ["Feminismo revolucionario", "#6f2c91"],
    antifascismo: ["Antifascismo y antirracismo", "#262626"],
    obreros: ["Obreros y estudiantes", "#a33a00"],
    internacional: ["Internacional", "#14593a"]
  };
  const REDES = {
    instagram: ["Síguenos", "en Instagram", "IG", "#b52a76"],
    tiktok: ["Síguenos", "en TikTok", "TT", "#1c1c1c"],
    x: ["Síguenos", "en X", "X", "#41525e"],
    facebook: ["Danos like", "en Facebook", "f", "#0f6ab4"],
    youtube: ["Suscríbete", "al canal de YouTube", "YT", "#d41b14"],
    flickr: ["Todas las fotos", "en nuestro Flickr", "FL", "#d40c63"],
    whatsapp: ["Escríbenos", "por WhatsApp", "WA", "#1d7f46"],
    telegram: ["Suscríbete", "a nuestro Telegram", "TG", "#0077b0"]
  };
  const $ = s => document.querySelector(s);
  const P = new URLSearchParams(location.search);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
  const segura = u => /^https?:\/\//i.test(u) ? u : "#";
  const cat = n => CAT[n.categoria] || CAT.movimiento;
  const fecha = f => new Date(f + "T12:00").toLocaleDateString("es-ES", { day: "2-digit", month: "long", year: "numeric" }).replace(/ de /g, " ");
  const plano = t => new DOMParser().parseFromString(t || "", "text/html").body.textContent;
  const hueco = t => C.borrador ? `<span class="hueco">${t}</span>` : "";

  const foto = (n, rotulo) => n.imagen
    ? `<img class="foto" loading="lazy" alt="" src="${esc(n.imagen)}">`
    : `<span class="foto cartel" style="--c:${cat(n)[1]}"><b>${rotulo === false ? "" : esc(cat(n)[0])}</b></span>`;
  const url = n => esc(n.url);
  // Entradilla con formato: solo negrita, cursiva, listas y enlaces seguros.
  function rico(html) {
    const limpia = nodo => [...nodo.childNodes].map(h => {
      if (h.nodeType === 3) return esc(h.data);
      if (h.nodeType !== 1 || /^(SCRIPT|STYLE|IFRAME|IMG|FIGURE)$/.test(h.tagName)) return "";
      const d = limpia(h), t = h.tagName.toLowerCase();
      if (t === "a") return /^(https?:|mailto:|tel:|\/)/i.test(h.getAttribute("href") || "") ? `<a href="${esc(h.getAttribute("href"))}">${d}</a>` : d;
      if (/^h[1-6]$/.test(t)) return `<p><strong>${d}</strong></p>`;
      if (t === "br") return "<br>";
      if (t === "p" && !d.trim()) return "";
      return /^(p|strong|b|em|i|ul|ol|li)$/.test(t) ? `<${t}>${d}</${t}>` : d;
    }).join("");
    return limpia(new DOMParser().parseFromString(html || "", "text/html").body);
  }
  // Solo la imagen y el titular son enlace, para poder seleccionar el texto.
  const enlaceFoto = n => `<a class="ver" href="${url(n)}" tabindex="-1" aria-hidden="true">${foto(n)}</a>`;
  const titular = n => `<h2><a href="${url(n)}">${esc(n.titulo)}</a></h2>`;
  const resto = n => `<div class="entradilla">${rico(n.entradilla)}</div><div class="pie">${fecha(n.fecha)}<b>${esc(cat(n)[0])}</b></div>`;
  const card = n => `<article class="card">${enlaceFoto(n)}${titular(n)}${resto(n)}</article>`;
  const destacada = n => `<article class="card grande"><div class="tapa">${enlaceFoto(n)}${titular(n)}</div>${resto(n)}</article>`;
  const mini = n => `<a class="mini" href="${url(n)}">${foto(n, false)}<span>${esc(n.titulo)}</span></a>`;
  // Botón con imagen subida desde el gestor, o el de color si no hay imagen.
  const imagen = k => {
    if (k === "logo") return G.logo ? { src: G.logo } : null;
    return B[k] && B[k].imagen ? { src: B[k].imagen, texto: B[k].texto_encima } : null;
  };
  const conImagen = (k, texto) => { const i = imagen(k);
    return `<img src="${esc(i.src)}" alt="${i.texto ? "" : esc(texto)}">` + (i.texto ? `<span class="encima">${esc(texto)}</span>` : ""); };
  const banda = (k, href, t, s) => imagen(k)
    ? `<a class="foto-boton" href="${href}">${conImagen(k, t)}</a>`
    : `<a class="banda" href="${href}"><b>${t}</b>${s}</a>`;
  // Admite el enlace de la publicación o el código de inserción entero; solo se usa la dirección.
  const post = ((B.publicacion || "").match(/instagram\.com\/(?:[\w.]+\/)?(p|reel|tv)\/([\w-]+)/) || []).slice(1).join("/");
  const publicacion = () => post ? `<div class="insta" id="insta"></div>` : "";
  function cargaInstagram() {
    const caja = $("#insta"), dir = "https://www.instagram.com/" + post + "/";
    if (!caja) return;
    const pon = () => {
      caja.innerHTML = `<blockquote class="instagram-media" data-instgrm-permalink="${dir}" data-instgrm-version="14"><a href="${dir}">Ver esta publicación en Instagram</a></blockquote>`;
      if (window.instgrm) return window.instgrm.Embeds.process();
      document.body.append(Object.assign(document.createElement("script"), { src: "https://www.instagram.com/embed.js", async: true }));
    };
    if (!B.publicacion_permiso) return pon();
    caja.innerHTML = `<div class="permiso"><p>Al ver esta publicación, Instagram puede instalar cookies. <a href="cookies.html">Más información</a></p><button class="boton">Ver la publicación</button><a href="${dir}">Abrir en Instagram</a></div>`;
    caja.querySelector("button").onclick = pon;
  }
  const redes = () => `<div class="redes">` + Object.entries(REDES).map(([k, r]) => {
    if (imagen(k) && (enlace(k) || C.borrador)) {
      const h = conImagen(k, r[0] + " " + r[1]);
      return enlace(k) ? `<a class="foto-boton" href="${esc(segura(enlace(k)))}">${h}</a>` : `<div class="foto-boton falta">${h}<span class="hueco">Falta el enlace</span></div>`;
    }
    const dentro = `<i aria-hidden="true">${r[2]}</i><span><b>${r[0].toUpperCase()}</b> ${r[1]}`;
    if (enlace(k)) return `<a class="red" style="--c:${r[3]}" href="${esc(segura(enlace(k)))}">${dentro}</span></a>`;
    return C.borrador ? `<div class="red falta" style="--c:${r[3]}">${dentro} (falta enlace)</span></div>` : "";
  }).join("") + `</div>`;

  function rejilla(lista, enlace) {
    if (!lista.length) return `<p>Todavía no hay nada publicado aquí.</p>`;
    const total = Math.ceil(lista.length / 9);
    const pag = Math.min(total, Math.max(1, parseInt(P.get("p"), 10) || 1));
    let h = `<div class="rejilla">${lista.slice((pag - 1) * 9, pag * 9).map(n => card(n)).join("")}</div>`;
    if (total > 1) h += `<div class="paginas">` + Array.from({ length: total }, (_, i) =>
      `<a class="${i + 1 === pag ? "on" : ""}" href="${enlace}p=${i + 1}">${i + 1}</a>`).join("") + `</div>`;
    return h;
  }

  // Cabecera y pie comunes
  const pagina = document.body.dataset.page;
  const item = (id, href, t, s, sub) => `<div><a class="${pagina === id ? "on" : ""}" href="${href}">${t}${s ? `<small>${s}</small>` : ""}</a>${sub ? `<div class="sub">${sub}</div>` : ""}</div>`;
  const opcion = (href, t, s) => `<a href="${href}">${t}${s ? `<small>${s}</small>` : ""}</a>`;
  // La primera palabra de cada sección va en negrita y el resto debajo, en gris.
  const subNoticias = Object.entries(CAT).map(([k, v]) => { const [t, ...s] = v[0].split(" "); return opcion("noticias.html?cat=" + k, t, s.join(" ")); }).join("");
  const subAfiliate = opcion("afiliate.html", "Afíliate", "al sindicato") + opcion("organiza.html", "Legaliza", "el sindicato en tu IES") + opcion("contacto.html", "Contacta", "con nosotros");
  document.body.insertAdjacentHTML("afterbegin",
    (C.borrador ? `<div class="aviso">Web en preparación: faltan datos por completar</div>` : "") +
    `<header><div class="w">
      ${imagen("logo")
        ? `<a class="logo" href="index.html"><img src="${esc(imagen("logo").src)}" alt="${esc(C.nombre + ". " + C.subtitulo)}"></a>`
        : `<a class="marca" href="index.html"><b>${esc(C.nombre)}</b><span>${esc(C.subtitulo)}</span></a>`}
      <div class="arriba">${imagen("logo") ? `<b class="lugar">${esc(C.nombre)}</b>` : ""}<a href="${esc(C.webEstatal)}">Ir a la web estatal</a>
        <button class="menu" aria-expanded="false">Menú</button>
        <form class="buscar" action="noticias.html"><input name="q" type="search" aria-label="Buscar noticias" placeholder="Buscar..."><button>Ir</button></form></div>
      <nav aria-label="Principal">${item("inicio", "index.html", "INICIO")}
        ${item("afiliate", "afiliate.html", "AFÍLIATE", "CONTACTA CON NOSOTROS", subAfiliate)}
        ${item("noticias", "noticias.html", "NOTICIAS", "", subNoticias)}
        ${item("derechos", "derechos.html", "CONOCE", "TUS DERECHOS")}
        ${item("cronicas", "cronicas.html", "CRÓNICAS Y FOTOS", "DE LAS MOVILIZACIONES")}</nav>
    </div></header>`);
  if (imagen("logo")) document.head.append(Object.assign(document.createElement("link"), { rel: "icon", href: imagen("logo").src }));
  $(".menu").onclick = e => e.target.setAttribute("aria-expanded", $("nav").classList.toggle("abierto"));
  document.body.insertAdjacentHTML("beforeend", `<footer><div class="w">
      <div><strong>${esc(C.nombre)}</strong><p>${esc(C.subtitulo)}</p>
        <p>${C.email ? `<a href="mailto:${esc(C.email)}">${esc(C.email)}</a>` : C.borrador ? "Falta el correo" : ""}</p>
        <p><a href="privacidad.html">Política de privacidad</a> | <a href="cookies.html">Política de cookies</a></p></div>
      <ul><li><a href="afiliate.html">Afíliate</a></li><li><a href="contacto.html">Contacta con nosotros</a></li><li><a href="organiza.html">Organízate en tu centro</a></li><li><a href="newsletter.html">Newsletter</a></li><li><a href="derechos.html">Conoce tus derechos</a></li></ul>
      <ul><li><a href="cronicas.html">Crónicas y fotos</a></li>${Object.entries(CAT).map(([k, v]) => `<li><a href="noticias.html?cat=${k}">${v[0]}</a></li>`).join("")}</ul>
    </div><div class="fin">Web de la sección de Castilla y León. La web estatal es <a href="${esc(C.webEstatal)}">sindicatodeestudiantes.net</a></div></footer>`);

  // Contenido de cada página
  const z = $("#contenido");
  if (pagina === "inicio") {
    const d = N.find(n => n.destacada) || N[0];
    const r = N.filter(n => n !== d);
    z.innerHTML = `<div class="portada${post ? " igualada" : ""}"><div class="principal">${d ? destacada(d) : ""}
        ${banda("afiliate", "afiliate.html", "Afíliate y apoya", "la lucha en Castilla y León")}
        ${banda("newsletter", "newsletter.html", "Newsletter", "Recibe todas las novedades")}</div>
      <div class="caja${post ? " con-insta" : ""}">${redes()}${publicacion()}</div></div>
      <div class="rejilla">${r.slice(0, 5).map(n => card(n)).join("")}<div class="lista">${r.slice(5, 10).map(mini).join("")}</div></div>`;
    cargaInstagram();
  }
  if (pagina === "noticias" && z) {
    const c = CAT[P.get("cat")] ? P.get("cat") : "", q = (P.get("q") || "").trim();
    const norm = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const l = N.filter(n => (!c || n.categoria === c) && (!q || norm(n.titulo + " " + plano(n.texto)).includes(norm(q))));
    const t = q ? "Resultados: " + q : c ? CAT[c][0] : "Noticias";
    document.title = t + " | " + C.nombre;
    z.innerHTML = `<h1 class="titulo">${esc(t)}</h1>` + rejilla(l, "?" + (c ? `cat=${c}&` : "") + (q ? `q=${encodeURIComponent(q)}&` : ""));
  }
  if (pagina === "cronicas") z.innerHTML = `<h1 class="titulo">Crónicas y fotos</h1>` + rejilla(N.filter(n => n.cronica), "?");
  const art = $("#articulo");
  if (art) {
    const n = N.find(x => x.url === art.dataset.url);
    if (n) {
      art.insertAdjacentHTML("afterbegin", foto(n));
      art.querySelector("h1").insertAdjacentHTML("afterend", `<p class="firma"><span>${fecha(n.fecha)}</span> | ${esc(art.dataset.autor || "Sindicato de Estudiantes · Castilla y León")}</p>`);
    }
  }
  // En las páginas, un enlace en negrita solo en su línea se ve como botón.
  document.querySelectorAll(".pagina>p").forEach(p => {
    const l = p.querySelector("a");
    if (l && p.querySelector("strong") && l.textContent.trim() === p.textContent.trim()) { l.className = "boton"; p.className = "centrado"; }
  });
  const lat = $("#lateral");
  if (lat) lat.innerHTML = redes() + `<div class="lista">${N.slice(0, 6).map(mini).join("")}</div>`;
  const prov = $("#provincias");
  if (prov) prov.innerHTML = (K.provincias || []).map(p => [p.nombre, p.contacto]).filter(([, v]) => v || C.borrador)
    .map(([k, v]) => `<details><summary>${esc(k)}</summary><div>${v ? esc(v) : hueco("Falta el contacto de esta provincia")}</div></details>`).join("");
  document.querySelectorAll("[data-email]").forEach(e => {
    e.innerHTML = C.email ? `<a href="mailto:${esc(C.email)}">${esc(C.email)}</a>` : hueco("falta el correo");
  });
  document.querySelectorAll("[data-estatal]").forEach(e => { e.href = C.webEstatal; });
  document.querySelectorAll("[data-dato]").forEach(e => { e.innerHTML = G[e.dataset.dato] ? esc(G[e.dataset.dato]) : hueco(e.dataset.falta); });
})();
