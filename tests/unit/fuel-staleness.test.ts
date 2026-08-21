import { describe, expect, it } from 'vitest';
import {
  isFuelStale,
  isValidFuelLevel,
  needsFuelUpdate,
  parseFuelLitersReply,
} from '../../src/fuel/staleness.js';
import type { UserVehicle } from '../../src/ports/user-vehicle-repository.js';

describe('fuel staleness', () => {
  const vehicle = (overrides: Partial<UserVehicle> = {}): UserVehicle => ({
    userId: 1,
    carName: 'Test',
    fuelType: 'diesel',
    consumptionLPer100Km: 7,
    tankCapacityLiters: 55,
    currentFuelLiters: 30,
    fuelUpdatedAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  });

  it('detects stale fuel by age', () => {
    const old = new Date(Date.now() - 31 * 60 * 1000);
    expect(isFuelStale(old, 30)).toBe(true);
    expect(isFuelStale(new Date(), 30)).toBe(false);
  });

  it('needs update when fuel is missing or stale', () => {
    expect(needsFuelUpdate(null, 30)).toBe(true);
    expect(needsFuelUpdate(vehicle({ currentFuelLiters: undefined }), 30)).toBe(true);
    expect(
      needsFuelUpdate(
        vehicle({ fuelUpdatedAt: new Date(Date.now() - 60 * 60 * 1000) }),
        30
      )
    ).toBe(true);
    expect(needsFuelUpdate(vehicle(), 30)).toBe(false);
  });

  it('parses numeric fuel replies', () => {
    expect(parseFuelLitersReply('35')).toBe(35);
    expect(parseFuelLitersReply('35.5')).toBe(35.5);
    expect(parseFuelLitersReply('35,5')).toBe(35.5);
    expect(parseFuelLitersReply('35 liters')).toBeNull();
  });

  it('validates fuel level against tank capacity', () => {
    expect(isValidFuelLevel(30, 55)).toBe(true);
    expect(isValidFuelLevel(55, 55)).toBe(true);
    expect(isValidFuelLevel(0, 55)).toBe(false);
    expect(isValidFuelLevel(56, 55)).toBe(false);
  });
});
