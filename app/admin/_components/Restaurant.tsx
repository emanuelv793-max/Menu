import { createContext, useContext } from "react";
export type Restaurant = { id: string; slug: string; name: string };
export const RestaurantContext = createContext<Restaurant | null>(null);
export function useRestaurant() {
  const current = useContext(RestaurantContext);
  if (!current) throw Error("Falta el restaurante del panel");
  return current;
}
