FROM node:20-alpine
WORKDIR /app

# Copiar archivos de configuración de workspaces
COPY package*.json ./
COPY aplicaciones/web-comercial/backend/package*.json ./aplicaciones/web-comercial/backend/
COPY librerias/integraciones-ia/package*.json ./librerias/integraciones-ia/package*.json
COPY paquetes/tipos-compartidos/package*.json ./paquetes/tipos-compartidos/package*.json

# Instalar dependencias de todo el monorepo (crea los symlinks correctos en Linux)
RUN npm install

# Copiar el resto del código (el .dockerignore evitará copiar node_modules locales)
COPY . .

WORKDIR /app/aplicaciones/web-comercial/backend
EXPOSE 3000
CMD ["npm", "start"]
