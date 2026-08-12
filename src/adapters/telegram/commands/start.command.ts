import type { Bot } from 'grammy';

export function registerStartCommand(bot: Bot): void {
  bot.command('start', async (ctx) => {
    await ctx.reply(
      'Welcome to Travel Copilot! 🧳\n\n' +
        'Send /doc to upload a travel document (PDF or TXT), then just type a ' +
        "question and I'll answer it using what's in your document.\n\n" +
        'Use /help to see everything I can do.'
    );
  });
}
