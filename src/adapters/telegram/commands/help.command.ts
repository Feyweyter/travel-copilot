import type { Bot } from 'grammy';

export function registerHelpCommand(bot: Bot): void {
  bot.command('help', async (ctx) => {
    await ctx.reply(
      'Here is what I can do:\n\n' +
        '/doc — upload a travel document (PDF or TXT)\n' +
        'Just type a question — I will answer using the documents you have uploaded\n\n' +
        'More capabilities (routes, weather, fuel estimates) are coming in later versions.'
    );
  });
}
