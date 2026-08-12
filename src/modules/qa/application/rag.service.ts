import type { EmbeddingProvider } from '../../../ports/embedding-provider.js';
import type { SearchResult, VectorStore } from '../../../ports/vector-store.js';

export interface RetrievalOptions {
  userId?: string;
  documentId?: string;
  topK?: number;
}

export interface RetrievedChunk {
  text: string;
  filename: string;
  page?: number;
  score: number;
}

/**
 * The only thing the rest of the application knows about retrieval.
 * It has no idea Qdrant or Ollama exist - that's infrastructure's job.
 */
export class RAGService {
  constructor(
    private readonly embeddingProvider: EmbeddingProvider,
    private readonly vectorStore: VectorStore
  ) {}

  async retrieve(query: string, options?: RetrievalOptions): Promise<RetrievedChunk[]> {
    const vector = await this.embeddingProvider.embed(query);

    const results: SearchResult[] = await this.vectorStore.search(vector, {
      topK: options?.topK,
      userId: options?.userId,
      documentId: options?.documentId,
    });

    return results.map((result) => ({
      text: result.payload.text,
      filename: result.payload.filename,
      page: result.payload.page,
      score: result.score,
    }));
  }
}
