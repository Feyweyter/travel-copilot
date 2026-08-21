import mammoth from 'mammoth';
import type { DocumentParser, ParsedDocument } from '../../ports/document-parser.js';

export class DocxParser implements DocumentParser {
  supports(mimeType: string, filename: string): boolean {
    return (
      mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
      filename.toLowerCase().endsWith('.docx')
    );
  }

  async parse(filePath: string): Promise<ParsedDocument> {
    const result = await mammoth.extractRawText({ path: filePath });
    const text = result.value.trim();

    if (!text) {
      return { pages: [] };
    }

    return { pages: [{ page: 1, text }] };
  }
}
