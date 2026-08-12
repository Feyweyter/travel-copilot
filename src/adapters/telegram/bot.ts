import { Bot, GrammyError, HttpError } from 'grammy';
import type { UploadDocument } from '../../modules/documents/application/upload-document.js';
import type { ProcessDocument } from '../../modules/documents/application/process-document.js';
import type { AskQuestion } from '../../modules/qa/application/ask-question.js';
import { registerStartCommand } from './commands/start.command.js';
import { registerHelpCommand } from './commands/help.command.js';
import { registerDocCommand } from './commands/doc.command.js';
import { registerDocumentHandler } from './handlers/document.handler.js';
import { registerMessageHandler } from './handlers/message.handler.js';

/**
 * Everything the Telegram adapter needs from the application layer. This is
 * the seam that keeps Telegram a thin adapter: it never talks to Qdrant,
 * Ollama, or the file system directly - only to these use cases.
 */
export interface BotDependencies {
  token: string;
  storageDir: string;
  maxFileSizeMb: number;
  uploadDocument: UploadDocument;
  processDocument: ProcessDocument;
  askQuestion: AskQuestion;
}

export function createBot(deps: BotDependencies): Bot {
  const bot = new Bot(deps.token);

  registerStartCommand(bot);
  registerHelpCommand(bot);
  registerDocCommand(bot);
  registerDocumentHandler(bot, deps);
  registerMessageHandler(bot, deps);

  bot.catch((err) => {
    const ctx = err.ctx;
    console.error(`Error while handling update ${ctx.update.update_id}:`, err.error);

    if (err.error instanceof GrammyError) {
      console.error('Telegram API error:', err.error.description);
    } else if (err.error instanceof HttpError) {
      console.error('Network error reaching Telegram:', err.error);
    }
  });

  return bot;
}
