FROM nginx:alpine
# Copia los archivos de tu cliente a la carpeta pública de Nginx
COPY . /usr/share/nginx/html
EXPOSE 80