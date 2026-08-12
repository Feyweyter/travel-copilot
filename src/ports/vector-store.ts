export interface VectorPayload {
  documentId: string;
  userId: string;
  filename: string;
  page?: number;
  chunkIndex: number;
  text: string;
}

export interface EmbeddedChunk {
  id: string;
  vector: number[];
  payload: VectorPayload;
}

export interface SearchOptions {
  topK?: number;
  userId?: string;
  documentId?: string;
}

export interface SearchResult {
  score: number;
  payload: VectorPayload;
}

/**
 * Abstraction over the vector database (Qdrant today). The application
 * layer never talks to the Qdrant SDK directly - only through this port.
 */
export interface VectorStore {
  ensureCollection(vectorSize: number): Promise<void>;
  upsert(chunks: EmbeddedChunk[]): Promise<void>;
  search(vector: number[], options?: SearchOptions): Promise<SearchResult[]>;
}
