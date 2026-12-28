---
---
window.CONFIG = {
  nombre: "Castilla y León",
  subtitulo: "Sección del Sindicato de Estudiantes",
  webEstatal: "https://www.sindicatodeestudiantes.net/",
  general: {{ site.data.general | jsonify }},
  botones: {{ site.data.botones | jsonify }},
  secciones: {{ site.data.secciones | jsonify }},
  provincias: {{ site.data.provincias.lista | jsonify }}
};
