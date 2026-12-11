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
- **Login, registro y detalle.** Viven en el front principal (`VITE_MAIN_APP_URL`). Los enlaces de detalle
  usan el mismo código Sqids (`src/lib/publicId.ts`) y guardan `localStorage.redirectPath`.

## Estructura

```
src/
  config/env.ts            variables VITE_*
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
  igual que hoy con el front principal.
