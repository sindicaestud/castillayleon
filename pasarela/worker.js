// Pasarela de imágenes: panel -> Cloudflare -> imgBB.
// La clave de imgBB NO va aquí: es el secreto IMGBB_KEY del Worker.
const REPO = "sindicaestud/castillayleon";
const ORIGENES = ["https://www.sindicatodeestudiantescyl.net", "https://sindicaestud.github.io"];
const TIPOS = /^image\/(webp|jpeg|png|gif|avif)$/;
const MAX = 20 * 1024 * 1024;

const responde = (datos, estado, origen) => new Response(JSON.stringify(datos), {
  status: estado,
  headers: {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    Vary: "Origin",
    ...(ORIGENES.includes(origen) ? {
      "Access-Control-Allow-Origin": origen,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Authorization",
      "Access-Control-Max-Age": "86400"
    } : {})
  }
});

// Solo puede subir quien tenga permiso de escritura en el repositorio de la web.
async function puedeSubir(auth) {
  if (!/^Bearer [\w.-]{20,2000}$/.test(auth || "")) return false;
  const cabeceras = { Authorization: auth, Accept: "application/vnd.github+json", "User-Agent": "pasarela-castillayleon" };
  const r = await fetch("https://api.github.com/repos/" + REPO, { headers: cabeceras });
  if (!r.ok) return false;
  const p = (await r.json()).permissions;
  if (p && p.push) return true;
  // Quien entra con correo y contraseña lleva un permiso de aplicación, que GitHub no detalla arriba.
  // Se comprueba guardando un dato suelto, siempre el mismo, que no cambia nada en la web.
  const b = await fetch("https://api.github.com/repos/" + REPO + "/git/blobs", { method: "POST", headers: cabeceras, body: JSON.stringify({ content: "permiso", encoding: "utf-8" }) });
  return b.status === 201;
}

export default {
  async fetch(peticion, env) {
    const origen = peticion.headers.get("Origin") || "";
    if (peticion.method === "OPTIONS") return responde({}, 200, origen);
    if (peticion.method === "GET") return responde({ pasarela: "activa", clave: Boolean(env.IMGBB_KEY) }, 200, origen);
    if (peticion.method !== "POST") return responde({ error: "Método no permitido." }, 405, origen);
    if (!ORIGENES.includes(origen)) return responde({ error: "Origen no permitido." }, 403, origen);
    if (!env.IMGBB_KEY) return responde({ error: "Falta el secreto IMGBB_KEY en Cloudflare." }, 500, origen);
    if (Number(peticion.headers.get("Content-Length") || 0) > MAX + 10000) return responde({ error: "La imagen es demasiado grande." }, 413, origen);
    try {
      if (!(await puedeSubir(peticion.headers.get("Authorization")))) return responde({ error: "Tu sesión no tiene permiso para subir imágenes. Vuelve a entrar en el panel." }, 401, origen);
      const imagen = (await peticion.formData()).get("imagen");
      if (!imagen || typeof imagen === "string" || !TIPOS.test(imagen.type)) return responde({ error: "Eso no es una imagen válida." }, 400, origen);
      if (imagen.size > MAX) return responde({ error: "La imagen es demasiado grande." }, 413, origen);
      const datos = new FormData();
      datos.append("key", env.IMGBB_KEY);
      datos.append("image", imagen, imagen.name || "imagen.webp");
      const r = await fetch("https://api.imgbb.com/1/upload", { method: "POST", body: datos });
      const j = await r.json().catch(() => null);
      if (!r.ok || !j || !j.success) return responde({ error: "imgBB no ha aceptado la imagen: " + ((j && j.error && j.error.message) || "error " + r.status) }, 502, origen);
      return responde({ url: j.data.url, ancho: Number(j.data.width), alto: Number(j.data.height) }, 200, origen);
    } catch (e) {
      return responde({ error: "La pasarela ha fallado. Inténtalo de nuevo." }, 502, origen);
    }
  }
};
