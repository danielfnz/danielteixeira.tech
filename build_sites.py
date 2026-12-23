#!/usr/bin/env python3
"""Gera o site final em uma pasta de saída. Só biblioteca padrão.
Uso: python3 build_sites.py SAIDA     gera tudo (o Dockerfile faz isto)
     python3 build_sites.py --check   só confere dados/sites.json e as pastas

Lê dados/sites.json, copia site/ para SAIDA e cria:
  /<area>                    todas as categorias
  /<area>/<categoria>        as prévias da categoria
  /<area>/<categoria>/<site>/  a demonstração, com o link de WhatsApp e a og:image
Se um item do sites.json estiver incompleto, lista os problemas e sai com código 1."""
import hashlib
import json
import re
import shutil
import sys
from html import escape
from pathlib import Path
from urllib.parse import quote

PROJECT = Path(__file__).resolve().parent
SITE = PROJECT / "site"
DATA = PROJECT / "dados" / "sites.json"
SOURCE = "sites"   # pasta das demonstrações dentro de site/; o endereço público vem de area.slug
FILES = ("index.html", "capa-computador.jpg", "capa-celular.jpg")
SLUG = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")
CONTACT_LINK = re.compile(r'href="/[^"#]*#contato"')


def e(text):
    return escape(text, quote=True)


def validate(data):
    errs = []

    def fields(item, names, where):
        for n in names:
            if not str(item.get(n, "")).strip():
                errs.append(f"{where}: falta o campo '{n}'")

    def slug(item, where, seen):
        s = item.get("slug", "")
        if s and not SLUG.match(s):
            errs.append(f"{where}: slug '{s}' inválido (use letras minúsculas sem acento, números e hífen)")
        if s in seen:
            errs.append(f"{where}: slug '{s}' repetido")
        seen.add(s)

    fields(data, ("dominio", "whatsapp"), "sites.json")
    fields(data.get("area", {}), ("slug", "nome", "descricao"), "area")
    slug(data.get("area", {}), "area", set())
    if not re.fullmatch(r"55\d{10,11}", data.get("whatsapp", "")):
        errs.append("sites.json: 'whatsapp' deve ter 55, DDD e número, só dígitos")
    if not data.get("categorias"):
        errs.append("sites.json: nenhuma categoria")
    cats = set()
    for c in data.get("categorias", []):
        cw = f"categoria '{c.get('slug', '?')}'"
        fields(c, ("slug", "nome", "titulo", "descricao"), cw)
        slug(c, cw, cats)
        if not c.get("sites"):
            errs.append(f"{cw}: nenhum site")
        sites = set()
        for s in c.get("sites", []):
            sw = f"site '{c.get('slug', '?')}/{s.get('slug', '?')}'"
            fields(s, ("slug", "nome", "descricao"), sw)
            slug(s, sw, sites)
            folder = SITE / SOURCE / c.get("slug", "?") / s.get("slug", "?")
            shown = folder.relative_to(PROJECT)
            if not folder.is_dir():
                errs.append(f"{sw}: falta a pasta {shown}/")
                continue
            errs += [f"{sw}: falta o arquivo {shown}/{f}" for f in FILES if not (folder / f).is_file()]
    return errs


def wa(data, message):
    return f"https://wa.me/{data['whatsapp']}?text={quote(message, safe='')}"


def asset(path):
    """Endereço com a versão do conteúdo, para o cache de 30 dias não segurar arquivo antigo."""
    src = PROJECT / "design-system" / path[3:] if path.startswith("ds/") else SITE / path
    return f"/{path}?v={hashlib.sha256(src.read_bytes()).hexdigest()[:8]}"


