# Contexto del Proyecto

Este proyecto corresponde al sistema Aqua de Belen, una solucion web para digitalizar la gestion de una perfumeria. La idea principal es reemplazar registros fisicos por un sistema digital que permita administrar inventario, compras, ventas, clientes, proveedores, reservas y una web comercial.

## Estructura general

```text
CIABP/
  aplicaciones/
  paquetes/
  librerias/
  infraestructura/
  grafana/
  prometheus/
  scratch/
  docker-compose.yml
  package.json
  turbo.json
```

## aplicaciones

Contiene las aplicaciones principales del sistema.

### aplicaciones/gestor-inventario

Contiene el sistema administrativo interno de la perfumeria.

Este sistema es usado para gestionar:

1. Productos.
2. Stock.
3. Compras.
4. Ventas.
5. Clientes.
6. Proveedores.
7. Reservas.
8. Kardex.
9. Dashboard.
10. Recomendaciones.

### aplicaciones/gestor-inventario/backend

Contiene el backend principal del sistema de inventario.

Esta desarrollado con Java y Spring Boot. Expone una API REST que recibe las peticiones del frontend y trabaja con la base de datos PostgreSQL.

Contenido importante:

1. `src/main/java`: codigo fuente del backend.
2. `src/main/resources`: configuraciones y archivos relacionados con base de datos.
3. `pom.xml`: configuracion del proyecto Maven.
4. `Dockerfile`: instrucciones para construir el contenedor del backend.

Dentro de `src/main/java` el codigo se organiza por modulos:

1. `clientes`: gestion de clientes, ubicaciones y niveles de fidelidad.
2. `inventario`: gestion de productos, lotes, sublotes, proveedores y stock.
3. `compras`: registro de compras, detalles, movimientos y precios historicos.
4. `ventas`: registro de ventas, detalles, metodos de pago y facturas.
5. `reserva`: gestion de reservas de productos.
6. `dashboard`: indicadores y resumenes del negocio.
7. `recomendaciones`: recomendaciones, feedback y chat.
8. `config`: configuraciones generales.
9. `security`: configuracion CORS.

### aplicaciones/gestor-inventario/frontend

Contiene la interfaz web del sistema administrativo.

Esta desarrollado con React, TypeScript, Vite y Tailwind CSS. Es la parte que ve y usa la persona encargada de la perfumeria.

Contenido importante:

1. `src/App.tsx`: define las rutas principales del frontend.
2. `src/main.tsx`: punto de entrada de la aplicacion React.
3. `src/compartido`: componentes, servicios y utilidades reutilizables.
4. `src/caracteristicas`: pantallas organizadas por modulo del negocio.
5. `package.json`: dependencias y comandos del frontend.
6. `Dockerfile`: instrucciones para construir el contenedor del frontend.

Pantallas principales:

1. Dashboard.
2. Productos.
3. Ventas.
4. Compras.
5. Clientes.
6. Proveedores.
7. Kardex.
8. Recomendaciones.
9. Reservas.

### aplicaciones/web-comercial

Contiene la aplicacion publica o comercial de la perfumeria.

Su objetivo es mostrar productos disponibles y ofrecer una experiencia de contacto con clientes.

### aplicaciones/web-comercial/backend

Contiene el backend de la web comercial.

Esta desarrollado con Node.js y Express. Consulta productos desde PostgreSQL y tambien expone un chat con Gemini.

Contenido importante:

1. `server.js`: servidor Express con rutas publicas.
2. `package.json`: dependencias y comandos del backend.
3. `Dockerfile`: instrucciones para construir el contenedor.

Rutas principales:

1. `/api/public/products`: devuelve productos para la web comercial.
2. `/api/chat`: permite conversar con el asistente virtual.
3. `/metrics`: expone metricas para Prometheus.

### aplicaciones/web-comercial/frontend

Contiene la interfaz publica de la perfumeria.

Esta desarrollado con React y Vite. Muestra informacion comercial, catalogo de productos, contacto y asistente virtual.

Contenido importante:

