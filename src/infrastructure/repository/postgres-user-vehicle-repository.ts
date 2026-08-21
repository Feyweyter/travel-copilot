import type pg from 'pg';
import type {
  UpsertCarInput,
  UserVehicle,
  UserVehicleRepository,
} from '../../ports/user-vehicle-repository.js';

interface UserVehicleRow {
  user_id: string;
  car_name: string;
  fuel_type: string;
  consumption_l_per_100km: string;
  tank_capacity_liters: string | null;
  current_fuel_liters: string | null;
  fuel_updated_at: Date | null;
  updated_at: Date;
}

export class PostgresUserVehicleRepository implements UserVehicleRepository {
  constructor(private readonly pool: pg.Pool) {}

  async getByUserId(userId: number): Promise<UserVehicle | null> {
    const result = await this.pool.query<UserVehicleRow>(
      `SELECT user_id, car_name, fuel_type, consumption_l_per_100km,
              tank_capacity_liters, current_fuel_liters, fuel_updated_at, updated_at
       FROM user_vehicles WHERE user_id = $1`,
      [userId]
    );

    const row = result.rows[0];
    return row ? mapRow(row) : null;
  }

  async upsertCar(userId: number, car: UpsertCarInput): Promise<UserVehicle> {
    const result = await this.pool.query<UserVehicleRow>(
      `INSERT INTO user_vehicles
         (user_id, car_name, fuel_type, consumption_l_per_100km, tank_capacity_liters, updated_at)
       VALUES ($1, $2, $3, $4, $5, NOW())
       ON CONFLICT (user_id) DO UPDATE SET
         car_name = EXCLUDED.car_name,
         fuel_type = EXCLUDED.fuel_type,
         consumption_l_per_100km = EXCLUDED.consumption_l_per_100km,
         tank_capacity_liters = EXCLUDED.tank_capacity_liters,
         updated_at = NOW()
       RETURNING user_id, car_name, fuel_type, consumption_l_per_100km,
                 tank_capacity_liters, current_fuel_liters, fuel_updated_at, updated_at`,
      [userId, car.carName, car.fuelType, car.consumptionLPer100Km, car.tankCapacityLiters ?? null]
    );

    return mapRow(result.rows[0]!);
  }

  async updateFuel(userId: number, liters: number): Promise<UserVehicle> {
    const result = await this.pool.query<UserVehicleRow>(
      `UPDATE user_vehicles
       SET current_fuel_liters = $2,
           fuel_updated_at = NOW(),
           updated_at = NOW()
       WHERE user_id = $1
       RETURNING user_id, car_name, fuel_type, consumption_l_per_100km,
                 tank_capacity_liters, current_fuel_liters, fuel_updated_at, updated_at`,
      [userId, liters]
    );

    const row = result.rows[0];
    if (!row) {
      throw new Error('No car configured for this user. Run /car first.');
    }

    return mapRow(row);
  }
}

function mapRow(row: UserVehicleRow): UserVehicle {
  return {
    userId: Number(row.user_id),
    carName: row.car_name,
    fuelType: row.fuel_type,
    consumptionLPer100Km: parseFloat(row.consumption_l_per_100km),
    tankCapacityLiters: row.tank_capacity_liters
      ? parseFloat(row.tank_capacity_liters)
      : undefined,
    currentFuelLiters: row.current_fuel_liters
      ? parseFloat(row.current_fuel_liters)
      : undefined,
    fuelUpdatedAt: row.fuel_updated_at ?? undefined,
    updatedAt: row.updated_at,
  };
}
