# Melollevo · Landing v2.0

Nueva página principal de subastas de **Me lo llevo**, hecha según el diseño "Landing v2.0" de Figma
(archivo *Me lo llevo*, página *Landing v2.0 (Exploración)*, frame `99:1934`). Reemplaza el
`MainAuctionPage` del front principal (`Melollevo_Front`), pero vive en un proyecto aparte.

Stack: React 19 + Vite + TypeScript + Tailwind CSS v4.

## Arranque

```bash
cp .env.example .env.development   # ajustar si hace falta
npm install
npm run dev                         # http://localhost:5174/home/
```

En desarrollo, Vite redirige `/api` y `/connection` a `VITE_DEV_PROXY_TARGET` (por defecto, el stack
local de Melollevo en `http://localhost:93`). Así, las cookies de sesión son del mismo origen.

```bash
npm run build     # tsc + vite build → dist/
npm run lint      # oxlint
```

## Conexión con el backend

Usa **los mismos endpoints que el home actual**; la tabla dice qué servicio del front principal replica cada uno.

| Uso en la landing | Endpoint | Equivale en Melollevo_Front |
|---|---|---|
| Eventos de vehículos | `GET /auctionsvehicles/auctions/active` | `AuctionsServices.listActiveAuctions` |
| Catálogo y búsqueda (`search`) | `GET /auctionsvehicles/vehicles/online` | `AuctionsServices.getOnlineAuctionVehicles` |
| Filtros Marca / Tipo (DISTINCT en BD) | `GET /auctionsvehicles/vehicles/filter-options[?auction_id=]` | `AuctionsServices.getVehicleFilterOptions` |
| Fotos, "Precios desde" y empresa de los eventos | `GET /auctionsvehicles/auctions/active/previews?ids=` | nuevo (una llamada para todos los eventos) |
| "En alianza con" (DISTINCT de empresas) | `GET /auctionsvehicles/vehicles/companies[?auction_id=]` y `/vehicles/online?company=` | nuevo |
| Favoritos (con sesión) | `GET /favorites/ids`, `PUT`/`DELETE /favorites/{vehicle_id}` | nuevo módulo |
| Eventos por lotes | `GET /batchauctions/public/active` | `BatchAuctionsServices.listActiveBatchAuctions` |
| Lotes (todos / de un evento) | `GET /batchauctions/public/active-lots`, `/public/auction/{id}/lots` | `getPublicActiveLots`, `getPublicBatchAuctionLots` |
| Banners del carrusel | `GET /banners/` | `BannerService.getAllBanners` |
| Sesión | `GET /auth/get-current-user`, `POST /auth/refresh` | `AuthContext`, `utils/sessionGuard.ts` |
| Tiempo real | Centrifugo, canales `auction:{id}` y `batch_auction:{id}`; token en `/ws/centrifugo-token` | `websocketGlobalsingleton.ts` |

- **Sesión.** La sesión es la misma del front principal: cookies `access_token` y `refresh_token`, con
  `withCredentials`. Ante un 401 se renueva una vez con `/auth/refresh`.
- **Tiempo real.** Igual que en el front principal, solo se conecta con sesión. Mueve el cierre cuando
  llega `auction_extended`, y recarga los eventos con `auction_ended` y `batch_auction_ended`.
  Además, los eventos se vuelven a consultar cuando un contador llega a cero.
- **Catálogo paginado.** Se muestran los 4 primeros y "Cargar más" trae 8 (`skip`/`limit` del backend).
- **Sin peticiones repetidas.** Los GET pasan por `cachedGet` (`src/lib/http.ts`): las llamadas iguales
  comparten la petición en curso y la respuesta dura unos segundos.
- **Login y registro.** Viven en el front principal (`VITE_MAIN_APP_URL`) y guardan `localStorage.redirectPath`.
- **Detalle de vehículo y de lote.** Son vistas de la landing: `/home/vehicles/<código>` y `/home/lots/<código>`,
  con el mismo código Sqids del front principal (`src/lib/publicId.ts`, `toPublicId` / `fromPublicId`).
  Los datos vienen del servicio Go (`Melollevo_Go`) en `/api/landing/*` (mismo origen, con la cookie de sesión;
  `VITE_LANDING_API_URL` para cambiarlo):

  | Uso | Endpoint |
  |---|---|
  | Detalle | `GET /api/landing/vehicles/{código}`, `GET /api/landing/lots/{código}` |
  | Vista (una por visitante y día) | `POST /api/landing/views` |
  | "Seguir" | `POST /api/landing/likes` (+ `/favorites` del API de Python para vehículos con sesión) |
  | Preguntas y comentarios | `GET`/`POST /api/landing/questions`, `POST /api/landing/questions/{id}/helpful` |

  Las fotos y documentos llegan como rutas del API de Python y se completan con `VITE_API_URL`.
  En desarrollo, Vite envía `/api/landing` a `VITE_CONTACT_API_TARGET` (igual que `/api/contact-messages`).

## Estructura

