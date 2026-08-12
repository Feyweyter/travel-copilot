import type { ParsedDocument } from './document-parser.js';

export interface ChunkOptions {
  chunkSize?: number;
  chunkOverlap?: number;
}

export interface TextChunk {
  text: string;
  page?: number;
  chunkIndex: number;
}

/**
 * Turns parsed document text into deterministic, overlapping chunks ready
 * for embedding. Kept as a port so the strategy (character-based, sentence
 * aware, token-based, LlamaIndex-backed, ...) can change without touching
 * the ingestion pipeline.
 */
export interface Chunker {
  chunk(document: ParsedDocument, options?: ChunkOptions): TextChunk[];
}
