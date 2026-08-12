/**
 * Abstraction over whatever produces vector embeddings (Ollama today,
 * potentially another provider later). Nothing outside
 * src/infrastructure/embeddings should know which model or API is used.
 */
export interface EmbeddingProvider {
  embed(text: string): Promise<number[]>;
  embedBatch(texts: string[]): Promise<number[][]>;
}
