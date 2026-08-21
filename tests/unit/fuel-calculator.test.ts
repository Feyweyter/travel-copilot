import { describe, expect, it } from 'vitest';
import { calculateFuel } from '../../src/fuel/calculator.js';

describe('calculateFuel', () => {
  it('calculates fuel required and checks if enough', () => {
    const result = calculateFuel({
      distanceKm: 200,
      consumptionLPer100Km: 7.5,
      availableFuelLiters: 20,
    });

    expect(result.fuelRequiredLiters).toBe(15);
    expect(result.availableFuelLiters).toBe(20);
    expect(result.remainingFuelLiters).toBe(5);
    expect(result.enoughFuel).toBe(true);
  });

  it('returns not enough fuel when insufficient', () => {
    const result = calculateFuel({
      distanceKm: 300,
      consumptionLPer100Km: 8,
      availableFuelLiters: 15,
    });

    expect(result.fuelRequiredLiters).toBe(24);
    expect(result.enoughFuel).toBe(false);
    expect(result.remainingFuelLiters).toBe(-9);
  });
});
