import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { DocumentRepository } from '../../../ports/document-repository.js';
import { createDocument } from '../domain/document.js';
import type { DocumentMetadata } from '../domain/document.types.js';

export interface UploadDocumentInput {
  userId: string;
  filename: string;
  mimeType: string;
  buffer: Buffer;
  storageDir: string;
}

export class UploadDocument {
  constructor(private readonly documentRepository: DocumentRepository) {}

  async execute(input: UploadDocumentInput): Promise<DocumentMetadata> {
    const userDir = path.join(input.storageDir, input.userId);
    await mkdir(userDir, { recursive: true });

    // Prefix with a timestamp so re-uploads of the same filename don't collide.
    const storedFilename = `${Date.now()}-${input.filename}`;
    const filePath = path.join(userDir, storedFilename);
    await writeFile(filePath, input.buffer);

    const document = createDocument({
      userId: input.userId,
      filename: input.filename,
      mimeType: input.mimeType,
      size: input.buffer.byteLength,
      filePath,
    });

    await this.documentRepository.save(document);

    return document;
  }
}
