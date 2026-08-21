import type { Coordinates } from './types.js';

export interface OsrmRouteMetrics {
  distanceKm: number;
  durationMinutes: number;
}

export class OSRMClient {
  constructor(private readonly baseUrl: string) {}

  async route(origin: Coordinates, destination: Coordinates): Promise<OsrmRouteMetrics> {
    const coords = `${origin.longitude},${origin.latitude};${destination.longitude},${destination.latitude}`;
    const url = `${this.baseUrl}/route/v1/driving/${coords}?overview=false`;

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`OSRM routing failed (status ${response.status})`);
    }

    const data = (await response.json()) as {
      code: string;
      routes?: Array<{ distance: number; duration: number }>;
      message?: string;
    };

    if (data.code !== 'Ok' || !data.routes?.[0]) {
      throw new Error(data.message ?? 'No route found between the given locations.');
    }

    const route = data.routes[0];
    return {
      distanceKm: Math.round((route.distance / 1000) * 10) / 10,
      durationMinutes: Math.round(route.duration / 60),
    };
  }
}
