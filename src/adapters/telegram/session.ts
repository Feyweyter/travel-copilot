/**
 * In-memory session flags. Trip/fuel pending state is not persisted.
 */
const awaitingDocument = new Set<string>();
const awaitingCar = new Set<number>();

export interface PendingTrip {
  destination: string;
  originalMessage: string;
}

const awaitingFuel = new Map<number, PendingTrip>();

export function markAwaitingDocument(userId: string): void {
  awaitingDocument.add(userId);
}

export function consumeAwaitingDocument(userId: string): boolean {
  const wasAwaiting = awaitingDocument.has(userId);
  awaitingDocument.delete(userId);
  return wasAwaiting;
}

export function markAwaitingCar(userId: number): void {
  awaitingCar.add(userId);
}

export function consumeAwaitingCar(userId: number): boolean {
  const wasAwaiting = awaitingCar.has(userId);
  awaitingCar.delete(userId);
  return wasAwaiting;
}

export function markAwaitingFuel(userId: number, pending: PendingTrip): void {
  awaitingFuel.set(userId, pending);
}

export function consumeAwaitingFuel(userId: number): PendingTrip | undefined {
  const pending = awaitingFuel.get(userId);
  awaitingFuel.delete(userId);
  return pending;
}

export function peekAwaitingFuel(userId: number): PendingTrip | undefined {
  return awaitingFuel.get(userId);
}
