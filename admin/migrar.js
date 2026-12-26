(function () {
  const REPO = "https://api.github.com/repos/sindicaestud/castillayleon", BASE = "/castillayleon/";
  const di = t => { const l = document.createElement("li"); l.textContent = t; document.getElementById("pasos").append(l); };
  async function api(ruta, metodo, datos) {
    const r = await fetch(REPO + ruta, { method: metodo || "GET", cache: "no-store", headers: { Authorization: "Bearer " + IMAGENES.token(), Accept: "application/vnd.github+json" }, body: datos && JSON.stringify(datos) });
    if (!r.ok) throw new Error("GitHub ha respondido con el error " + r.status + ".");
    return r.json();
  }
  const bytes = b => Uint8Array.from(atob(b.replace(/\s/g, "")), c => c.charCodeAt(0));
  const boton = document.getElementById("ir");
  boton.onclick = async () => {
    boton.disabled = true;
    try {
      if (!IMAGENES.token()) throw new Error("Primero entra en el panel en este navegador.");
      const lee = async () => {
        const punta = (await api("/git/ref/heads/main")).object.sha, com = await api("/git/commits/" + punta);
        return { punta, arbol: com.tree.sha, archivos: (await api("/git/trees/" + com.tree.sha + "?recursive=1")).tree.filter(a => a.type === "blob") };
      };
      const fotos = (await lee()).archivos.filter(a => /^img\/.+\.(webp|jpe?g|png|gif|avif)$/i.test(a.path));
      if (!fotos.length) { di("No queda ninguna imagen en GitHub."); return; }
      const nuevas = {};
      for (const f of fotos) {
        const ext = f.path.split(".").pop().toLowerCase().replace("jpg", "jpeg");
        const file = new File([bytes((await api("/git/blobs/" + f.sha)).content)], f.path.split("/").pop(), { type: "image/" + ext });
        nuevas[f.path] = await IMAGENES.sube(file);
        di(f.path + " → " + nuevas[f.path]);
      }
      // Se vuelve a leer la última versión para no pisar cambios hechos mientras tanto.
      const { punta, arbol, archivos } = await lee(), cambios = [];
      for (const a of archivos.filter(x => /^_(noticias|paginas|data)\/.+\.(md|json)$/.test(x.path))) {
        const antes = new TextDecoder().decode(bytes((await api("/git/blobs/" + a.sha)).content));
        let t = antes;
        for (const [ruta, url] of Object.entries(nuevas)) t = t.split(BASE + ruta).join(url);
        if (t !== antes) cambios.push({ path: a.path, mode: "100644", type: "blob", content: t });
      }
      const tree = await api("/git/trees", "POST", { base_tree: arbol, tree: [...cambios, ...Object.keys(nuevas).map(path => ({ path, mode: "100644", type: "blob", sha: null }))] });
      const com = await api("/git/commits", "POST", { message: "Pasa las imágenes a imgBB", tree: tree.sha, parents: [punta] });
      await api("/git/refs/heads/main", "PATCH", { sha: com.sha });
      di("Terminado: " + fotos.length + " imágenes en imgBB y " + cambios.length + " archivos actualizados. La web cambia en uno o dos minutos.");
    } catch (e) { di("No se ha cambiado nada en la web: " + e.message); boton.disabled = false; }
  };
})();
