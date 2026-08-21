import type { Bot } from 'grammy';
import { markAwaitingDocument } from '../session.js';

export function registerDocCommand(bot: Bot): void {
  bot.command('doc', async (ctx) => {
    const userId = ctx.from?.id.toString();
    if (!userId) return;

    markAwaitingDocument(userId);
    await ctx.reply('Please attach your travel document (PDF, DOCX, or TXT).');
  });
}
