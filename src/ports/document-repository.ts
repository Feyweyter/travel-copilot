import type { DocumentMetadata } from '../modules/documents/domain/document.types.js';

/**
 * Persists document metadata (status, filename, owner, ...). V1 uses a
 * simple JSON-file-backed implementation; Stage 8 of the plan swaps this
 * for a PostgreSQL-backed one without changing any calling code.
 */
export interface DocumentRepository {
  save(doc: DocumentMetadata): Promise<void>;
  update(doc: DocumentMetadata): Promise<void>;
  findById(id: string): Promise<DocumentMetadata | null>;
  findByUser(userId: string): Promise<DocumentMetadata[]>;
}
