import type { Bot, Context } from 'grammy';
import type { BotDependencies } from '../bot.js';
import {
  consumeAwaitingCar,
  consumeAwaitingFuel,
  markAwaitingFuel,
  peekAwaitingFuel,
} from '../session.js';
import { parseCarInput, formatCarSaved } from '../commands/car.command.js';
import {
  isValidFuelLevel,
  parseFuelLitersReply,
} from '../../../fuel/staleness.js';

export function registerMessageHandler(bot: Bot, deps: BotDependencies): void {
  bot.on('message:text', async (ctx) => {
    const userId = ctx.from?.id;
    const question = ctx.message.text.trim();
    if (!userId || !question || question.startsWith('/')) return;

    if (consumeAwaitingCar(userId)) {
      const parsed = parseCarInput(question);
      if (!parsed) {
        await ctx.reply(
          'Invalid format. Please send:\nName, fuel type, consumption L/100km, tank capacity (optional)'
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

    const pendingFuel = peekAwaitingFuel(userId);
    if (pendingFuel) {
      await handleFuelReply(ctx, deps, userId, question, pendingFuel);
      return;
    }

    await ctx.replyWithChatAction('typing');

    try {
      const tripResult = await deps.tripRequestService.handle(question, userId);

      if (tripResult.type === 'no_car') {
        await ctx.reply(await deps.tripPromptService.noCarConfigured(tripResult.originalMessage));
        return;
      }

      if (tripResult.type === 'no_tank_capacity') {
        await ctx.reply(
          await deps.tripPromptService.noTankCapacity(tripResult.originalMessage)
        );
        return;
      }

      if (tripResult.type === 'ask_fuel') {
        markAwaitingFuel(userId, tripResult.pending);
        await ctx.reply(tripResult.prompt);
        return;
      }

      const agentQuestion =
        tripResult.type === 'proceed' ? tripResult.question : question;

      const answer = await deps.travelAgent.execute({ userId, question: agentQuestion });
      await ctx.reply(answer.text);
    } catch (error) {
      console.error('Message handling failed:', error);
      await ctx.reply('The AI service is temporarily unavailable. Please try again shortly.');
    }
  });
}

async function handleFuelReply(
  ctx: Context,
  deps: BotDependencies,
  userId: number,
  text: string,
  pending: { destination: string; originalMessage: string }
): Promise<void> {
  const vehicle = await deps.userVehicleRepository.getByUserId(userId);
  const liters = parseFuelLitersReply(text);

  if (
    liters === null ||
    !isValidFuelLevel(liters, vehicle?.tankCapacityLiters)
  ) {
    const invalidValue = liters ?? NaN;
    await ctx.reply(
      await deps.tripPromptService.invalidFuelLevel(
        pending.originalMessage,
        vehicle?.tankCapacityLiters ?? 0,
        invalidValue
      )
    );
    return;
  }

  consumeAwaitingFuel(userId);
  await deps.userVehicleRepository.updateFuel(userId, liters);

  await ctx.replyWithChatAction('typing');

  try {
    const question = deps.tripRequestService.buildQuestionAfterFuelUpdate(pending, liters);
    const answer = await deps.travelAgent.execute({ userId, question });
    await ctx.reply(answer.text);
  } catch (error) {
    console.error('Trip agent failed after fuel update:', error);
    await ctx.reply('The AI service is temporarily unavailable. Please try again shortly.');
  }
}
