export interface ParsedPage {
  page?: number;
  text: string;
}

export interface ParsedDocument {
  pages: ParsedPage[];
}

/**
 * A DocumentParser turns a file on disk into plain text (optionally split
 * by page). Infrastructure implementations (PDF, TXT, later DOCX) live in
 * src/infrastructure/parsers and are selected via the ParserRegistry.
 */
export interface DocumentParser {
  supports(mimeType: string, filename: string): boolean;
  parse(filePath: string): Promise<ParsedDocument>;
}
