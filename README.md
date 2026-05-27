# Aqua de Belen

Sistema web para digitalizar la gestion de una perfumeria. El proyecto permite reemplazar registros fisicos por un sistema digital para controlar productos, compras, ventas, clientes, proveedores, reservas, stock, recomendaciones y una web comercial publica.

## Requisitos previos

Antes de instalar el proyecto, asegurese de tener instalado:

1. Docker Desktop.
2. Node.js 20 o superior.
3. npm.
4. Java 21, si desea ejecutar el backend de inventario fuera de Docker.
5. Maven, si desea compilar el backend de inventario fuera de Docker.
6. Una base de datos PostgreSQL disponible.

## Instalacion con Docker Compose

Esta es la forma recomendada para levantar todo el sistema.

1. Abra una terminal en la raiz del proyecto.

2. Tenga en cuenta que los archivos `.env` no se suben a GitHub.

Estos archivos se ignoran por seguridad porque pueden contener claves, usuarios y contrasenas. Por eso, despues de clonar el proyecto, cada persona debe crear sus propios archivos `.env` en su computadora.

3. Cree el archivo `.env` en la raiz del proyecto.

Este archivo sirve para pasar variables generales usadas por `docker-compose.yml`, como la clave de Gemini.

Ruta del archivo:

```text
.env
```

Contenido recomendado:

```env
GEMINI_API_KEY=su_clave_de_gemini
```

4. Cree el archivo `.env` del backend de inventario.

Puede usar como referencia este archivo de ejemplo que si esta dentro del proyecto:

```text
aplicaciones/gestor-inventario/backend/.env.example
```

Copie su contenido en un archivo nuevo llamado:

```text
aplicaciones/gestor-inventario/backend/.env
```

5. Configure en ese archivo la conexion a PostgreSQL y Gemini:

```env
SPRING_PROFILES_ACTIVE=prod
SERVER_PORT=8080
DATABASE_URL=jdbc:postgresql://host:puerto/base_de_datos
DATABASE_USERNAME=usuario
DATABASE_PASSWORD=contrasena
GEMINI_API_KEY=su_clave_de_gemini
```

6. Cree el archivo `.env` del backend web comercial.

Este archivo no tiene plantilla en el proyecto, por eso debe crearse manualmente en esta ruta:

```text
aplicaciones/web-comercial/backend/.env
```

7. Configure en ese archivo la conexion a PostgreSQL:

```env
DB_USER=usuario
DB_HOST=host
DB_NAME=base_de_datos
DB_PASSWORD=contrasena
DB_PORT=5432
DB_SSL=false
GEMINI_API_KEY=su_clave_de_gemini
```

8. Levante los contenedores con Docker Compose:

```bash
docker compose up --build
```

9. Espere a que los servicios terminen de iniciar.

10. Abra el gestor de inventario en el navegador:

```text
http://localhost:5173
```

11. Abra la web comercial en el navegador:

```text
http://localhost:5174
```

12. Abra Prometheus, si desea revisar metricas:

```text
http://localhost:9090
```

13. Abra Grafana, si desea revisar dashboards:

```text
http://localhost:3001
```

14. Inicie sesion en Grafana con:

```text
Usuario: admin
Contrasena: admin
```

## Instalacion manual del monorepo

Use esta opcion si desea ejecutar partes del sistema sin Docker.

1. Abra una terminal en la raiz del proyecto.

2. Instale las dependencias del monorepo:

```bash
npm install
```

3. Compile todos los paquetes y aplicaciones JavaScript/TypeScript:

```bash
npm run build
```

4. Para ejecutar el frontend del gestor de inventario, entre a su carpeta:

```bash
cd aplicaciones/gestor-inventario/frontend
```

5. Inicie el servidor de desarrollo:

```bash
npm run dev
```

6. Abra el navegador en:

```text
http://localhost:5173
```

7. Para ejecutar el backend web comercial, vuelva a la raiz del proyecto y entre a su carpeta:

```bash
cd aplicaciones/web-comercial/backend
```

8. Inicie el backend web comercial:

```bash
npm run dev
```

9. El backend web comercial quedara disponible en:

```text
http://localhost:3000
```

## Ejecucion manual del backend de inventario

1. Entre a la carpeta del backend de inventario:

```bash
cd aplicaciones/gestor-inventario/backend
```

2. Cree el archivo `.env` si todavia no existe.

Puede tomar como base:

```text
.env.example
```

El archivo final debe llamarse:

```text
.env
```

3. Revise que el archivo `.env` tenga las variables de conexion a PostgreSQL.

4. Compile el backend:

```bash
./mvnw clean package
```

5. Ejecute la aplicacion:

```bash
./mvnw spring-boot:run
```

6. El backend quedara disponible en:

```text
http://localhost:8081
```

7. La API principal usa la ruta base:

```text
http://localhost:8081/api/v1
```

## Sobre los archivos .env

Los archivos `.env` son archivos locales de configuracion. No aparecen en GitHub porque el archivo `.gitignore` los excluye.

Esto se hace para evitar subir informacion sensible como:

1. Claves de API.
2. Usuarios de base de datos.
3. Contrasenas.
4. Hosts privados.

Si otra persona descarga el proyecto desde GitHub, debe crear sus propios archivos `.env` siguiendo las instrucciones anteriores.

## Servicios principales

1. Gestor de inventario:

```text
http://localhost:5173
```

2. Backend del gestor de inventario:

```text
http://localhost:8081
```

3. Web comercial:

```text
http://localhost:5174
```

4. Backend web comercial:

```text
http://localhost:3000
```

5. Prometheus:

```text
http://localhost:9090
```

6. Grafana:

```text
http://localhost:3001
```

## Objetivo del sistema

El sistema busca digitalizar los registros que antes se manejaban de forma fisica en la perfumeria. Permite guardar y consultar informacion de productos, ventas, compras, clientes, proveedores, reservas y stock desde una aplicacion web.

Esto ayuda a reducir errores manuales, consultar informacion mas rapido, controlar mejor el inventario y tener una base digital para futuras mejoras.