```
src/
  config/env.ts            variables VITE_*
  features/detail/         detalle de vehículo y de lote (galería, ficha, documentos, condiciones, preguntas)
                           bidding/ = panel de puja (BidPanel)
  lib/                     http (axios + refresh), publicId, fechas, formato, enlaces, aliados
  services/                un archivo por módulo del backend + realtime (Centrifugo, carga diferida)
  types/api.ts             contratos del backend
  context/SessionContext   usuario de la sesión
  hooks/useNow             reloj compartido (un solo setInterval para todos los contadores)
  components/ui/           Button, Logo, Carousel, FilterDropdown (componentes del diseño)
  features/landing/
    LandingPage.tsx        orquesta secciones y filtros del catálogo
    model.ts               evento unificado (vehículos / lotes), filtros
    content.ts             textos fijos (pasos, costos, FAQ)
    hooks/                 useActiveEvents, useEventPreview, useCatalog, useBanners, useFavorites
    sections/              Header, Hero, EventStrip, Catalog, EventsSection, HowItWorks, Faq, Alerts, Footer
    components/            tarjetas de vehículo y de lote
  assets/                  íconos, logo, aliados e imagen de portada exportados de Figma
```

## Pendientes conocidos (dependen de negocio o del backend)

- **Textos de `content.ts`.**
  - La comisión `[X]%` y el plazo `[N] días` vienen así del diseño.
  - Las respuestas 2–5 del FAQ no están en Figma.
- **"En alianza con".** Sale de la empresa dueña de cada vehículo (`tbl_vehicle_model_detail.company`),
  agrupada sin tildes ni mayúsculas. Se configura en `tbl_companies`: `name` es el nombre que se muestra y
  `logo_url` el logo. Sin `logo_url` se usa el logo incluido en `src/lib/partners.ts` y, si no hay, el nombre.
  Las subastas por lotes no traen la empresa: se deduce del nombre del evento.
- **Alertas por WhatsApp.** No hay endpoint (`useAlerts` está deshabilitado en el front). El formulario
  abre el chat de atención con el número escrito.
- **Favoritos.** Con sesión, los vehículos van al backend (`/favorites`); los guardados sin sesión se suben al
  iniciarla. Los lotes, y todo sin sesión, quedan en el navegador.
- **Ubicación del evento.** No existe en el backend; se muestra "Subasta virtual".
- **Resultados del último evento.** La sección del diseño v2.0 anterior no se incluyó, porque no hay
  endpoint público.

## Despliegue

```bash
docker build -t finanzautocdet/melollevo-landing:<tag> \
  --build-arg VITE_MAIN_APP_URL=https://www.melollevo.com.co .
```

- **Ruta.** La landing se publica en **`/home/`** (`VITE_PUBLIC_URL`). El logo del front principal enlaza ahí
  (`VITE_LANDING_URL`, por defecto `/home`): el balanceador o CloudFront debe enviar `/home*` a este contenedor.
- **Imagen.** nginx sin root en el puerto **8080**: sirve el SPA con caché larga para `/assets` y sin
  caché para el HTML.
- **Rutas del backend.** `/api` y `/connection` deben llegar al backend por el balanceador o CloudFront,
  igual que hoy con el front principal; `/api/landing/*` y `/api/contact-messages` van al servicio Go.
- **Rutas del SPA.** El nginx de la imagen ya responde `index.html` para cualquier `/home/*` (`try_files`).

## Despliegue en S3 + CloudFront

Las rutas de la app (`/home/auctions`, `/home/vehicles/<código>`, `/home/lots/<código>`…) no existen como
objetos en el bucket: hay que servir `index.html` para ellas. `npm run build` deja `dist/` listo para subir a
`s3://<bucket>/home/` (HTML sin caché; `assets/` con caché larga). Hay dos opciones:

1. **CloudFront Function (recomendada).** `infra/cloudfront-spa-rewrite.js` (runtime `cloudfront-js-2.0`,
   evento *viewer-request*) reescribe toda URI de `/home/*` sin extensión a `/home/index.html` y redirige
   `/home` → `/home/`. Asóciala **solo** al comportamiento `/home*` de la distribución. La respuesta es 200
   y funciona también con el bucket privado detrás de OAC.
2. **Documento de error de S3 (alojamiento de sitio web estático).** El build genera `dist/404.html`, copia
   de `index.html` (plugin `mll-spa-404` de `vite.config.ts`). Configura el bucket como sitio web con
   documento de error `home/404.html`. La página carga bien, pero la respuesta lleva estado 404 (no ideal
   para SEO ni para monitoreo) y exige el endpoint de sitio web del bucket (no funciona con OAC).

> **No uses "páginas de error personalizadas" 403/404 → `/home/index.html` en toda la distribución** si la
> misma distribución también sirve `/api`: CloudFront convertiría los 404/403 del API (p. ej. "vehículo no
> encontrado" o "sin sesión") en `index.html` con estado 200, y la app recibiría HTML en lugar de JSON.

> **Comportamiento `/api*` en CloudFront: política de caché `CachingDisabled`** (y política de petición
> que reenvíe cookies, query y `Content-Type`). Las respuestas de `/api/landing/*` dependen de la sesión
> (`liked_by_me`, enlaces de documentos, comentarios pendientes propios) y fijan la cookie `mll_vid`; con un
> TTL mínimo mayor que 0, CloudFront serviría la respuesta de un usuario a otro.
