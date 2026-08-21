import type { Bot } from 'grammy';

export function registerStartCommand(bot: Bot): void {
  bot.command('start', async (ctx) => {
    await ctx.reply(
      'Welcome to Travel Copilot! 🧳\n\n' +
        'Send /doc to upload a travel document (PDF, DOCX, or TXT), then ask questions.\n' +
        'Use /car and /current-fuel to track your vehicle.\n\n' +
        'Use /help to see everything I can do.'
    );
  });
}
