import { Ollama } from 'ollama';
import type { EmbeddingProvider } from '../../ports/embedding-provider.js';

export class OllamaEmbeddingProvider implements EmbeddingProvider {
  private readonly client: Ollama;

  constructor(
    host: string,
    private readonly model: string
  ) {
    this.client = new Ollama({ host });
  }

  async embed(text: string): Promise<number[]> {
    const response = await this.client.embeddings({ model: this.model, prompt: text });
    return response.embedding;
  }

  async embedBatch(texts: string[]): Promise<number[][]> {
    const embeddings: number[][] = [];
    for (const text of texts) {
      // Sequential on purpose: keeps memory/CPU predictable for a local
      // Ollama instance. Can be parallelized with a concurrency limit later
      // if ingestion throughput becomes a bottleneck.
      embeddings.push(await this.embed(text));
    }
    return embeddings;
  }
}
