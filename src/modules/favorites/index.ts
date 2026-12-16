/**
 * Módulo de favoritos (corazón de las tarjetas y "Seguir" del detalle).
 * API pública: el estado de favoritos y la carga de los vehículos guardados.
 * La sección "Mis favoritos" vive en el home (compone tarjetas de catalog y detail).
 */
export { onLikeResult, setLiked, useFavorites, useFavoritesSync } from "./hooks/useFavorites";
export { useFavoriteVehicles } from "./hooks/useFavoriteVehicles";
