import { readFile } from 'node:fs/promises';
import type { DocumentParser, ParsedDocument } from '../../ports/document-parser.js';

export class TxtParser implements DocumentParser {
  supports(mimeType: string, filename: string): boolean {
    return mimeType === 'text/plain' || filename.toLowerCase().endsWith('.txt');
  }

  async parse(filePath: string): Promise<ParsedDocument> {
    const text = await readFile(filePath, 'utf-8');
    return { pages: [{ page: 1, text }] };
  }
}
