import type { Bot } from 'grammy';
import type { BotDependencies } from '../bot.js';
import { markAwaitingCar } from '../session.js';

export function registerCarCommand(bot: Bot, deps: BotDependencies): void {
  bot.command('car', async (ctx) => {
    const userId = ctx.from?.id;
    if (!userId) return;

    const args = ctx.match?.trim();
    if (args) {
      const parsed = parseCarInput(args);
      if (!parsed) {
        await ctx.reply(
          'Invalid format. Use:\n' +
            '/car Name, fuel type, consumption L/100km, tank capacity (optional)\n\n' +
            'Example:\n/car Toyota RAV4, diesel, 7.5, 55'
        );
        return;
      }

      await deps.userVehicleRepository.upsertCar(userId, {
        carName: parsed.name,
        fuelType: parsed.fuelType,
        consumptionLPer100Km: parsed.consumptionLPer100Km,
        tankCapacityLiters: parsed.tankCapacityLiters,
      });
      await ctx.reply(formatCarSaved(parsed));
      return;
    }

    markAwaitingCar(userId);
    await ctx.reply(
      'Send your car details in this format:\n' +
        'Name, fuel type, consumption L/100km, tank capacity (optional)\n\n' +
        'Example:\nToyota RAV4, diesel, 7.5, 55'
    );
  });
}

export function parseCarInput(input: string) {
  const parts = input.split(',').map((p) => p.trim());
  if (parts.length < 3) return null;

  const [name, fuelType, consumptionStr, tankStr] = parts;
  const consumption = parseFloat(consumptionStr ?? '');
  if (!name || !fuelType || isNaN(consumption)) return null;

  const tankCapacity = tankStr ? parseFloat(tankStr) : undefined;

  return {
    name,
    fuelType,
    consumptionLPer100Km: consumption,
    ...(tankCapacity !== undefined && !isNaN(tankCapacity)
      ? { tankCapacityLiters: tankCapacity }
      : {}),
  };
}

export function formatCarSaved(car: {
  name: string;
  fuelType: string;
  consumptionLPer100Km: number;
  tankCapacityLiters?: number;
}): string {
  let msg = `✅ Car saved:\n• ${car.name}\n• ${car.fuelType}\n• ${car.consumptionLPer100Km} L/100km`;
  if (car.tankCapacityLiters) {
    msg += `\n• Tank: ${car.tankCapacityLiters} L`;
  }
  return msg;
}
