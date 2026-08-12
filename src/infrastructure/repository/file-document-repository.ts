import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { DocumentRepository } from '../../ports/document-repository.js';
import type { DocumentMetadata } from '../../modules/documents/domain/document.types.js';

/**
 * Stores document metadata as a single JSON file. Good enough for a
 * single-instance bot with a handful of users. Swap for a PostgreSQL
 * implementation (Stage 8) by writing a new DocumentRepository - nothing
 * in the application layer needs to change.
 */
export class FileDocumentRepository implements DocumentRepository {
  private readonly filePath: string;
  private queue: Promise<unknown> = Promise.resolve();

  constructor(storageDir: string) {
    this.filePath = path.join(storageDir, 'documents.json');
  }

  async save(doc: DocumentMetadata): Promise<void> {
    await this.enqueue(async () => {
      const docs = await this.readAll();
      docs.push(doc);
      await this.writeAll(docs);
    });
  }

  async update(doc: DocumentMetadata): Promise<void> {
    await this.enqueue(async () => {
      const docs = await this.readAll();
      const index = docs.findIndex((d) => d.id === doc.id);
      if (index === -1) {
        docs.push(doc);
      } else {
        docs[index] = doc;
      }
      await this.writeAll(docs);
    });
  }

  async findById(id: string): Promise<DocumentMetadata | null> {
    const docs = await this.readAll();
    return docs.find((d) => d.id === id) ?? null;
  }

  async findByUser(userId: string): Promise<DocumentMetadata[]> {
    const docs = await this.readAll();
    return docs.filter((d) => d.userId === userId);
  }

  private async readAll(): Promise<DocumentMetadata[]> {
    if (!existsSync(this.filePath)) return [];
    const raw = await readFile(this.filePath, 'utf-8');
    if (!raw.trim()) return [];
    return JSON.parse(raw) as DocumentMetadata[];
  }

  private async writeAll(docs: DocumentMetadata[]): Promise<void> {
    await mkdir(path.dirname(this.filePath), { recursive: true });
    await writeFile(this.filePath, JSON.stringify(docs, null, 2), 'utf-8');
  }

  /** Serializes reads/writes so concurrent uploads don't clobber each other. */
  private enqueue<T>(task: () => Promise<T>): Promise<T> {
    const result = this.queue.then(task);
    this.queue = result.catch(() => undefined);
    return result;
  }
}