def shared_blocks():
    """Medição e botão de tema saem da home, para não haver duas cópias."""
    home = (SITE / "index.html").read_text(encoding="utf-8")
    tracking = re.search(r'  <script async src="https://www\.googletagmanager.*?<!-- End Meta Pixel Code -->\n', home, re.S)
    theme = re.search(r'<button type="button" class="ds-theme".*?</button>', home, re.S)
    footer = re.search(r'<footer class="ds-footer">.*?</footer>', home, re.S)
    if not (tracking and theme and footer):
        sys.exit("ERRO: não achei a medição, o botão de tema ou o rodapé em site/index.html")
    return tracking.group(), theme.group(), footer.group()


def page(data, *, path, title, description, image, image_alt, body, contact):
    area = data["area"]
    url = data["dominio"] + path
    img = data["dominio"] + image
    tracking, theme, footer = shared_blocks()
    current = ' aria-current="page"' if path == f"/{area['slug']}" else ""
    links = [
        '<a href="/#cases">Cases</a>', '<a href="/#experiencia">Experiência</a>',
        '<a href="/#habilidades">Habilidades</a>', '<a href="/ia-para-negocios">IA para negócios</a>',
        f'<a href="/{area["slug"]}"{current}>{e(area["nome"])}</a>', f'<a href="{contact}">Contato</a>',
    ]
    nav = "\n        ".join(links)
    menu = "\n    ".join(links)
    return f"""<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{e(title)} | Daniel Teixeira</title>
  <meta name="description" content="{e(description)}">
  <meta name="robots" content="index, follow, max-image-preview:large">
  <meta name="color-scheme" content="light dark">
  <meta name="theme-color" content="#fafaf9" media="(prefers-color-scheme: light)">
  <meta name="theme-color" content="#0f0f0e" media="(prefers-color-scheme: dark)">
  <link rel="canonical" href="{url}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Daniel Teixeira">
  <meta property="og:locale" content="pt_BR">
  <meta property="og:title" content="{e(title)}">
  <meta property="og:description" content="{e(description)}">
  <meta property="og:url" content="{url}">
  <meta property="og:image" content="{img}">
  <meta property="og:image:width" content="1280">
  <meta property="og:image:height" content="800">
  <meta property="og:image:alt" content="{e(image_alt)}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
  <link rel="icon" href="/assets/favicon.ico" sizes="48x48">
  <link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
  <script>try{{var t=localStorage.getItem('ds-theme');if(t)document.documentElement.setAttribute('data-theme',t)}}catch(e){{}}</script>
  <link rel="preload" href="/assets/fonts/geist-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="{asset('ds/tokens.css')}">
  <link rel="stylesheet" href="{asset('ds/components.css')}">
  <link rel="stylesheet" href="{asset('ds/case.css')}">
  <link rel="stylesheet" href="{asset('site.css')}">
  <link rel="stylesheet" href="{asset('vitrine.css')}">
{tracking}</head>
<body class="vt">
  <a class="ds-skip" href="#conteudo">Pular para o conteúdo</a>
  <header class="ds-nav">
    <div class="ds-wrap ds-nav__in">
      <a class="ds-brand" href="/">Daniel Teixeira</a>
      <nav class="ds-nav__links" aria-label="Seções">
        {nav}
        {theme}
      </nav>
      <button type="button" class="ds-menu-btn" aria-expanded="false" aria-controls="menu" aria-label="Abrir menu"><span></span><span></span><span></span></button>
    </div>
  </header>
  <nav class="ds-menu" id="menu" aria-label="Menu">
    {menu}
  </nav>

  <main class="ds-wrap" id="conteudo">
{body}
  </main>

  <div class="ds-wrap">{footer}</div>
  <script src="{asset('ds/ds.js')}" defer></script>
  <script src="{asset('vitrine.js')}" defer></script>
</body>
</html>
"""


def img(src, w, h, alt, first, cls=""):
    load = ' fetchpriority="high"' if first else ' loading="lazy"'
    c = f' class="{cls}"' if cls else ""
    return f'<img{c} src="{src}" width="{w}" height="{h}" alt="{e(alt)}"{load}>'


