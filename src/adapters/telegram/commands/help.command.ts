import type { Bot } from 'grammy';

export function registerHelpCommand(bot: Bot): void {
  bot.command('help', async (ctx) => {
    await ctx.reply(
      'Here is what I can do:\n\n' +
        '/doc — upload a travel document (PDF, DOCX, or TXT)\n' +
        '/car — set or update your car details\n' +
        '/current-fuel — set current fuel level (e.g. 60% or 35 liters)\n\n' +
        'Just type a question — I can search your documents, calculate routes, and check fuel.\n\n' +
        'Examples:\n' +
        '• "What are we doing on Day 2?"\n' +
        '• "Do I have enough fuel to get to Mostar?"'
    );
  });
}
