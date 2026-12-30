---
---
window.NOTICIAS = [{% for n in site.noticias %}{% include dato-noticia.html %}{% unless forloop.last %},{% endunless %}{% endfor %}
];
