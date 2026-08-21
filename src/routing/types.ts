export type Location =
  | { latitude: number; longitude: number }
  | { query: string };

export interface RouteResult {
  origin: string;
  destination: string;
  distanceKm: number;
  durationMinutes: number;
}

export interface Coordinates {
  latitude: number;
  longitude: number;
}