def count(n):
    return f"{n} modelo" if n == 1 else f"{n} modelos"


def area_page(data):
    area = data["area"]
    base = f"/{area['slug']}"
    cards = []
    for i, c in enumerate(data["categorias"]):
        first = c["sites"][0]
        cover = f"{base}/{c['slug']}/{first['slug']}/capa-computador.jpg"
        cards.append(f"""        <li data-lado>
          <a class="ds-card" href="{base}/{c['slug']}">
            <div class="ds-card__media">{img(cover, 1280, 800, f"Modelo {first['nome']} aberto no computador", i == 0)}</div>
            <div class="ds-card__info">
              <h3 class="ds-card__name">{e(c['nome'])}</h3>
              <span class="ds-card__tags">{count(len(c['sites']))}</span>
            </div>
          </a>
        </li>""")
    first_cat = data["categorias"][0]
    first = first_cat["sites"][0]
    body = f"""    <section class="vt-top">
      <h1 class="ds-display">{e(area['nome'])}</h1>
      <p class="ds-lead">{e(area['descricao'])}</p>
    </section>
    <section class="ds-section">
      <div class="ds-section__head"><h2 class="ds-section__title">Categorias</h2></div>
      <ul class="ds-cards ds-cards--2">
{chr(10).join(cards)}
      </ul>
    </section>"""
    return page(data, path=base, title=area["nome"], description=area["descricao"],
                image=f"{base}/{first_cat['slug']}/{first['slug']}/capa-computador.jpg",
                image_alt=f"Modelo {first['nome']} aberto no computador", body=body, contact="/#contato")


def category_page(data, c):
    area = data["area"]
    base = f"/{area['slug']}/{c['slug']}"
    cards = []
    for i, s in enumerate(c["sites"]):
        url = f"{base}/{s['slug']}/"
        cards.append(f"""        <li data-lado>
          <a class="ds-card" href="{url}">
            <div class="vt-shots">
              <div class="ds-card__media">{img(url + 'capa-computador.jpg', 1280, 800, f"Modelo {s['nome']} aberto no computador", i == 0)}</div>
              {img(url + 'capa-celular.jpg', 780, 1688, f"Modelo {s['nome']} aberto no celular", i == 0, 'vt-shots__cel')}
            </div>
            <div class="ds-card__info">
              <h3 class="ds-card__name">{e(s['nome'])}</h3>
              <p class="ds-card__desc">{e(s['descricao'])}</p>
              <span class="ds-btn">Abrir site</span>
            </div>
          </a>
        </li>""")
    msg = f"Olá, Daniel! Vi os modelos de {c['nome']} e quero saber mais."
    body = f"""    <section class="vt-top">
      <a class="ds-ch__back" href="/{area['slug']}"><span aria-hidden="true">←</span> Todas as categorias</a>
      <h1 class="ds-display">{e(c['titulo'])}</h1>
      <p class="ds-lead">{e(c['descricao'])}</p>
      <p class="vt-note">Estes são sites de demonstração. As empresas, as pessoas e os dados são fictícios.</p>
    </section>
    <section class="ds-section">
      <div class="ds-section__head"><h2 class="ds-section__title">Modelos</h2></div>
      <ul class="ds-cards ds-cards--2">
{chr(10).join(cards)}
      </ul>
    </section>
    <section class="ds-section" id="contato">
      <div class="ds-contact">
        <h2 class="ds-headline">Quer um site assim?</h2>
        <div class="ds-contact__links"><a class="ds-btn" href="{e(wa(data, msg))}" target="_blank" rel="noopener">Chamar no WhatsApp</a></div>
      </div>
    </section>"""
    first = c["sites"][0]
    return page(data, path=base, title=c["titulo"], description=c["descricao"],
                image=f"{base}/{first['slug']}/capa-computador.jpg",
                image_alt=f"Modelo {first['nome']} aberto no computador", body=body, contact="#contato")


