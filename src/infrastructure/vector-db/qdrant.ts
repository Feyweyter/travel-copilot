import { QdrantClient } from '@qdrant/js-client-rest';
import type {
  EmbeddedChunk,
  SearchOptions,
  SearchResult,
  VectorPayload,
  VectorStore,
} from '../../ports/vector-store.js';

export class QdrantVectorStore implements VectorStore {
  private readonly client: QdrantClient;
  private ensuredCollection = false;

  constructor(
    url: string,
    private readonly collection: string
  ) {
    this.client = new QdrantClient({ url });
  }

  async ensureCollection(vectorSize: number): Promise<void> {
    if (this.ensuredCollection) return;

    const collections = await this.client.getCollections();
    const exists = collections.collections.some((c) => c.name === this.collection);

    if (!exists) {
      await this.client.createCollection(this.collection, {
        vectors: { size: vectorSize, distance: 'Cosine' },
      });
    }

    this.ensuredCollection = true;
  }

  async upsert(chunks: EmbeddedChunk[]): Promise<void> {
    if (chunks.length === 0) return;

    await this.client.upsert(this.collection, {
      wait: true,
      points: chunks.map((chunk) => ({
        id: chunk.id,
        vector: chunk.vector,
        payload: chunk.payload as unknown as Record<string, unknown>,
      })),
    });
  }

  async search(vector: number[], options?: SearchOptions): Promise<SearchResult[]> {
    const filterConditions: Array<{ key: string; match: { value: string } }> = [];

    if (options?.userId) {
      filterConditions.push({ key: 'userId', match: { value: options.userId } });
    }
    if (options?.documentId) {
      filterConditions.push({ key: 'documentId', match: { value: options.documentId } });
    }

    const response = await this.client.query(this.collection, {
      query: vector,
      limit: options?.topK ?? 5,
      filter: filterConditions.length > 0 ? { must: filterConditions } : undefined,
      with_payload: true,
    });

    return response.points.map((point) => ({
      score: point.score,
      payload: point.payload as unknown as VectorPayload,
    }));
  }
}
