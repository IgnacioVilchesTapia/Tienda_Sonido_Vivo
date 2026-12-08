# Sonido Vivo

Tienda online de instrumentos musicales para la asignatura DSY1104 Desarrollo Fullstack II (Duoc UC), caso Forma B.

- **Repositorio Frontend (este repo):** https://github.com/IgnacioVilchesTapia/Tienda_Sonido_Vivo
- **Repositorio Backend:** https://github.com/OscarInaipil/Tienda_Sonido_Vivo_Backend

La tienda tiene la parte del cliente (catálogo, carrito, checkout, blog, registro e inicio de sesión) y el panel de administración (productos, categorías, usuarios, órdenes, reportes y perfil).

## Integrantes

- Oscar Inaipil
- Ignacio Vilches
- Diego Saavedra

## Tecnologías

- React 19 con Vite
- React Router para las rutas
- Axios para hablar con la API del backend
- Bootstrap 5 y Bootstrap Icons (por CDN en index.html)
- Jasmine y Karma para las pruebas unitarias, con React Testing Library


## Cómo levantar el proyecto

Hay que tener Node.js instalado. En la terminal, dentro de la carpeta del proyecto:

```
npm install
npm run dev
```

Después abrir http://localhost:5173

## Pruebas

```
npm run test:karma
```

Se abre Chrome con el resultado de las pruebas. Al terminar se crea la carpeta `coverage` y el reporte de cobertura se ve abriendo `coverage/index.html`.

Para correrlas una sola vez y sin abrir la ventana de Chrome:

```
npm run test:karma:ci
```

## Backend y microservicios

La tienda se conecta a la arquitectura de microservicios del backend ([Tienda_Sonido_Vivo_Backend](https://github.com/OscarInaipil/Tienda_Sonido_Vivo_Backend)) a través del `api-gateway` en el puerto `8080`, que enruta las peticiones hacia `ms-auth` (`8081`), `ms-catalogo` (`8082`) y `ms-ventas` (`8083`) registrados en `eureka-server` (`8761`):

- Productos, categorías, usuarios y órdenes vienen de MySQL (`tienda_auth`, `tienda_catalogo`, `tienda_ventas`) a través de la API. Si el backend no responde, el catálogo muestra un aviso y usa los datos guardados en el navegador.
- El inicio de sesión pide un token JWT a `ms-auth` vía `/api/v1/auth/login`. `api.js` lo agrega en cada petición y, si vence, lo renueva con el refresh token.
- La sesión se guarda en el navegador (`AuthContext`), así que sigue activa al recargar la página.
- El checkout manda solo los códigos y las cantidades a `POST /api/v1/boletas` (`ms-ventas`); el backend calcula precios, cupón, despacho y descuenta el stock en `ms-catalogo`.
- Cada rol ve solo lo suyo: el administrador entra a todo el panel, el vendedor solo a productos (incluido stock crítico) y órdenes (sin editar) y el cliente solo a la tienda.

Para levantarlo:

- **En desarrollo:** levantar el backend con su `api-gateway` en `http://localhost:8080` (desde el repositorio `Tienda_Sonido_Vivo_Backend`, ejecutando los servicios con `.\mvnw.cmd` o con `docker compose -f deploy/docker-compose.yml up -d --build`) y luego ejecutar `npm run dev` en este repositorio; Vite reenvía `/api` al gateway en `localhost:8080`.
- **Con Docker Compose completo (backend + frontend):** desde el repositorio `Tienda_Sonido_Vivo_Backend`, ejecutar `docker compose -f deploy/docker-compose.yml --profile frontend up -d --build` para levantar MySQL 8.4, Eureka (`8761`), los microservicios, el API Gateway (`8080`) y el frontend servido por nginx en `http://localhost` (puerto `80`), con Swagger UI unificado en `http://localhost:8080/swagger-ui.html`.

## Carpetas

- `src/pages`: vistas de la tienda
- `src/pages/admin`: vistas del panel de administración
- `src/components`: componentes reutilizables (Boton, ProductoCard, ProductoLista) y los que protegen las rutas (RutaProtegida, SoloRol)
- `src/context`: AuthContext, la sesión del usuario, y CartContext, el carrito
- `src/core`: Layout con el menú y el footer
- `src/data`: datos de la tienda y regiones de Chile
- `src/hooks`: useFetch y useCatalogo, para pedir datos a la API
- `src/services`: `api.js` con la configuración de axios y un archivo por cada parte de la API (productos, categorías, usuarios, boletas, reportes)
- `src/utils`: validaciones de los formularios
- `docs`: ERS y planilla de requerimientos

Las pruebas están al lado del archivo que prueban y terminan en `.spec.js` o `.spec.jsx`.

## Para probar

Usuarios que crea `ms-auth` al partir:

| Rol | Correo | Contraseña |
| --- | --- | --- |
| Administrador | c.pizarro@duoc.cl | admin123 |
| Vendedor | d.rojas@duoc.cl | vende123 |
| Cliente | fsoto2000@gmail.com | cliente123 |

- También se puede registrar un cliente nuevo con un correo @duoc.cl, @profesor.duoc.cl o @gmail.com
- Cupones: SONIDOVIVO10 (10%) y MUSICO5 (5%)
- El despacho cuesta $4.990 y es gratis sobre $150.000
- El pago es simulado, a veces sale rechazado a propósito para ver la pantalla de error

La sesión y el carrito quedan en el localStorage del sitio (F12, Application, Local Storage). Borrarlo cierra la sesión y vacía el carrito.
