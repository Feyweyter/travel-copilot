export interface UserVehicle {
  userId: number;
  carName: string;
  fuelType: string;
  consumptionLPer100Km: number;
  tankCapacityLiters?: number;
  currentFuelLiters?: number;
  fuelUpdatedAt?: Date;
  updatedAt: Date;
}

export interface UpsertCarInput {
  carName: string;
  fuelType: string;
  consumptionLPer100Km: number;
  tankCapacityLiters?: number;
}

export interface UserVehicleRepository {
  getByUserId(userId: number): Promise<UserVehicle | null>;
  upsertCar(userId: number, car: UpsertCarInput): Promise<UserVehicle>;
  updateFuel(userId: number, liters: number): Promise<UserVehicle>;
}
