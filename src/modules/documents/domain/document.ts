import { randomUUID } from 'node:crypto';
import type { DocumentMetadata, DocumentStatus } from './document.types.js';

export function createDocument(params: {
  userId: string;
  filename: string;
  mimeType: string;
  size: number;
  filePath: string;
}): DocumentMetadata {
  const now = new Date().toISOString();

  return {
    id: randomUUID(),
    userId: params.userId,
    filename: params.filename,
    mimeType: params.mimeType,
    size: params.size,
    filePath: params.filePath,
    status: 'UPLOADED',
    createdAt: now,
    updatedAt: now,
  };
}

export function withStatus(
  doc: DocumentMetadata,
  status: DocumentStatus,
  error?: string
): DocumentMetadata {
  return {
    ...doc,
    status,
    error,
    updatedAt: new Date().toISOString(),
  };
}
