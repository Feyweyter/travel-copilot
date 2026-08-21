import type { UserVehicle } from '../ports/user-vehicle-repository.js';

export function isFuelStale(
  fuelUpdatedAt: Date | undefined,
  maxAgeMinutes: number
): boolean {
  if (!fuelUpdatedAt) return true;
  const ageMs = Date.now() - fuelUpdatedAt.getTime();
  return ageMs > maxAgeMinutes * 60 * 1000;
}

export function needsFuelUpdate(
  vehicle: UserVehicle | null,
  maxAgeMinutes: number
): boolean {
  if (!vehicle) return true;
  if (vehicle.currentFuelLiters === undefined) return true;
  return isFuelStale(vehicle.fuelUpdatedAt, maxAgeMinutes);
}

export function parseFuelLitersReply(text: string): number | null {
  const match = text.trim().match(/^(\d+(?:[.,]\d+)?)$/);
  if (!match) return null;
  const value = parseFloat(match[1]!.replace(',', '.'));
  return isNaN(value) ? null : value;
}

export function isValidFuelLevel(liters: number, tankCapacityLiters?: number): boolean {
  if (liters <= 0) return false;
  if (tankCapacityLiters === undefined) return true;
  return liters <= tankCapacityLiters;
}
