// Aviso de cookies y Google Analytics. Nada de terceros con cookies se carga hasta que la persona lo acepta.
window.COOKIES = (() => {
  const CLAVE = "cookies-cyl-2", DURA = 365 * 864e5; // Se vuelve a preguntar al año
  const GA = (((window.CONFIG || {}).general || {}).analytics || "").trim().toUpperCase(), conGA = /^G-[A-Z0-9]{4,}$/.test(GA);
  const TIPOS = {
    ...(conGA ? { analitica: ["Analíticas", "Google Analytics nos dice cuántas personas visitan la web y qué páginas leen."] } : {}),
    redes: ["Redes sociales", "Permiten ver dentro de la web publicaciones de Instagram, X, YouTube y TikTok. Las pone cada red."]
  };
  let elegido = null, cargada = false;
  const oyentes = [], $ = (s, d = document) => d.querySelector(s);
  // Lo elegido se guarda en una cookie propia, que vale igual con http y con https, y en localStorage de repuesto
  const lee = f => { try { const g = JSON.parse(f()); return g && Date.now() - g.fecha < DURA ? g : null; } catch (e) { return null; } };
  elegido = lee(() => decodeURIComponent((document.cookie.match(new RegExp("(?:^|; )" + CLAVE + "=([^;]*)")) || [])[1])) || lee(() => localStorage.getItem(CLAVE));
  const apunta = () => {
    const v = JSON.stringify(elegido);
    try { localStorage.setItem(CLAVE, v); } catch (e) { }
    document.cookie = `${CLAVE}=${encodeURIComponent(v)};max-age=${DURA / 1000};path=/;samesite=lax`;
  };
  const contestado = () => !!elegido && Object.keys(TIPOS).every(t => typeof elegido[t] === "boolean");
  const tiene = t => !!(elegido && elegido[t]);

  function analytics() {
    if (!conGA || cargada || !tiene("analitica")) return;
    cargada = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { dataLayer.push(arguments); };
    gtag("consent", "default", { analytics_storage: "granted", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });
    gtag("js", new Date());
    gtag("config", GA, { allow_google_signals: false, allow_ad_personalization_signals: false, cookie_expires: 34128000 });
    document.head.append(Object.assign(document.createElement("script"), { async: true, src: "https://www.googletagmanager.com/gtag/js?id=" + GA }));
  }
  function borraGA() {
    window["ga-disable-" + GA] = true;
    const h = location.hostname.split("."), dominios = ["", ...h.map((_, i) => ";domain=." + h.slice(i).join("."))];
    for (const c of document.cookie.split(";")) {
      const n = c.split("=")[0].trim();
      if (/^_ga(_|$)|^_gid$|^_gat/.test(n)) for (const d of dominios) document.cookie = n + "=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/" + d;
    }
  }
  function guarda(valores) {
    const antes = elegido;
    elegido = { ...Object.fromEntries(Object.keys(TIPOS).map(t => [t, !!valores[t]])), fecha: Date.now() };
    apunta();
    const aviso = $("#cookies"), panel = $("#cookies-panel");
    if (aviso) aviso.remove();
    if (panel) { panel.close(); panel.remove(); }
    // Al retirar un permiso se borran las cookies de Analytics y se recarga, para que no quede nada funcionando
    if (!tiene("analitica")) borraGA();
    if (antes && Object.keys(TIPOS).some(t => antes[t] && !elegido[t])) return location.reload();
    analytics();
    oyentes.forEach(f => f());
  }
  // «Aceptar y ver» de una publicación: vale para todas las redes y se recuerda, sin decidir por la persona el resto del aviso
  function acepta(t) { elegido = { ...elegido, [t]: true, fecha: Date.now() }; apunta(); oyentes.forEach(f => f()); }
  const todas = si => guarda(Object.fromEntries(Object.keys(TIPOS).map(t => [t, si])));

  function abre() {
    if ($("#cookies-panel")) return;
    document.body.insertAdjacentHTML("beforeend", `<dialog id="cookies-panel" aria-labelledby="cookies-titulo"><form method="dialog"><h2 id="cookies-titulo">Preferencias de cookies</h2>
      <label><input type="checkbox" checked disabled><span><b>Necesarias</b>Guardan lo que elijas aquí. Siempre están activas.</span></label>
      ${Object.entries(TIPOS).map(([t, [n, d]]) => `<label><input type="checkbox" name="${t}"${tiene(t) ? " checked" : ""}><span><b>${n}</b>${d}</span></label>`).join("")}
      <p><a href="cookies.html">Política de cookies</a></p>
      <div class="cookies-botones"><button type="button" data-c="si">Aceptar todas</button><button type="button" data-c="no">Rechazar todas</button><button type="button" data-c="guarda">Guardar preferencias</button></div></form></dialog>`);
    const p = $("#cookies-panel");
    p.addEventListener("close", () => p.remove());
    p.addEventListener("click", e => {
      if (e.target === p) return p.close();
      const c = e.target.dataset.c;
      if (c === "guarda") guarda(Object.fromEntries(Object.keys(TIPOS).map(t => [t, p.querySelector(`[name=${t}]`).checked])));
      else if (c) todas(c === "si");
    });
    p.showModal();
  }
  function pregunta() {
    document.body.insertAdjacentHTML("beforeend", `<section id="cookies" aria-label="Aviso de cookies"><div class="w"><p><b>Usamos cookies</b>${conGA ? "Las de Google Analytics nos sirven para saber cuánta gente visita la web, y las de Instagram, X, YouTube y TikTok para enseñar sus publicaciones." : "Las de Instagram, X, YouTube y TikTok sirven para enseñar sus publicaciones."} Solo se instalan si las aceptas. <a href="cookies.html">Política de cookies</a></p>
      <div class="cookies-botones"><button type="button" data-c="si">Aceptar</button><button type="button" data-c="no">Denegar</button><button type="button" data-c="panel">Gestionar preferencias</button></div></div></section>`);
    $("#cookies").addEventListener("click", e => { const c = e.target.dataset.c; if (c === "panel") abre(); else if (c) todas(c === "si"); });
  }
  document.addEventListener("click", e => { const a = e.target.closest && e.target.closest('a[href$="#cookies-panel"]'); if (a) { e.preventDefault(); abre(); } });
  addEventListener("DOMContentLoaded", () => { if (!contestado()) pregunta(); if (location.hash === "#cookies-panel") abre(); });
  if (elegido) { if (conGA && !tiene("analitica")) window["ga-disable-" + GA] = true; analytics(); }
  return { tiene, abre, acepta, alCambiar: f => oyentes.push(f) };
})();
