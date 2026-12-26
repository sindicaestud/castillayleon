---
---
window.NOTICIAS = [{% for n in site.noticias %}{% capture entra %}{% if n.entradilla and n.entradilla != "" %}{{ n.entradilla | markdownify }}{% else %}{% assign trozos = n.content | markdownify | split: "</p>" %}{% for t in trozos limit: 3 %}{{ t }}</p>{% endfor %}{% endif %}{% endcapture %}
  {"url": {{ n.url | remove_first: "/" | jsonify }}, "titulo": {{ n.title | jsonify }}, "fecha": {{ n.date | date: "%Y-%m-%d" | jsonify }}, "categoria": {{ n.categoria | jsonify }}, "imagen": {{ n.imagen | jsonify }}, "cronica": {{ n.cronica | default: false | jsonify }}, "destacada": {{ n.destacada | default: false | jsonify }}, "entradilla": {{ entra | strip | jsonify }}, "texto": {{ n.content | markdownify | strip_html | normalize_whitespace | truncate: 1500 | jsonify }}}{% unless forloop.last %},{% endunless %}{% endfor %}
];
