# Web de la sección de Castilla y León

- **Web:** https://sindicaestud.github.io/castillayleon/
- **Panel (Sveltia CMS):** https://sindicaestud.github.io/castillayleon/admin/

Para entrar en el panel: **Iniciar sesión con un token de acceso**. El token se crea en GitHub (Settings > Developer settings > Fine-grained tokens), solo para este repositorio y con **Contents: Read and write**. El navegador lo recuerda: cierra sesión en ordenadores compartidos. Si se filtra, bórralo en GitHub.

Desde el panel se cambian las noticias (`_noticias`), el logo, los botones, el correo, las provincias y los datos de privacidad (`_data`). Las fotos se suben a imgBB y en el repositorio solo queda el enlace. GitHub Pages reconstruye la web con Jekyll en cada cambio.

Si cambia la dirección de la web, hay que actualizar `_config.yml` y `admin/config.yml`.

Antes de publicar fotos, comprueba que tenéis permiso, sobre todo si salen menores.

## Imágenes: panel → Cloudflare → imgBB

El panel envía cada foto a un Worker de Cloudflare (`imagenes-castillayleon`, código en `pasarela/worker.js`), que comprueba que quien sube tiene permiso en este repositorio y la guarda en imgBB. La clave de imgBB es el secreto `IMGBB_KEY` del Worker: **no se escribe nunca en este repositorio, que es público**. Para cambiarla, edítala en Cloudflare (Workers & Pages > imagenes-castillayleon > Settings).

Si cambia el dominio de la web, hay que añadirlo a `ORIGENES` en el Worker. `admin/migrar.html` pasa a imgBB las imágenes que queden en `img/`.
