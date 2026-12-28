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
  // Iconos de la cabecera: Font Awesome Free (fontawesome.com), licencia CC BY 4.0.
  const ICONOS = {
    instagram: [448, "M224.1 141c-63.6 0-114.9 51.3-114.9 114.9s51.3 114.9 114.9 114.9S339 319.5 339 255.9 287.7 141 224.1 141zm0 189.6c-41.1 0-74.7-33.5-74.7-74.7s33.5-74.7 74.7-74.7 74.7 33.5 74.7 74.7-33.6 74.7-74.7 74.7zm146.4-194.3c0 14.9-12 26.8-26.8 26.8-14.9 0-26.8-12-26.8-26.8s12-26.8 26.8-26.8 26.8 12 26.8 26.8zm76.1 27.2c-1.7-35.9-9.9-67.7-36.2-93.9-26.2-26.2-58-34.4-93.9-36.2-37-2.1-147.9-2.1-184.9 0-35.8 1.7-67.6 9.9-93.9 36.1s-34.4 58-36.2 93.9c-2.1 37-2.1 147.9 0 184.9 1.7 35.9 9.9 67.7 36.2 93.9s58 34.4 93.9 36.2c37 2.1 147.9 2.1 184.9 0 35.9-1.7 67.7-9.9 93.9-36.2 26.2-26.2 34.4-58 36.2-93.9 2.1-37 2.1-147.8 0-184.8zM398.8 388c-7.8 19.6-22.9 34.7-42.6 42.6-29.5 11.7-99.5 9-132.1 9s-102.7 2.6-132.1-9c-19.6-7.8-34.7-22.9-42.6-42.6-11.7-29.5-9-99.5-9-132.1s-2.6-102.7 9-132.1c7.8-19.6 22.9-34.7 42.6-42.6 29.5-11.7 99.5-9 132.1-9s102.7-2.6 132.1 9c19.6 7.8 34.7 22.9 42.6 42.6 11.7 29.5 9 99.5 9 132.1s2.7 102.7-9 132.1z"],
    facebook: [320, "M80 299.3V512H196V299.3h86.5l18-97.8H196V166.9c0-51.7 20.3-71.5 72.7-71.5c16.3 0 29.4 .4 37 1.2V7.9C291.4 4 256.4 0 236.2 0C129.3 0 80 50.5 80 159.4v42.1H14v97.8H80z"],
    x: [512, "M389.2 48h70.6L305.6 224.2 487 464H345L233.7 318.6 106.5 464H35.8L200.7 275.5 26.8 48H172.4L272.9 180.9 389.2 48zM364.4 421.8h39.1L151.1 88h-42L364.4 421.8z"],
    tiktok: [448, "M448,209.91a210.06,210.06,0,0,1-122.77-39.25V349.38A162.55,162.55,0,1,1,185,188.31V278.2a74.62,74.62,0,1,0,52.23,71.18V0l88,0a121.18,121.18,0,0,0,1.86,22.17h0A122.18,122.18,0,0,0,381,102.39a121.43,121.43,0,0,0,67,20.14Z"],
    youtube: [576, "M549.655 124.083c-6.281-23.65-24.787-42.276-48.284-48.597C458.781 64 288 64 288 64S117.22 64 74.629 75.486c-23.497 6.322-42.003 24.947-48.284 48.597-11.412 42.867-11.412 132.305-11.412 132.305s0 89.438 11.412 132.305c6.281 23.65 24.787 41.5 48.284 47.821C117.22 448 288 448 288 448s170.78 0 213.371-11.486c23.497-6.321 42.003-24.171 48.284-47.821 11.412-42.867 11.412-132.305 11.412-132.305s0-89.438-11.412-132.305zm-317.51 213.508V175.185l142.739 81.205-142.739 81.201z"],
    lupa: [512, "M416 208c0 45.9-14.9 88.3-40 122.7L502.6 457.4c12.5 12.5 12.5 32.8 0 45.3s-32.8 12.5-45.3 0L330.7 376c-34.4 25.2-76.8 40-122.7 40C93.1 416 0 322.9 0 208S93.1 0 208 0S416 93.1 416 208zM208 352a144 144 0 1 0 0-288 144 144 0 1 0 0 288z"]
  };
  const icono = k => `<svg viewBox="0 0 ${ICONOS[k][0]} 512" aria-hidden="true"><path d="${ICONOS[k][1]}"/></svg>`;
  const iconos = Object.keys(ICONOS).filter(k => REDES[k] && enlace(k)).map(k => `<a href="${esc(segura(enlace(k)))}" aria-label="${REDES[k].slice(0, 2).join(" ")}">${icono(k)}</a>`).join("");
  // La primera palabra de cada sección va en negrita y el resto debajo, en gris.
  const subNoticias = Object.entries(CAT).map(([k, v]) => { const [t, ...s] = v[0].split(" "); return opcion("noticias.html?cat=" + k, t, s.join(" ")); }).join("");
  const subAfiliate = opcion("afiliate.html", "Afíliate", "al sindicato") + opcion("organiza.html", "Legaliza", "el sindicato en tu IES") + opcion("contacto.html", "Contacta", "con nosotros");
  document.body.insertAdjacentHTML("afterbegin",
    (C.borrador ? `<div class="aviso">Web en preparación: faltan datos por completar</div>` : "") +
    `<header><div class="w">
      ${imagen("logo")
        ? `<a class="logo" href="index.html"><img src="${esc(imagen("logo").src)}" alt="${esc(C.nombre + ". " + C.subtitulo)}"></a>`
        : `<a class="marca" href="index.html"><b>${esc(C.nombre)}</b><span>${esc(C.subtitulo)}</span></a>`}
      <div class="arriba"><div class="lugar">${imagen("logo") ? `<b>${esc(C.nombre)}</b>` : ""}<a href="${esc(C.webEstatal)}">Ir a la web estatal</a></div>
        <button class="menu" aria-expanded="false">Menú</button>
        <form class="buscar" action="noticias.html"><input name="q" type="search" aria-label="Buscar noticias" placeholder="Buscar..."><button aria-label="Buscar">${icono("lupa")}</button></form>
        <div class="iconos">${iconos}</div></div>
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
