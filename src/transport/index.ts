import { isFirebaseConfigured } from './firebaseConfig';
import { FirebaseRoomTransport } from './firebaseTransport';
import { LocalBroadcastTransport } from './localBroadcastTransport';
import type { RoomTransport } from './types';

let singletonTransport: RoomTransport | null = null;

export function getRoomTransport(): RoomTransport {
  if (!singletonTransport) {
    singletonTransport = isFirebaseConfigured()
      ? new FirebaseRoomTransport()
      : new LocalBroadcastTransport();
  }
  return singletonTransport;
}
