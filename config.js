---
---
window.CONFIG = {
  nombre: "Castilla y León",
  subtitulo: "Sección del Sindicato de Estudiantes",
  webEstatal: "https://www.sindicatodeestudiantes.net/",
  general: {{ site.data.general | jsonify }},
  ligeras: { {% assign todo = site.data.botones | jsonify | split: '"' %}{% assign logo = site.data.general.logo %}{% assign todo = todo | push: logo %}{% for u in todo %}{% if u contains "https://i.ibb.co/" %}{% assign trozos = u | split: "/" %}{% assign clave = trozos[3] %}{% assign m = site.data.imagenes[clave].m %}{% if m and m != "" %}{{ u | jsonify }}: {{ m | jsonify }}, {% endif %}{% endif %}{% endfor %}},
  redes: {{ site.data.redes | jsonify }},
  botones: {{ site.data.botones | jsonify }},
  secciones: {{ site.data.secciones | jsonify }},
  provincias: {{ site.data.provincias.lista | jsonify }}
};
