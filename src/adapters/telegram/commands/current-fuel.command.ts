import type { Bot } from 'grammy';
import type { BotDependencies } from '../bot.js';

export function registerCurrentFuelCommand(bot: Bot, deps: BotDependencies): void {
  bot.command('current-fuel', async (ctx) => {
    const userId = ctx.from?.id;
    if (!userId) return;

    const args = ctx.match?.trim();
    if (!args) {
      await ctx.reply('Usage:\n/current-fuel 60%\nor\n/current-fuel 35 liters');
      return;
    }

    const parsed = parseFuelInput(args);
    if (!parsed) {
      await ctx.reply('Invalid format. Use a percentage (e.g. 60%) or liters (e.g. 35 liters).');
      return;
    }

    const vehicle = await deps.userVehicleRepository.getByUserId(userId);
    if (!vehicle) {
      await ctx.reply('Configure your car first with /car.');
      return;
    }

    if (parsed.liters !== undefined) {
      await deps.userVehicleRepository.updateFuel(userId, parsed.liters);
      await ctx.reply(`✅ Current fuel: ${parsed.liters} L`);
      return;
    }

    if (parsed.percent !== undefined && vehicle.tankCapacityLiters) {
      const liters = (vehicle.tankCapacityLiters * parsed.percent) / 100;
      const rounded = Math.round(liters * 10) / 10;
      await deps.userVehicleRepository.updateFuel(userId, rounded);
      await ctx.reply(
        `✅ Current fuel: ${parsed.percent}% (${vehicle.tankCapacityLiters}L × ${parsed.percent}% = ${rounded}L)`
      );
      return;
    }

    await ctx.reply(
      'Set tank capacity with /car to save fuel as a percentage, or use liters directly.'
    );
  });
}

function parseFuelInput(input: string): { percent?: number; liters?: number } | null {
  const percentMatch = input.match(/^(\d+(?:\.\d+)?)\s*%$/);
  if (percentMatch) {
    const percent = parseFloat(percentMatch[1] ?? '');
    if (percent >= 0 && percent <= 100) return { percent };
    return null;
  }

  const litersMatch = input.match(/^(\d+(?:\.\d+)?)\s*(?:l|liters?)?$/i);
  if (litersMatch) {
    const liters = parseFloat(litersMatch[1] ?? '');
    if (liters >= 0) return { liters };
    return null;
  }

  return null;
}
