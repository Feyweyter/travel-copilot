import { Bot, GrammyError, HttpError } from 'grammy';
import type { UploadDocument } from '../../modules/documents/application/upload-document.js';
import type { ProcessDocument } from '../../modules/documents/application/process-document.js';
import type { TravelAgent } from '../../ai/agent.js';
import type { UserVehicleRepository } from '../../ports/user-vehicle-repository.js';
import type { TripRequestService } from '../../modules/trip/trip-request.service.js';
import type { TripPromptService } from '../../modules/trip/trip-prompt.service.js';
import { registerStartCommand } from './commands/start.command.js';
import { registerHelpCommand } from './commands/help.command.js';
import { registerDocCommand } from './commands/doc.command.js';
import { registerCarCommand } from './commands/car.command.js';
import { registerCurrentFuelCommand } from './commands/current-fuel.command.js';
import { registerDocumentHandler } from './handlers/document.handler.js';
import { registerMessageHandler } from './handlers/message.handler.js';

export interface BotDependencies {
  token: string;
  storageDir: string;
  maxFileSizeMb: number;
  uploadDocument: UploadDocument;
  processDocument: ProcessDocument;
  travelAgent: TravelAgent;
  userVehicleRepository: UserVehicleRepository;
  tripRequestService: TripRequestService;
  tripPromptService: TripPromptService;
}

export function createBot(deps: BotDependencies): Bot {
  const bot = new Bot(deps.token);

  registerStartCommand(bot);
  registerHelpCommand(bot);
  registerDocCommand(bot);
  registerCarCommand(bot, deps);
  registerCurrentFuelCommand(bot, deps);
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