1. `src/App.tsx`: pagina principal de la web comercial.
2. `src/components/Products.tsx`: listado de productos publicos.
3. `src/components/VoiceAssistant.tsx`: asistente virtual.
4. `package.json`: dependencias y comandos.
5. `Dockerfile`: instrucciones para construir el contenedor.

## paquetes

Contiene paquetes compartidos por las aplicaciones.

### paquetes/biblioteca-ui

Contiene componentes y utilidades visuales reutilizables.

Contenido importante:

1. `ContextoTema.tsx`: manejo de tema claro y oscuro.
2. `AlternarTema.tsx`: boton para cambiar el tema.
3. `FondoAnimado.tsx`: fondo visual reutilizable.
4. `cn.ts`: utilidad para combinar clases CSS.

### paquetes/tipos-compartidos

Contiene tipos TypeScript compartidos entre aplicaciones.

Sirve para que frontend y servicios usen estructuras de datos comunes, especialmente en el modulo de recomendaciones.

Contenido importante:

1. `recomendaciones.ts`: tipos de recomendaciones, feedback y chat.
2. `index.ts`: exportacion principal de tipos.

## librerias

Contiene librerias internas reutilizables.

### librerias/integraciones-ia

Contiene la integracion con Gemini.

Contenido importante:

1. `gemini.cliente.ts`: inicializa el cliente de Gemini y obtiene el modelo.
2. `index.ts`: exporta las funciones de la libreria.

## infraestructura

Contiene la configuracion de monitoreo del proyecto.

### infraestructura/prometheus

Contiene la configuracion de Prometheus.

Archivo importante:

1. `prometheus.yml`: define que servicios se monitorean y cada cuanto se recolectan metricas.

Prometheus recolecta metricas de:

1. Backend Spring Boot del gestor de inventario.
2. Backend Node.js de la web comercial.

### infraestructura/grafana

Contiene la configuracion de Grafana.

Contenido importante:

1. `dashboards`: dashboards configurados.
2. `provisioning/datasources`: configuracion de fuentes de datos.
3. `provisioning/dashboards`: configuracion para cargar dashboards.
4. `provisioning/alerting`: configuracion de alertas.

Grafana se usa para visualizar metricas recolectadas por Prometheus.

## grafana

Carpeta adicional relacionada con Grafana. Puede contener configuraciones o archivos previos. La configuracion usada por Docker Compose esta en `infraestructura/grafana`.

## prometheus

Carpeta adicional relacionada con Prometheus. La configuracion usada por Docker Compose esta en `infraestructura/prometheus`.

## scratch

Contiene scripts auxiliares usados para revisar, migrar o verificar datos durante el desarrollo.

Estos archivos no forman parte directa de la aplicacion principal, pero ayudan en tareas tecnicas puntuales.

## docker-compose.yml

Archivo que permite levantar todos los servicios principales del proyecto con Docker Compose.

Servicios definidos:

1. Backend del gestor de inventario.
2. Frontend del gestor de inventario.
3. Backend de la web comercial.
4. Frontend de la web comercial.
5. Prometheus.
6. Grafana.

## package.json

Archivo principal del monorepo.

Define:

1. Nombre del proyecto.
2. Workspaces.
3. Scripts generales.
4. Dependencias principales.
5. Turbo como herramienta para coordinar builds y tareas.

## turbo.json

Archivo de configuracion de Turbo.

Define tareas como:

1. `build`: compilar aplicaciones y paquetes.
2. `dev`: ejecutar modo desarrollo.
3. `lint`: revisar codigo.

## Flujo general del sistema

```text
Usuario administrativo
  |
  v
Frontend del gestor de inventario
  |
  v
Backend Spring Boot
  |
  v
Base de datos PostgreSQL
```

```text
Cliente publico
  |
  v
Frontend web comercial
  |
  v
Backend Node.js
  |
  v
Base de datos PostgreSQL
```

```text
Backends del sistema
  |
  v
Prometheus
  |
  v
Grafana
```

## Resumen

El proyecto esta organizado para separar responsabilidades. El gestor de inventario permite administrar el negocio internamente. La web comercial permite mostrar productos al publico. Los paquetes y librerias compartidas evitan repetir codigo. La infraestructura con Prometheus y Grafana permite monitorear el funcionamiento del sistema.
