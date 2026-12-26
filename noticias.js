---
---
window.NOTICIAS = [{% for n in site.noticias %}
  {"url": {{ n.url | remove_first: "/" | jsonify }}, "titulo": {{ n.title | jsonify }}, "fecha": {{ n.date | date: "%Y-%m-%d" | jsonify }}, "categoria": {{ n.categoria | jsonify }}, "imagen": {{ n.imagen | jsonify }}, "cronica": {{ n.cronica | default: false | jsonify }}, "destacada": {{ n.destacada | default: false | jsonify }}, "texto": {{ n.content | markdownify | strip_html | normalize_whitespace | truncate: 1500 | jsonify }}}{% unless forloop.last %},{% endunless %}{% endfor %}
];
