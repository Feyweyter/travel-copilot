export type DocumentStatus = 'UPLOADED' | 'PROCESSING' | 'COMPLETED' | 'FAILED';

export interface DocumentMetadata {
  id: string;
  userId: string;
  filename: string;
  mimeType: string;
  size: number;
  filePath: string;
  status: DocumentStatus;
  createdAt: string;
  updatedAt: string;
  error?: string;
}
