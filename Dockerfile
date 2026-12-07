FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY site/ /usr/share/nginx/html/
# design system: fonte única em design-system/, servido em /ds/
COPY design-system/ /usr/share/nginx/html/ds/
EXPOSE 80
