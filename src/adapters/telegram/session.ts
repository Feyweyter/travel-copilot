/**
 * Minimal in-memory "is this user expected to send a document right now"
 * tracker. Not persisted - fine for v1 since it only affects a friendlier
 * reply, not correctness (documents are processed whether or not /doc was
 * called first).
 */
const awaitingDocument = new Set<string>();

export function markAwaitingDocument(userId: string): void {
  awaitingDocument.add(userId);
}

export function consumeAwaitingDocument(userId: string): boolean {
  const wasAwaiting = awaitingDocument.has(userId);
  awaitingDocument.delete(userId);
  return wasAwaiting;
}
