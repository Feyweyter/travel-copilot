import type { Chunker, ChunkOptions, TextChunk } from '../../ports/chunker.js';
import type { ParsedDocument } from '../../ports/document-parser.js';

const DEFAULT_CHUNK_SIZE = 1000;
const DEFAULT_CHUNK_OVERLAP = 150;

/**
 * Deterministic, character-based sliding-window chunker. Chunks never cross
 * page boundaries, so page numbers stay accurate for citations. This is
 * intentionally simple for v1 - swap in a smarter (sentence-aware,
 * token-based, or LlamaIndex-backed) Chunker later without touching
 * ProcessDocument.
 */
export class SimpleChunker implements Chunker {
  chunk(document: ParsedDocument, options?: ChunkOptions): TextChunk[] {
    const chunkSize = options?.chunkSize ?? DEFAULT_CHUNK_SIZE;
    const chunkOverlap = options?.chunkOverlap ?? DEFAULT_CHUNK_OVERLAP;

    if (chunkOverlap >= chunkSize) {
      throw new Error('chunkOverlap must be smaller than chunkSize');
    }

    const chunks: TextChunk[] = [];
    let chunkIndex = 0;

    for (const page of document.pages) {
      const normalized = page.text.replace(/\s+/g, ' ').trim();
      if (!normalized) continue;

      let start = 0;
      while (start < normalized.length) {
        const end = Math.min(start + chunkSize, normalized.length);
        const text = normalized.slice(start, end).trim();

        if (text.length > 0) {
          chunks.push({
            text,
            page: page.page,
            chunkIndex: chunkIndex++,
          });
        }

        if (end === normalized.length) break;
        start = end - chunkOverlap;
      }
    }

    return chunks;
  }
}
