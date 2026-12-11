import { createApi } from "@/lib/http";

/** Módulo /favorites del backend (tbl_user_favorites). Requiere sesión. */
const api = createApi("/favorites");

export const FavoritesService = {
  /** IDs de los vehículos favoritos del usuario. */
  async ids(): Promise<number[]> {
    const { data } = await api.get<{ vehicle_ids: number[] }>("/ids");
    return data.vehicle_ids;
  },
  async add(vehicleId: number): Promise<void> {
    await api.put(`/${vehicleId}`);
  },
  async remove(vehicleId: number): Promise<void> {
    await api.delete(`/${vehicleId}`);
  },
};
