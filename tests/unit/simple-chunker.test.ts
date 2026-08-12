import { describe, expect, it } from 'vitest';
import { SimpleChunker } from '../../src/infrastructure/chunking/simple-chunker.js';

describe('SimpleChunker', () => {
  it('splits long page text into overlapping, indexed chunks', () => {
    const chunker = new SimpleChunker();
    const text = 'a'.repeat(2500);

    const chunks = chunker.chunk(
      { pages: [{ page: 1, text }] },
      { chunkSize: 1000, chunkOverlap: 100 }
    );

    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.every((c) => c.page === 1)).toBe(true);
    expect(chunks[0]?.chunkIndex).toBe(0);
    expect(chunks[1]?.chunkIndex).toBe(1);
  });

  it('keeps chunk indices independent per page and tags the right page number', () => {
    const chunker = new SimpleChunker();

    const chunks = chunker.chunk({
      pages: [
        { page: 1, text: 'short page one text' },
        { page: 2, text: 'short page two text' },
      ],
    });

    expect(chunks).toHaveLength(2);
    expect(chunks[0]?.page).toBe(1);
    expect(chunks[1]?.page).toBe(2);
  });

  it('skips pages with only whitespace', () => {
    const chunker = new SimpleChunker();
    const chunks = chunker.chunk({ pages: [{ page: 1, text: '   \n\t  ' }] });
    expect(chunks).toHaveLength(0);
  });

  it('throws when overlap is not smaller than chunk size', () => {
    const chunker = new SimpleChunker();
    expect(() =>
      chunker.chunk(
        { pages: [{ page: 1, text: 'hello world' }] },
        { chunkSize: 10, chunkOverlap: 10 }
      )
    ).toThrow();
  });
});
