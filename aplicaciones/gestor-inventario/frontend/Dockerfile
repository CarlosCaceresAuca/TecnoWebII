# Build stage
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json turbo.json ./
COPY aplicaciones/gestor-inventario/frontend/package*.json ./aplicaciones/gestor-inventario/frontend/
COPY aplicaciones/web-comercial/frontend/package*.json ./aplicaciones/web-comercial/frontend/
COPY aplicaciones/web-comercial/backend/package*.json ./aplicaciones/web-comercial/backend/
COPY paquetes/ ./paquetes/
COPY librerias/ ./librerias/
RUN npm install
COPY . .
RUN npx turbo run build --filter=aquadebelen

# Production stage
FROM nginx:alpine
COPY --from=builder /app/aplicaciones/gestor-inventario/frontend/dist /usr/share/nginx/html
# Update nginx configuration to support React Router and proxy to backend
RUN echo 'server { \
    listen 80; \
    location / { \
        root /usr/share/nginx/html; \
        index index.html index.htm; \
        try_files $uri $uri/ /index.html; \
    } \
}' > /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
