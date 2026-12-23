import type { Response } from 'express';
import type { RoomMessage } from '@campuscare/shared-contracts';

const roomSubscribers = new Map<string, Set<Response>>();

export function subscribeToRoom(slug: string, res: Response): () => void {
  const clients = roomSubscribers.get(slug) ?? new Set<Response>();
  clients.add(res);
  roomSubscribers.set(slug, clients);

  return () => {
    clients.delete(res);
    if (clients.size === 0) {
      roomSubscribers.delete(slug);
    }
  };
}

export function broadcastRoomMessage(slug: string, message: RoomMessage): void {
  const clients = roomSubscribers.get(slug);
  if (!clients || clients.size === 0) return;

  const payload = `event: message\ndata: ${JSON.stringify(message)}\n\n`;
  for (const res of clients) {
    res.write(payload);
  }
}
