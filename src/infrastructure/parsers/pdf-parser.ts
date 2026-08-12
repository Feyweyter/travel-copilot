import { readFile } from 'node:fs/promises';
import pdfParse from 'pdf-parse';
import type { DocumentParser, ParsedDocument, ParsedPage } from '../../ports/document-parser.js';

/**
 * PDF parser backed by pdf-parse. We hook into its `pagerender` callback so
 * we can keep track of per-page text (needed later for citing sources like
 * "trip.pdf, page 4"), instead of only getting one big blob of text.
 */
interface PdfPageProxy {
  getTextContent: () => Promise<{ items: Array<{ str?: string }> }>;
}

export class PdfParser implements DocumentParser {
  supports(mimeType: string, filename: string): boolean {
    return mimeType === 'application/pdf' || filename.toLowerCase().endsWith('.pdf');
  }

  async parse(filePath: string): Promise<ParsedDocument> {
    const buffer = await readFile(filePath);
    const pages: ParsedPage[] = [];

    const pagerender = async (pageData: PdfPageProxy) => {
      const textContent = await pageData.getTextContent();
      const text = textContent.items.map((item) => item.str ?? '').join(' ');
      pages.push({ page: pages.length + 1, text });
      return text;
    };

    // @types/pdf-parse types `pagerender` as returning `string`, but
    // pdf-parse's runtime awaits the return value, so an async callback
    // works correctly in practice - hence the cast.
    await pdfParse(buffer, { pagerender } as unknown as Parameters<typeof pdfParse>[1]);

    if (pages.length === 0) {
      return { pages: [{ page: 1, text: '' }] };
    }

    return { pages };
  }
}
