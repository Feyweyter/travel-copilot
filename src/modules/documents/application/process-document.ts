import { randomUUID } from 'node:crypto';
import type { DocumentRepository } from '../../../ports/document-repository.js';
import type { Chunker } from '../../../ports/chunker.js';
import type { EmbeddingProvider } from '../../../ports/embedding-provider.js';
import type { VectorStore } from '../../../ports/vector-store.js';
import type { ParserRegistry } from '../../../infrastructure/parsers/parser-registry.js';
import { withStatus } from '../domain/document.js';
import type { DocumentMetadata } from '../domain/document.types.js';

export interface ProcessDocumentDeps {
  documentRepository: DocumentRepository;
  parserRegistry: ParserRegistry;
  chunker: Chunker;
  embeddingProvider: EmbeddingProvider;
  vectorStore: VectorStore;
  chunkSize: number;
  chunkOverlap: number;
}

/**
 * The ingestion pipeline described in the spec:
 * parse -> chunk -> embed -> store vectors -> mark COMPLETED (or FAILED).
 */
export class ProcessDocument {
  constructor(private readonly deps: ProcessDocumentDeps) {}

  async execute(document: DocumentMetadata): Promise<DocumentMetadata> {
    const { documentRepository, parserRegistry, chunker, embeddingProvider, vectorStore } =
      this.deps;

    let current = withStatus(document, 'PROCESSING');
    await documentRepository.update(current);

    try {
      const parsed = await parserRegistry.parse(
        document.mimeType,
        document.filename,
        document.filePath
      );

      const textChunks = chunker.chunk(parsed, {
        chunkSize: this.deps.chunkSize,
        chunkOverlap: this.deps.chunkOverlap,
      });

      if (textChunks.length === 0) {
        throw new Error('No extractable text found in this document.');
      }

      const vectors = await embeddingProvider.embedBatch(textChunks.map((chunk) => chunk.text));
      const firstVector = vectors[0];
      if (!firstVector) {
        throw new Error('Embedding provider returned no vectors.');
      }

      await vectorStore.ensureCollection(firstVector.length);

      await vectorStore.upsert(
        textChunks.map((chunk, i) => ({
          id: randomUUID(),
          vector: vectors[i] ?? firstVector,
          payload: {
            documentId: document.id,
            userId: document.userId,
            filename: document.filename,
            page: chunk.page,
            chunkIndex: chunk.chunkIndex,
            text: chunk.text,
          },
        }))
      );

      current = withStatus(current, 'COMPLETED');
      await documentRepository.update(current);
      return current;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown processing error';
      current = withStatus(current, 'FAILED', message);
      await documentRepository.update(current);
      throw error;
    }
  }
}
