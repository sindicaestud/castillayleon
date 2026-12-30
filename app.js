(function () {
  const K = window.CONFIG, G = K.general || {}, B = K.botones || {};
  const C = { nombre: K.nombre, subtitulo: K.subtitulo, webEstatal: K.webEstatal, borrador: !!G.borrador, email: G.email || "" };
  // Redes sociales: un solo dato por red (panel, Redes sociales) para toda la web. Vale el usuario o el enlace entero.
  const PERFIL = {
    instagram: u => `https://www.instagram.com/${u}/`, tiktok: u => "https://www.tiktok.com/@" + u, x: u => "https://x.com/" + u,
    facebook: u => "https://www.facebook.com/" + u, youtube: u => "https://www.youtube.com/@" + u, flickr: u => `https://www.flickr.com/photos/${u}/`,
    telegram: u => "https://t.me/" + u,
    whatsapp: u => { const n = u.replace(/\D/g, "").replace(/^00/, ""); return `https://wa.me/${n.length === 9 ? "34" + n : n}?text=` + encodeURIComponent("Quiero información o afiliarme al Sindicato de Estudiantes"); }
  };
  const enlace = k => {
    const v = String((K.redes || {})[k] || "").trim();
    return !v || /^https?:\/\//i.test(v) ? v : v.includes("/") ? "https://" + v : PERFIL[k](k === "whatsapp" ? v : encodeURIComponent(v.replace(/^@/, "")));
  };
  const N = [...(window.NOTICIAS || (window.PAGINA || {}).lista || [])].sort((a, b) => b.fecha.localeCompare(a.fecha));
  const CAT = Object.fromEntries((K.secciones || []).map(s => [s.id, [s.nombre, s.color]]));
  const seccion = k => "articulos/" + k + "/";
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
  const sinTildes = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
  const segura = u => /^https?:\/\//i.test(u) ? u : "#";
  const cat = n => CAT[n.categoria] || Object.values(CAT)[0];
  const fecha = f => new Date(f + "T12:00").toLocaleDateString("es-ES", { day: "2-digit", month: "long", year: "numeric" }).replace(/ de /g, " ");
  const hueco = t => C.borrador ? `<span class="hueco">${t}</span>` : "";

  // Con «Fotos rápidas» (Ajustes generales), las fotos de imgBB pasan por Cloudflare, que guarda una copia una semana.
  const IBB = "https://i.ibb.co/", RAPIDA = "https://imagenes-castillayleon.yellow-cherry-0a60.workers.dev/f/";
  const via = u => G.fotos_rapidas ? String(u || "").replace(IBB, RAPIDA) : u;
  const ligera = u => via((window.CONFIG.ligeras || {})[u] || u);
  // Si una foto falla, se vuelve a pedir la original de imgBB, hasta tres veces.
  const reintenta = i => { const u = i.dataset.original || (i.src.startsWith(RAPIDA) ? i.src.replace(RAPIDA, IBB) : ""), n = +i.dataset.intento || 0; if (!u || n > 2) return; i.dataset.intento = n + 1; setTimeout(() => { i.src = u + (n ? "?r=" + n : ""); }, n * 2000); };
  document.addEventListener("error", e => { if (e.target.tagName === "IMG") reintenta(e.target); }, true);
  document.querySelectorAll("#contenido img, #articulo img, main img.foto").forEach(i => { if (i.complete && !i.naturalWidth) reintenta(i); });
  let pintadas = 0;
  const foto = (n, rotulo) => n.imagen
    ? `<img class="foto"${pintadas++ < 3 ? "" : ` loading="lazy"`} decoding="async" alt="" src="${esc(via(n.mini || n.imagen))}" data-original="${esc(n.imagen)}">`
    : `<span class="foto cartel" style="--c:${cat(n)[1]}"><b>${rotulo === false ? "" : esc(cat(n)[0])}</b></span>`;
  const url = n => esc(n.url);
  // Entradilla con formato: solo negrita, cursiva, listas y enlaces seguros.
  function rico(html) {
    const limpia = nodo => [...nodo.childNodes].map(h => {
      if (h.nodeType === 3) return esc(h.data);
      if (h.nodeType !== 1 || /^(SCRIPT|STYLE|IFRAME|IMG|FIGURE|ASIDE)$/.test(h.tagName)) return "";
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
  const entradilla = n => `<div class="entradilla">${rico(n.entradilla)}</div>`;
  const pie = n => `<div class="pie">${fecha(n.fecha)}<b><a href="${seccion(n.categoria)}">${esc(cat(n)[0])}</a></b></div>`;
  const resto = n => entradilla(n) + pie(n);
  // El titular y el texto van en una caja de alto fijo: lo que no cabe se mete por debajo de la barra de la fecha.
  const card = n => `<article class="card">${enlaceFoto(n)}<div class="cuerpo">${titular(n)}${entradilla(n)}</div>${pie(n)}</article>`;
  const destacada = n => `<article class="card grande"><div class="tapa">${enlaceFoto(n)}${titular(n)}</div>${resto(n)}</article>`;
  const mini = n => `<a class="mini" href="${url(n)}">${foto(n, false)}<span>${esc(n.titulo)}</span></a>`;
  // Botón con imagen subida desde el gestor, o el de color si no hay imagen.
  const imagen = k => {
    if (k === "logo") return G.logo ? { src: ligera(G.logo) } : null;
    return B[k] && B[k].imagen ? { src: ligera(B[k].imagen), texto: B[k].texto_encima } : null;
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
    if (COOKIES.tiene("redes")) return pon();
    COOKIES.alCambiar(() => COOKIES.tiene("redes") && pon());
    caja.innerHTML = `<div class="permiso"><p>Para ver aquí las publicaciones hay que aceptar las cookies de redes sociales. <a href="cookies.html">Más información</a></p><button class="boton">Aceptar y ver</button><a href="${dir}">Abrir en Instagram</a></div>`;
    caja.querySelector("button").onclick = () => COOKIES.acepta("redes");
  }
  // Publicaciones de redes dentro de los artículos y las páginas. Sin permiso de cookies se ve un aviso con el enlace.
  const guion = {};
  const carga = src => guion[src] || (guion[src] = new Promise((ok, mal) => document.body.append(Object.assign(document.createElement("script"), { src, async: true, onload: ok, onerror: mal }))));
  function publicaciones() {
    const marco = (src, titulo) => `<iframe src="${src}" title="${titulo}" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`;
    const TIPO = [
      ["Instagram", "ig", /instagram\.com\/(p|reel|tv)\/([\w-]+)/, (c, m) => {
        const d = `https://www.instagram.com/${m[1]}/${m[2]}/`;
        c.innerHTML = `<blockquote class="instagram-media" data-instgrm-captioned data-instgrm-permalink="${d}" data-instgrm-version="14"><a href="${d}">Ver la publicación en Instagram</a></blockquote>`;
        return window.instgrm ? window.instgrm.Embeds.process() : carga("https://www.instagram.com/embed.js").then(() => window.instgrm && window.instgrm.Embeds.process());
      }],
      ["X", "equis", /x\.com\/\w+\/status\/(\d+)/, (c, m, enlace) => carga("https://platform.twitter.com/widgets.js").then(() => new Promise(ok => window.twttr.ready(ok))).then(t => {
        c.innerHTML = "";
        return t.widgets.createTweet(m[1], c, { lang: "es", dnt: true });
      }).then(e => { if (!e) c.innerHTML = enlace; })],
      ["YouTube", "vertical", /youtube\.com\/shorts\/([\w-]{11})/, (c, m) => { c.innerHTML = marco("https://www.youtube-nocookie.com/embed/" + m[1], "Vídeo de YouTube"); }],
      ["YouTube", "video", /youtube\.com\/watch\?v=([\w-]{11})/, (c, m) => { c.innerHTML = marco("https://www.youtube-nocookie.com/embed/" + m[1], "Vídeo de YouTube"); }],
      ["TikTok", "vertical", /tiktok\.com\/@[\w.-]+\/(?:video|photo)\/(\d+)/, (c, m) => { c.innerHTML = marco("https://www.tiktok.com/player/v1/" + m[1], "Vídeo de TikTok"); }]
    ];
    document.querySelectorAll(".publi").forEach(c => {
      const a = c.querySelector("a"), dir = a ? a.href : "";
      for (const [red, clase, re, inserta] of TIPO) {
        const m = dir.match(re);
        if (!m) continue;
        const enlace = `<a href="${esc(dir)}">Ver la publicación en ${red}</a>`;
        let puesta = false;
        const pon = () => { if (puesta) return; puesta = true; Promise.resolve(inserta(c, m, enlace)).catch(() => { c.innerHTML = enlace; }); };
        c.classList.add(clase);
        if (COOKIES.tiene("redes")) return pon();
        COOKIES.alCambiar(() => COOKIES.tiene("redes") && pon());
        c.innerHTML = `<div class="permiso"><p>Para ver aquí las publicaciones hay que aceptar las cookies de redes sociales. <a href="cookies.html">Más información</a></p><button class="boton">Aceptar y ver</button><a href="${esc(dir)}">Abrir en ${red}</a></div>`;
        c.querySelector("button").onclick = () => COOKIES.acepta("redes");
        return;
      }
    });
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

  // Con «total», la lista ya es solo la página que toca.
  function rejilla(lista, enlace, pinta = card, cuantos = 0) {
    if (!lista.length) return `<p>Todavía no hay nada publicado aquí.</p>`;
    const total = Math.ceil((cuantos || lista.length) / 9);
    const pag = Math.min(total, Math.max(1, parseInt(P.get("p"), 10) || 1));
    let h = `<div class="rejilla">${(cuantos ? lista : lista.slice((pag - 1) * 9, pag * 9)).map(n => pinta(n)).join("")}</div>`;
    // Con muchas páginas solo salen la primera, la última y las cercanas.
    const cerca = Array.from({ length: total }, (_, i) => i + 1).filter(i => total < 10 || i === 1 || i === total || Math.abs(i - pag) < 3);
    if (total > 1) h += `<div class="paginas">` + cerca.map((i, k) =>
      (k && i - cerca[k - 1] > 1 ? `<span>…</span>` : "") + `<a class="${i === pag ? "on" : ""}" href="${enlace}p=${i}">${i}</a>`).join("") + `</div>`;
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
    lupa: [512, "M416 208c0 45.9-14.9 88.3-40 122.7L502.6 457.4c12.5 12.5 12.5 32.8 0 45.3s-32.8 12.5-45.3 0L330.7 376c-34.4 25.2-76.8 40-122.7 40C93.1 416 0 322.9 0 208S93.1 0 208 0S416 93.1 416 208zM208 352a144 144 0 1 0 0-288 144 144 0 1 0 0 288z"],
    flickr: [448, "M400 32H48C21.5 32 0 53.5 0 80v352c0 26.5 21.5 48 48 48h352c26.5 0 48-21.5 48-48V80c0-26.5-21.5-48-48-48zM144.5 319c-35.1 0-63.5-28.4-63.5-63.5s28.4-63.5 63.5-63.5 63.5 28.4 63.5 63.5-28.4 63.5-63.5 63.5zm159 0c-35.1 0-63.5-28.4-63.5-63.5s28.4-63.5 63.5-63.5 63.5 28.4 63.5 63.5-28.4 63.5-63.5 63.5z"],
    whatsapp: [448, "M380.9 97.1C339 55.1 283.2 32 223.9 32c-122.4 0-222 99.6-222 222 0 39.1 10.2 77.3 29.6 111L0 480l117.7-30.9c32.4 17.7 68.9 27 106.1 27h.1c122.3 0 224.1-99.6 224.1-222 0-59.3-25.2-115-67.1-157zm-157 341.6c-33.2 0-65.7-8.9-94-25.7l-6.7-4-69.8 18.3L72 359.2l-4.4-7c-18.5-29.4-28.2-63.3-28.2-98.2 0-101.7 82.8-184.5 184.6-184.5 49.3 0 95.6 19.2 130.4 54.1 34.8 34.9 56.2 81.2 56.1 130.5 0 101.8-84.9 184.6-186.6 184.6zm101.2-138.2c-5.5-2.8-32.8-16.2-37.9-18-5.1-1.9-8.8-2.8-12.5 2.8-3.7 5.6-14.3 18-17.6 21.8-3.2 3.7-6.5 4.2-12 1.4-32.6-16.3-54-29.1-75.5-66-5.7-9.8 5.7-9.1 16.3-30.3 1.8-3.7.9-6.9-.5-9.7-1.4-2.8-12.5-30.1-17.1-41.2-4.5-10.8-9.1-9.3-12.5-9.5-3.2-.2-6.9-.2-10.6-.2-3.7 0-9.7 1.4-14.8 6.9-5.1 5.6-19.4 19-19.4 46.3 0 27.3 19.9 53.7 22.6 57.4 2.8 3.7 39.1 59.7 94.8 83.8 35.2 15.2 49 16.5 66.6 13.9 10.7-1.6 32.8-13.4 37.4-26.4 4.6-13 4.6-24.1 3.2-26.4-1.3-2.5-5-3.9-10.5-6.6z"],
    telegram: [496, "M248,8C111.033,8,0,119.033,0,256S111.033,504,248,504,496,392.967,496,256,384.967,8,248,8ZM362.952,176.66c-3.732,39.215-19.881,134.378-28.1,178.3-3.476,18.584-10.322,24.816-16.948,25.425-14.4,1.326-25.338-9.517-39.287-18.661-21.827-14.308-34.158-23.215-55.346-37.177-24.485-16.135-8.612-25,5.342-39.5,3.652-3.793,67.107-61.51,68.335-66.746.153-.655.3-3.1-1.154-4.384s-3.59-.849-5.135-.5q-3.283.746-104.608,69.142-14.845,10.194-26.894,9.934c-8.855-.191-25.888-5.006-38.551-9.123-15.531-5.048-27.875-7.717-26.8-16.291q.84-6.7,18.45-13.7,108.446-47.248,144.628-62.3c68.872-28.647,83.183-33.623,92.511-33.789,2.052-.034,6.639.474,9.61,2.885a10.452,10.452,0,0,1,3.53,6.716A43.765,43.765,0,0,1,362.952,176.66Z"],
    barras: [448, "M32 92h384v38H32zM32 237h384v38H32zM32 382h384v38H32z"]
  };
  const icono = k => `<svg viewBox="0 0 ${ICONOS[k][0]} 512" aria-hidden="true"><path d="${ICONOS[k][1]}"/></svg>`;
  const circulos = lista => lista.filter(k => enlace(k)).map(k => `<a href="${esc(segura(enlace(k)))}" aria-label="${REDES[k].slice(0, 2).join(" ")}">${icono(k)}</a>`).join("");
  const cinco = ["instagram", "facebook", "x", "tiktok", "youtube"];
  const iconos = circulos(cinco);
  // Solo en el móvil: todas las redes en círculos.
  const redondos = `<div class="redondos">${circulos([...cinco, "flickr", "whatsapp", "telegram"])}</div>`;
  // La primera palabra de cada sección va en negrita y el resto debajo, en gris.
  const subNoticias = `<a class="solo-movil" href="articulos/">Todas<small>las noticias</small></a>` + Object.entries(CAT).map(([k, v]) => { const [t, ...s] = v[0].split(" "); return opcion(seccion(k), t, s.join(" ")); }).join("");
  const subAfiliate = opcion("afiliate.html", "Afíliate", "al sindicato") + opcion("organiza.html", "Legaliza", "el sindicato en tu IES") + opcion("contacto.html", "Contacta", "con nosotros");
  document.body.insertAdjacentHTML("afterbegin",
    (C.borrador ? `<div class="aviso">Web en preparación: faltan datos por completar</div>` : "") +
    `<header><div class="w">
      ${imagen("logo")
        ? `<a class="logo" href="index.html"><img src="${esc(imagen("logo").src)}" alt="${esc(C.nombre + ". " + C.subtitulo)}"></a>`
        : `<a class="marca" href="index.html"><b>${esc(C.nombre)}</b><span>${esc(C.subtitulo)}</span></a>`}
      <div class="arriba"><div class="lugar">${imagen("logo") ? `<b>${esc(C.nombre)}</b>` : ""}<a href="${esc(C.webEstatal)}">Ir a la web estatal</a></div>
        <button class="menu" aria-expanded="false" aria-label="Menú">${icono("barras")}</button>
        <form class="buscar" action="articulos/"><input name="q" type="search" aria-label="Buscar noticias" placeholder="Buscar..."><button aria-label="Buscar">${icono("lupa")}</button></form>
        <div class="iconos">${iconos}</div></div>
      <nav aria-label="Principal">${item("inicio", "index.html", "INICIO")}
        ${item("afiliate", "afiliate.html", "AFÍLIATE", "CONTACTA CON NOSOTROS", subAfiliate)}
        ${item("noticias", "articulos/", "NOTICIAS", "", subNoticias)}
        ${item("derechos", "derechos.html", "CONOCE", "TUS DERECHOS")}
        ${item("cronicas", "cronicas.html", "CRÓNICAS Y FOTOS", "DE LAS MOVILIZACIONES")}</nav>
    </div></header>`);
  if (imagen("logo")) document.head.append(Object.assign(document.createElement("link"), { rel: "icon", href: imagen("logo").src }));
  // La búsqueda también va sin tildes en la dirección; los resultados son los mismos.
  $(".buscar").addEventListener("submit", e => {
    const q = sinTildes(e.target.q.value.trim()); e.preventDefault();
    if (q) location.href = "articulos/?q=" + encodeURIComponent(q).replace(/%20/g, "+"); else e.target.q.focus();
  });
  $(".menu").onclick = e => e.currentTarget.setAttribute("aria-expanded", $("nav").classList.toggle("abierto"));
  // En el móvil, tocar un apartado con submenú lo despliega.
  const movil = matchMedia("(max-width:900px)");
  document.querySelectorAll("nav .sub").forEach(sub => {
    const a = sub.previousElementSibling;
    a.addEventListener("click", e => {
      if (!movil.matches) return;
      e.preventDefault();
      const ya = sub.parentNode.classList.contains("desplegado");
      document.querySelectorAll("nav .desplegado").forEach(d => { d.classList.remove("desplegado"); d.firstElementChild.setAttribute("aria-expanded", false); });
      sub.parentNode.classList.toggle("desplegado", !ya); a.setAttribute("aria-expanded", !ya);
    });
  });
  const mapa = lista => lista.map(([href, t]) => `<li><a href="${href}">${t}</a></li>`).join("");
  document.body.insertAdjacentHTML("beforeend", `<footer><div class="w">
      <div>${G.logo_pie ? `<img class="logo-pie" src="${esc(G.logo_pie)}" alt="Sindicato de Estudiantes">` : `<div class="logo-pie"><strong>${esc(C.nombre)}</strong>${esc(C.subtitulo)}</div>`}
        ${C.email ? `<p><span>Email:</span> <a class="correo" href="mailto:${esc(C.email)}">${esc(C.email)}</a></p>` : C.borrador ? "<p>Falta el correo</p>" : ""}
        <p><a href="https://ikaslesindikatua.net/">Euskara</a> | <a href="https://sindicatdestudiants.net/">Català</a></p>
        <p><a href="${esc(C.webEstatal)}">Web estatal</a></p>
        <p><a href="privacidad.html">Política de privacidad</a> | <a href="cookies.html">Política de cookies</a> | <a href="#cookies-panel">Configurar cookies</a></p></div>
      <ul><li class="cabeza">Mapa web</li>${mapa([["afiliate.html", "Afíliate"], ["contacto.html", "Contacta con nosotros"], ["organiza.html", "Legaliza el Sindicato en tu IES"], ["newsletter.html", "Suscríbete a la newsletter"], ["derechos.html", "Conoce tus derechos"]])}</ul>
      <ul>${mapa([["cronicas.html", "Crónicas y fotos de las manifestaciones"], ...Object.entries(CAT).map(([k, v]) => [seccion(k), k === "obreros-y-estudiantes" ? "Obreros y estudiantes unidos y adelante" : v[0]])])}</ul>
    </div><div class="fin"><div class="w"><span>© Sindicato de Estudiantes · ${esc(C.nombre)} ${new Date().getFullYear()}</span>${redondos}</div></div></footer>`);

  // Contenido de cada página
  const z = $("#contenido");
  if (pagina === "inicio") {
    const v = N.filter(n => !n.hemeroteca), d = v.find(n => n.destacada) || v[0];
    const r = v.filter(n => n !== d);
    z.innerHTML = `<h1 class="oculto">Sindicato de Estudiantes de Castilla y León</h1><div class="portada${post ? " igualada" : ""}"><div class="principal">${d ? destacada(d) : ""}
        ${banda("afiliate", "afiliate.html", "Afíliate y apoya", "la lucha en Castilla y León")}
        ${banda("newsletter", "newsletter.html", "Newsletter", "Recibe todas las novedades")}${redondos}</div>
      <div class="caja${post ? " con-insta" : ""}">${redes()}${publicacion()}</div></div>
      <div class="rejilla">${r.slice(0, 5).map(n => card(n)).join("")}<div class="lista">${r.slice(5, 10).map(mini).join("")}</div></div>`;
    // La publicación de Instagram no se muestra en el móvil, así que tampoco se carga.
    if (movil.matches) movil.addEventListener("change", cargaInstagram, { once: true }); else cargaInstagram();
  }
  if (pagina === "noticias" && z) {
    const c = document.body.dataset.seccion || "", q = (P.get("q") || "").trim();
    if (q) buscaEn(q);
    else listado(c);
  }
  // Cada página del listado trae solo sus 9 artículos. La primera viene ya dentro de la página.
  function version() { return document.querySelector('script[src*="app.js"]').src.split("?")[1] || ""; }
  async function listado(c) {
    const titulo = `<h1 class="titulo">${esc(c ? CAT[c][0] : "Artículos")}</h1>`, dir = (c ? seccion(c) : "articulos/") + "?";
    const total = window.PAGINA.total, pag = Math.min(Math.ceil(total / 9) || 1, Math.max(1, parseInt(P.get("p"), 10) || 1));
    if (pag === 1) { z.innerHTML = titulo + rejilla(N, dir, card, total); return; }
    z.innerHTML = titulo + `<p class="cuenta" role="status">Cargando…</p>`;
    let lista;
    try {
      const r = await fetch(`datos/${c || "todas"}-${pag}.json?${version()}`);
      if (!r.ok) throw 0;
      lista = (await r.json()).lista;
    } catch (e) {
      // Recién publicado un artículo puede faltar la última página: entonces se saca de la lista entera.
      await carga("noticias.js?" + version()).catch(() => {});
      lista = [...(window.NOTICIAS || [])].sort((a, b) => b.fecha.localeCompare(a.fecha)).filter(n => !c || n.categoria === c).slice((pag - 1) * 9, pag * 9);
    }
    z.innerHTML = titulo + rejilla(lista, dir, card, total);
  }
  // Buscador: artículos y páginas enteros, con todas las palabras en cualquier orden, sin tildes y en singular o plural.
  async function buscaEn(q) {
    const rotulo = `<h1 class="titulo">Resultados: ${esc(q)}</h1>`;
    document.title = "Resultados: " + q + " | " + C.nombre;
    $(".buscar input").value = q;
    z.innerHTML = rotulo + `<p class="cuenta" role="status">Buscando…</p>`;
    const raiz = p => p.length > 5 && p.endsWith("es") ? p.slice(0, -2) : p.length > 3 && p.endsWith("s") ? p.slice(0, -1) : p;
    const sueltas = sinTildes(q).split(/[^a-z0-9]+/).filter(Boolean);
    const utiles = sueltas.filter(p => !/^(a|al|con|de|del|el|en|la|las|los|o|para|por|que|se|su|un|una|y)$/.test(p));
    const palabras = [...new Set((utiles.length ? utiles : sueltas).map(raiz))];
    let datos;
    try {
      const [r] = await Promise.all([fetch("buscar.json?" + version()), carga("noticias.js?" + version())]);
      if (!r.ok) throw 0;
      datos = await r.json();
    } catch (e) {
      z.innerHTML = rotulo + `<p class="cuenta">No se ha podido buscar. Recarga la página para intentarlo de nuevo.</p>`;
      return;
    }
    const porUrl = Object.fromEntries(window.NOTICIAS.map(n => [n.url, n]));
    // Cada palabra tiene que empezar por lo buscado: «huelga» encuentra «huelgas», pero no «descuelga».
    const donde = (t, p) => (" " + t).search(new RegExp("[^a-z0-9]" + p));
    const lista = !palabras.length ? [] : datos.map(d => ({ ...d, ...porUrl[d.url] })).map(d => {
      const titulo = sinTildes(d.titulo || ""), resto = sinTildes([d.texto, d.autor, d.pagina ? "" : cat(d)[0]].join(" "));
      let puntos = 0;
      for (const p of palabras) {
        const t = donde(titulo, p) >= 0, x = donde(resto, p) >= 0;
        if (!t && !x) return null;
        puntos += t ? 10 : 1;
      }
      return { ...d, puntos };
    }).filter(Boolean).sort((a, b) => b.puntos - a.puntos || (b.fecha || "").localeCompare(a.fecha || ""));
    const trozo = d => {
      const texto = (d.texto || "").normalize("NFC"), llano = sinTildes(texto);
      const pos = palabras.map(p => donde(llano, p)).filter(i => i >= 0), i = pos.length ? Math.min(...pos) : 0;
      const ini = i > 70 ? texto.indexOf(" ", i - 60) + 1 : 0, corte = texto.length > ini + 230 ? texto.slice(ini, ini + 230).replace(/\s+\S*$/, "") : texto.slice(ini);
      const marca = new RegExp("(^|[^a-z0-9])((?:" + palabras.join("|") + ")[a-z0-9]*)", "g"), base = sinTildes(corte);
      let h = "", ult = 0;
      if (base.length === corte.length) for (const m of base.matchAll(marca)) {
        const a = m.index + m[1].length, b = a + m[2].length;
        h += esc(corte.slice(ult, a)) + `<mark>${esc(corte.slice(a, b))}</mark>`; ult = b;
      }
      return (ini ? "…" : "") + h + esc(corte.slice(ult)) + (ini + corte.length < texto.length ? "…" : "");
    };
    const pinta = d => `<article class="card">${d.pagina && !d.imagen
      ? `<a class="ver" href="${url(d)}" tabindex="-1" aria-hidden="true"><span class="foto cartel" style="--c:#8c0811"><b>${esc(d.titulo)}</b></span></a>` : enlaceFoto(d)}<div class="cuerpo">${titular(d)}
      <div class="entradilla"><p>${trozo(d)}</p></div></div><div class="pie">${d.pagina ? "<b>Página</b>" : `${fecha(d.fecha)}<b><a href="${seccion(d.categoria)}">${esc(cat(d)[0])}</a></b>`}</div></article>`;
    z.innerHTML = rotulo + (lista.length
      ? `<p class="cuenta" role="status">${lista.length === 1 ? "1 resultado" : lista.length + " resultados"}</p>` + rejilla(lista, "articulos/?q=" + encodeURIComponent(q) + "&", pinta)
      : `<p class="cuenta" role="status">No hay nada con «${esc(q)}». Prueba con menos palabras o mira <a href="articulos/">todos los artículos</a>.</p>`);
  }
  if (pagina === "cronicas") z.innerHTML = `<h1 class="titulo">Crónicas y fotos</h1>` + rejilla(N.filter(n => n.cronica), "?");
  // Direcciones antiguas o de un artículo que ha cambiado de sección: lleva a la actual.
  if (pagina === "404") {
    const nuevos = { "ejemplo-convocatoria": "investidura-gobierno-pp-vox-salimos-a-las-calles" };
    let fin = location.pathname.replace(/\/+$/, "").split("/").pop(); fin = nuevos[fin] || fin;
    const n = fin && N.find(x => x.url.endsWith("/" + fin + "/"));
    // Direcciones de la web antigua del mismo dominio (Google Sites)
    const vieja = sinTildes(decodeURIComponent(location.pathname)).replace(/^\/+|\/+$/g, "");
    const fijas = { inicio: "./", "contacta/afiliate": "afiliate.html", "contacta/legaliza": "organiza.html", "contacta/contacta": "contacto.html", contacta: "contacto.html", "conoce-tus-derechos": "derechos.html", newsletter: "newsletter.html", "comunidad/politica-de-privacidad": "privacidad.html", "comunidad/politica-de-cookies": "cookies.html", "comunidad/afiliate-al-sindicato-de-estudiantes": "afiliate.html" };
    const tema = (vieja.match(/^curso-[\d-]+\/articulos(?:\/([^/]+))?/) || [])[1];
    const listas = { "feminismo-revolucionario": "feminismo", "antifascismo-y-antirracismo": "antifascismo" };
    if (n) location.replace(n.url);
    else if (fijas[vieja]) location.replace(fijas[vieja]);
    else if (/^curso-[\d-]+$/.test(vieja) || /^curso-[\d-]+\/articulos$/.test(vieja)) location.replace("articulos/");
    // El resto de direcciones antiguas va a la página de esta web que más se le parece, nunca a Google Sites
    else if (tema) location.replace(CAT[listas[tema] || tema] ? seccion(listas[tema] || tema) : "articulos/");
    else if (/^(curso-[\d-]+|comunidad|directorios|contacta|redes-sociales|articulos)(\/|$)/.test(vieja)) location.replace(
      /palestina|gaza|genocidio/.test(vieja) ? seccion("internacional")
      : /^curso-[\d-]+\/movilizaciones/.test(vieja) ? "articulos/"
      : /huelga|derecho/.test(vieja) ? "derechos.html"
      : /afilia|unete/.test(vieja) ? "afiliate.html"
      : /legaliza|organiza/.test(vieja) ? "organiza.html"
      : /contact/.test(vieja) ? "contacto.html" : "articulos/");
  }
  const lat = $("#lateral");
  if (lat) lat.innerHTML = redondos + redes() + `<div class="lista">${N.filter(n => !n.hemeroteca).slice(0, 6).map(mini).join("")}</div>`;
  const prov = $("#provincias");
  if (prov) prov.innerHTML = (K.provincias || []).map(p => [p.nombre, p.contacto]).filter(([, v]) => v || C.borrador)
    .map(([k, v]) => `<details><summary>${esc(k)}</summary><div>${v ? esc(v) : hueco("Falta el contacto de esta provincia")}</div></details>`).join("");
  publicaciones();
  document.querySelectorAll("[data-email]").forEach(e => {
    e.innerHTML = C.email ? `<a href="mailto:${esc(C.email)}">${esc(C.email)}</a>` : hueco("falta el correo");
  });
  document.querySelectorAll("[data-estatal]").forEach(e => { e.href = C.webEstatal; });
  document.querySelectorAll("[data-dato]").forEach(e => { e.innerHTML = G[e.dataset.dato] ? esc(G[e.dataset.dato]) : hueco(e.dataset.falta); });
})();
