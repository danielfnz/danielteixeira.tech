# danielteixeira.tech

Portfólio estático (pt/en).

- `site/` — páginas, assets, CSS/JS do site
- `design-system/` — tokens e componentes; no deploy é servido em `/ds/`
- `dados/sites.json` + `build_sites.py` — área `/sites`, gerada no build (ver `COMO-ADICIONAR.md`)
- `Dockerfile` + `nginx.conf` — imagem nginx usada pelo Easypanel

Preview local: `docker build -t pf . && docker run --rm -p 8080:80 pf`
