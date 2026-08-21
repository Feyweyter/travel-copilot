import type { Coordinates } from './types.js';

export interface GeocodeResult extends Coordinates {
  displayName: string;
}

export class Geocoder {
  constructor(private readonly baseUrl: string) {}

  async geocode(query: string): Promise<GeocodeResult> {
    const url = new URL('/search', this.baseUrl);
    url.searchParams.set('q', query);
    url.searchParams.set('format', 'json');
    url.searchParams.set('limit', '1');

    const response = await fetch(url, {
      headers: { 'User-Agent': 'TravelCopilot/1.0' },
    });

    if (!response.ok) {
      throw new Error(`Geocoding failed (status ${response.status})`);
    }

    const results = (await response.json()) as Array<{
      lat: string;
      lon: string;
      display_name: string;
    }>;
    const first = results[0];
    if (!first) {
      throw new Error(`Could not find location: "${query}"`);
    }

    return {
      latitude: parseFloat(first.lat),
      longitude: parseFloat(first.lon),
      displayName: first.display_name,
    };
  }
}
