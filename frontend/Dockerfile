FROM nginx:1.27-alpine


COPY index.html style.css app.js /usr/share/nginx/html/


COPY nginx.conf.template /etc/nginx/templates/default.conf.template

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
