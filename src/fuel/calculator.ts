export interface CalculateFuelInput {
  distanceKm: number;
  consumptionLPer100Km: number;
  availableFuelLiters: number;
}

export interface CalculateFuelResult {
  fuelRequiredLiters: number;
  availableFuelLiters: number;
  remainingFuelLiters: number;
  enoughFuel: boolean;
}

export function calculateFuel(input: CalculateFuelInput): CalculateFuelResult {
  const fuelRequiredLiters = (input.distanceKm * input.consumptionLPer100Km) / 100;
  const remainingFuelLiters = input.availableFuelLiters - fuelRequiredLiters;
  console.log('fuelRequiredLiters', fuelRequiredLiters, 'remainingFuelLiters', remainingFuelLiters, 'enoughFuel', remainingFuelLiters >= 0);

  return {
    fuelRequiredLiters: round(fuelRequiredLiters),
    availableFuelLiters: round(input.availableFuelLiters),
    remainingFuelLiters: round(remainingFuelLiters),
    enoughFuel: remainingFuelLiters >= 0,
  };
}

function round(value: number): number {
  return Math.round(value * 10) / 10;
}
