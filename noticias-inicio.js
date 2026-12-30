---
---
{% comment %} Solo lo que sale en la portada y en los laterales, para no cargar toda la hemeroteca en cada página. {% endcomment %}{% assign lista = site.noticias | sort: "date" | reverse %}{% assign van = 0 %}window.NOTICIAS = [{% for n in lista %}{% unless n.hemeroteca %}{% if van < 16 or n.destacada %}{% if van > 0 %},{% endif %}{% assign van = van | plus: 1 %}{% include dato-noticia.html %}{% endif %}{% endunless %}{% endfor %}
];
