# 1) gera as páginas de /sites a partir de dados/sites.json; para aqui se faltar pasta, index.html ou capa
FROM python:3.13-alpine AS build
WORKDIR /src
COPY build_sites.py ./
COPY dados/ dados/
COPY design-system/ design-system/
COPY site/ site/
RUN python build_sites.py /out

# 2) serve
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /out/ /usr/share/nginx/html/
# design system: fonte única em design-system/, servido em /ds/
COPY design-system/ /usr/share/nginx/html/ds/
EXPOSE 80
