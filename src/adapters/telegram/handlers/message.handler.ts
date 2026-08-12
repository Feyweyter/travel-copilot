import type { Bot } from 'grammy';
import type { BotDependencies } from '../bot.js';

export function registerMessageHandler(bot: Bot, deps: BotDependencies): void {
  bot.on('message:text', async (ctx) => {
    const userId = ctx.from?.id.toString();
    const question = ctx.message.text.trim();
    if (!userId || !question || question.startsWith('/')) return;

    await ctx.replyWithChatAction('typing');

    try {
      const answer = await deps.askQuestion.execute({ userId, question });

      const sourceLines = answer.sources.map((source) =>
        source.page ? `${source.filename}, page ${source.page}` : source.filename
      );
      const sourcesText = sourceLines.length > 0 ? `\n\nSource: ${sourceLines.join('; ')}` : '';

      await ctx.reply(`${answer.text}${sourcesText}`);
    } catch (error) {
      console.error('Question answering failed:', error);
      await ctx.reply('The AI service is temporarily unavailable. Please try again shortly.');
    }
  });
}
