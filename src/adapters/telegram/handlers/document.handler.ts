import type { Bot } from 'grammy';
import type { BotDependencies } from '../bot.js';
import { consumeAwaitingDocument } from '../session.js';

const SUPPORTED_EXTENSIONS = ['.pdf', '.txt', '.docx'];

export function registerDocumentHandler(bot: Bot, deps: BotDependencies): void {
  bot.on('message:document', async (ctx) => {
    const userId = ctx.from?.id.toString();
    const document = ctx.message.document;
    if (!userId) return;

    consumeAwaitingDocument(userId);

    const filename = document.file_name ?? `document-${document.file_id}`;
    const isSupported = SUPPORTED_EXTENSIONS.some((ext) => filename.toLowerCase().endsWith(ext));

    if (!isSupported) {
      await ctx.reply('❌ Unsupported file type.\nPlease upload a PDF, DOCX, or TXT file.');
      return;
    }

    const maxBytes = deps.maxFileSizeMb * 1024 * 1024;
    if (document.file_size && document.file_size > maxBytes) {
      await ctx.reply(`❌ File is too large. Maximum size is ${deps.maxFileSizeMb}MB.`);
      return;
    }

    await ctx.reply(`Processing ${filename}...`);

    try {
      const file = await ctx.api.getFile(document.file_id);
      const fileUrl = `https://api.telegram.org/file/bot${deps.token}/${file.file_path}`;

      const response = await fetch(fileUrl);
      if (!response.ok) {
        throw new Error(`Failed to download file from Telegram (status ${response.status})`);
      }
      const buffer = Buffer.from(await response.arrayBuffer());

      const uploaded = await deps.uploadDocument.execute({
        userId,
        filename,
        mimeType: document.mime_type ?? 'application/octet-stream',
        buffer,
        storageDir: deps.storageDir,
      });

      await deps.processDocument.execute(uploaded);

      await ctx.reply(
        `✅ ${filename} processed successfully.\nYou can now ask questions about it.`
      );
    } catch (error) {
      console.error('Document processing failed:', error);
      await ctx.reply('❌ Document processing failed.\nPlease try again.');
    }
  });
}
