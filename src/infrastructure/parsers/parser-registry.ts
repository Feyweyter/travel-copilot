import type { DocumentParser, ParsedDocument } from '../../ports/document-parser.js';

export class UnsupportedFileTypeError extends Error {
  constructor(mimeType: string, filename: string) {
    super(`Unsupported file type: ${mimeType} (${filename})`);
    this.name = 'UnsupportedFileTypeError';
  }
}

/**
 * Picks the first registered DocumentParser that supports a given file.
 * Adding DOCX support later (Stage 2 follow-up) means writing a new
 * DocumentParser and registering it here - nothing else changes.
 */
export class ParserRegistry {
  constructor(private readonly parsers: DocumentParser[]) {}

  resolve(mimeType: string, filename: string): DocumentParser | null {
    return this.parsers.find((parser) => parser.supports(mimeType, filename)) ?? null;
  }

  async parse(mimeType: string, filename: string, filePath: string): Promise<ParsedDocument> {
    const parser = this.resolve(mimeType, filename);
    if (!parser) {
      throw new UnsupportedFileTypeError(mimeType, filename);
    }
    return parser.parse(filePath);
  }
}
