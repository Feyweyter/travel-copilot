import type { Geocoder } from './geocoder.js';
import type { OSRMClient } from './osrm.js';
import type { Coordinates, Location, RouteResult } from './types.js';

export class RoutingService {
  constructor(
    private readonly geocoder: Geocoder,
    private readonly osrm: OSRMClient
  ) {}

  async calculateRoute(origin: Location, destination: Location): Promise<RouteResult> {
    const originResolved = await this.resolveLocation(origin);
    const destinationResolved = await this.resolveLocation(destination);
    const metrics = await this.osrm.route(originResolved, destinationResolved);

    return {
      origin: originResolved.displayName,
      destination: destinationResolved.displayName,
      ...metrics,
    };
  }

  private async resolveLocation(
    location: Location
  ): Promise<Coordinates & { displayName: string }> {
    if ('latitude' in location && 'longitude' in location) {
      const label = `${location.latitude}, ${location.longitude}`;
      return { ...location, displayName: label };
    }
    return this.geocoder.geocode(location.query);
  }
}