def demo(data, c, s, html):
    """Muda só os links de contato, a og:image e, se a área tiver outro nome, os links de volta."""
    where = f"{c['slug']}/{s['slug']}"
    link = wa(data, f"Olá, Daniel! Vi o modelo {s['nome']} e quero um site assim.")
    html, n = CONTACT_LINK.subn(lambda _: f'href="{e(link)}"', html)
    if not n:
        print(f"AVISO {where}: nenhum link terminado em #contato para trocar pelo WhatsApp")
    if 'name="robots" content="noindex' not in html:
        print(f"AVISO {where}: sem a tag noindex; a demonstração pode aparecer no Google")
    slug = data["area"]["slug"]
    html = html.replace(f'href="/{SOURCE}/', f'href="/{slug}/')
    if 'property="og:image"' not in html:
        cover = f"{data['dominio']}/{slug}/{where}/capa-computador.jpg"
        html = html.replace("</head>", f'<meta property="og:image" content="{cover}">\n</head>', 1)
    return html


def build(data, out):
    if out.exists() and any(out.iterdir()):
        sys.exit(f"ERRO: a pasta de saída {out} não está vazia")
    area = data["area"]
    shutil.copytree(SITE, out, dirs_exist_ok=True)
    if area["slug"] != SOURCE:
        if (out / area["slug"]).exists() or (out / f"{area['slug']}.html").exists():
            sys.exit(f"ERRO: já existe uma página /{area['slug']} no site")
        (out / SOURCE).rename(out / area["slug"])
    root = out / area["slug"]
    (out / f"{area['slug']}.html").write_text(area_page(data), encoding="utf-8")
    for c in data["categorias"]:
        (root / f"{c['slug']}.html").write_text(category_page(data, c), encoding="utf-8")
        for s in c["sites"]:
            f = root / c["slug"] / s["slug"] / "index.html"
            f.write_text(demo(data, c, s, f.read_text(encoding="utf-8")), encoding="utf-8")
    css = asset("site.css")[1:]
    # links do menu marcados com data-area recebem o nome e o endereço atuais
    for f in out.rglob("*.html"):
        raw = f.read_text(encoding="utf-8")
        new = re.sub(r'<a href="((?:\.\./)*)[^"]*" data-area>[^<]*</a>',
                     lambda m: f'<a href="{m[1]}{area["slug"]}">{e(area["nome"])}</a>', raw)
        # versão do site.css pelo conteúdo: o cache é de 30 dias
        new = re.sub(r'href="((?:\.\./)*)site\.css(?:\?v=\w+)?"',
                     lambda m: f'href="{m[1]}{css}"', new)
        if new != raw:
            f.write_text(new, encoding="utf-8")
    paths = [f"/{area['slug']}"] + [f"/{area['slug']}/{c['slug']}" for c in data["categorias"]]
    urls = "".join(f"  <url>\n    <loc>{data['dominio']}{p}</loc>\n  </url>\n" for p in paths)
    sm = out / "sitemap.xml"
    sm.write_text(sm.read_text(encoding="utf-8").replace("</urlset>", urls + "</urlset>"), encoding="utf-8")
    print(f"Pronto: {len(data['categorias'])} categorias, {sum(len(c['sites']) for c in data['categorias'])} sites em {out}")


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    try:
        data = json.loads(DATA.read_text(encoding="utf-8"))
    except json.JSONDecodeError as err:
        sys.exit(f"ERRO em dados/sites.json, linha {err.lineno}: {err.msg}")
    errs = validate(data)
    if errs:
        sys.exit("\n".join(["ERRO: corrija antes de publicar"] + [f"  - {x}" for x in errs]))
    if sys.argv[1] == "--check":
        print("sites.json certo")
    else:
        build(data, Path(sys.argv[1]).resolve())


if __name__ == "__main__":
    main()
