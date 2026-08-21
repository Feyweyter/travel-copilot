CREATE TABLE IF NOT EXISTS user_vehicles (
  user_id BIGINT PRIMARY KEY,
  car_name TEXT NOT NULL,
  fuel_type TEXT NOT NULL,
  consumption_l_per_100km DOUBLE PRECISION NOT NULL,
  tank_capacity_liters DOUBLE PRECISION,
  current_fuel_liters DOUBLE PRECISION,
  fuel_updated_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
